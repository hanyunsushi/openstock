import { describe, expect, it } from 'vitest';
import { hasAdapterQuotes, hasFinnhubQuotes, hasOpenStockQuotes, getMarket, isMarketOpen, marketForCountry } from '@/lib/markets';

describe('market data adapter symbol coverage', () => {
    it('accepts HKEX, Shanghai and Shenzhen symbols', () => {
        expect(hasAdapterQuotes('0700.HK')).toBe(true);
        expect(hasAdapterQuotes('HKEX:700')).toBe(true);
        expect(hasAdapterQuotes('600519.SS')).toBe(true);
        expect(hasAdapterQuotes('000858.SZ')).toBe(true);
    });

    it('does not classify US symbols as AKShare symbols', () => {
        expect(hasAdapterQuotes('AAPL')).toBe(false);
        expect(hasOpenStockQuotes('AAPL')).toBe(true);
        expect(hasAdapterQuotes('AAPL.HK')).toBe(false);
    });

    it('routes Shanghai and Shenzhen ETFs to mainland quotes, rejecting mismatched exchanges', () => {
        for (const symbol of ['510300.SS', '518880.SH', '588000.CN', 'SSE:512100', '159915.SZ', '159934.CN', 'SZSE:159919']) {
            expect(hasAdapterQuotes(symbol)).toBe(true);
            expect(hasFinnhubQuotes(symbol)).toBe(false);
        }
        for (const symbol of ['510300.SZ', '159915.SS', 'SZSE:588000', 'SSE:159915', '110001.SS', '161725.SZ']) {
            expect(hasAdapterQuotes(symbol)).toBe(false);
        }
    });

    it('routes Shanghai aliases to the adapter instead of Finnhub', () => {
        expect(hasFinnhubQuotes('600519.SH')).toBe(false);
        expect(hasFinnhubQuotes('600519.CN')).toBe(false);
        expect(hasAdapterQuotes('070000.HK')).toBe(false);
        expect(hasAdapterQuotes('700.SS')).toBe(false);
    });

    it('preserves the US fallback and respects A/HK market lunch breaks', () => {
        expect(getMarket().id).toBe('us');
        expect(getMarket('unknown').id).toBe('us');
        expect(marketForCountry('CN')).toBe('cn');
        expect(marketForCountry('HK')).toBe('hk');
        expect(isMarketOpen(getMarket('cn'), new Date('2026-10-12T12:00:00+08:00'))).toBe(false);
        expect(isMarketOpen(getMarket('hk'), new Date('2026-10-12T12:30:00+08:00'))).toBe(false);
        expect(isMarketOpen(getMarket('cn'), new Date('2026-10-12T13:05:00+08:00'))).toBe(true);
    });
});
