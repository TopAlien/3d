import { distance, point, pointGrid } from '@turf/turf';
import type { BBox } from 'geojson';
import { formatDistance } from '../example-kit';
import { cssColor, flyTo, rampColor, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 网格覆盖范围。 */
const GRID_BBOX: BBox = [100, 24, 122, 40];
/** 点阵间距，单位公里。 */
const CELL_SIDE_KM = 90;

/** 预生成的点阵坐标。 */
let lattice: LonLat[] = [];

/** 依据 bbox 预生成规则点阵。 */
function buildLattice(): LonLat[] {
  const grid = pointGrid(GRID_BBOX, CELL_SIDE_KM, { units: 'kilometers' });
  return grid.features.map((feature) => feature.geometry.coordinates as LonLat);
}

/** 依据到中心距离对点阵着色。 */
function render(ctx: TurfExampleContext, origin?: LonLat): void {
  const { Cesium } = ctx;
  ctx.dataSource.entities.removeAll();

  const distances = origin ? lattice.map((node) => distance(point(origin), point(node), { units: 'kilometers' })) : [];
  const maxDistance = distances.length ? Math.max(...distances) : 1;

  lattice.forEach((node, index) => {
    const color = origin ? rampColor(Cesium, distances[index] / maxDistance) : cssColor(Cesium, TURF_PALETTE.slate, 0.6);
    ctx.dataSource.entities.add({
      position: Cesium.Cartesian3.fromDegrees(node[0], node[1]),
      point: { pixelSize: 6, color, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    });
  });

  if (origin) {
    ctx.dataSource.entities.add({
      position: Cesium.Cartesian3.fromDegrees(origin[0], origin[1]),
      point: {
        pixelSize: 12,
        color: Cesium.Color.fromCssColorString(TURF_PALETTE.solar),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  ctx.setMetrics([
    { label: '点阵规模', value: `${lattice.length}` },
    { label: '点阵间距', value: `${CELL_SIDE_KM} km` },
    { label: '最远点', value: origin ? formatDistance(maxDistance) : '待选择中心' },
  ]);
}

export const pointGridExample: TurfExample = {
  id: 'point-grid',
  title: '规则点阵采样',
  summary: '在范围内生成规则点阵，点击设定中心后按到中心距离对采样点冷暖着色。',
  turfFunctions: ['pointGrid', 'distance'],
  steps: ['进入后自动生成规则点阵', '点击任意位置设为中心', '采样点按距离由冷到暖着色'],
  activate(ctx) {
    lattice = buildLattice();
    ctx.setStatus('点击设定中心点，点阵按距离热力着色。');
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
