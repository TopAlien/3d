import { area, difference, featureCollection, intersect, polygon, union } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { formatArea } from '../example-kit';
import { addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { TurfExample, TurfExampleContext } from '../example-kit';

/** 第一个固定多边形（左侧矩形）。 */
const RING_A: number[][] = [
  [104, 28],
  [114, 28],
  [114, 36],
  [104, 36],
  [104, 28],
];
/** 第二个固定多边形（右侧偏上矩形，与 A 相交）。 */
const RING_B: number[][] = [
  [110, 31],
  [120, 31],
  [120, 39],
  [110, 39],
  [110, 31],
];

/** 可依次切换的布尔运算类型。 */
const OPERATIONS = [
  { id: 'overlay', label: '原始叠加' },
  { id: 'intersect', label: '交集 intersect' },
  { id: 'union', label: '并集 union' },
  { id: 'difference', label: '差集 difference' },
] as const;

/** 当前运算索引。 */
let operationIndex = 0;

/** 计算当前运算的结果几何。 */
function computeResult(operationId: string): Feature<Polygon> | null {
  const featureA = polygon([RING_A]);
  const featureB = polygon([RING_B]);

  if (operationId === 'intersect') {
    return intersect(featureCollection([featureA, featureB])) as Feature<Polygon> | null;
  }

  if (operationId === 'union') {
    return union(featureCollection([featureA, featureB])) as Feature<Polygon> | null;
  }

  if (operationId === 'difference') {
    return difference(featureCollection([featureA, featureB])) as Feature<Polygon> | null;
  }

  return null;
}

/** 依据当前运算重绘输入多边形与结果高亮。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const operation = OPERATIONS[operationIndex];
  addPolygon(ctx, RING_A, { color: TURF_PALETTE.cyan, fillAlpha: 0.1, outlineWidth: 1.5 });
  addPolygon(ctx, RING_B, { color: TURF_PALETTE.violet, fillAlpha: 0.1, outlineWidth: 1.5 });

  let resultArea = 0;

  if (operation.id !== 'overlay') {
    const result = computeResult(operation.id);

    if (result) {
      renderPolygonGeometry(ctx, result.geometry, { color: TURF_PALETTE.solar, fillAlpha: 0.4, outlineWidth: 2.5 });
      resultArea = area(result);
    }
  }

  ctx.setStatus(`当前运算：${operation.label}。点击地图切换到下一种布尔运算。`);
  ctx.setMetrics([
    { label: '当前运算', value: operation.label },
    { label: '结果面积', value: operation.id === 'overlay' ? '—' : formatArea(resultArea) },
    { label: '切换提示', value: '点击地图循环' },
  ]);
}

export const booleanOpsExample: TurfExample = {
  id: 'boolean-ops',
  title: '多边形布尔运算',
  summary: '对两个固定多边形演示交集、并集、差集三种布尔运算，点击地图循环切换运算类型。',
  turfFunctions: ['intersect', 'union', 'difference'],
  steps: ['地图上有两个相交多边形', '点击地图循环切换运算', '金色高亮为运算结果区域'],
  activate(ctx) {
    operationIndex = 0;
    render(ctx);
    flyTo(ctx, 112, 33, 6_000_000);
  },
  handleClick(ctx) {
    operationIndex = (operationIndex + 1) % OPERATIONS.length;
    render(ctx);
  },
  reset(ctx) {
    operationIndex = 0;
    render(ctx);
  },
};
