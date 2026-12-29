// Keep the clock and order row live. A second tap on the same spot can only
// cancel, and a held Enter must never reach a newly focused confirmation.
export function departure(host: HTMLElement, active: () => object | undefined) {
    const strip = document.createElement('aside')
    strip.className = 'departure'
    strip.hidden = true
    strip.setAttribute('role', 'group')
    strip.setAttribute('aria-label', 'Leave the fight?')
    const stay = document.createElement('button')
    const leave = document.createElement('button')
    stay.textContent = 'Stay'
    strip.append('Clock runs', stay, leave)
    host.prepend(strip)
    let pending: { fight: object, trigger: HTMLButtonElement, run: () => void } | undefined

    function cancel() {
        if (!pending) return
        const { trigger } = pending
        pending = undefined
        trigger.setAttribute('aria-expanded', 'false')
        const restore = strip.contains(document.activeElement)
        strip.hidden = true
        if (restore) trigger.focus({ preventScroll: true })
    }
    strip.onkeydown = e => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
    }
    stay.onclick = cancel
    leave.onclick = () => {
        const request = pending
        cancel()
        if (request && request.fight === active() && !document.hidden) request.run()
    }
    return {
        cancel,
        check() {
            if (pending && pending.fight !== active()) cancel()
        },
        ask(trigger: HTMLButtonElement, run: () => void, onward = false) {
            const fight = active()
            if (!fight || pending) return cancel()
            pending = { fight, trigger, run }
            leave.textContent = onward ? 'Walk on now' : 'Leave now'
            trigger.setAttribute('aria-expanded', 'true')
            strip.hidden = false
            stay.focus({ preventScroll: true })
        },
    }
}
