import { explode, kinks, polygon } from '@turf/turf';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前多边形顶点。 */
let vertices: LonLat[] = [];

/** 重绘多边形、打散顶点，并标注自相交点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (vertices.length < 3) {
    vertices.forEach((position, index) => addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` }));
    ctx.setMetrics([{ label: '顶点数量', value: `${vertices.length}` }, { label: '状态', value: '需 ≥3 点' }]);
    return;
  }

  const ring = [...vertices, vertices[0]];
  const shape = polygon([ring]);
  addPolygon(ctx, ring, { color: TURF_PALETTE.violet, fillAlpha: 0.12, outlineWidth: 2 });

  const vertexPoints = explode(shape);
  vertexPoints.features.forEach((feature, index) => {
    addPoint(ctx, feature.geometry.coordinates as LonLat, { color: TURF_PALETTE.cyan, pixelSize: 8, label: `${index + 1}` });
  });

  const selfIntersections = kinks(shape);
  selfIntersections.features.forEach((feature) => {
    addPoint(ctx, feature.geometry.coordinates as LonLat, { color: TURF_PALETTE.rose, pixelSize: 14, label: '自相交' });
  });

  ctx.setMetrics([
    { label: '顶点数量', value: `${vertices.length}` },
    { label: '打散顶点', value: `${vertexPoints.features.length}` },
    { label: '自相交点', value: `${selfIntersections.features.length}` },
  ]);
}

export const explodeKinksExample: TurfExample = {
  id: 'explode-kinks',
  title: '顶点打散与自相交',
  summary: '把多边形打散为独立顶点（explode）并检测自相交点（kinks），用于几何质检与拓扑排错。',
  turfFunctions: ['explode', 'kinks'],
  steps: ['依次点击勾勒多边形顶点', '青点为打散出的顶点', '若走线交叉，红点标出自相交处'],
  activate(ctx) {
    vertices = [];
    ctx.setStatus('点击勾勒多边形；若边线交叉会标注自相交点。');
    render(ctx);
    flyTo(ctx, 110, 32, 5_600_000);
  },
  handleClick(ctx, position) {
    vertices.push(position);
    render(ctx);
  },
  reset(ctx) {
    vertices = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击勾勒多边形。');
  },
};
