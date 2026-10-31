// Run with Node >=22.18 (native TypeScript stripping); never use generated output as input.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {normalizeAssetLogo,LOGO_NORMALIZATION_VERSION} from '../lib/normalize-asset-logo.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=async path=>JSON.parse(await fs.readFile(root+path,'utf8'));
const logos=await read('lib/asset-logos.json');
const registry=await read('docs/licenses/asset-logos-sources.json');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const check=process.argv.includes('--check');
let preserved=0;
for(const [symbol,logo] of Object.entries(logos)){
    const record=registry.verification[symbol],source=record.input;
    if(!/^asset-logo-inputs\/[a-f0-9]{64}\.png$/.test(source?.file))throw Error(`Missing bounded input: ${symbol}`);
    const input=await fs.readFile(root+'docs/licenses/'+source.file);
    if(hash(input)!==source.sha256)throw Error(`Input digest mismatch: ${symbol}`);
    const {png,metadata}=await normalizeAssetLogo(input);
    const src=`data:image/png;base64,${png.toString('base64')}`;
    if(src.length>32768)throw Error(`Logo exceeds Console limit: ${symbol}`);
    if(check&&(logo.src!==src||record.pngSha256!==hash(png)||JSON.stringify(record.normalization)!==JSON.stringify(metadata)))throw Error(`Stale normalized logo: ${symbol}`);
    logo.src=src;record.pngSha256=hash(png);record.normalization=metadata;
    record.transform=`${LOGO_NORMALIZATION_VERSION}: content measured, proportional foreground within circular safe area, full background; no symbol-specific scale`;
    if(metadata.preserved)preserved++;
}
if(!check){
    await fs.writeFile(root+'lib/asset-logos.json',JSON.stringify(logos,null,2)+'\n');
    await fs.writeFile(root+'docs/licenses/asset-logos-sources.json',JSON.stringify(registry,null,2)+'\n');
}
console.log(`${check?'Verified':'Normalized'} ${Object.keys(logos).length} logos; ${preserved} existing PNGs preserved byte for byte`);
