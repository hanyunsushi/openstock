import {assetIdentity} from '@/lib/asset-identity';
import glyphs from '@/components/icons/sf-glyphs.json';
import type {NavigationItem} from '@/lib/navigation';
import {isLogoPng,type ResolvedAssetLogo} from '@/lib/asset-logo';
const icons={dashboard:'GridCircle',watchlist:'Bookmark',portfolio:'WalletBifold','portfolio-assets':'GaugeWithNeedle','portfolio-stocks':'ChartLineUptrendXyaxisCircle','portfolio-settings':'Gearshape','admin-system-settings':'Gearshape'} as const;
const svg=Object.fromEntries(Object.entries(icons).map(([key,name])=>{
    const glyph=glyphs[name];
    return [key,`<svg viewBox="${glyph.viewBox}" fill="currentColor">${glyph.paths.map(path=>`<path d="${path.d}" fill="currentColor"/>`).join('')}</svg>`];
}));
// 侧边栏：发布与独立站相同的原导航层级及SF图形，宿主管理布局与动效。
export function presentNavigation(items:NavigationItem[],translate:(label:string)=>string):NavigationItem[]{
    return items.map(item=>{
        const stock=item.key.startsWith('stock-')?assetIdentity(item.key.slice(6),item.label):null;
        return {...item,label:stock?.name??translate(item.label),...(svg[item.key]?{iconSvg:svg[item.key]}:{}),...(stock?.logo?{iconImage:stock.logo}:{}),...(item.children?{children:presentNavigation(item.children,translate)}:{})};
    });
}

export async function hydrateNavigationLogos(items:NavigationItem[],resolve:(symbol:string)=>Promise<ResolvedAssetLogo|null>):Promise<NavigationItem[]>{
    return Promise.all(items.map(async item=>{
        const logo=item.key.startsWith('stock-')&&!item.iconImage?await resolve(item.key.slice(6)):null;
        return {...item,...(logo&&isLogoPng(logo.src)?{iconImage:logo.src}:{}),...(item.children?{children:await hydrateNavigationLogos(item.children,resolve)}:{})};
    }));
}
