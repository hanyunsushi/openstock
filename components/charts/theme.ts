import type {EChartsOption} from 'echarts';

// 普通图表：AntV G2 v5原序分类色，Apple辅助灰阶；数字独立使用Roboto。
export const CHART_COLORS=['#1783FF','#00C9C9','#F0884D','#D580FF','#7863FF','#60C42D','#BD8F24','#FF80CA','#2491B3','#17C76F'] as const;
export const NUMBER_FONT='Roboto, Inter, sans-serif';
export const LABEL_FONT='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export function chartTheme():EChartsOption{
    return {
        color:[...CHART_COLORS],backgroundColor:'transparent',
        textStyle:{fontFamily:LABEL_FONT,color:'#6c6c70',fontSize:12},
        grid:{left:8,right:16,top:16,bottom:8,containLabel:true},
        legend:{show:false},
        tooltip:{confine:true,renderMode:'richText',backgroundColor:'#fff',borderColor:'#8e8e93',borderWidth:1,padding:12,textStyle:{fontFamily:NUMBER_FONT,fontSize:12,color:'#1c1c1e'}},
        xAxis:{type:'time',axisLine:{show:false},axisTick:{show:false},axisLabel:{fontFamily:NUMBER_FONT,color:'#6c6c70',hideOverlap:true},splitLine:{show:false}},
        yAxis:{type:'value',splitNumber:4,axisLine:{show:false},axisTick:{show:false},axisLabel:{fontFamily:NUMBER_FONT,color:'#6c6c70'},splitLine:{lineStyle:{color:'#e5e5ea',type:'dashed'}}},
    };
}
