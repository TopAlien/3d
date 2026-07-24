import { center, centerOfMass, centroid, polygon } from '@turf/turf';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前多边形顶点。 */
let vertices: LonLat[] = [];

/** 重绘多边形并对比三种“中心”定义。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  vertices.forEach((position, index) => addPoint(ctx, position, { color: TURF_PALETTE.slate, pixelSize: 8, label: `${index + 1}` }));

  if (vertices.length < 3) {
    ctx.setMetrics([{ label: '顶点数量', value: `${vertices.length}` }, { label: '状态', value: '需 ≥3 点' }]);
    return;
  }

  const ring = [...vertices, vertices[0]];
  const shape = polygon([ring]);
  addPolygon(ctx, ring, { color: TURF_PALETTE.slate, fillAlpha: 0.08, outlineWidth: 1.5 });

  const bboxCenter = center(shape).geometry.coordinates as LonLat;
  const geoCentroid = centroid(shape).geometry.coordinates as LonLat;
  const massCenter = centerOfMass(shape).geometry.coordinates as LonLat;

  addPoint(ctx, bboxCenter, { color: TURF_PALETTE.cyan, pixelSize: 13, label: 'center' });
  addPoint(ctx, geoCentroid, { color: TURF_PALETTE.solar, pixelSize: 13, label: 'centroid' });
  addPoint(ctx, massCenter, { color: TURF_PALETTE.rose, pixelSize: 13, label: 'massCenter' });

  ctx.setMetrics([
    { label: 'center(青)', value: '包围盒中心' },
    { label: 'centroid(黄)', value: '顶点平均' },
    { label: 'massCenter(红)', value: '质量中心' },
  ]);
}

export const centerComparisonExample: TurfExample = {
  id: 'center-comparison',
  title: '三种中心对比',
  summary: '对同一多边形对比 center（包围盒中心）、centroid（顶点均值）、centerOfMass（质量中心）差异。',
  turfFunctions: ['center', 'centroid', 'centerOfMass'],
  steps: ['依次点击勾勒多边形', '至少 3 个顶点后计算', '三种中心以不同颜色标注'],
  activate(ctx) {
    vertices = [];
    ctx.setStatus('点击勾勒多边形，对比三种“中心”的落点差异。');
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
