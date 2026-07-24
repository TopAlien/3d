import { centroid, distance, hexGrid, point } from '@turf/turf';
import type { BBox } from 'geojson';
import { formatDistance } from '../example-kit';
import { addPoint, cssColor, flyTo, rampColor, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 网格覆盖范围 [minLon, minLat, maxLon, maxLat]。 */
const GRID_BBOX: BBox = [100, 24, 122, 40];
/** 单个六边形的边长，单位公里。 */
const CELL_SIDE_KM = 90;

/** 预生成的六边形单元：外环坐标与中心点。 */
interface HexCell {
  ring: number[][];
  center: LonLat;
}

let cells: HexCell[] = [];

/** 依据 bbox 预生成六边形网格及其中心点。 */
function buildCells(): HexCell[] {
  const grid = hexGrid(GRID_BBOX, CELL_SIDE_KM, { units: 'kilometers' });

  return grid.features.map((feature) => ({
    ring: feature.geometry.coordinates[0],
    center: centroid(feature).geometry.coordinates as LonLat,
  }));
}

/** 依据到指定中心的距离对网格着色；无中心时使用统一底色。 */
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
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(positions),
        material: color,
        outline: false,
      },
    });
  });

  if (origin) {
    addPoint(ctx, origin, { color: TURF_PALETTE.solar, label: '中心' });
  }

  ctx.setMetrics([
    { label: '网格单元', value: `${cells.length}` },
    { label: '单元边长', value: `${CELL_SIDE_KM} km` },
    { label: '最远单元', value: origin ? formatDistance(maxDistance) : '待选择中心' },
  ]);
}

export const hexGridExample: TurfExample = {
  id: 'hex-grid',
  title: '六边形网格热力',
  summary: '在指定范围铺设六边形网格，点击设定中心后按到中心的距离进行冷暖热力着色。',
  turfFunctions: ['hexGrid', 'centroid', 'distance'],
  steps: ['进入后自动铺设六边形网格', '点击任意位置设为中心', '网格按到中心距离由冷到暖着色'],
  activate(ctx) {
    cells = buildCells();
    ctx.setStatus('点击地图设定中心点，六边形网格按距离热力着色。');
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
