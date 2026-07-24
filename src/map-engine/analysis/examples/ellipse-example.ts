import { area, ellipse } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 长短半轴，单位公里。 */
const X_SEMI_AXIS_KM = 360;
const Y_SEMI_AXIS_KM = 180;
/** 每次点击叠加的旋转角步进，单位度。 */
const ANGLE_STEP = 30;

/** 已放置的椭圆中心及其旋转角。 */
let ellipses: { center: LonLat; angle: number }[] = [];

/** 重绘全部椭圆。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let totalArea = 0;

  ellipses.forEach((item) => {
    const shape = ellipse(item.center, X_SEMI_AXIS_KM, Y_SEMI_AXIS_KM, {
      units: 'kilometers',
      angle: item.angle,
      steps: 72,
    });
    renderPolygonGeometry(ctx, shape.geometry, { color: TURF_PALETTE.violet, fillAlpha: 0.16 });
    addPoint(ctx, item.center, { color: TURF_PALETTE.solar, label: `${item.angle}°` });
    totalArea += area(shape);
  });

  ctx.setMetrics([
    { label: '椭圆数量', value: `${ellipses.length}` },
    { label: '长/短半轴', value: `${X_SEMI_AXIS_KM}/${Y_SEMI_AXIS_KM}km` },
    { label: '总面积', value: ellipses.length ? formatArea(totalArea) : '—' },
  ]);
}

export const ellipseExample: TurfExample = {
  id: 'ellipse',
  title: '椭圆生成',
  summary: '以点击位置为中心生成带旋转角的椭圆，可用于误差椭圆、影响范围等表达。',
  turfFunctions: ['ellipse', 'area'],
  steps: ['点击地图放置椭圆中心', '每个椭圆旋转角递增 30°', '侧栏累计总面积'],
  activate(ctx) {
    ellipses = [];
    ctx.setStatus('点击地图放置椭圆中心，旋转角逐个递增。');
    render(ctx);
    flyTo(ctx, 108, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    ellipses.push({ center: position, angle: (ellipses.length * ANGLE_STEP) % 180 });
    render(ctx);
  },
  reset(ctx) {
    ellipses = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置椭圆中心。');
  },
};
