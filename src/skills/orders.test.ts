import assert from 'node:assert/strict'
import { test } from 'node:test'

import { recipes } from '../orders/bench.ts'
import { clients, coatCost, lampCost, validTrain } from '../orders/train.ts'
import { itemNames } from '../west/cargo.ts'
import { lot, source, warehouse } from '../worth/stock.ts'
import { goods, lives, month, shelf } from './market.ts'
import type { Life } from './market.ts'

type Month = ReturnType<typeof month>
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const rank = (xs: number[], p = 0.5) => xs.toSorted((a, b) => a - b)[Math.ceil(xs.length * p) - 1]!
const weapons = { pure: 'rod', half: 'bow', round: 'knife', maker: 'knife', fighter: 'bow', short: 'knife' } as const

// Reconcile the original 30-day goods first. As in Worth, infer the workshop bills once from
// installations. A pin goes into the bench and a scale into the shield. No duplicate trophies.
function accounts(life: Life, m: Month) {
    const { ledger, dispatch, orders, route } = m
    const { freight, fares, dues, imports, relief, sold, bought, gear } = ledger
    const { paid = 0, spent = 0 } = orders?.totals ?? {}
    assert.equal(m.coins, 120 + fares + sold + dispatch.paid + paid - bought - gear - dues - spent)
    assert.equal(m.till, 6000 + freight + relief + bought + gear - sold - imports - dispatch.paid)
    assert.ok(m.daily.length === 30 && m.daily.every(d => d.coins >= 0 && d.till >= 0))
    assert.ok(dispatch.claimed <= dispatch.posted && dispatch.paid <= dispatch.claimed * 90)
    if (orders) {
        const { buyers, stores, totals, train } = orders
        assert.ok(validTrain(train))
        assert.equal(paid, sum(buyers.map(b => b.paid)))
        assert.equal(spent, totals.lights * lampCost + totals.coats * coatCost)
        assert.equal(totals.lights, train.round - 1 + Number(train.oil > 0))
        assert.equal(totals.turns - totals.stranded, sum(buyers.map(b => b.plain + b.fine + b.late)))
        for (const [i, b] of buyers.entries()) {
            const client = clients[i]!
            assert.equal(client.budget + b.receipts, train.purses[i]! + b.paid + b.rival)
            assert.equal(b.plain + b.fine + b.late + b.lost + b.missed + b.refused, train.round - 1 + Number(i < train.current))
        }
        for (const row of stores) {
            assert.equal(row.made, row.input + row.delivered + row.home)
            assert.ok(Object.values(row).every(n => Number.isSafeInteger(n) && n >= 0))
        }
    }
    const { book, order, finish } = warehouse()
    for (const g of goods) {
        assert.ok(m.stock[g] >= 0 && m.stock[g] <= shelf[g] && m.home[g] >= 0)
        const batches = m.made[g] / lot[g]
        finish(g, batches)
        book[g].road = m.consumed[g]
        book[g].close = m.home[g] + m.stock[g]
        book[source[g]].made += batches + m.cut[g]
        book[source[g]].close += m.cut[g]
    }
    for (const part of ['pole', 'ladder', 'jar', 'shield', 'flue', 'stove'] as const) {
        if (route[part]) order(part)
    }
    if (orders?.totals.coats) order('coat', orders.totals.coats)
    if (route['vault'] && !route['shield']) order('scale')
    if (route['roof']) order('bench')
    else if (route['stair']) order('pin')
    if (route['circuit']) order('rime')
    if (route['weapon']) order(weapons[life])
    if (route['casting']) order('shell')
    if (m.loaded) {
        order('shield', 2)
        order('casting')
    }
    for (const row of Object.values(book)) {
        assert.equal(row.open + row.made, row.input + row.close + row.road + row.fitted)
        assert.ok(Number.isSafeInteger(row.made))
    }
    return book
}

