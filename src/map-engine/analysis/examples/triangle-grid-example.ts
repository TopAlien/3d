import { centroid, distance, point, triangleGrid } from '@turf/turf';
import type { BBox } from 'geojson';
import { formatDistance } from '../example-kit';
import { addPoint, cssColor, flyTo, rampColor, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 网格覆盖范围。 */
const GRID_BBOX: BBox = [100, 24, 122, 40];
/** 单元边长，单位公里。 */
const CELL_SIDE_KM = 120;

interface TriangleCell {
  ring: number[][];
  center: LonLat;
}

let cells: TriangleCell[] = [];

/** 依据 bbox 预生成三角网格。 */
function buildCells(): TriangleCell[] {
  const grid = triangleGrid(GRID_BBOX, CELL_SIDE_KM, { units: 'kilometers' });
  return grid.features.map((feature) => ({
    ring: feature.geometry.coordinates[0],
    center: centroid(feature).geometry.coordinates as LonLat,
  }));
}

/** 依据到中心的距离对三角网着色。 */
function render(ctx: TurfExampleContext, origin?: LonLat): void {
  const { Cesium } = ctx;
  ctx.dataSource.entities.removeAll();

  const distances = origin ? cells.map((cell) => distance(point(origin), point(cell.center), { units: 'kilometers' })) : [];
  const maxDistance = distances.length ? Math.max(...distances) : 1;

  cells.forEach((cell, index) => {
    const positions = Cesium.Cartesian3.fromDegreesArray(cell.ring.flat());
    const color = origin
      ? rampColor(Cesium, distances[index] / maxDistance).withAlpha(0.55)
      : cssColor(Cesium, TURF_PALETTE.slate, 0.08);
    ctx.dataSource.entities.add({
      polygon: { hierarchy: new Cesium.PolygonHierarchy(positions), material: color, outline: false },
    });
  });

  if (origin) {
    addPoint(ctx, origin, { color: TURF_PALETTE.solar, label: '中心' });
  }

  ctx.setMetrics([
    { label: '三角单元', value: `${cells.length}` },
    { label: '单元边长', value: `${CELL_SIDE_KM} km` },
    { label: '最远单元', value: origin ? formatDistance(maxDistance) : '待选择中心' },
  ]);
}

export const triangleGridExample: TurfExample = {
  id: 'triangle-grid',
  title: '三角网格热力',
  summary: '在范围内铺设三角形网格，点击设定中心后按到中心距离进行冷暖热力着色。',
  turfFunctions: ['triangleGrid', 'centroid', 'distance'],
  steps: ['进入后自动铺设三角网格', '点击任意位置设为中心', '网格按到中心距离由冷到暖着色'],
  activate(ctx) {
    cells = buildCells();
    ctx.setStatus('点击设定中心点，三角网格按距离热力着色。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    render(ctx, position);
  },
  reset(ctx) {
    render(ctx);
    ctx.setStatus('已重置着色，重新点击设定中心点。');
  },
};
