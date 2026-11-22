import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const output = path.resolve('work/microfrontend-acceptance');
await mkdir(output,{recursive:true});
let authenticated=true;
const user={name:'Preview User',email:'preview@example.invalid',createdAt:'2026-01-01',role:'user',country:'US',investmentGoals:'Growth',riskTolerance:'Medium',preferredIndustry:'Technology'};
const profile={connection:null,watchlist:[],alerts:[],encryptionConfigured:true};
const quotes={AAPL:{c:100,d:1,dp:1,currency:'USD',provider:'synthetic-fixture'}};
const html=`<!doctype html><html lang="en"><head><link rel="stylesheet" href="/openstock.css"><style>body{margin:0;background:white;color:black}header#host{height:64px;background:white;display:flex;align-items:center}.card#sentinel{color:rgb(1,2,3);background:rgb(240,240,240)}#slot{min-width:0}</style></head><body><header id="host"><div id="topbar"></div><button id="language">language</button></header><div id="sentinel" class="card">Host remains unchanged</div><div id="slot"></div><script type="module">
import {mount} from '/openstock-microfrontend.js';
window.ready=false;
window.handle=await mount(document.querySelector('#slot'),{initialPath:'/dashboard?market=cn',topbarTarget:document.querySelector('#topbar'),onNavigate:path=>window.currentPath=path,onNavigation:nav=>window.menu=nav,onHeader:header=>window.appHeader=header,onSession:session=>window.appSession=session,onPageLayout:()=>{},onTopbarActions:()=>{}});
window.ready=true;
document.querySelector('#language').onclick=()=>window.handle.dispatchTopbarAction('locale');
window.addEventListener('console-session-action',()=>window.handle.logout());
</script></body></html>`;
const server=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    try {
        if(url.pathname==='/') {res.setHeader('Content-Type','text/html');return res.end(html);}
        if(url.pathname.startsWith('/api/')) {
            res.setHeader('Content-Type','application/json');
            let body={success:true};
            if(url.pathname.endsWith('/bootstrap')) {
                await new Promise(resolve=>setTimeout(resolve,100));
                body={authenticated,isAdmin:false,username:authenticated?user.name:'',user:authenticated?user:undefined,locale:/openstock-locale=zh-CN/.test(req.headers.cookie||'')?'zh-CN':'en',initialStocks:[],navigation:authenticated?[{key:'dashboard',label:'Overview',path:'/dashboard',public:true},{key:'watchlist',label:'Watchlist',path:'/watchlist'},{key:'portfolio',label:'My assets',path:'/portfolio'}]:[{key:'dashboard',label:'Overview',path:'/dashboard',public:true}]};
            } else if(url.pathname.endsWith('/page')) {
                const page=url.searchParams.get('page');
                body=page==='watchlist'?{items:[],rows:[],news:[],alerts:[]}:page==='stock'?{symbol:'AAPL',isInWatchlist:false,quote:quotes.AAPL,profile:{name:'Synthetic company',currency:'USD'},sentiment:null}:profile;
            } else if(url.pathname.endsWith('/portfolio/history'))body={points:[],startedAt:null};
            else if(url.pathname.endsWith('/portfolio'))body={holdings:[],positions:[],totalUsd:0,binanceConnected:false,warnings:[],asOf:'2026-01-01T00:00:00Z',fxDate:null};
            else if(url.pathname.endsWith('/quotes'))body=quotes;
            else if(url.pathname.endsWith('/search'))body=[];
            else if(url.pathname.endsWith('/logout'))authenticated=false;
            return res.end(JSON.stringify(body));
        }
        const file=path.join('dist/microfrontend',path.basename(url.pathname));
        res.setHeader('Content-Type',file.endsWith('.css')?'text/css':'text/javascript');
        res.end(await readFile(file));
    }catch {res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true});
const results=[];
const errors=[];
try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
        window.openstockRevealEvents=[];
        document.addEventListener('openstock-page-ready',event=>{
            window.openstockRevealEvents.push({
                phase:event.target.dataset.pagePhase,
                cover:!!event.target.querySelector(':scope > .page-reveal-cover'),
            });
        });
    });
    await page.route('https://s3.tradingview.com/**',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(origin);
    await page.waitForFunction(()=>window.ready&&window.appHeader?.ready);
    const readyPage=page.locator('.openstock-content > .page-transition[data-page-phase="ready"]');
    assert.equal(await page.locator('#host').evaluate(el=>el.getBoundingClientRect().height),64);
    assert.equal(await page.locator('#sentinel').evaluate(el=>getComputedStyle(el).color),'rgb(1, 2, 3)');
    // The event must observe the committed ready DOM, never the former cover
    // with its filled opacity animation already cancelled.
    await page.evaluate(async()=>{
        window.openstockRevealEvents=[];
        await window.handle.navigate('/watchlist');
    });
    await page.waitForFunction(()=>window.openstockRevealEvents.length>0);
    assert.deepEqual(await page.evaluate(()=>window.openstockRevealEvents),[{phase:'ready',cover:false}]);
    for(const width of [1440,390,360]) {
        await page.setViewportSize({width,height:900});
        for(const route of ['/dashboard?market=cn','/watchlist','/stocks/AAPL','/portfolio','/profile','/help']) {
            await page.evaluate(route=>window.handle.navigate(route),route);
            await readyPage.waitFor();
            assert.ok(await page.locator('#slot').innerText());
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`overflow: ${width} ${route}`);
            results.push({width,route,layout:'passed'});
        }
    }
    await page.evaluate(()=>window.handle.navigate('/profile'));
    await readyPage.waitFor();
    await page.getByTestId('binance-api-key').waitFor();
    await page.getByTestId('country-select').click();
    assert.equal(await page.locator('.openstock-portals [data-slot="popover-content"]').count(),1);
    await page.keyboard.press('Escape');
    await page.locator('#language').click();
    await page.waitForFunction(()=>window.appHeader?.title==='个人设置');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await page.screenshot({path:path.join(output,'profile-360-zh.png'),fullPage:true});
    await page.evaluate(()=>window.handle.navigate('/watchlist'));
    await readyPage.waitFor();
    await page.getByTestId('open-stock-search').first().click();
    await page.getByTestId('stock-search-input').waitFor();
    assert.equal(await page.locator('.openstock-portals [data-slot="dialog-content"]').count(),1);
    await page.keyboard.press('Escape');
    await page.getByTestId('topbar-account').click();
    await page.getByTestId('topbar-sign-out').click();
    await page.waitForFunction(()=>window.appSession?.authenticated===false);
    assert.equal(await page.evaluate(()=>window.menu.length),1);
    await page.evaluate(()=>window.handle.unmount());
    assert.equal(await page.locator('.openstock-portals').count(),0);
    assert.equal(await page.locator('#topbar').textContent(),'');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({syntheticFixturesOnly:true,layouts:results,scopeIsolation:true,portals:true,locale:true,logout:true,unmount:true,pageErrors:errors},null,2));
} catch(error) { console.error(JSON.stringify({pageErrors:errors}));throw error; }
finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