test('Same 300 towns for thirty days under five price and spending choices', () => {
    for (const trial of ['road', 'fares', 'silk', 'unlit', 'orders'] as const) {
        const towns = lives.flatMap(life => {
            const runs = Array.from({ length: 50 }, (_, n) => {
                const m = month(life, trial, n + 17)
                const book = accounts(life, m)
                return { ...m, book, life }
            })
            const first = runs[0]!
            if (trial === 'road' && life === 'maker') assert.equal(first.coins, 44741)
            if (life === 'maker') console.log(trial, 'baker, seed 17', first.ledger, first.dispatch, first.orders?.totals)
            if (trial === 'unlit') {
                assert.ok(runs.every(r => r.orders?.totals.spent === 0 && r.orders.train.current === clients.length))
                console.log(life, 'first orders paid for lights', runs.filter(r => r.orders!.totals.paid >= lampCost).length)
            }
            assert.ok(runs.every(r => r.route['circuit'] !== undefined))
            if (trial === 'orders' || trial === 'unlit') {
                assert.ok(runs.every(r => r.dispatch.paid > 0))
            } else {
                assert.ok(runs.every(r => !r.dispatch.posted))
            }
            const circuit = runs.map(r => r.route['circuit'] ?? Infinity)
            console.log(trial, life, 'seed17, median, stuck, circuit min p50/p95, gap p95, empty, light spend',
                first.coins, rank(runs.map(r => r.coins)), circuit.filter(t => !Number.isFinite(t)).length,
                rank(circuit), rank(circuit, 0.95), rank(runs.map(r => r.usefulGap), 0.95),
                sum(runs.map(r => r.dispatch.empty)), sum(runs.map(r => r.orders?.totals.spent ?? 0)))
            return runs
        })
        assert.equal(towns.length, 300)
        const richest = towns.toSorted((a, b) => b.coins - a.coins).slice(0, 30)
        console.log(trial, 'top 30', lives.map(life => richest.filter(m => m.life === life).length),
            'total, top 30, blocked, missed, hungry, road losses', sum(towns.map(r => r.coins)),
            sum(richest.map(r => r.coins)), sum(towns.map(r => r.blocked)), sum(towns.map(r => r.missed)),
            sum(towns.map(r => r.hungry)), sum(towns.map(r => r.failures)))
        if (trial !== 'unlit') {
            const names = Object.keys(towns[0]!.book) as (keyof ReturnType<typeof accounts>)[]
            for (const name of names) {
                console.log(trial, name, sum(towns.map(m => m.book[name].made)), towns.filter(m => !m.book[name].made).length)
            }
        }
        if (trial === 'silk') {
            assert.ok(towns.every(m => m.orders!.totals.coats <= m.orders!.totals.lights / 3))
            assert.ok(towns.some(m => m.orders!.totals.coats > 0))
        }
        if (trial !== 'orders' && trial !== 'fares' && trial !== 'silk') continue
        const reports = towns.map(m => m.orders!)
        assert.ok(reports.some(r => r.train.round > 1))
        console.log('Returns posted, claimed, empty, paid', ...(['posted', 'claimed', 'empty', 'paid'] as const)
            .map(k => sum(towns.map(m => m.dispatch[k]))))
        console.log('Train turns, paid, lights, spent, stranded', ...(['turns', 'paid', 'lights', 'spent', 'stranded'] as const)
            .map(k => sum(reports.map(r => r.totals[k]))))
        for (const [i, c] of clients.entries()) {
            console.log(c.name, 'plain, fine, late, lost, missed, refused, paid, rival, receipts',
                ...(['plain', 'fine', 'late', 'lost', 'missed', 'refused', 'paid', 'rival', 'receipts'] as const)
                    .map(k => sum(reports.map(r => r.buyers[i]![k]))))
        }
        for (const { item } of Object.values(recipes)) {
            const rows = reports.map(r => r.stores[item]!)
            console.log(itemNames[item], 'made, used, delivered, left, towns making none',
                sum(rows.map(r => r.made)), sum(rows.map(r => r.input)), sum(rows.map(r => r.delivered)),
                sum(rows.map(r => r.home)), rows.filter(r => !r.made).length)
        }
    }
})
