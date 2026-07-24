import { dissolve, featureCollection, polygon } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { TurfExample, TurfExampleContext } from '../example-kit';

/** 网格起点与单元尺寸。 */
const ORIGIN_LON = 104;
const ORIGIN_LAT = 29;
const CELL_DEG = 3;
const COLUMNS = 4;
const ROWS = 2;

/** 分组配色。 */
const GROUP_COLORS: Record<string, string> = { A: TURF_PALETTE.cyan, B: TURF_PALETTE.solar };

/** 是否显示融合后的结果。 */
let dissolved = false;

/** 构建带分组属性的相邻方格集合。 */
function buildCells(): Feature<Polygon>[] {
  const cells: Feature<Polygon>[] = [];

  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const lon = ORIGIN_LON + column * CELL_DEG;
      const lat = ORIGIN_LAT + row * CELL_DEG;
      const ring = [
        [lon, lat],
        [lon + CELL_DEG, lat],
        [lon + CELL_DEG, lat + CELL_DEG],
        [lon, lat + CELL_DEG],
        [lon, lat],
      ];
      const group = column < COLUMNS / 2 ? 'A' : 'B';
      cells.push(polygon([ring], { group }));
    }
  }

  return cells;
}

const cells = buildCells();

/** 重绘方格：原始态显示全部单元，融合态按分组合并。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  if (dissolved) {
    const merged = dissolve(featureCollection(cells), { propertyName: 'group' });
    merged.features.forEach((feature) => {
      const group = String(feature.properties?.group ?? 'A');
      renderPolygonGeometry(ctx, feature.geometry, { color: GROUP_COLORS[group] ?? TURF_PALETTE.violet, fillAlpha: 0.3, outlineWidth: 3 });
    });
    ctx.setMetrics([{ label: '原始单元', value: `${cells.length}` }, { label: '融合后', value: `${merged.features.length}` }, { label: '状态', value: '已融合' }]);
  } else {
    cells.forEach((cell) => {
      const group = String(cell.properties?.group ?? 'A');
      addPolygon(ctx, cell.geometry.coordinates[0], { color: GROUP_COLORS[group] ?? TURF_PALETTE.violet, fillAlpha: 0.14, outlineWidth: 1.5 });
    });
    ctx.setMetrics([{ label: '原始单元', value: `${cells.length}` }, { label: '分组', value: 'A / B' }, { label: '状态', value: '点击融合' }]);
  }

  ctx.setStatus(dissolved ? '已按分组融合相邻同组单元。点击地图切回原始态。' : '点击地图按分组融合相邻单元。');
}

export const dissolveExample: TurfExample = {
  id: 'dissolve',
  title: '同组多边形融合',
  summary: '把带相同分组属性且相邻的多边形融合为整体（dissolve），常用于行政区合并、图斑归并。',
  turfFunctions: ['dissolve', 'featureCollection'],
  steps: ['进入后展示按 A/B 分组的方格', '点击地图执行分组融合', '再次点击切回原始单元'],
  activate(ctx) {
    dissolved = false;
    render(ctx);
    flyTo(ctx, 110, 32, 6_400_000);
  },
  handleClick(ctx) {
    dissolved = !dissolved;
    render(ctx);
  },
  reset(ctx) {
    dissolved = false;
    render(ctx);
  },
};
