import {describe,it,expect} from 'vitest';
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {normalizeAssetLogo} from '@/lib/normalize-asset-logo';
import logos from '@/lib/asset-logos.json';
import registry from '@/docs/licenses/asset-logos-sources.json';

const svg=(body:string,width=64,height=width)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const pixels=async(png:Buffer)=>sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
async function expectSafe(png:Buffer,background=[255,255,255]){
    const {data,info}=await pixels(png);let outside=0;
    expect(info).toMatchObject({width:64,height:64});
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
        const i=(y*64+x)*4;
        if(Math.hypot(x+.5-32,y+.5-32)>31&&Math.max(...background.map((c,n)=>Math.abs(data[i+n]-c)))>24)outside++;
    }
    expect(outside).toBe(0);
}
describe('content-based circular logo normalization',()=>{
    it('preserves transparent white glyphs on a contrasting dark background',async()=>{
        const {png,metadata}=await normalizeAssetLogo(svg('<path fill="white" d="M0 20h64v24H0z"/>'));
        expect(metadata.background).toEqual({r:28,g:28,b:30});await expectSafe(png,[28,28,30]);
        const {data}=await pixels(png);expect(data.some((v,i)=>i%4===0&&v===255&&data[i+1]===255&&data[i+2]===255)).toBe(true);
    });
    it('rejects an empty transparent image so the caller can show its fallback',async()=>{
        await expect(normalizeAssetLogo(svg(''))).rejects.toThrow('Empty logo');
    });
    it.each([['square','M1 1h62v62H1z'],['diamond','M32 0 64 32 32 64 0 32z'],['asymmetric with detached stroke','M0 0h8v8H0zM40 30h24v34H40z']])('contains every part of a %s without clipping',async(_,d)=>{
        const result=await normalizeAssetLogo(svg(`<path fill="#124baa" d="${d}"/>`));
        await expectSafe(result.png);expect(result.metadata.scale).toBeLessThan(1);
    });
    it('preserves a full color background independently of the foreground',async()=>{
        const {png,metadata}=await normalizeAssetLogo(svg('<rect width="64" height="64" fill="#124baa"/><path d="M0 0h8v8H0zM60 60h4v4h-4z" fill="white"/>'));
        expect(metadata.mode).toBe('flat');await expectSafe(png,[18,75,170]);
        const {data}=await pixels(png);expect([...data.subarray(0,3)]).toEqual([18,75,170]);
    });
    it('extends a confirmed circular token background without a white inset box',async()=>{
        const {png,metadata}=await normalizeAssetLogo(svg('<circle cx="32" cy="32" r="32" fill="#124baa"/><rect x="24" y="18" width="16" height="28" fill="white"/>'));
        expect(metadata.mode).toBe('round');await expectSafe(png,[18,75,170]);
        const {data}=await pixels(png);expect([...data.subarray(0,3)]).toEqual([18,75,170]);
    });
    it.each([[256,32],[32,256]])('retains both ends of a %ix%i multicolor mark',async(w,h)=>{
        const {png,metadata}=await normalizeAssetLogo(svg(`<rect width="${w}" height="${h}" fill="red"/><rect x="${w/2}" width="${w/2}" height="${h}" fill="blue"/>`,w,h));
        expect(metadata.mode).toBe('conservative');await expectSafe(png);
        const {data}=await pixels(png);
        expect(data.some((v,i)=>i%4===0&&v>240&&data[i+1]<10&&data[i+2]<10)).toBe(true);
        expect(data.some((v,i)=>i%4===2&&v>240&&data[i-1]<10&&data[i-2]<10)).toBe(true);
    });
    it('keeps complex backgrounds intact rather than trying to erase them',async()=>{
        const gradient=await sharp(svg('<defs><linearGradient id="g"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/>')).png().toBuffer();
        const {png,metadata}=await normalizeAssetLogo(gradient);
        expect(metadata.mode).toBe('conservative');await expectSafe(png);
    });
    it('regenerates every bundled mark from recorded, hashed inputs using one policy',async()=>{
        for(const [symbol,entry] of Object.entries(logos)){
            const record=registry.verification[symbol as keyof typeof registry.verification];
            const input=await readFile(`docs/licenses/${record.input.file}`);
            expect(createHash('sha256').update(input).digest('hex'),symbol).toBe(record.input.sha256);
            const result=await normalizeAssetLogo(input);
            expect(result.png.toString('base64'),symbol).toBe(entry.src.split(',')[1]);
            expect(entry.src.length).toBeLessThanOrEqual(32768);
        }
    });
    it('retains the original bytes of all currently suitable US and cryptocurrency marks',async()=>{
        for(const [symbol,entry] of Object.entries(logos))if(!symbol.includes(':')||symbol.startsWith('crypto:')){
            const {png,metadata}=await normalizeAssetLogo(Buffer.from(entry.src.split(',')[1],'base64'));
            expect(metadata.preserved,symbol).toBe(true);expect(png.toString('base64')).toBe(entry.src.split(',')[1]);
        }
    });
});
