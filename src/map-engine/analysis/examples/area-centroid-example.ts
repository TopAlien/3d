import { area, centroid, length, lineString, polygon } from '@turf/turf';
import { formatArea, formatDistance } from '../example-kit';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 当前多边形顶点集合。 */
let vertices: LonLat[] = [];

/** 将顶点闭合为环（首尾坐标一致）。 */
function toClosedRing(points: LonLat[]): number[][] {
  return [...points, points[0]];
}

/** 重绘顶点与多边形，并计算面积、周长、质心。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (vertices.length >= 3) {
    const ring = toClosedRing(vertices);
    const shape = polygon([ring]);
    addPolygon(ctx, ring, { color: TURF_PALETTE.solar, fillAlpha: 0.16, outlineWidth: 2 });

    const shapeArea = area(shape);
    const perimeter = length(lineString(ring), { units: 'kilometers' });
    const center = centroid(shape);
    const centerCoordinates = center.geometry.coordinates as LonLat;
    addPoint(ctx, centerCoordinates, { color: TURF_PALETTE.rose, pixelSize: 12, label: '质心' });

    ctx.setMetrics([
      { label: '顶点数量', value: `${vertices.length}` },
      { label: '面积', value: formatArea(shapeArea) },
      { label: '周长', value: formatDistance(perimeter) },
    ]);
  } else {
    ctx.setMetrics([
      { label: '顶点数量', value: `${vertices.length}` },
      { label: '面积', value: '需 ≥3 点' },
      { label: '周长', value: '—' },
    ]);
  }

  vertices.forEach((vertex, index) => {
    addPoint(ctx, vertex, { color: TURF_PALETTE.cyan, pixelSize: 9, label: `${index + 1}` });
  });
}

export const areaCentroidExample: TurfExample = {
  id: 'area-centroid',
  title: '面积与质心',
  summary: '按点击顺序勾勒任意多边形，实时计算其面积、周长与几何质心。',
  turfFunctions: ['area', 'length', 'centroid'],
  steps: ['按顺序点击勾勒多边形顶点', '至少 3 个顶点后开始计算', '红点为多边形几何质心'],
  activate(ctx) {
    vertices = [];
    ctx.setStatus('依次点击勾勒多边形，实时得到面积、周长与质心。');
    render(ctx);
    flyTo(ctx, 110, 32, 5_200_000);
  },
  handleClick(ctx, position) {
    vertices.push(position);
    render(ctx);
  },
  reset(ctx) {
    vertices = [];
    render(ctx);
    ctx.setStatus('已清空顶点，重新点击勾勒多边形。');
  },
};
