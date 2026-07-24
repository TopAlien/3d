import { featureCollection, point, tin } from '@turf/turf';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { addPolygon } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前散点集合。 */
let scatter: LonLat[] = [];

/** 重绘散点并在点数足够时生成 TIN 三角网。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let triangleCount = 0;

  if (scatter.length >= 3) {
    const collection = featureCollection(scatter.map((position) => point(position)));
    const mesh = tin(collection);
    triangleCount = mesh.features.length;

    mesh.features.forEach((triangle) => {
      addPolygon(ctx, triangle.geometry.coordinates[0], {
        color: TURF_PALETTE.cyan,
        fillAlpha: 0.08,
        outlineWidth: 1.2,
      });
    });
  }

  scatter.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` });
  });

  ctx.setMetrics([
    { label: '散点数量', value: `${scatter.length}` },
    { label: '三角面数', value: scatter.length >= 3 ? `${triangleCount}` : '需 ≥3 点' },
    { label: '算法', value: 'Delaunay' },
  ]);
}

export const tinExample: TurfExample = {
  id: 'tin',
  title: 'TIN 三角网',
  summary: '对散点做 Delaunay 三角剖分生成不规则三角网（TIN），是地形建模与插值的基础结构。',
  turfFunctions: ['tin', 'featureCollection'],
  steps: ['点击放置至少 3 个散点', '自动生成 Delaunay 三角网', '继续加点会重新剖分'],
  activate(ctx) {
    scatter = [];
    ctx.setStatus('点击放置散点，生成 Delaunay 三角网。');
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
