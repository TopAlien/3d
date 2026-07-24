import { convex, featureCollection, point, tesselate } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前散点集合。 */
let scatter: LonLat[] = [];

/** 重绘散点，并把其凸包三角剖分为网格。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let triangleCount = 0;

  if (scatter.length >= 3) {
    const hull = convex(featureCollection(scatter.map((position) => point(position))));

    if (hull && hull.geometry.type === 'Polygon') {
      addPolygon(ctx, hull.geometry.coordinates[0], { color: TURF_PALETTE.slate, fillAlpha: 0.04, outlineWidth: 2 });
      const triangles = tesselate(hull as Feature<Polygon>);
      triangleCount = triangles.features.length;

      triangles.features.forEach((triangle, index) => {
        addPolygon(ctx, triangle.geometry.coordinates[0], {
          color: index % 2 === 0 ? TURF_PALETTE.cyan : TURF_PALETTE.violet,
          fillAlpha: 0.16,
          outlineWidth: 1,
        });
      });
    }
  }

  scatter.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` });
  });

  ctx.setMetrics([
    { label: '散点数量', value: `${scatter.length}` },
    { label: '三角面数', value: scatter.length >= 3 ? `${triangleCount}` : '需 ≥3 点' },
    { label: '对象', value: '凸包三角化' },
  ]);
}

export const tesselateExample: TurfExample = {
  id: 'tesselate',
  title: '多边形三角剖分',
  summary: '把散点凸包三角剖分（tesselate）为三角面网格，是 3D 渲染与有限元网格化的基础操作。',
  turfFunctions: ['tesselate', 'convex'],
  steps: ['点击放置至少 3 个散点', '自动生成凸包并三角剖分', '相邻三角交替着色'],
  activate(ctx) {
    scatter = [];
    ctx.setStatus('点击放置散点，对其凸包进行三角剖分。');
    render(ctx);
    flyTo(ctx, 110, 32, 5_600_000);
  },
  handleClick(ctx, position) {
    scatter.push(position);
    render(ctx);
  },
  reset(ctx) {
    scatter = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置散点。');
  },
};
