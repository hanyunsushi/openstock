import { afterEach, describe, expect, it, vi } from 'vitest';
import { assertBinanceReadOnly, valueBinanceBalances, getBinancePortfolio } from '@/lib/binance';
import { decryptBinanceCredentials, encryptBinanceCredentials, signBinanceQuery } from '@/lib/binance-credentials';

const encryptionKey = 'a'.repeat(64);
const credentials = { apiKey: 'k'.repeat(20), apiSecret: 's'.repeat(20) };

describe('Binance credential encryption', () => {
    it('encrypts and decrypts credentials with AES-GCM', () => {
        const encrypted = encryptBinanceCredentials(credentials, 'user-a', encryptionKey);
        expect(encrypted.ciphertext).not.toContain(credentials.apiSecret);
        expect(decryptBinanceCredentials(encrypted, 'user-a', encryptionKey)).toEqual(credentials);
        expect(() => decryptBinanceCredentials(encrypted, 'user-b', encryptionKey))
            .toThrow('Stored Binance credentials could not be decrypted.');
    });

    it('rejects ciphertext tampering and invalid encryption keys', () => {
        const encrypted = encryptBinanceCredentials(credentials, 'user-a', encryptionKey);
        expect(() => decryptBinanceCredentials({ ...encrypted, authTag: 'AAAAAAAAAAAAAAAAAAAAAA==' }, 'user-a', encryptionKey))
            .toThrow('Stored Binance credentials could not be decrypted.');
        expect(() => encryptBinanceCredentials(credentials, 'user-a', 'not-a-256-bit-hex-key')).toThrow('Binance credential encryption is not configured.');
    });

    it('signs Binance query strings with HMAC-SHA256', () => {
        expect(signBinanceQuery('symbol=BTCUSDT&timestamp=1', 'secret')).toMatch(/^[a-f0-9]{64}$/);
    });
});

describe('Binance read-only permission validation', () => {
    it('accepts only keys with read permission and no enabled write capability', () => {
        expect(() => assertBinanceReadOnly({ enableReading: true, enableSpotAndMarginTrading: false, enableWithdrawals: false, ipRestrict: true, createTime: 1 }))
            .not.toThrow();
    });

    it('rejects trading, withdrawal, transfer, and newly-added enable/permit permissions', () => {
        for (const permission of ['enableSpotAndMarginTrading', 'enableFutures', 'enablePortfolioMarginTrading', 'permitsUniversalTransfer']) {
            expect(() => assertBinanceReadOnly({ enableReading: true, [permission]: true })).toThrow(/read-only/);
        }
    });

    it('requires reading permission', () => {
        expect(() => assertBinanceReadOnly({ enableReading: false })).toThrow('Enable reading permission');
    });

    it('rejects unknown permission fields and unrecognized response fields by default', () => {
        expect(() => assertBinanceReadOnly({ enableReading: true, enableWithdrawals: true })).toThrow(/write or unrecognized permissions/);
        expect(() => assertBinanceReadOnly({ enableReading: true, canPlaceOrder: false })).toThrow(/write or unrecognized permissions/);
    });
});

describe('Binance spot valuation', () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
    it('values stablecoins and bridge pairs while leaving unsupported assets unpriced', () => {
        const result = valueBinanceBalances([
            { asset: 'USDT', free: '12', locked: '3' },
            { asset: 'BTC', free: '0.5', locked: '0' },
            { asset: 'ODD', free: '4', locked: '0' },
            { asset: 'ZERO', free: '0', locked: '0' },
        ], new Map([['BTCUSDT', 60000]]));

        expect(result.totalEstimatedUsdt).toBe(30015);
        expect(result.assets).toEqual([
            expect.objectContaining({ asset: 'BTC', total: 0.5, valueUsdt: 30000 }),
            expect.objectContaining({ asset: 'USDT', total: 15, valueUsdt: 15 }),
            expect.objectContaining({ asset: 'ODD', total: 4, priceUsdt: null, valueUsdt: null }),
        ]);
    });

    it('combines bridge-pair performance, preserves balance quantities and tolerates unavailable tickers', async () => {
        vi.stubEnv('BINANCE_CREDENTIALS_ENCRYPTION_KEY', encryptionKey);
        let tickerFails = false;
        const fetchMock = vi.fn(async (input: string) => {
            const url = new URL(input);
            let body: unknown;
            if (url.pathname.endsWith('apiRestrictions')) body = { enableReading: true, enableWithdrawals: false };
            else if (url.pathname.endsWith('/account')) body = { balances: [{ asset: 'ALT', free: '2', locked: '1' }, { asset: 'USDT', free: '20', locked: '0' }] };
            else if (url.pathname.endsWith('/price')) body = [{ symbol: 'ALTBTC', price: '.001' }, { symbol: 'BTCUSDT', price: '60000' }];
            else {
                if (tickerFails) return new Response('{}', { status: 503 });
                expect(JSON.parse(url.searchParams.get('symbols')!)).toEqual(['ALTBTC', 'BTCUSDT']);
                body = [{ symbol: 'ALTBTC', priceChangePercent: '10', closeTime: 100000 }, { symbol: 'BTCUSDT', priceChangePercent: '-5', closeTime: 99000 }];
            }
            return new Response(JSON.stringify(body));
        });
        vi.stubGlobal('fetch', fetchMock);
        const encrypted = encryptBinanceCredentials(credentials, 'user-a', encryptionKey);
        const portfolio = await getBinancePortfolio(encrypted, 'user-a');
        expect(portfolio.assets[0]).toMatchObject({ asset: 'ALT', free: 2, locked: 1, valueUsdt: 180, quoteTime: 99 });
        expect(portfolio.assets[0].changePercent).toBeCloseTo(4.5);
        expect(portfolio.assets[1]).toMatchObject({ asset: 'USDT', changePercent: 0 });
        tickerFails = true;
        const partial = await getBinancePortfolio(encrypted, 'user-a');
        expect(partial.assets[0]).toMatchObject({ valueUsdt: 180, changePercent: null });
    });
});
