import { area, convex, featureCollection, point } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前散点集合。 */
let scatter: LonLat[] = [];

/** 重绘散点，并在点数达到 3 时生成凸包。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let hullArea = 0;
  let hullVertices = 0;

  if (scatter.length >= 3) {
    const collection = featureCollection(scatter.map((position) => point(position)));
    const hull = convex(collection);

    if (hull) {
      renderPolygonGeometry(ctx, hull.geometry, { color: TURF_PALETTE.violet, fillAlpha: 0.14 });
      hullArea = area(hull);
      hullVertices =
        hull.geometry.type === 'Polygon' ? Math.max(hull.geometry.coordinates[0].length - 1, 0) : 0;
    }
  }

  scatter.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` });
  });

  ctx.setMetrics([
    { label: '散点数量', value: `${scatter.length}` },
    { label: '凸包顶点', value: scatter.length >= 3 ? `${hullVertices}` : '需 ≥3 点' },
    { label: '凸包面积', value: scatter.length >= 3 ? formatArea(hullArea) : '—' },
  ]);
}

export const convexHullExample: TurfExample = {
  id: 'convex-hull',
  title: '散点凸包',
  summary: '为一组离散点计算最小凸多边形（凸包），可用于圈定覆盖范围或异常点包络。',
  turfFunctions: ['convex', 'area'],
  steps: ['点击放置至少 3 个散点', '自动生成包裹所有点的凸包', '继续点击会扩展凸包边界'],
  activate(ctx) {
    scatter = [];
    ctx.setStatus('点击放置散点（至少 3 个），实时生成凸包边界。');
    render(ctx);
    flyTo(ctx, 110, 33, 5_200_000);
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
