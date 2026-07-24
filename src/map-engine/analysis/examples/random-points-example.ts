import { randomPoint } from '@turf/turf';
import type { BBox } from 'geojson';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 每次生成的随机点数量。 */
const POINT_COUNT = 40;
/** 以点击点为中心的半边长，单位度。 */
const HALF_SPAN_DEG = 4;

/** 最近一次生成中心。 */
let center: LonLat | null = null;

/** 在以点击点为中心的范围内生成随机点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (!center) {
    ctx.setMetrics([{ label: '状态', value: '点击设定生成中心' }]);
    return;
  }

  const box: BBox = [center[0] - HALF_SPAN_DEG, center[1] - HALF_SPAN_DEG, center[0] + HALF_SPAN_DEG, center[1] + HALF_SPAN_DEG];
  addPolygon(
    ctx,
    [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]], [box[0], box[1]]],
    { color: TURF_PALETTE.slate, fillAlpha: 0.04, outlineWidth: 1.5 },
  );

  const generated = randomPoint(POINT_COUNT, { bbox: box });
  generated.features.forEach((feature) => {
    addPoint(ctx, feature.geometry.coordinates as LonLat, { color: TURF_PALETTE.cyan, pixelSize: 7 });
  });

  addPoint(ctx, center, { color: TURF_PALETTE.solar, pixelSize: 12, label: '中心' });

  ctx.setMetrics([
    { label: '随机点数', value: `${POINT_COUNT}` },
    { label: '生成范围', value: `±${HALF_SPAN_DEG}°` },
    { label: '状态', value: '已生成' },
  ]);
}

export const randomPointsExample: TurfExample = {
  id: 'random-points',
  title: '随机点生成',
  summary: '在以点击点为中心的边界框内随机撒点（randomPoint），常用于蒙特卡洛采样与测试数据构造。',
  turfFunctions: ['randomPoint'],
  steps: ['点击地图设定生成中心', '在中心周边范围随机撒点', '再次点击可换中心重新生成'],
  activate(ctx) {
    center = null;
    ctx.setStatus('点击设定中心，在其周边生成随机点。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_000_000);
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
