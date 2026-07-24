import { randomPolygon } from '@turf/turf';
import type { BBox } from 'geojson';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 每次生成的随机多边形数量。 */
const POLYGON_COUNT = 6;
/** 以点击点为中心的半边长，单位度。 */
const HALF_SPAN_DEG = 6;

/** 最近一次生成中心。 */
let center: LonLat | null = null;

/** 在以点击点为中心的范围内生成随机多边形。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (!center) {
    ctx.setMetrics([{ label: '状态', value: '点击设定生成中心' }]);
    return;
  }

  const box: BBox = [center[0] - HALF_SPAN_DEG, center[1] - HALF_SPAN_DEG, center[0] + HALF_SPAN_DEG, center[1] + HALF_SPAN_DEG];
  const generated = randomPolygon(POLYGON_COUNT, { bbox: box, num_vertices: 8, max_radial_length: 2.5 });

  generated.features.forEach((feature) => {
    renderPolygonGeometry(ctx, feature.geometry, { color: TURF_PALETTE.violet, fillAlpha: 0.18, outlineWidth: 1.5 });
  });

  addPoint(ctx, center, { color: TURF_PALETTE.solar, pixelSize: 12, label: '中心' });

  ctx.setMetrics([
    { label: '多边形数', value: `${POLYGON_COUNT}` },
    { label: '生成范围', value: `±${HALF_SPAN_DEG}°` },
    { label: '状态', value: '已生成' },
  ]);
}

export const randomPolygonExample: TurfExample = {
  id: 'random-polygon',
  title: '随机多边形生成',
  summary: '在以点击点为中心的范围内生成一组随机多边形（randomPolygon），便于快速构造测试面数据。',
  turfFunctions: ['randomPolygon'],
  steps: ['点击地图设定生成中心', '在其周边生成随机多边形', '再次点击可换中心重新生成'],
  activate(ctx) {
    center = null;
    ctx.setStatus('点击设定中心，在其周边生成随机多边形。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    center = position;
    render(ctx);
  },
  reset(ctx) {
    center = null;
    render(ctx);
    ctx.setStatus('已清空，重新点击设定中心。');
  },
};
