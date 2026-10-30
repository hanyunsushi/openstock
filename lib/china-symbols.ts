import {identifyInstrument} from '@/lib/instruments';
// Canonical mainland listings shared by quote routing, holdings and asset identity.
export function normalizeChinaSymbol(input: string): string | null {
    const instrument=identifyInstrument(input);
    return instrument?.market==='CN'?instrument.canonical:null;
}
