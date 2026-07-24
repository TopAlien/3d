import { lineOffset, lineString } from '@turf/turf';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 两侧偏移距离，单位公里。 */
const OFFSET_KM = 90;

/** 中心线途经点。 */
let waypoints: LonLat[] = [];

/** 重绘中心线及其左右平行偏移线。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  waypoints.forEach((waypoint, index) => {
    addPoint(ctx, waypoint, { color: TURF_PALETTE.slate, pixelSize: 7, label: `${index + 1}` });
  });

  if (waypoints.length >= 2) {
    const line = lineString(waypoints);
    addPolyline(ctx, waypoints, { color: TURF_PALETTE.solar, width: 3, glow: true });

    const left = lineOffset(line, OFFSET_KM, { units: 'kilometers' });
    const right = lineOffset(line, -OFFSET_KM, { units: 'kilometers' });
    renderLineGeometry(ctx, left.geometry, { color: TURF_PALETTE.cyan, width: 2 });
    renderLineGeometry(ctx, right.geometry, { color: TURF_PALETTE.rose, width: 2 });
  }

  ctx.setMetrics([
    { label: '途经点', value: `${waypoints.length}` },
    { label: '偏移距离', value: `±${OFFSET_KM} km` },
    { label: '状态', value: waypoints.length >= 2 ? '已生成缓冲边线' : '需 ≥2 点' },
  ]);
}

export const lineOffsetExample: TurfExample = {
  id: 'line-offset',
  title: '线平行偏移',
  summary: '对中心线生成左右两侧的平行偏移线（lineOffset），常用于道路车道、航道边界表达。',
  turfFunctions: ['lineOffset', 'lineString'],
  steps: ['依次点击放置中心线途经点', '自动生成左右两条平行线', '青/红分别为两侧偏移'],
  activate(ctx) {
    waypoints = [];
    ctx.setStatus('依次点击放置中心线，生成左右平行偏移线。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    waypoints.push(position);
    render(ctx);
  },
  reset(ctx) {
    waypoints = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置途经点。');
  },
};
