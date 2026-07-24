import { bearing, destination, distance, midpoint, point } from '@turf/turf';
import { formatBearing, formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 起讫两点。 */
let endpoints: LonLat[] = [];

/** 重绘两点、连线、中点，以及沿方位延伸的投影终点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  endpoints.forEach((position, index) => {
    addPoint(ctx, position, { color: index === 0 ? TURF_PALETTE.solar : TURF_PALETTE.rose, label: index === 0 ? 'A' : 'B' });
  });

  if (endpoints.length < 2) {
    ctx.setMetrics([{ label: '点 A', value: endpoints[0] ? '已选' : '待选' }, { label: '点 B', value: '待选' }]);
    return;
  }

  const [a, b] = endpoints;
  const featureA = point(a);
  const featureB = point(b);
  addPolyline(ctx, [a, b], { color: TURF_PALETTE.cyan, width: 2 });

  const center = midpoint(featureA, featureB);
  addPoint(ctx, center.geometry.coordinates as LonLat, { color: TURF_PALETTE.mint, pixelSize: 12, label: '中点' });

  const heading = bearing(featureA, featureB);
  const totalKm = distance(featureA, featureB, { units: 'kilometers' });
  const projected = destination(featureA, totalKm * 1.4, heading, { units: 'kilometers' });
  addPoint(ctx, projected.geometry.coordinates as LonLat, { color: TURF_PALETTE.violet, pixelSize: 10, label: '延伸点' });
  addPolyline(ctx, [b, projected.geometry.coordinates as number[]], { color: TURF_PALETTE.violet, width: 1.5 });

  ctx.setMetrics([
    { label: 'A→B 距离', value: formatDistance(totalKm) },
    { label: '方位角', value: formatBearing(heading) },
    { label: '延伸距离', value: formatDistance(totalKm * 1.4) },
  ]);
}

export const midpointDestinationExample: TurfExample = {
  id: 'midpoint-destination',
  title: '中点与方位投影',
  summary: '求两点的地理中点，并沿两点方位角把射线延伸到指定距离处（destination）。',
  turfFunctions: ['midpoint', 'destination', 'bearing'],
  steps: ['点击选择点 A', '再点击选择点 B', '青点为中点，紫点为沿方位延伸的投影点'],
  activate(ctx) {
    endpoints = [];
    ctx.setStatus('依次点击 A、B 两点，计算中点并沿方位延伸。');
    render(ctx);
    flyTo(ctx, 108, 32, 6_000_000);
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
    ctx.setStatus('已清空，重新选择两点。');
  },
};
