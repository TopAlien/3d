import { isobands } from '@turf/turf';
import { buildValuedGrid, type FieldPeak } from '../example-kit';
import { flyTo, rampColor } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 栅格采样间距，单位公里。 */
const CELL_SIDE_KM = 55;
/** 等值面属性名。 */
const Z_PROPERTY = 'z';
/** 分层阈值序列，相邻阈值之间构成一条色带。 */
const BREAKS = [0, 15, 30, 45, 60, 75, 90, 120];

/** 固定背景山峰。 */
const BASE_PEAKS: FieldPeak[] = [{ lon: 116, lat: 34, height: 55, scaleKm: 480 }];

/** 用户点击设定的主山峰位置。 */
let peak: LonLat = [107, 30];

/** 依据标量场生成分层等值面带。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const peaks: FieldPeak[] = [...BASE_PEAKS, { lon: peak[0], lat: peak[1], height: 100, scaleKm: 520 }];
  const grid = buildValuedGrid(CELL_SIDE_KM, peaks, Z_PROPERTY);
  const bands = isobands(grid, BREAKS, { zProperty: Z_PROPERTY });

  bands.features.forEach((band, index) => {
    renderPolygonGeometry(ctx, band.geometry, {
      color: rampColor(ctx.Cesium, index / (bands.features.length - 1 || 1)).toCssColorString(),
      fillAlpha: 0.5,
      outlineWidth: 0.6,
    });
  });

  ctx.setMetrics([
    { label: '色带层数', value: `${bands.features.length}` },
    { label: '采样间距', value: `${CELL_SIDE_KM} km` },
    { label: '主峰位置', value: `${peak[0].toFixed(1)},${peak[1].toFixed(1)}` },
  ]);
}

export const isobandsExample: TurfExample = {
  id: 'isobands',
  title: '等值面分层',
  summary: '把连续标量场按阈值切成分层色带（等值面/isobands），适合表达浓度、海拔等分级分布。',
  turfFunctions: ['isobands', 'pointGrid'],
  steps: ['进入后展示分层等值面', '点击地图移动主峰位置', '色带随场分布实时更新'],
  activate(ctx) {
    peak = [107, 30];
    ctx.setStatus('点击地图移动主峰，观察等值面分层变化。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    peak = position;
    render(ctx);
  },
  reset(ctx) {
    peak = [107, 30];
    render(ctx);
    ctx.setStatus('已复位主峰位置。');
  },
};
