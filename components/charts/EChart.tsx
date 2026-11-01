'use client';
import {useEffect,useRef,useState} from 'react';
import type {EChartsOption} from 'echarts';
import type {ECharts} from 'echarts/core';
import {useLocale} from '@/components/LocaleProvider';

// 普通图表 / 组件绘制动画：字体就绪后可见绘制、原生更新、低动态与完整卸载。
export default function EChart({option,label,legends=[]}:{option:EChartsOption;label:string;legends?:{name:string;color:string}[]}){
    const host=useRef<HTMLDivElement>(null),drawRef=useRef<(()=>void)|null>(null);
    const current=useRef({option,label});current.current={option,label};
    const [ready,setReady]=useState(false),[error,setError]=useState(false),{t}=useLocale();
    const selected=useRef<Record<string,boolean>>({}),instance=useRef<ECharts|null>(null);
    const [legendState,setLegendState]=useState<Record<string,boolean>>({});
    useEffect(()=>{
        const element=host.current;if(!element)return;
        let alive=true,visible=false,running=false,revision=0,chart:ECharts|undefined;
        const media=matchMedia('(prefers-reduced-motion: reduce)');
        const contrast=matchMedia('(prefers-contrast: more)');
        const draw=async()=>{
            revision++;
            if(!alive||!visible||running||!element.clientWidth)return;
            running=true;
            try{
                const [engine]=await Promise.all([import('./engine'),document.fonts.ready,document.fonts.load('400 12px Roboto'),document.fonts.load('700 20px Roboto')]);
                if(!alive)return;
                if(!chart){chart=engine.init(element);instance.current=chart;chart.on('finished',()=>{if(alive)setReady(true);});chart.on('legendselectchanged',(event:unknown)=>{selected.current={...(event as {selected:Record<string,boolean>}).selected};if(alive)setLegendState(selected.current);});}
                let rendered:number;
                do{
                    rendered=revision;
                    const source=current.current.option,legend=Array.isArray(source.legend)?source.legend[0]:source.legend;
                    chart.setOption({...source,legend:{...legend,selected:{...selected.current}},animation:!media.matches,aria:{enabled:true,label:{description:current.current.label}},...(contrast.matches?{textStyle:{...source.textStyle,color:'#3a3a3c'}}:{})},{replaceMerge:['series']});
                }while(alive&&rendered!==revision);
                setError(false);
            }catch(cause){if(alive){setError(true);console.error('Asset chart render failed',cause);}}finally{running=false;}
        };
        drawRef.current=()=>{void draw();};
        const resize=new ResizeObserver(()=>{if(element.clientWidth){chart?.resize();if(!chart)void draw();}});
        resize.observe(element);
        const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){visible=true;observer.disconnect();void draw();}},{threshold:.01});
        observer.observe(element);
        const preference=()=>{void draw();};media.addEventListener('change',preference);contrast.addEventListener('change',preference);
        return()=>{alive=false;drawRef.current=null;instance.current=null;observer.disconnect();resize.disconnect();media.removeEventListener('change',preference);contrast.removeEventListener('change',preference);chart?.dispose();};
    },[]);
    useEffect(()=>{drawRef.current?.();},[option,label]);
    return <div className="portfolio-chart-host" data-chart-provider="echarts-apple-antv" data-chart-ready={ready}>
        <div ref={host} className="portfolio-chart-stage" role="img" aria-label={label} aria-busy={!ready&&!error}/>
        {error&&<p role="alert" className="text-xs text-faint">{t('Chart unavailable. View the recorded values below.')}</p>}
        {legends.length>0&&<details className="chart-keyboard-legend"><summary data-testid={`chart-legend-${label}`}>{t('Filter chart series')}</summary><div role="group" aria-label={t('Filter chart series')}>{legends.map(item=><button data-testid={`chart-series-${item.name}`} key={item.name} type="button" aria-pressed={legendState[item.name]!==false} onClick={()=>instance.current?.dispatchAction({type:'legendToggleSelect',name:item.name})}><i style={{background:item.color}}/>{item.name}</button>)}</div></details>}
    </div>;
}
