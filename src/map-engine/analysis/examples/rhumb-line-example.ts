import { greatCircle, point, rhumbBearing, rhumbDestination, rhumbDistance } from '@turf/turf';
import { formatBearing, formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { lineSegments } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 恒向线采样点数。 */
const RHUMB_SAMPLES = 64;

/** 起讫两点。 */
let endpoints: LonLat[] = [];

/** 沿恒定方位角采样出恒向线（洛克索姆线）坐标。 */
function buildRhumbLine(start: LonLat, end: LonLat): number[][] {
  const startFeature = point(start);
  const bearing = rhumbBearing(startFeature, point(end));
  const totalKm = rhumbDistance(startFeature, point(end), { units: 'kilometers' });
  const coordinates: number[][] = [];

  for (let step = 0; step <= RHUMB_SAMPLES; step += 1) {
    const distance = (totalKm * step) / RHUMB_SAMPLES;
    coordinates.push(rhumbDestination(startFeature, distance, bearing, { units: 'kilometers' }).geometry.coordinates);
  }

  return coordinates;
}

/** 重绘起讫点、恒向线与大圆航线对比。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  endpoints.forEach((position, index) => {
    addPoint(ctx, position, { color: index === 0 ? TURF_PALETTE.solar : TURF_PALETTE.rose, label: index === 0 ? '起点' : '终点' });
  });

  if (endpoints.length < 2) {
    ctx.setMetrics([{ label: '起点', value: endpoints[0] ? '已选' : '待选' }, { label: '终点', value: '待选' }]);
    return;
  }

  const [start, end] = endpoints;
  const rhumbLine = buildRhumbLine(start, end);
  addPolyline(ctx, rhumbLine, { color: TURF_PALETTE.solar, width: 3, glow: true });

  const arc = greatCircle(point(start), point(end), { npoints: 96 });
  for (const segment of lineSegments(arc.geometry)) {
    addPolyline(ctx, segment, { color: TURF_PALETTE.cyan, width: 2 });
  }

  ctx.setMetrics([
    { label: '恒向线距离', value: formatDistance(rhumbDistance(point(start), point(end), { units: 'kilometers' })) },
    { label: '恒定方位角', value: formatBearing(rhumbBearing(point(start), point(end))) },
    { label: '对比', value: '黄恒向/青大圆' },
  ]);
}

export const rhumbLineExample: TurfExample = {
  id: 'rhumb-line',
  title: '恒向线 vs 大圆',
  summary: '对比等方位角的恒向线（loxodrome，航海常用）与最短的大圆航线，直观看到两者路径差异。',
  turfFunctions: ['rhumbDestination', 'rhumbDistance', 'greatCircle'],
  steps: ['点击选择起点、终点', '黄线为恒定方位的恒向线', '青线为最短大圆航线'],
  activate(ctx) {
    endpoints = [];
    ctx.setStatus('依次点击起讫点，对比恒向线与大圆航线。');
    render(ctx);
    flyTo(ctx, 95, 28, 12_000_000);
  },
  handleClick(ctx, position) {
    if (endpoints.length >= 2) {
      endpoints = [];
    }
    endpoints.push(position);
    render(ctx);
  },
  reset(ctx) {
    endpoints = [];
    render(ctx);
    ctx.setStatus('已清空，重新选择起讫点。');
  },
};
