(() => {
    "use strict";

    const style = document.createElement("style");
    style.textContent = '.lkc-browser-tab:has(.lkc-browser-close)::after{display:none!important}.lkc-browser-close{position:absolute;top:50%;right:9px;display:block;transform:translateY(-50%);color:#5f6368;font-size:14px;line-height:1;cursor:pointer}.lkc-browser-close:focus-visible{outline:1px solid #5f6368;outline-offset:2px}';
    document.head.append(style);
    const running = new WeakSet();
    const maximizedCards = new WeakMap();

    function maximize(card) {
        if (running.has(card)) return;
        const originalRect = card.getBoundingClientRect();
        const destination = card.querySelector('a[data-pz-full-card-link="1"]')
            || card.querySelector('.lkc-title a.lkc-link[href], a.lkc-link[href]');
        const copy = card.cloneNode(true);
        let expansion;
        let navigationFrame;
        const visibility = card.style.getPropertyValue('visibility');
        const priority = card.style.getPropertyPriority('visibility');
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        copy.style.cssText += ';position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;box-sizing:border-box!important;z-index:2147483646!important;overflow:auto!important;';
        const body = copy.querySelector('.lkc-card');
        for (let node = body?.parentElement; node && node !== copy; node = node.parentElement) {
            node.style.cssText += ';display:block!important;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;padding:0!important;box-sizing:border-box!important;';
        }
        if (body) body.style.cssText += ';display:flex!important;flex-direction:column!important;width:100%!important;height:100%!important;margin:0!important;box-sizing:border-box!important;';
        copy.querySelectorAll('.lkc-content').forEach(node => {
            node.style.cssText += ';flex:1 1 auto!important;height:auto!important;min-height:0!important;';
        });
        const button = copy.querySelector('.lkc-win10-maximize');
        button?.setAttribute('aria-pressed', 'true');
        const previousFocus = document.activeElement;
        const restore = () => {
            window.cancelAnimationFrame(navigationFrame);
            expansion?.cancel();
            copy.remove();
            if (visibility) card.style.setProperty('visibility', visibility, priority);
            else card.style.removeProperty('visibility');
            document.removeEventListener('keydown', onEscape, true);
            maximizedCards.delete(copy);
            running.delete(card);
            previousFocus?.focus({ preventScroll: true });
        };
        const onEscape = event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopImmediatePropagation();
            restore();
        };
        maximizedCards.set(copy, { original: card, restore });
        running.add(card);
        document.body.append(copy);
        card.style.setProperty('visibility', 'hidden', 'important');
        const fullRect = copy.getBoundingClientRect();
        if (fullRect.width && fullRect.height) {
            const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
            expansion = copy.animate([
                {
                    transformOrigin: '0 0',
                    transform: `translate(${originalRect.left - fullRect.left}px, ${originalRect.top - fullRect.top}px) scale(${originalRect.width / fullRect.width}, ${originalRect.height / fullRect.height})`
                },
                { transformOrigin: '0 0', transform: 'translate(0, 0) scale(1, 1)' }
            ], { duration, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
        }
        document.addEventListener('keydown', onEscape, true);
        button?.focus({ preventScroll: true });
        if (destination) {
            const openWhenExpanded = () => {
                if (!maximizedCards.has(copy)) return;
                const progress = expansion?.effect.getComputedTiming().progress;
                if (expansion && expansion.playState !== 'finished' && (progress === null || progress < 0.9)) {
                    navigationFrame = window.requestAnimationFrame(openWhenExpanded);
                    return;
                }
                destination.click();
                if (destination.target.toLowerCase() === '_blank') restore();
            };
            navigationFrame = window.requestAnimationFrame(openWhenExpanded);
        }
    }

    async function genieAndReopen(card, instantClose = false) {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const source = card.cloneNode(true);
        source.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        source.removeAttribute('id');
        source.style.cssText += `;position:absolute!important;left:0!important;top:0!important;margin:0!important;width:${rect.width}px!important;max-width:none!important;box-sizing:border-box!important;pointer-events:none!important;`;
        const layer = document.createElement('div');
        layer.setAttribute('aria-hidden', 'true');
        layer.inert = true;
        layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:10;visibility:visible;';
        const position = card.style.getPropertyValue('position');
        const priority = card.style.getPropertyPriority('position');
        const children = [...card.children].map(node => [node, node.style.getPropertyValue('visibility'), node.style.getPropertyPriority('visibility')]);
        const animations = [];
        try {
            card.style.setProperty('position', 'relative', 'important');
            // Narrow each horizontal slice independently to bend the whole window.
            const count = 28;
            const sliceHeight = rect.height / count;
            for (let index = 0; index < count; index++) {
                const y = index * sliceHeight;
                const progress = index / (count - 1);
                const slice = document.createElement('div');
                slice.style.cssText = `position:absolute;left:0;top:${y}px;width:${rect.width}px;height:${sliceHeight + 0.5}px;overflow:hidden;transform-origin:0 0;`;
                const copy = source.cloneNode(true);
                copy.style.setProperty('top', `${-y}px`, 'important');
                slice.append(copy);
                layer.append(slice);
                const neck = 1 - 0.92 * progress * progress;
                const targetX = rect.width * 0.82;
                const targetY = rect.height + 24;
                animations.push(slice.animate([
                    { transform: 'translate(0, 0) scale(1, 1)', opacity: 1, offset: 0 },
                    { transform: `translate(${targetX * (1 - neck)}px, ${progress * 18}px) scale(${neck}, 1)`, opacity: 1, offset: 0.45 },
                    { transform: `translate(${targetX * 0.97}px, ${(targetY - y) * 0.8}px) scale(0.03, 0.3)`, opacity: 0.85, offset: 0.85 },
                    { transform: `translate(${targetX}px, ${targetY - y}px) scale(0.005, 0.02)`, opacity: 0, offset: 1 }
                ], { duration: 650, delay: (1 - progress) * 100, easing: 'ease-in-out', fill: 'both' }));
            }
            if (instantClose) animations.forEach(animation => animation.finish());
            children.forEach(([node]) => node.style.setProperty('visibility', 'hidden', 'important'));
            card.append(layer);
            await Promise.all(animations.map(animation => animation.finished));
            await new Promise(resolve => window.setTimeout(resolve, 3000));
            animations.forEach(animation => animation.reverse());
            await Promise.all(animations.map(animation => animation.finished));
        } finally {
            animations.forEach(animation => animation.cancel());
            layer.remove();
            children.forEach(([node, value, importance]) => {
                if (value) node.style.setProperty('visibility', value, importance);
                else node.style.removeProperty('visibility');
            });
            if (position) card.style.setProperty('position', position, priority);
            else card.style.removeProperty('position');
        }
    }

    async function closeAndReopen(card, minimize = false, instant = false, windowsMinimize = false, windowsClose = false) {
        if (running.has(card)) return;
        running.add(card);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const duration = reduced || instant ? 0 : (windowsMinimize ? 320 : 220);
        let closing;
        let opening;
        const windowsCard = windowsMinimize || windowsClose;
        const windowFace = windowsCard ? card.querySelector('.lkc-external-wrap, .lkc-internal-wrap') || card : card;
        try {
            if ((minimize || instant) && !reduced) {
                await genieAndReopen(card, instant);
                return;
            }
            const rect = card.getBoundingClientRect();
            if (windowsCard) card.classList.add('pz-lkc-window-away');
            const origin = windowsMinimize ? 'center bottom' : 'center center';
            const openFrame = { opacity: 1, transform: 'translateY(0) scale(1)', transformOrigin: origin };
            const closedFrame = {
                opacity: 0,
                transform: windowsMinimize
                    ? `translateY(${Math.max(40, window.innerHeight - rect.bottom - 12)}px) scale(0.12, 0.04)`
                    : (windowsClose ? 'scale(0.7)' : 'scale(0.05) translateY(30px)'),
                transformOrigin: origin
            };
            closing = windowFace.animate([openFrame, closedFrame], { duration, easing: "ease-in", fill: "forwards" });
            await closing.finished;
            await new Promise(resolve => window.setTimeout(resolve, 3000));
            opening = windowFace.animate([closedFrame, openFrame], { duration, easing: "ease-out", fill: "forwards" });
            closing.cancel();
            await opening.finished;
        } finally {
            closing?.cancel();
            opening?.cancel();
            if (windowsCard) card.classList.remove('pz-lkc-window-away');
            running.delete(card);
        }
    }

    function activate(event) {
        const close = event.target.closest?.(".lkc-browser-close, .lkc-mac-close, .lkc-mac-minimize, .lkc-win10-minimize, .lkc-win10-close, .lkc-win10-maximize");
        if (!close) return;
        if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
        let card = close.closest(".linkcard");
        if (!card) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) {
            const maximized = maximizedCards.get(card);
            if (maximized) {
                maximized.restore();
                if (close.classList.contains('lkc-win10-maximize')) return;
                card = maximized.original;
            }
            if (close.classList.contains('lkc-win10-maximize')) {
                maximize(card);
                return;
            }
            closeAndReopen(card, close.classList.contains('lkc-mac-minimize'), close.classList.contains('lkc-mac-close'), close.classList.contains('lkc-win10-minimize'), close.classList.contains('lkc-win10-close')).catch(() => {});
        }
    }
    document.addEventListener("click", activate, true);
    document.addEventListener("keydown", activate, true);
})();
