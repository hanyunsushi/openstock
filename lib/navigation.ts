export type NavigationItem={key:string;label:string;path?:string;public?:boolean;sidebar?:boolean;expanded?:boolean;iconSvg?:string;iconImage?:string;children?:NavigationItem[]};
export function workspaceNavigation(watchlist:{symbol:string;company:string}[]=[]):NavigationItem[]{
    return [
        {key:'dashboard',label:'Overview',path:'/dashboard',public:true},
        {key:'watchlist',label:'Watchlist',path:'/watchlist',expanded:true,children:watchlist.map(item=>({key:`stock-${item.symbol}`,label:item.company||item.symbol,path:`/stocks/${encodeURIComponent(item.symbol)}`}))},
        {key:'portfolio',label:'My assets',path:'/portfolio'},
        ...['help','api-docs','about','terms'].map((path,index)=>({key:path,label:['Help','API docs','About','Terms'][index],path:`/${path}`,public:true,sidebar:false})),
    ];
}
