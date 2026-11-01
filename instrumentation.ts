export async function register(){
    if(process.env.NEXT_RUNTIME!=='nodejs'||process.env.NEXT_PHASE==='phase-production-build'||!process.env.MONGODB_URI||process.env.PORTFOLIO_HISTORY_ENABLED==='false')return;
    const {capturePortfolioHistory}=await import('@/lib/portfolio-recorder.server');
    let running=false;
    const capture=async()=>{if(running)return;running=true;try{await capturePortfolioHistory();}catch{console.error('Portfolio history capture unavailable');}finally{running=false;}};
    setTimeout(()=>void capture(),30000).unref();
    setInterval(()=>void capture(),15*60000).unref();
}
