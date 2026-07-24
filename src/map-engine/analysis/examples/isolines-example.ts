import { isolines } from '@turf/turf';
import { buildValuedGrid, type FieldPeak } from '../example-kit';
import { flyTo, rampColor } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 栅格采样间距，单位公里。 */
const CELL_SIDE_KM = 55;
/** 等值线属性名。 */
const Z_PROPERTY = 'z';
/** 等值线阈值序列。 */
const BREAKS = [15, 30, 45, 60, 75, 90];

/** 固定背景山峰。 */
const BASE_PEAKS: FieldPeak[] = [{ lon: 116, lat: 34, height: 55, scaleKm: 480 }];

/** 用户点击设定的主山峰位置。 */
let peak: LonLat = [107, 30];

/** 依据标量场生成等值线。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const peaks: FieldPeak[] = [...BASE_PEAKS, { lon: peak[0], lat: peak[1], height: 90, scaleKm: 520 }];
  const grid = buildValuedGrid(CELL_SIDE_KM, peaks, Z_PROPERTY);
  const lines = isolines(grid, BREAKS, { zProperty: Z_PROPERTY });

  lines.features.forEach((line, index) => {
    renderLineGeometry(ctx, line.geometry, {
      color: rampColor(ctx.Cesium, index / (BREAKS.length - 1)).toCssColorString(),
      width: 2,
    });
  });

  ctx.setMetrics([
    { label: '阈值档数', value: `${BREAKS.length}` },
    { label: '采样间距', value: `${CELL_SIDE_KM} km` },
    { label: '主峰位置', value: `${peak[0].toFixed(1)},${peak[1].toFixed(1)}` },
  ]);
}

export const isolinesExample: TurfExample = {
  id: 'isolines',
  title: '等值线生成',
  summary: '在连续标量场上按阈值提取等值线（如等高线/等温线），点击可移动主峰观察线形变化。',
  turfFunctions: ['isolines', 'pointGrid'],
  steps: ['进入后展示当前标量场等值线', '点击地图移动主峰位置', '等值线随场分布实时更新'],
  activate(ctx) {
    peak = [107, 30];
    ctx.setStatus('点击地图移动主峰，观察等值线形态变化。');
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
