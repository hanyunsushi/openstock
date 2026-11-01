export const PORTFOLIO_PAGES = [
    {id:'assets',label:'Asset data',path:'/portfolio'},
    {id:'stocks',label:'Stock market',path:'/portfolio/stocks'},
    {id:'settings',label:'Personal settings',path:'/portfolio/settings'},
] as const;
export type PortfolioPage = typeof PORTFOLIO_PAGES[number]['id'];
export function portfolioPage(path:string):PortfolioPage|null {
    return PORTFOLIO_PAGES.find(page=>page.path===path.split(/[?#]/)[0].replace(/\/$/,''))?.id??null;
}
