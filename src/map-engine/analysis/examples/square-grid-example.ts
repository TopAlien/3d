import { booleanPointInPolygon, point, squareGrid } from '@turf/turf';
import type { BBox } from 'geojson';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 网格覆盖范围。 */
const GRID_BBOX: BBox = [100, 24, 122, 40];
/** 单元边长，单位公里。 */
const CELL_SIDE_KM = 140;

/** 预生成的方形网格单元外环。 */
let cells: number[][][] = [];

/** 依据 bbox 预生成方形网格。 */
function buildCells(): number[][][] {
  const grid = squareGrid(GRID_BBOX, CELL_SIDE_KM, { units: 'kilometers' });
  return grid.features.map((feature) => feature.geometry.coordinates[0]);
}

/** 重绘网格；命中单元时高亮。 */
function render(ctx: TurfExampleContext, hit?: LonLat): void {
  ctx.dataSource.entities.removeAll();
  let hitIndex = -1;

  cells.forEach((ring, index) => {
    const isHit = hit ? booleanPointInPolygon(point(hit), { type: 'Polygon', coordinates: [ring] }) : false;
    if (isHit) {
      hitIndex = index;
    }
    addPolygon(ctx, ring, {
      color: isHit ? TURF_PALETTE.solar : TURF_PALETTE.slate,
      fillAlpha: isHit ? 0.5 : 0.05,
      outlineWidth: 1,
    });
  });

  if (hit) {
    addPoint(ctx, hit, { color: TURF_PALETTE.rose, pixelSize: 9 });
  }

  ctx.setMetrics([
    { label: '网格单元', value: `${cells.length}` },
    { label: '单元边长', value: `${CELL_SIDE_KM} km` },
    { label: '命中单元', value: hitIndex >= 0 ? `#${hitIndex + 1}` : '待点击' },
  ]);
}

export const squareGridExample: TurfExample = {
  id: 'square-grid',
  title: '方形网格拾取',
  summary: '在范围内铺设方形网格，点击后高亮命中该点的网格单元，是空间分箱与栅格化的基础。',
  turfFunctions: ['squareGrid', 'booleanPointInPolygon'],
  steps: ['进入后自动铺设方形网格', '点击任意位置', '金色高亮为命中的网格单元'],
  activate(ctx) {
    cells = buildCells();
    ctx.setStatus('点击地图，高亮命中该点的方形网格单元。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    render(ctx, position);
  },
  reset(ctx) {
    render(ctx);
    ctx.setStatus('已重置，重新点击拾取网格。');
  },
};
