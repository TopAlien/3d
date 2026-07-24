import { bearing, distance, greatCircle, point } from '@turf/turf';
import { formatBearing, formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { lineSegments } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前选择的起讫点，最多两个。 */
let endpoints: LonLat[] = [];

/** 重绘两点、大圆航线并输出距离与方位角。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  endpoints.forEach((position, index) => {
    addPoint(ctx, position, {
      color: index === 0 ? TURF_PALETTE.solar : TURF_PALETTE.rose,
      label: index === 0 ? '起点' : '终点',
    });
  });

  if (endpoints.length < 2) {
    ctx.setMetrics([
      { label: '起点', value: endpoints[0] ? '已选择' : '待选择' },
      { label: '终点', value: '待选择' },
    ]);
    return;
  }

  const [start, end] = endpoints;
  const startFeature = point(start);
  const endFeature = point(end);
  const arc = greatCircle(startFeature, endFeature, { npoints: 128 });

  for (const segment of lineSegments(arc.geometry)) {
    addPolyline(ctx, segment, { color: TURF_PALETTE.cyan, width: 3, glow: true });
  }

  const kilometers = distance(startFeature, endFeature, { units: 'kilometers' });
  const heading = bearing(startFeature, endFeature);

  ctx.setMetrics([
    { label: '大圆距离', value: formatDistance(kilometers) },
    { label: '初始方位角', value: formatBearing(heading) },
    { label: '采样点数', value: '128' },
  ]);
}

export const greatCircleExample: TurfExample = {
  id: 'great-circle',
  title: '大圆航线测距',
  summary: '连接任意两点，沿地球表面绘制最短大圆航线，并给出球面距离与初始方位角。',
  turfFunctions: ['greatCircle', 'distance', 'bearing'],
  steps: ['点击选择起点', '再点击选择终点', '侧栏显示大圆距离与方位角', '第三次点击会重新开始'],
  activate(ctx) {
    endpoints = [];
    ctx.setStatus('依次点击起点与终点，绘制两地之间的大圆航线。');
    render(ctx);
    flyTo(ctx, 90, 25, 12_000_000);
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
    ctx.setStatus('已清空，重新选择起点与终点。');
  },
};
