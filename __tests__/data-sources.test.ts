import {describe,it,expect,vi,afterEach} from 'vitest';
import {parseDataSourcePolicy,parseSourceSecret} from '@/lib/data-source-settings';
import {encryptSourceSecret,decryptSourceSecret} from '@/lib/data-source-settings.server';
describe('provider policy and credentials',()=>{
    afterEach(()=>vi.unstubAllEnvs());
    it('validates fixed providers, bounded keys and trims a Finnhub pool',()=>{
        expect(parseSourceSecret('finnhub','abcdefgh, ijklmnop\nqrstuvwx')).toBe('abcdefgh,ijklmnop,qrstuvwx');
        expect(()=>parseSourceSecret('adanos','short')).toThrow();expect(()=>parseDataSourcePolicy({usQuotes:'http://local',sentiment:true,aiProvider:'gemini'})).toThrow();
    });
    it('encrypts each source with independent random IV and authenticated source identity',()=>{
        vi.stubEnv('DATA_SOURCE_ENCRYPTION_KEY','a'.repeat(64));const key='test-provider-key';
        const encrypted=encryptSourceSecret('finnhub',key);expect(JSON.stringify(encrypted)).not.toContain(key);expect(decryptSourceSecret('finnhub',encrypted)).toBe(key);expect(()=>decryptSourceSecret('adanos',encrypted)).toThrow();expect(encryptSourceSecret('finnhub',key).iv).not.toBe(encrypted.iv);
    });
});
