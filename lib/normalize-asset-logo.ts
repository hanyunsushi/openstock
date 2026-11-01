import sharp from 'sharp';

export const LOGO_NORMALIZATION_VERSION = 'circle-v2';
const SIZE = 64;
type Color = {r:number;g:number;b:number};

// 品牌标识：识别底色只用于测量；不抠图、不重绘、不删除细小笔画。
export async function normalizeAssetLogo(input:Buffer) {
    if (/<!DOCTYPE|<!ENTITY|<image\b|<foreignObject\b|(?:href|url)\s*[=(]/i.test(input.toString('utf8')))
        throw new Error('Unsupported logo resources');
    const {data,info} = await sharp(input,{density:96,limitInputPixels:1_000_000})
        .timeout({seconds:2}).rotate().resize(256,256,{fit:'inside',withoutEnlargement:true})
        .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const {width,height} = info;
    if(!data.some((value,i)=>i%4===3&&value>16))throw new Error('Empty logo');
    const color = (i:number):Color => ({r:data[i],g:data[i+1],b:data[i+2]});
    const difference = (i:number,c:Color) => Math.max(Math.abs(data[i]-c.r),Math.abs(data[i+1]-c.g),Math.abs(data[i+2]-c.b));
    const border:number[] = [];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)
        if(x===0||y===0||x===width-1||y===height-1)border.push((y*width+x)*4);
    const opaque = border.filter(i=>data[i+3]>=248);
    const histogram = new Map<string,number[]>();
    for(const i of opaque){const c=color(i);const key=[c.r,c.g,c.b].map(v=>Math.round(v/16)).join(',');const group=histogram.get(key)??[];group.push(i);histogram.set(key,group);}
    const largest = [...histogram.values()].sort((a,b)=>b.length-a.length)[0];
    let candidate = largest?color(largest[Math.floor(largest.length/2)]):{r:255,g:255,b:255};
    const flat = border.filter(i=>data[i+3]>=248&&difference(i,candidate)<=20).length/border.length>=.8;
    const transparent = border.filter(i=>data[i+3]<=16).length/border.length>=.6;
    // 常见币种PNG是透明方形中的纯色圆底；确认圆周后延伸原底色。
    const ring=Array.from({length:64},(_,n)=>{
        const angle=n*Math.PI/32;
        const x=Math.min(width-1,Math.floor(width/2+Math.cos(angle)*width*.44));
        const y=Math.min(height-1,Math.floor(height/2+Math.sin(angle)*height*.44));
        return (y*width+x)*4;
    });
    const ringCandidate=ring.find(i=>data[i+3]>=248);
    let round=false;
    if(!flat&&transparent&&width===height&&ringCandidate!==undefined){
        const c=color(ringCandidate);
        let outside=0,occupied=0;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(Math.hypot((x+.5-width/2)/width,(y+.5-height/2)/height)>.53){
            outside++;if(data[(y*width+x)*4+3]>16)occupied++;
        }
        round=occupied/Math.max(outside,1)<=.02&&ring.filter(i=>data[i+3]>=248&&difference(i,c)<=20).length/ring.length>=.95;
        if(round)candidate=c;
    }
    const hasBackground=flat||round;
    const mode = flat?'flat':round?'round':transparent?'alpha':'conservative';
    let lightInk=0,visibleInk=0;
    if(!hasBackground)for(let i=0;i<data.length;i+=4)if(data[i+3]>32){visibleInk++;if(Math.min(data[i],data[i+1],data[i+2])>210)lightInk++;}
    // 透明白色品牌需要深色承载；保留原笔画颜色，不把白字合成到白底。
    const background:Color = hasBackground?candidate:visibleInk>0&&lightInk/visibleInk>.85?{r:28,g:28,b:30}:{r:255,g:255,b:255};
    let left=width,top=height,right=-1,bottom=-1;
    const foreground:number[] = [];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const i=(y*width+x)*4;
        if(data[i+3]<=16||hasBackground&&difference(i,background)<=24)continue;
        foreground.push(i);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(!foreground.length){left=0;top=0;right=width-1;bottom=height-1;}
    // 无可靠底色时，整个矩形纳入安全区，避免把渐变、细线或背景误认成留白。
    if(mode==='conservative'){left=0;top=0;right=width-1;bottom=height-1;}
    const centreX=(left+right+1)/2,centreY=(top+bottom+1)/2;
    let radius=0,canvasRadius=0;
    for(const i of foreground){
        const x=i/4%width,y=Math.floor(i/4/width);
        radius=Math.max(radius,Math.hypot(Math.abs(x+.5-centreX)+.5,Math.abs(y+.5-centreY)+.5));
        canvasRadius=Math.max(canvasRadius,Math.hypot(Math.abs(x+.5-width/2)+.5,Math.abs(y+.5-height/2)+.5));
    }
    if(mode==='conservative')radius=Math.hypot(width/2,height/2);
    const nominal=SIZE/Math.max(width,height);
    const scale=Math.min(nominal,28/Math.max(radius,1));
    const metadata={version:LOGO_NORMALIZATION_VERSION,mode,background,bounds:{left,top,width:right-left+1,height:bottom-top+1},radius,scale};
    // 已合适的64px不反复缩放/编码；每次生成均从独立输入重建。
    if(flat&&width===SIZE&&height===SIZE&&canvasRadius<=29.5&&data.every((v,i)=>i%4!==3||v===255)){
        const original=await sharp(input).metadata();
        if(original.format==='png'&&original.width===SIZE&&original.height===SIZE)return {png:input,metadata:{...metadata,scale:1,preserved:true}};
    }
    const crop={left:Math.max(0,left-1),top:Math.max(0,top-1),width:0,height:0};
    crop.width=Math.min(width,right+2)-crop.left;crop.height=Math.min(height,bottom+2)-crop.top;
    const targetWidth=Math.max(1,Math.round(crop.width*scale)),targetHeight=Math.max(1,Math.round(crop.height*scale));
    const mark=await sharp(data,{raw:{width,height,channels:4}}).extract(crop)
        .resize(targetWidth,targetHeight,{fit:'fill',kernel:'lanczos3'}).png().toBuffer();
    const png=await sharp({create:{width:SIZE,height:SIZE,channels:4,background:{...background,alpha:1}}})
        .composite([{input:mark,left:Math.round((SIZE-targetWidth)/2),top:Math.round((SIZE-targetHeight)/2)}]).png().toBuffer();
    return {png,metadata:{...metadata,preserved:false}};
}
