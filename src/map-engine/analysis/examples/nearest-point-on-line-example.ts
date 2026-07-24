import { lineString, nearestPointOnLine, point, pointToLineDistance } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定参考航路。 */
const ROUTE: number[][] = [
  [102, 28],
  [106, 33],
  [110, 29],
  [114, 35],
  [118, 30],
  [122, 34],
];

/** 最近一次点击的目标点。 */
let target: LonLat | null = null;

/** 重绘航路，并在有目标点时投影到航路最近点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  addPolyline(ctx, ROUTE, { color: TURF_PALETTE.cyan, width: 3, glow: true });

  if (!target) {
    ctx.setMetrics([{ label: '状态', value: '点击选择目标点' }]);
    return;
  }

  const line = lineString(ROUTE);
  const snapped = nearestPointOnLine(line, point(target), { units: 'kilometers' });
  const snappedCoordinates = snapped.geometry.coordinates as LonLat;
  const perpendicular = pointToLineDistance(point(target), line, { units: 'kilometers' });

  addPolyline(ctx, [target, snappedCoordinates], { color: TURF_PALETTE.rose, width: 2 });
  addPoint(ctx, target, { color: TURF_PALETTE.solar, label: '目标' });
  addPoint(ctx, snappedCoordinates, { color: TURF_PALETTE.emerald, pixelSize: 12, label: '最近点' });

  ctx.setMetrics([
    { label: '垂直距离', value: formatDistance(perpendicular) },
    { label: '沿线里程', value: formatDistance(Number(snapped.properties.location ?? 0)) },
    { label: '所在段', value: `#${Number(snapped.properties.index ?? 0) + 1}` },
  ]);
}

export const nearestPointOnLineExample: TurfExample = {
  id: 'nearest-point-on-line',
  title: '线上最近点吸附',
  summary: '把任意点投影吸附到参考航路上的最近点，并给出垂直距离与沿线里程，常用于轨迹纠偏。',
  turfFunctions: ['nearestPointOnLine', 'pointToLineDistance'],
  steps: ['进入后展示参考航路', '点击航路附近任意位置', '绿点为吸附到航路的最近点'],
  activate(ctx) {
    target = null;
    ctx.setStatus('点击航路附近的位置，投影到航路最近点。');
    render(ctx);
    flyTo(ctx, 112, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    target = position;
    render(ctx);
  },
  reset(ctx) {
    target = null;
    render(ctx);
    ctx.setStatus('已清空，重新点击选择目标点。');
  },
};
