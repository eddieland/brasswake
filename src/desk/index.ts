import { size } from './photo.ts'
import type { Size } from './photo.ts'
import { session } from './session.ts'
import type { Replay, Session, Snapshot } from './session.ts'
import { plan, schema } from './visit.ts'
import type { Visit } from './visit.ts'

// A fresh realm gives each visit its own DOM, listeners, clock, WebGL
// context and module state. The controller outlives visits and resizes.
interface Frame extends HTMLIFrameElement {
    snapshot: Replay
    ready: (game: Session) => void
    failed: (error: unknown) => void
}

async function open() {
    const query = new URLSearchParams(location.search)
    const deferred = query.has('defer')
    let game: Session
    let frame: Frame | undefined
    let animation = 0
    let previous = 0
    function pause() {
        cancelAnimationFrame(animation)
        animation = previous = 0
    }
    function resume(report?: (frame: ReturnType<Session['sample']>, interval: number) => void) {
        if (animation) return
        function run(t: number) {
            const interval = t - previous
            const live = previous && !document.hidden
            previous = t
            animation = requestAnimationFrame(run)
            if (live) {
                const ms = Math.min(250, Math.round(interval))
                if (report) report(game.sample({ ms }), interval)
                else game.frame(ms)
            }
        }
        animation = requestAnimationFrame(run)
    }
    // Present only at the outer command boundary. A predicate can itself
    // issue orders, and the session replays a save without showing its tape.
    let depth = 0
    function show() {
        if (!deferred && !animation && !depth) game.frame(0)
    }
    function command<T>(run: () => T) {
        let result: T
        depth++
        try {
            result = run()
        } finally {
            depth--
        }
        show()
        return result
    }
    document.addEventListener('visibilitychange', () => { previous = 0 })
    async function start(snapshot: Replay, saved?: Snapshot) {
        const { query } = plan(snapshot.visit)
        const { width, height } = size(snapshot.size, {})
        pause()
        const next = document.createElement('iframe') as Frame
        next.setAttribute('data-brasswake', '')
        next.title = 'Bellwick'
        next.style.cssText = 'position:absolute;inset:0;border:none'
        next.width = String(width)
        next.height = String(height)
        next.snapshot = structuredClone(snapshot)
        next.src = '?' + query
        try {
            const running = await new Promise<Session>((resolve, reject) => {
                next.ready = resolve
                next.failed = reject
                document.body.append(next)
            })
            if (saved) {
                const restored = running.save()
                if (restored.time !== saved.time || restored.order !== saved.order || restored.fraction !== saved.fraction ||
                    JSON.stringify(restored.progress) !== JSON.stringify(saved.progress) ||
                    JSON.stringify(restored.fight) !== JSON.stringify(saved.fight) ||
                    JSON.stringify(restored.state) !== JSON.stringify(saved.state)) {
                    throw new Error('This visit no longer replays to its checkpoint')
                }
            } else if (snapshot.visit.stage) {
                running.press(snapshot.visit.stage === 1 ? 'Fight' : 'Resume')
            }
            game = running
        } catch (error) {
            next.remove()
            throw error
        }
        frame?.remove()
        frame = next
        show()
    }
    async function load(snapshot: Snapshot) {
        if (snapshot?.version !== 1 || !Array.isArray(snapshot.tape)) throw new Error('Unknown desk save')
        const { version, visit, size, tape } = snapshot
        await start({ version, visit, size, tape }, snapshot)
    }
    async function visit(spec: Visit = {}) {
        const dimensions = { width: frame?.clientWidth ?? innerWidth, height: frame?.clientHeight ?? innerHeight, dpr: 1 }
        await start({ version: 1, visit: spec, size: dimensions, tape: [] })
    }
    const desk = {
        pause, resume, visit, load,
        sample(duration: Parameters<Session['sample']>[0]) { pause(); return game.sample(duration) },
        step(...args: Parameters<Session['step']>) { pause(); command(() => game.step(...args)) },
        until(...args: Parameters<Session['until']>) { pause(); return command(() => game.until(...args)) },
        press(name: string) { command(() => game.press(name)) },
        walk(name: string) { command(() => game.walk(name)) },
        save() { return game.save() },
        inspect() { return { ...game.inspect(), paused: !animation, schema: structuredClone(schema) } },
        look() { return game.look() },
        async shot(options: Partial<Size> = {}) {
            pause()
            return game.shot(options)
        },
    }
    document.body.replaceChildren()
    await visit({
        flight: !query.has('skip') && !query.has('boss') && !query.has('region'),
        ...(query.has('boss') && { creature: query.get('boss')! }),
        ...(query.has('region') && { place: query.get('region')! }),
        ...(query.has('people') && { people: Number(query.get('people')) }),
        ...(query.has('night') && { hour: 0 }),
    })
    Object.assign(window, { brasswake: desk })
}

const frame = window.frameElement as Frame | null
if (frame?.hasAttribute('data-brasswake') && frame.snapshot) {
    try {
        const page = await import('../main.ts')
        await Promise.all(['Bellwick Cut', 'Bellwick Book'].map(font => document.fonts.load('20px "' + font + '"')))
        frame.ready(session(page, frame.snapshot))
    } catch (error) {
        frame.failed(error)
    }
} else if (new URLSearchParams(location.search).has('desk')) await open()
