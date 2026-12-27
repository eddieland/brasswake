import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { browser } from './browser.mjs'

const output = process.env.DESK_OUT || 'desk-out'
const source = process.argv.slice(2).join(' ') || '["look"]'
const steps = JSON.parse(existsSync(source) ? readFileSync(source, 'utf8') : source)
if (!Array.isArray(steps)) throw new Error('Expected a JSON array of steps')
const files = []
const methods = ['visit', 'step', 'until', 'pause', 'resume', 'look', 'inspect', 'save', 'load', 'press', 'walk', 'shot']
function write(name, data) {
    const path = resolve(output, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, data)
    console.error(path)
}

await browser(async ({ call, viewport }) => {
    for (const step of steps) {
        const [method, ...args] = typeof step === 'string' ? [step] : step
        if (!methods.includes(method)) throw new Error('Unknown desk method ' + method)
        if (method === 'shot') {
            const [name = files.length ? 'shot-' + (files.length + 1) + '.png' : 'shot.png', width, height, dpr] = args
            if (width && height) await viewport(width, height, dpr)
            const url = await call('shot', { width, height, dpr })
            files.push(name)
            write(name, Buffer.from(url.split(',')[1], 'base64'))
        } else if (method === 'load') {
            await call(method, typeof args[0] === 'string' ? JSON.parse(readFileSync(resolve(output, args[0]), 'utf8')) : args[0])
        } else {
            const result = await call(method, ...args)
            if (result === undefined) continue
            const text = typeof result === 'string' ? result : JSON.stringify(result)
            if (['save', 'look', 'inspect'].includes(method) && args.length) write(args[0], text + '\n')
            else console.log(text)
            if (method === 'until' && !result.met) throw new Error('Reached limit for ' + JSON.stringify(args[0]))
        }
    }
})

// Keep the last batch side by side, with links to the full-size PNGs.
if (files.length > 1) {
    const images = files.map((file, i) => {
        const src = file.split('/').map(encodeURIComponent).join('/')
        return `<a href="${src}"><img src="${src}" alt="Frame ${i + 1}"></a>`
    })
    write('index.html', `<!doctype html><meta charset="utf-8"><title>Bellwick · Desk</title>
<style>body{background:#101e35;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px}
img{object-fit:contain;width:100%;height:45vh}</style>
${images.join('\n')}`)
}
