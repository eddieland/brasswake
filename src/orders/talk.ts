import { beatSec } from '../clock.ts'
import type { Game } from '../life.ts'
import type { Icon } from '../menus/index.ts'
import { casting, coins, logs, oakClapper, sheaf, starClapper } from '../west/cargo.ts'
import { recipes } from './bench.ts'
import type { Batch } from './bench.ts'
import { stops } from './street.ts'
import { clients, coatCost, grace, highGrade, lampCost, quote, race } from './train.ts'
import type { Train } from './train.ts'

type Option = (action: string, label: string, icon?: Icon) => void

export function clock(ticks: number) {
    const seconds = Math.ceil(ticks * beatSec)
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

const calls = ['Tansy · Rolls for hungry haulers', 'Orrel · Clapper for fog', 'Vey · Stove for frozen hands']
const wishes = [
    'My salt crew can’t haul hungry. Two rolls for 8c, or two with apple for 12c.',
    'Fog on the pass. My gate bell needs a clapper. Oak for 8c or star metal for 16c.',
    'Our hands freeze on the ridge. One casting for a stove, 12c. Two to line it, 20c.',
]
const failures = [
    'The cloth’s down. My crew walked home hungry.',
    'No clapper. I’ve tied the bell up. The carts will wait for clear skies.',
    'Snow in the grate. The stove never took. We had to bring the crew down.',
]
const thanks = [
    'Both hands fed. They’ll haul the salt up to the gate.',
    'Hear that? The carts can find the gate in fog again.',
    'Smoke above the pass! We can stay up here and work.',
]
const better = [
    'Apple! My haulers are fighting over the crumbs.',
    'They’ll hear that star metal all the way up the ridge.',
    'A double wall! The stove will keep us warm through a blizzard.',
]

export function invitation(t: Train) {
    return calls[t.current] ?? (t.oil ? 'See the moth lanterns' : 'Tansy · Light the salt road')
}

const headings = ['Tansy · 2 rolls', 'Orrel · Clapper', 'Vey · Castings']
export function mapCall(t: Train) {
    const call = headings[t.current]
    return call ? call + ' · ' + timeLeft(t) : invitation(t)
}

export function timeLeft(t: Train) {
    const runner = race(t)
    return t.left <= 0 ? 'Late · ½ pay · ' + clock(t.left + grace) :
        runner !== undefined ? 'Rill in ' + clock(runner) : clock(t.left) + ' left'
}

function outcome(t: Train, i: number) {
    const r = t.results[i]
    if (r === 'lost') return 'Rill beat you here. I paid 8c for oak. Keep yours.'
    if (r === 'waiting') return 'Still waiting for word from ' + clients[t.current]?.name + '.'
    if (r === 'missed' || r === 'refused') return (r === 'missed' ? 'Too late. ' : '') + failures[i]
    const paid = clients[i]!.budget - t.purses[i]!
    return (r === 'late' ? 'Late · ' : '') + 'Paid ' + paid + 'c. ' + (highGrade(t, i) ? better[i] : thanks[i])
}

export function exchanges(game: Game, option: Option) {
    const { west, state } = game
    const { bag } = state
    const t = west.data.train
    const leave = () => option('leaveTrain', 'Leave')
    const batch = (job: Batch, icon: Icon, name: string = recipes[job].name) => option(job, name, icon)
    function invite() {
        option(stops[t.current] ?? 'table', invitation(t), t.current === 0 ? 'roll' : t.current === 1 ? 'bell' : 'talk')
    }
    function bread() {
        if (!bag[sheaf]) batch('reap', 'sheaf', 'Cut sheaf · Low field')
        else {
            if (bag[8]) batch('sweet', 'apple')
            batch('bake', 'roll')
            if (!bag[8]) {
                if (bag[logs]) batch('barter', 'apple')
                else batch('chop', 'wood', 'Cut log for apple')
            }
        }
    }
    function make(i: number) {
        if (i === 0) bread()
        else if (i === 1) {
            if (!bag[oakClapper]) {
                if (bag[logs]) batch('bindOak', 'wood')
                else batch('chop', 'axe', 'Cut log for oak clapper')
            }
            if (!bag[starClapper]) {
                if (bag[6]) batch('foundStar', 'bell')
                else batch('mine', 'pick', 'Mine ore · Cinder Scar')
            }
        } else if (bag[6]) batch('castIron', 'ore', 'Pour casting · Anvil')
        else batch('mine', 'pick', 'Mine ore · Cinder Scar')
    }
    function visit(i: number) {
        const client = clients[i]!
        const at = west.here(i)
        const purse = bag[coins] ?? 0
        if (t.current !== i) {
            const end = outcome(t, i)
            if (t.oil) {
                if (i === 0) option('gateBell', 'Follow the moths · Gate', 'bell')
                if (i === 1) option('ridge', 'Up to Vey’s stove', 'map')
                if (i === 2) option('table', 'Back to the table', 'roll')
                leave()
                const coat = 'Your coat fades with the flames. The next crew comes when the oil runs out.'
                return [(t.coat ? 'Moth coat' : 'Moth lanterns') + ' · ' + clock(t.oil), i ? end :
                    t.coat ? coat : 'Follow the lights north. The next salt crew comes when the oil runs out.']
            }
            if (i === 0 && t.current === clients.length) {
                if (!at) invite()
                else if (purse >= lampCost) {
                    option('lanterns', 'Light the road · ' + lampCost + 'c', 'coins')
                    if (purse >= lampCost + coatCost) option('silk', 'Lights and coat · ' + (lampCost + coatCost) + 'c', 'coins')
                } else if (west.data.open) option('lodge', 'West lodge', 'ladder')
                else option('talk', 'Talk to Nell · West road', 'talk')
                leave()
                const earn = purse < lampCost ? ' Mira buys bream once the lodge opens.' :
                    ' For ' + coatCost + 'c extra I’ll sew you a moth coat for the parade.'
                return ['Tansy · You have ' + purse + 'c', end + ' For ' + lampCost +
                    'c, light a ten-minute moth parade and bring in another salt crew.' + earn]
            }
            invite()
            leave()
            const lights = i === 0 ? ' Save ' + lampCost + 'c for the moth parade.' : ''
            return [client.name + ' · ' + t.purses[i] + 'c left', end + lights]
        }
        const plain = quote(t, false)!, fine = quote(t, true)!
        const ordinary = (bag[plain.item] ?? 0) >= plain.count
        const special = (bag[fine.item] ?? 0) >= fine.count
        if (at) {
            if (special) option('fine', 'Sell ' + fine.label + ' · ' + fine.price + 'c', 'coins')
            if (ordinary) option('plain', 'Sell ' + plain.label + ' · ' + plain.price + 'c', 'coins')
        } else if (ordinary || special) option(stops[i]!, 'Take to ' + client.name, 'talk')
        if (!special && (!ordinary || i !== 0)) make(i)
        else if (i === 0 && !special) {
            if (bag[sheaf]) bread()
            else batch('reap', 'sheaf', 'Cut sheaf for apple rolls')
        }
        if (at) option('decline', 'Say no')
        leave()
        let line = wishes[i]!
        if (t.left <= 0) line = 'Missed the shift. Still buying ' + plain.label + ' for ' + plain.price + 'c or ' +
            fine.label + ' for ' + fine.price + 'c.'
        else if (i === 0 && bag[sheaf]) line = 'One sheaf makes five. Add an apple for 12c a pair. Plain pays 8c.'
        else if (i === 2 && bag[casting]) line = 'One casting pays 12c. Bring two for a lined stove and I’ll give you all 20c.'
        else if (i === 1 && race(t) !== undefined) line = 'Fog’s in. Rill’s bringing oak. First clapper gets paid. Oak 8c, star 16c.'
        return [client.name + ' · up to ' + fine.price + 'c · ' + timeLeft(t), line]
    }
    return { invite, visit }
}
