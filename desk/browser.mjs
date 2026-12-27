import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, preview } from 'vite'

function chrome(profile) {
    const bin = process.env.CHROME || ['/usr/bin/chromium', '/usr/bin/google-chrome',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync) || 'chromium'
    // The Cloud shell is itself a single-uid user namespace. Chromium's
    // setuid helper is unmapped here. Only open this local Vite page.
    const isolated = process.platform === 'linux' && /^\s*\d+\s+0\s+1\s*$/.test(readFileSync('/proc/self/uid_map', 'utf8'))
    const child = spawn(bin, ['--headless', '--disable-background-networking', '--disable-dev-shm-usage',
        '--no-first-run', '--enable-unsafe-swiftshader', '--remote-debugging-pipe', '--user-data-dir=' + profile,
        ...(isolated ? ['--no-sandbox'] : []), 'about:blank'], {
        env: { ...process.env, XDG_CONFIG_HOME: profile },
        stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
    })
    let last = ''
    child.stderr.on('data', b => { last = (last + b).slice(-1500) })
    const waiting = new Map()
    let id = 0
    const buffer = []
    const errors = []
    function stop(error) {
        for (const request of waiting.values()) request.reject(error)
        waiting.clear()
    }
    child.on('error', stop)
    child.on('close', code => stop(new Error('Chrome exited ' + code + '\n' + last)))
    child.stdio[4].setEncoding('utf8').on('data', data => {
        buffer.push(data)
        if (!data.includes('\0')) return
        const messages = buffer.join('').split('\0')
        buffer.length = 0
        buffer.push(messages.pop())
        for (const message of messages) {
            const { id, result, error, method, params } = JSON.parse(message)
            if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description)
            if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(a => a.value).join(' '))
            const item = waiting.get(id)
            if (item) {
                waiting.delete(id)
                if (error) item.reject(new Error(error.message))
                else item.resolve(result)
            }
        }
    })
    function send(method, params = {}, sessionId) {
        return new Promise((resolve, reject) => {
            waiting.set(++id, { resolve, reject })
            child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0')
        })
    }
    return { child, errors, send }
}

export async function browser(run, production = false) {
    const options = { host: '127.0.0.1', port: 0 }
    const server = production ? await preview({ preview: options }) :
        await (await createServer({ server: { ...options, hmr: false, watch: null }, logLevel: 'error' })).listen()
    const origin = 'http://127.0.0.1:' + server.httpServer.address().port
    const profile = mkdtempSync(join(tmpdir(), 'bellwick-'))
    const { send, errors, child } = chrome(profile)
    const closed = new Promise(resolve => child.once('close', resolve))
    try {
        const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
        const cdp = (method, params) => send(method, params, sessionId)
        await cdp('Runtime.enable')
        async function evaluate(expression) {
            const { result, exceptionDetails } = await cdp('Runtime.evaluate', {
                expression, awaitPromise: true, returnByValue: true, timeout: 120000,
            })
            if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
            if (errors.length) throw new Error(errors.join('\n'))
            return result.value
        }
        async function viewport(width, height, deviceScaleFactor = 1) {
            await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
            await cdp('Emulation.setTouchEmulationEnabled', { enabled: width < 600 })
        }
        async function navigate(path) {
            await cdp('Page.navigate', { url: origin + path })
            const until = Date.now() + 45000
            while (Date.now() < until) {
                if (await evaluate(path.includes('desk') ? '!!window.brasswake' :
                    'document.readyState === "complete" && !!document.querySelector("#town")')) return
                await new Promise(resolve => setTimeout(resolve, 50))
            }
            throw new Error('Timed out opening Bellwick')
        }
        await viewport(1440, 900)
        await navigate('/?desk&skip&defer')
        const call = (method, ...args) => evaluate(`window.brasswake[${JSON.stringify(method)}](...${JSON.stringify(args)})`)
        return await run({ call, cdp, navigate, viewport, evaluate })
    } finally {
        if (child.exitCode === null && child.pid) {
            child.kill()
            await closed
        }
        await server.close()
        rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
    }
}
