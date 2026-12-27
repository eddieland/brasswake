import type { Page } from './player.ts'

export interface Size { width: number, height: number, dpr: number }

export function size(current: Size, options: Partial<Size>) {
    const { width, height, dpr } = { ...current, ...options }
    if (![width, height].every(n => Number.isSafeInteger(n) && n > 0) || !Number.isFinite(dpr) || dpr <= 0 ||
        Math.round(width * dpr) < 1 || Math.round(height * dpr) < 1) throw new Error('Invalid picture size')
    return { width, height, dpr }
}

const fonts = new Map<string, string>()
async function embedded(url: string) {
    if (fonts.has(url)) return fonts.get(url)!
    const response = await fetch(url)
    if (!response.ok) throw new Error('Could not read ' + url)
    const file = await response.blob()
    const reader = new FileReader()
    return new Promise<string>((resolve, reject) => {
        reader.onload = () => {
            fonts.set(url, String(reader.result))
            resolve(String(reader.result))
        }
        reader.onerror = reject
        reader.readAsDataURL(file)
    })
}

// SVG image documents cannot load external styles or fonts. Take the
// matching media rules from the game frame (including pointer type).
async function styles() {
    const rules: string[] = []
    function collect(list: CSSRuleList) {
        for (const rule of list) {
            if (rule instanceof CSSMediaRule) {
                if (matchMedia(rule.conditionText).matches) collect(rule.cssRules)
            } else if (rule instanceof CSSImportRule && rule.styleSheet) collect(rule.styleSheet.cssRules)
            else rules.push(rule.cssText)
        }
    }
    for (const sheet of document.styleSheets) collect(sheet.cssRules)
    let css = rules.join('\n')
    for (const [, url] of css.matchAll(/url\("([^"]+\.woff[^"]*)"\)/g)) {
        if (url && !url.startsWith('data:')) css = css.replaceAll(url, await embedded(url))
    }
    return css
}

function overlay(css: string, width: number, height: number) {
    const body = document.body.cloneNode(true) as HTMLBodyElement
    // CSSOM drops var()-based font shorthands when one longhand
    // (e.g. numeric variants) has been overridden.
    const font = getComputedStyle(document.body)
    body.style.fontFamily = font.fontFamily
    body.style.fontSize = font.fontSize
    body.style.lineHeight = String(parseFloat(font.lineHeight) / parseFloat(font.fontSize))
    for (const a of document.getAnimations()) {
        if (!(a.effect instanceof KeyframeEffect) || !(a.effect.target instanceof HTMLElement)) continue
        const node = a.effect.target
        const index = Array.from(document.body.querySelectorAll('*')).indexOf(node)
        const copy = body.querySelectorAll('*')[index]
        if (copy instanceof HTMLElement) {
            const s = getComputedStyle(node)
            copy.style.transform = s.transform
            copy.style.translate = s.translate
        }
    }
    // A clone has no browser top layer. Restore only the tips that were open.
    for (const tip of document.querySelectorAll<HTMLElement>(':popover-open')) {
        const copy = body.querySelector<HTMLElement>('#' + CSS.escape(tip.id))
        if (!copy) continue
        copy.removeAttribute('popover')
        copy.style.zIndex = '1000'
        body.append(copy)
    }
    const originals = document.body.querySelectorAll('canvas')
    body.querySelectorAll('canvas').forEach((c, i) => {
        if (c.id === 'land' || c.id === 'ink') c.remove()
        else c.style.background = `url("${originals[i]!.toDataURL()}") center / 100% 100%`
    })
    body.querySelectorAll('script').forEach(s => s.remove())
    const style = document.createElement('style')
    style.textContent = css + '\nbody.roll { background: transparent } * { animation: none !important; transition: none !important }'
    body.prepend(style)
    const xml = new XMLSerializer().serializeToString(body)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`
}

export async function photograph(page: Page, dimensions: Size, draw: () => void) {
    const { width, height, dpr } = dimensions
    const { canvas, ink } = page
    const css = await styles()
    await document.fonts.ready
    const gl = canvas.getContext('webgl2')!
    const w = Math.round(width * dpr), h = Math.round(height * dpr)
    if (Math.max(w, h) > gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) throw new Error('Picture exceeds WebGL size limit')
    canvas.width = w
    canvas.height = h
    draw()
    gl.finish()
    if (gl.isContextLost() || gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) {
        throw new Error('WebGL could not finish this picture')
    }
    // Read the back buffer in this task, before the browser may clear it.
    const picture = document.createElement('canvas')
    picture.width = w
    picture.height = h
    const c = picture.getContext('2d')!
    c.drawImage(canvas, 0, 0)
    c.scale(w / width, h / height)
    c.drawImage(ink, 0, 0)
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(overlay(css, width, height))
    await image.decode()
    c.drawImage(image, 0, 0)
    return picture.toDataURL()
}
