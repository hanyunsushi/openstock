'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {AnimatePresence,motion} from 'framer-motion';
import {ChevronDown,WalletCards,Gauge,LineChart,Settings2} from '@/components/icons';
import {PORTFOLIO_PAGES,portfolioPage} from '@/lib/portfolio-navigation';
import {useLocale} from '@/components/LocaleProvider';
import {useReducedMotion} from '@/components/motion/useReducedMotion';
import {SidebarLabel,SidebarList,sidebarSpring} from './SidebarMotion';

const pageIcons={assets:Gauge,stocks:LineChart,settings:Settings2};

// 侧边栏 / 卡片SVG：子页复用SF Regular真实默认/Fill配对，hover只变色。
// 侧边栏 / 菜单归类级别：资产路由子菜单沿用自选股的行高、层级线和开合动效。
export default function PortfolioBranch({collapsed,onExpand}:{collapsed:boolean;onExpand:()=>void}){
    const path=usePathname(),active=portfolioPage(path)!==null,{t}=useLocale(),reduce=useReducedMotion();
    const [open,setOpen]=useState(active&&!collapsed),childrenRef=useRef<HTMLDivElement>(null);
    useEffect(()=>{if(childrenRef.current)childrenRef.current.inert=!open||collapsed;},[open,collapsed]);
    useEffect(()=>{if(collapsed)setOpen(false);},[collapsed]);
    useEffect(()=>{if(active&&!collapsed)setOpen(true);},[path,active,collapsed]);
    return <div className="sidebar-watchlist-branch">
        <SidebarList><Link data-testid="sidebar-portfolio" href="/portfolio" title={t('My assets')} aria-expanded={!collapsed&&open} aria-controls="sidebar-portfolio-children" className={`side-item watchlist-parent ${active?'is-active':''}`} onClick={event=>{if(collapsed){event.preventDefault();onExpand();setOpen(true);}else if(active){event.preventDefault();setOpen(value=>!value);}else setOpen(true);}}><WalletCards selected={active}/><SidebarLabel>{t('My assets')}</SidebarLabel></Link></SidebarList>
        {!collapsed&&<button data-testid="sidebar-portfolio-toggle" type="button" className="watchlist-disclosure" aria-label={t(open?'Collapse assets':'Expand assets')} aria-expanded={open} aria-controls="sidebar-portfolio-children" onClick={()=>setOpen(value=>!value)}><motion.span animate={{rotate:open?0:-90}} transition={reduce?{duration:0}:sidebarSpring}><ChevronDown/></motion.span></button>}
        <AnimatePresence initial={false}>{open&&!collapsed&&<motion.div id="sidebar-portfolio-children" ref={childrenRef} className="sidebar-watchlist-clip" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={reduce?{duration:0}:sidebarSpring}>
            <div className="sidebar-watchlist"><SidebarList>{PORTFOLIO_PAGES.map(page=>{const Icon=pageIcons[page.id];return <Link data-testid={`sidebar-portfolio-${page.id}`} href={page.path} key={page.id} aria-current={path===page.path?'page':undefined} className={`side-item ${path===page.path?'is-active':''}`}><Icon selected={path===page.path}/><span className="sidebar-stock-name min-w-0 flex-1 truncate">{t(page.label)}</span></Link>})}</SidebarList></div>
        </motion.div>}</AnimatePresence>
    </div>;
}
