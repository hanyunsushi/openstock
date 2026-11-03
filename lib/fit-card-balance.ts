/** 数字展示：按当前绘制文字的真实宽度适配，覆盖数字动画与字体/容器变化。 */
export function fitCardBalance(box: HTMLElement, amount: HTMLElement) {
    let alive = true;
    const fit = () => {
        if (!alive) return;
        const width = amount.scrollWidth;
        const scale = width > 0 ? Math.min(1, Math.max(0, box.clientWidth - 1) / width) : 1;
        amount.style.setProperty('--golden-balance-scale', String(scale));
    };
    const resize = new ResizeObserver(fit);
    resize.observe(box);
    resize.observe(amount);
    const mutations = new MutationObserver(fit);
    mutations.observe(amount, {childList: true, characterData: true, subtree: true});
    document.fonts?.addEventListener('loadingdone', fit);
    void document.fonts?.ready.then(fit);
    fit();
    return () => {
        alive = false;
        resize.disconnect();
        mutations.disconnect();
        document.fonts?.removeEventListener('loadingdone', fit);
    };
}
