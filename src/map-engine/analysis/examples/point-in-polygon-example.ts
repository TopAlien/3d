import { booleanPointInPolygon, point, polygon } from '@turf/turf';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定的判定区域（一个不规则闭合环，首尾坐标相同）。 */
const REGION_RING: number[][] = [
  [104, 28],
  [112, 26],
  [118, 30],
  [116, 36],
  [108, 37],
  [103, 33],
  [104, 28],
];

/** 已投放的测试点及其判定结果。 */
let probes: { position: LonLat; inside: boolean }[] = [];

/** 重绘判定区域与全部测试点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  addPolygon(ctx, REGION_RING, { color: TURF_PALETTE.violet, fillAlpha: 0.12, outlineWidth: 2 });

  for (const probe of probes) {
    addPoint(ctx, probe.position, { color: probe.inside ? TURF_PALETTE.emerald : TURF_PALETTE.rose, pixelSize: 10 });
  }

  const insideCount = probes.filter((probe) => probe.inside).length;

  ctx.setMetrics([
    { label: '测试点总数', value: `${probes.length}` },
    { label: '区域内', value: `${insideCount}` },
    { label: '区域外', value: `${probes.length - insideCount}` },
  ]);
}

export const pointInPolygonExample: TurfExample = {
  id: 'point-in-polygon',
  title: '点位归属判定',
  summary: '判断点击位置是否落在指定行政/业务区域内，绿色代表在区域内，红色代表在区域外。',
  turfFunctions: ['booleanPointInPolygon', 'polygon'],
  steps: ['地图上已绘制一个判定区域', '点击任意位置投放测试点', '颜色即时反映“内/外”判定结果'],
  activate(ctx) {
    probes = [];
    ctx.setStatus('点击地图投放测试点，判断是否落在紫色区域内。');
    render(ctx);
    flyTo(ctx, 110, 32, 5_200_000);
  },
  handleClick(ctx, position) {
    const inside = booleanPointInPolygon(point(position), polygon([REGION_RING]));
    probes.push({ position, inside });
    render(ctx);
  },
  reset(ctx) {
    probes = [];
    render(ctx);
    ctx.setStatus('已清空测试点，重新点击投放。');
  },
};
