import {init,use as register} from 'echarts/core';
import {LineChart,PieChart} from 'echarts/charts';
import {AriaComponent,GridComponent,LegendComponent,TooltipComponent} from 'echarts/components';
import {CanvasRenderer} from 'echarts/renderers';

// 普通图表：按需注册绘制器，不把完整ECharts命名空间引入首屏。
register([LineChart,PieChart,AriaComponent,GridComponent,LegendComponent,TooltipComponent,CanvasRenderer]);
export {init};
