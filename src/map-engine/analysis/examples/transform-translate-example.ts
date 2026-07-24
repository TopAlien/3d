import { bearing, centroid, distance, point, polygon, transformTranslate } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 基准多边形（一个矩形）。 */
const BASE_RING: number[][] = [
  [106, 29],
  [112, 29],
  [112, 34],
  [106, 34],
  [106, 29],
];

/** 平移目标点（默认与基准重合，即不平移）。 */
let target: LonLat | null = null;

/** 重绘基准多边形与平移结果。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  const base = polygon([BASE_RING]);
  renderPolygonGeometry(ctx, base.geometry, { color: TURF_PALETTE.slate, fillAlpha: 0.06, outlineWidth: 1.5 });

  const baseCenter = centroid(base).geometry.coordinates as LonLat;
  addPoint(ctx, baseCenter, { color: TURF_PALETTE.cyan, pixelSize: 9, label: '原中心' });

  if (target) {
    const moveKm = distance(point(baseCenter), point(target), { units: 'kilometers' });
    const heading = bearing(point(baseCenter), point(target));
    const moved = transformTranslate(base, moveKm, heading, { units: 'kilometers' });
    renderPolygonGeometry(ctx, moved.geometry, { color: TURF_PALETTE.solar, fillAlpha: 0.24, outlineWidth: 2.5 });
    addPoint(ctx, target, { color: TURF_PALETTE.rose, pixelSize: 12, label: '目标' });

    ctx.setMetrics([
      { label: '平移距离', value: formatDistance(moveKm) },
      { label: '平移方位', value: `${((heading + 360) % 360).toFixed(0)}°` },
      { label: '状态', value: '已平移' },
    ]);
  } else {
    ctx.setMetrics([{ label: '平移距离', value: '—' }, { label: '状态', value: '点击设定目标' }]);
  }
}

export const transformTranslateExample: TurfExample = {
  id: 'transform-translate',
  title: '多边形平移',
  summary: '按“距离 + 方位”把整个多边形平移到目标位置（transformTranslate），保持形状不变。',
  turfFunctions: ['transformTranslate', 'bearing', 'distance'],
  steps: ['进入后展示基准矩形与其中心', '点击地图设定平移目标点', '多边形整体平移到目标'],
  activate(ctx) {
    target = null;
    ctx.setStatus('点击地图设定目标点，将多边形整体平移过去。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    target = position;
    render(ctx);
  },
  reset(ctx) {
    target = null;
    render(ctx);
    ctx.setStatus('已复位，重新点击设定目标点。');
  },
};
