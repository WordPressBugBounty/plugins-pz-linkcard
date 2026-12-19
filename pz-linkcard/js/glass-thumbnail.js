(() => {
    'use strict';
    const originals = new Map();
    const restore = node => {
        const saved = originals.get(node);
        if (!saved) return;
        saved.forEach(([property, value, priority]) => {
            if (value) node.style.setProperty(property, value, priority);
            else node.style.removeProperty(property);
        });
        originals.delete(node);
        sizes.unobserve(node);
    };
    const update = node => {
        const inset = parseFloat(getComputedStyle(node).getPropertyValue('--pz-lkc-glass-thumbnail-inset')) || 0;
        if (!inset) { restore(node); return; }
        const width = node.offsetWidth, height = node.offsetHeight;
        if (!width || !height) return;
        if (!originals.has(node)) {
            originals.set(node, ['scale', 'transform-origin'].map(property => [property, node.style.getPropertyValue(property), node.style.getPropertyPriority(property)]));
            sizes.observe(node);
        }
        // Keep the original layout box and margins; shrink the visible frame from its top left.
        node.style.setProperty('transform-origin', '0 0', 'important');
        node.style.setProperty('scale', `${Math.max(1, width - inset) / width} ${Math.max(1, height - inset) / height}`, 'important');
    };
    const sizes = new ResizeObserver(entries => entries.forEach(entry => update(entry.target)));
    let frame;
    const scan = () => {
        frame = null;
        originals.forEach((_, node) => { if (!node.isConnected) restore(node); });
        document.querySelectorAll('.linkcard .lkc-thumbnail').forEach(update);
    };
    const schedule = () => { if (frame == null) frame = requestAnimationFrame(scan); };
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('input', schedule, true);
    document.addEventListener('change', schedule, true);
    window.addEventListener('resize', schedule);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule, { once: true });
    else schedule();
})();
