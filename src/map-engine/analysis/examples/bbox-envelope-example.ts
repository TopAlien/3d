import { area, bbox, bboxPolygon, distance, featureCollection, point } from '@turf/turf';
import { formatArea, formatDistance } from '../example-kit';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前散点集合。 */
let scatter: LonLat[] = [];

/** 重绘散点及其轴对齐包围盒。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (scatter.length >= 2) {
    const collection = featureCollection(scatter.map((position) => point(position)));
    const box = bbox(collection);
    const boxRing = bboxPolygon(box).geometry.coordinates[0];
    addPolygon(ctx, boxRing, { color: TURF_PALETTE.cyan, fillAlpha: 0.1, outlineWidth: 2 });

    const width = distance(point([box[0], box[1]]), point([box[2], box[1]]), { units: 'kilometers' });
    const height = distance(point([box[0], box[1]]), point([box[0], box[3]]), { units: 'kilometers' });

    ctx.setMetrics([
      { label: '包围盒宽', value: formatDistance(width) },
      { label: '包围盒高', value: formatDistance(height) },
      { label: '包围盒面积', value: formatArea(area(bboxPolygon(box))) },
    ]);
  } else {
    ctx.setMetrics([{ label: '散点数量', value: `${scatter.length}` }, { label: '状态', value: '需 ≥2 点' }]);
  }

  scatter.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` });
  });
}

export const bboxEnvelopeExample: TurfExample = {
  id: 'bbox-envelope',
  title: '轴对齐包围盒',
  summary: '为一组散点计算最小轴对齐包围盒（bbox），常用于快速空间索引与视野裁剪。',
  turfFunctions: ['bbox', 'bboxPolygon', 'area'],
  steps: ['点击放置至少 2 个散点', '自动生成包裹所有点的矩形包围盒', '侧栏显示宽高与面积'],
  activate(ctx) {
    scatter = [];
    ctx.setStatus('点击放置散点，实时生成轴对齐包围盒。');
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
