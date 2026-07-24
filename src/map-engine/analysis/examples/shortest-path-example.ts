import { featureCollection, length, point, polygon, shortestPath } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定障碍多边形（需要绕行的禁区）。 */
const OBSTACLES: number[][][] = [
  [[108, 30], [113, 30], [113, 35], [108, 35], [108, 30]],
  [[116, 27], [120, 27], [120, 31], [116, 31], [116, 27]],
];

/** 起讫点。 */
let endpoints: LonLat[] = [];

/** 重绘障碍、起讫点与避障最短路径。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  OBSTACLES.forEach((ring) => addPolygon(ctx, ring, { color: TURF_PALETTE.rose, fillAlpha: 0.2, outlineWidth: 2 }));

  endpoints.forEach((position, index) => {
    addPoint(ctx, position, { color: index === 0 ? TURF_PALETTE.solar : TURF_PALETTE.emerald, label: index === 0 ? '起点' : '终点' });
  });

  if (endpoints.length < 2) {
    ctx.setMetrics([{ label: '起点', value: endpoints[0] ? '已选' : '待选' }, { label: '终点', value: '待选' }]);
    return;
  }

  const obstacleCollection = featureCollection(OBSTACLES.map((ring) => polygon([ring])));
  const path = shortestPath(point(endpoints[0]), point(endpoints[1]), {
    obstacles: obstacleCollection,
    units: 'kilometers',
    resolution: 100,
  });
  renderLineGeometry(ctx, path.geometry, { color: TURF_PALETTE.cyan, width: 4, glow: true });

  ctx.setMetrics([
    { label: '障碍区', value: `${OBSTACLES.length}` },
    { label: '绕行路径长', value: formatDistance(length(path, { units: 'kilometers' })) },
    { label: '状态', value: '已规划' },
  ]);
}

export const shortestPathExample: TurfExample = {
  id: 'shortest-path',
  title: '避障最短路径',
  summary: '在存在禁区障碍的情况下规划起讫点之间的绕行最短路径（shortestPath），如物流避障选路。',
  turfFunctions: ['shortestPath', 'polygon'],
  steps: ['红色为需要绕开的障碍禁区', '点击选择起点、再选择终点', '青线为避障后的最短路径'],
  activate(ctx) {
    endpoints = [];
    ctx.setStatus('依次点击起点、终点，规划绕开红色禁区的最短路径。');
    render(ctx);
    flyTo(ctx, 113, 32, 6_000_000);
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
