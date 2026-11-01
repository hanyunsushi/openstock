import {Holding} from '@/database/models/holding.model';
import {CashAssetModel} from '@/database/models/cash-asset.model';
import {BinanceConnection} from '@/database/models/binance-connection.model';
import {PortfolioHistoryModel} from '@/database/models/portfolio-history.model';
import {connectToDatabase} from '@/database/mongoose';
import {getPortfolioSnapshot} from '@/lib/portfolio.server';

// 单实例OCI后台快照：不依赖用户开着页面；账户逐个读取，避免同时突发供应商请求。
export async function capturePortfolioHistory(){
    await connectToDatabase();
    const owners=new Set((await Promise.all([Holding.distinct('userId'),CashAssetModel.distinct('userId'),BinanceConnection.distinct('userId')])).flat());
    const bucket=new Date().toISOString().slice(0,13);
    for(const userId of owners){
        if(await PortfolioHistoryModel.exists({userId,bucket,'point.complete':true}))continue;
        try{await getPortfolioSnapshot(userId);}catch{/* Retry on the next interval; do not record a fictional balance. */}
    }
}
