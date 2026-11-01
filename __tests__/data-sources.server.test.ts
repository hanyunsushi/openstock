import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({findOne:vi.fn(),exists:vi.fn(),create:vi.fn(),findOneAndUpdate:vi.fn()}));
vi.mock('@/database/mongoose',()=>({connectToDatabase:vi.fn()}));
vi.mock('@/database/models/data-source-setting.model',()=>({DataSourceSetting:mocks}));
const query=(value:unknown)=>({select:vi.fn().mockReturnThis(),lean:vi.fn().mockResolvedValue(value)});
describe('encrypted global source settings',()=>{
 beforeEach(()=>{vi.resetModules();vi.clearAllMocks();vi.stubEnv('MONGODB_URI','mongodb://fixture');vi.stubEnv('DATA_SOURCE_ENCRYPTION_KEY','b'.repeat(64));vi.stubEnv('FINNHUB_API_KEYS','environment-fixture-key');mocks.findOne.mockReturnValue(query(null));mocks.findOneAndUpdate.mockResolvedValue({revision:2});mocks.exists.mockResolvedValue(true);vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({ok:true})));});
 afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
 it('never publishes plaintext or ciphertext and honors encrypted overrides',async()=>{
  const module=await import('@/lib/data-source-settings.server');const encrypted=module.encryptSourceSecret('finnhub','private-fixture-key');mocks.findOne.mockReturnValue(query({revision:2,policy:{usQuotes:'adapter',sentiment:false,aiProvider:'siray'},secrets:{finnhub:encrypted}}));
  const result=await module.publicDataSourceSettings();expect(result).toMatchObject({revision:2,usQuotes:'adapter',secrets:{finnhub:{configured:true,source:'database',count:1}}});const body=JSON.stringify(result);expect(body).not.toContain('private-fixture-key');expect(body).not.toContain(encrypted.ciphertext);expect((await module.getDataSourceRuntime()).keys.finnhub).toBe('private-fixture-key');
 });
 it('saves with revision compare-and-swap, empty keeps, null inherits, and rejects stale writes',async()=>{
  const {saveDataSourceSettings}=await import('@/lib/data-source-settings.server');const body={revision:1,usQuotes:'auto',sentiment:true,aiProvider:'gemini',secrets:{finnhub:'private-fixture-key',adanos:'',siray:null}};
  await saveDataSourceSettings(body,'trusted-admin');const [filter,update]=mocks.findOneAndUpdate.mock.lastCall!;expect(filter).toEqual({key:'global',revision:1});expect(update.$set.updatedBy).toBe('trusted-admin');expect(update.$set['secrets.finnhub'].ciphertext).toBeTruthy();expect(update.$set).not.toHaveProperty('secrets.adanos');expect(update.$unset).toEqual({'secrets.siray':1});expect(JSON.stringify(update)).not.toContain('private-fixture-key');mocks.findOneAndUpdate.mockResolvedValue(null);await expect(saveDataSourceSettings(body,'trusted-admin')).rejects.toThrow('Settings changed');
 });
 it('retains confirmed runtime policy during a database outage and admin reads report failure',async()=>{
  const module=await import('@/lib/data-source-settings.server');mocks.findOne.mockReturnValue(query({revision:4,policy:{usQuotes:'adapter',sentiment:false,aiProvider:'siray'},secrets:{}}));await module.getDataSourceRuntime();mocks.findOne.mockImplementation(()=>{throw Error('database unreachable');});await expect(module.publicDataSourceSettings()).rejects.toThrow('unavailable');expect((await module.getDataSourceRuntime()).usQuotes).toBe('adapter');
 });
});
