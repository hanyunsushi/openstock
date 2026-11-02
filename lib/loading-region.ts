type Rect = {left:number;top:number;right:number;bottom:number};

/** 加载反馈：使用稳定滚动视口，页面异步内容高度不参与中心计算。 */
export function loadingCenter(region:Rect, viewport:Rect, content:Pick<Rect,'left'|'right'>) {
    const left=Math.max(region.left,viewport.left,content.left);
    const right=Math.min(region.right,viewport.right,content.right);
    const top=Math.max(region.top,viewport.top);
    const bottom=Math.min(region.bottom,viewport.bottom);
    return right>left&&bottom>top ? {x:(left+right)/2,y:(top+bottom)/2} : null;
}

export function loadingScrollport(element:HTMLElement):HTMLElement|null {
    for(let parent=element.parentElement;parent;parent=parent.parentElement) {
        if(parent===document.body||parent===document.documentElement)break;
        if(/auto|scroll/.test(getComputedStyle(parent).overflowY)&&parent.clientHeight>0)return parent;
    }
    return null;
}
