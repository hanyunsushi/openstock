import { describe, expect, it } from 'vitest';
import { translate } from '@/lib/i18n';

describe('English and Simplified Chinese UI strings', () => {
    it('translates Authentik, Binance and configuration states', () => {
        expect(translate('zh-CN', 'Continue with Authentik')).toBe('使用 Authentik 登录');
        expect(translate('zh-CN', 'Alerts are not configured')).toBe('价格提醒尚未配置');
        expect(translate('zh-CN', 'Connect Binance in Personal settings')).toBe('请先在个人设置中绑定 Binance');
        expect(translate('zh-CN', 'Source alignment:')).toBe('来源观点：');
        expect(translate('zh-CN', 'Bullish alignment')).toBe('整体看涨');
        expect(translate('zh-CN', 'Close')).toBe('关闭');
    });

    it('substitutes values in translated session messages', () => {
        expect(translate('zh-CN', 'Market open · closes in {time}', { time: '15分钟' })).toBe('交易中 · 距离收盘 15分钟');
        expect(translate('en', 'Market open · closes in {time}', { time: '15m' })).toBe('Market open · closes in 15m');
    });
});
