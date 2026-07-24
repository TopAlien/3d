import { area, polygon, transformScale } from '@turf/turf';
import { formatArea } from '../example-kit';
import { flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { TurfExample, TurfExampleContext } from '../example-kit';

/** 基准多边形（一个五边形）。 */
const BASE_RING: number[][] = [
  [110, 28],
  [116, 30],
  [115, 36],
  [108, 36],
  [106, 31],
  [110, 28],
];
/** 可循环切换的缩放因子。 */
const FACTORS = [1, 1.5, 2, 0.6];

/** 当前缩放因子索引。 */
let factorIndex = 0;

/** 重绘基准多边形与缩放结果（以质心为原点）。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  const base = polygon([BASE_RING]);
  renderPolygonGeometry(ctx, base.geometry, { color: TURF_PALETTE.slate, fillAlpha: 0.06, outlineWidth: 1.5 });

  const factor = FACTORS[factorIndex];
  const scaled = transformScale(base, factor, { origin: 'centroid' });
  renderPolygonGeometry(ctx, scaled.geometry, { color: TURF_PALETTE.violet, fillAlpha: 0.22, outlineWidth: 2.5 });

  ctx.setStatus(`缩放因子 ${factor}×（以质心为原点）。点击地图切换下一档。`);
  ctx.setMetrics([
    { label: '缩放因子', value: `${factor}×` },
    { label: '基准面积', value: formatArea(area(base)) },
    { label: '缩放后面积', value: formatArea(area(scaled)) },
  ]);
}

export const transformScaleExample: TurfExample = {
  id: 'transform-scale',
  title: '多边形缩放',
  summary: '以质心为原点对多边形整体缩放（transformScale），点击循环切换缩放倍率并对比面积。',
  turfFunctions: ['transformScale', 'area'],
  steps: ['进入后展示基准多边形', '点击地图循环切换缩放倍率', '侧栏对比缩放前后面积'],
  activate(ctx) {
    factorIndex = 0;
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx) {
    factorIndex = (factorIndex + 1) % FACTORS.length;
    render(ctx);
  },
  reset(ctx) {
    factorIndex = 0;
    render(ctx);
  },
};
