import { writeFileSync } from 'node:fs';

// 展示卡片：原创三边钞券雕刻纹，按固定坐标生成可缩放矢量，不截取参考照片。
const scroll = `<path d="M0 13C9 13 9 2 20 2C31 2 34 15 25 19C17 23 13 15 18 11C22 8 26 12 23 15C22 17 19 16 20 14"/>
<path d="M1 14C9 14 10 4 20 4C29 4 31 14 24 17C19 19 16 15 19 13"/>
<path d="M2 16C11 16 10 6 20 6C27 6 28 12 26 15M6 18C11 23 18 25 25 22C31 20 32 12 36 7M9 19C15 24 22 24 28 19M12 19C17 22 23 22 27 19"/>
<path d="M5 12Q5 5 13 3Q9 8 9 12M9 12Q10 6 16 5M12 12Q13 8 18 7M28 5Q32 0 38 3Q32 5 31 10M31 12Q37 11 40 16Q34 15 30 17M31 18Q36 18 38 22Q33 22 28 21"/>
<path d="M4 11L7 7M7 12L11 6M8 18L12 20M12 18L17 21M16 18L20 20M29 7L33 4M31 14L35 15M30 19L34 21" stroke-width=".42" opacity=".8"/>`;
const lines = `<g>${scroll}</g><g transform="translate(64 26) rotate(180)">${scroll}</g>`;
const rosette = Array.from({ length: 8 }, (_, i) =>
  `<path transform="rotate(${i * 45})" d="M0 0C-6-3-7-9 0-11C7-9 6-3 0 0ZM0-3C-2-5-2-8 0-9C2-8 2-5 0-3Z"/>`).join('');

writeFileSync(new URL('./guilloche-frame.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="1712" height="1080" viewBox="0 0 856 540" fill="none">
<defs>
  <linearGradient id="metal" x1="0" y1="0" x2="856" y2="540" gradientUnits="userSpaceOnUse"><stop stop-color="#a4aaad"/><stop offset=".25" stop-color="#737a7e"/><stop offset=".5" stop-color="#bbc0c2"/><stop offset=".75" stop-color="#62696d"/><stop offset="1" stop-color="#959da0"/></linearGradient>
  <pattern id="engraving" width="64" height="26" patternUnits="userSpaceOnUse"><g stroke="#a6aeb2" stroke-width=".65" opacity=".9">${lines}</g></pattern>
  <g id="corner" stroke="url(#metal)" stroke-width=".65">${rosette}<circle r="3"/><circle r="1"/></g>
</defs>
<g stroke="url(#metal)"><rect x="17" y="17" width="822" height="506" rx="14" stroke-width="1.2"/><rect x="21" y="21" width="814" height="498" rx="11" stroke-width=".6" opacity=".7"/><path d="M49 48H807M49 48V495Q49 500 43 500H29M807 48V495Q807 500 813 500H827M29 507H827" stroke-width=".85"/><path d="M49 52H807M53 52V492M803 52V492" stroke-width=".45" opacity=".4"/></g>
<path fill="url(#engraving)" d="M50 23H806V45H50Z"/>
<g transform="translate(47 51) rotate(90)"><path fill="url(#engraving)" d="M0 0H440V24H0Z"/></g>
<g transform="translate(832 51) rotate(90)"><path fill="url(#engraving)" d="M0 0H440V24H0Z"/></g>
<use href="#corner" x="35" y="35"/><use href="#corner" x="821" y="35"/>
<g stroke="url(#metal)" stroke-width=".7"><path d="M30 494Q35 485 40 494Q35 501 30 494ZM815 494Q820 485 825 494Q820 501 815 494Z"/><path d="M391 515H412L418 511L424 515H432L438 511L444 515H465" opacity=".65"/></g>
</svg>\n`);

// 展示卡片：横向各向异性细纹与微颗粒，模拟钛金属磨砂拉丝。
writeFileSync(new URL('./titanium-grain.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="1712" height="1080" viewBox="0 0 1712 1080">
<filter id="titanium"><feTurbulence type="fractalNoise" baseFrequency=".009 .68" numOctaves="3" stitchTiles="stitch" seed="17"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".13"/></feComponentTransfer></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" stitchTiles="stitch" seed="29"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".045"/></feComponentTransfer></filter>
<path fill="#fff" filter="url(#titanium)" d="M0 0H1712V1080H0Z"/><path fill="#fff" filter="url(#grain)" d="M0 0H1712V1080H0Z"/>
</svg>\n`);

console.log('Generated guilloche-frame.svg and titanium-grain.svg');
