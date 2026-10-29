import {parseExchangeRates} from '@/lib/currency';
export async function getExchangeRates(){
    const response=await fetch('https://api.frankfurter.dev/v1/latest?base=USD',{next:{revalidate:3600},signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw new Error('Exchange rates unavailable.');
    return parseExchangeRates(await response.json());
}
