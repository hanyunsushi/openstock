'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {AnimatePresence,motion} from 'framer-motion';
import {usePathname} from 'next/navigation';
import {Star,ChevronDown} from '@/components/icons';
import {SidebarLabel,SidebarList,sidebarSpring} from './SidebarMotion';
import CompanyLogo from '@/components/CompanyLogo';
import {assetIdentity} from '@/lib/asset-identity';
import {useLocale} from '@/components/LocaleProvider';
import {useReducedMotion} from '@/components/motion/useReducedMotion';
const MotionLink=motion.create(Link);
export default function WatchlistBranch({watchlist,collapsed,onExpand}:{watchlist:{symbol:string;company:string;logo?:string}[];collapsed:boolean;onExpand:()=>void}){
    const {t}=useLocale();const path=usePathname();const reduce=useReducedMotion();const [open,setOpen]=useState(!collapsed);const childrenRef=useRef<HTMLDivElement>(null);
    useEffect(()=>{if(childrenRef.current)childrenRef.current.inert=!open||collapsed;},[open,collapsed]);
    useEffect(()=>{if(collapsed)setOpen(false);},[collapsed]);
    const active=path==='/watchlist';const childActive=path.startsWith('/stocks/')&&watchlist.some(item=>decodeURIComponent(path.slice(8))===item.symbol);
    return <div className="sidebar-watchlist-branch">
        {/* 侧边栏 / 组件绘制动画：进入自选页时展开，当前页再次点击整行切换子菜单；箭头始终独立折叠。 */}
        <SidebarList><Link data-testid="sidebar-watchlist" href="/watchlist" title={t('Watchlist')} aria-current={active?'page':undefined} aria-expanded={!collapsed&&open} aria-controls="sidebar-watchlist-children" className={`side-item watchlist-parent ${active||childActive?'is-active':''}`} onClick={event=>{if(collapsed){event.preventDefault();onExpand();setOpen(true);}else if(active){event.preventDefault();setOpen(value=>!value);}else{setOpen(true);}}}><Star selected={active||childActive}/><SidebarLabel className="flex flex-1 items-center">{t('Watchlist')}<span className="sidebar-count num text-xs text-faint">{watchlist.length}</span></SidebarLabel></Link></SidebarList>
        {!collapsed&&<button type="button" className="watchlist-disclosure" data-testid="sidebar-watchlist-toggle" aria-label={t(open?'Collapse watchlist':'Expand watchlist')} aria-expanded={open} aria-controls="sidebar-watchlist-children" onClick={()=>setOpen(value=>!value)}><motion.span animate={{rotate:open?0:-90}} transition={reduce?{duration:0}:sidebarSpring}><ChevronDown/></motion.span></button>}
        <AnimatePresence initial={false}>{open&&!collapsed&&<motion.div ref={childrenRef} id="sidebar-watchlist-children" className="sidebar-watchlist-clip" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={reduce?{duration:0}:sidebarSpring}>
            <motion.div className="sidebar-watchlist" initial="hidden" animate="visible" exit="hidden" variants={{visible:{transition:{staggerChildren:reduce?0:.045}},hidden:{transition:{staggerChildren:reduce?0:.025,staggerDirection:-1}}}}>
                {/* 侧边栏 / 股票子菜单：普通菜单行只显示圆形Logo和单行公司名，长名称省略。 */}
                {watchlist.length?<SidebarList>{watchlist.map(({symbol,company,logo})=>{
                    const stock=assetIdentity(symbol,company);
                    return <MotionLink key={symbol} variants={{hidden:{opacity:0,y:reduce?0:-6,filter:reduce?'none':'blur(3px)'},visible:{opacity:1,y:0,filter:'blur(0px)'}}} data-testid={`sidebar-stock-${symbol}`} href={`/stocks/${encodeURIComponent(symbol)}`} title={stock.name} aria-current={decodeURIComponent(path)===`/stocks/${symbol}`?'page':undefined} className={`side-item ${decodeURIComponent(path)===`/stocks/${symbol}`?'is-active':''}`}><CompanyLogo symbol={symbol} name={stock.name} logo={logo}/><span className="sidebar-stock-name min-w-0 flex-1 truncate">{stock.name}</span></MotionLink>;
                })}</SidebarList>:<p className="px-3 py-2 text-xs text-faint">{t('Star a stock to pin it here.')}</p>}
            </motion.div>
        </motion.div>}</AnimatePresence>
    </div>;
}
