import { length, lineSlice, lineString, nearestPointOnLine, point } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定参考航路。 */
const ROUTE: number[][] = [
  [102, 30],
  [107, 34],
  [112, 30],
  [117, 35],
  [122, 31],
];

/** 用户选择的两个截取端点（会被吸附到航路上）。 */
let picks: LonLat[] = [];

/** 重绘航路，并在选择两点后高亮截取的子航段。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  const line = lineString(ROUTE);
  addPolyline(ctx, ROUTE, { color: TURF_PALETTE.slate, width: 2 });

  const snappedPoints = picks.map((pick) => nearestPointOnLine(line, point(pick)).geometry.coordinates as LonLat);
  snappedPoints.forEach((coordinates, index) => {
    addPoint(ctx, coordinates, { color: index === 0 ? TURF_PALETTE.solar : TURF_PALETTE.rose, label: index === 0 ? '起' : '止' });
  });

  if (snappedPoints.length === 2) {
    const slice = lineSlice(point(snappedPoints[0]), point(snappedPoints[1]), line);
    renderLineGeometry(ctx, slice.geometry, { color: TURF_PALETTE.emerald, width: 4, glow: true });
    ctx.setMetrics([
      { label: '航路全长', value: formatDistance(length(line, { units: 'kilometers' })) },
      { label: '截取段长', value: formatDistance(length(slice, { units: 'kilometers' })) },
      { label: '状态', value: '已截取' },
    ]);
  } else {
    ctx.setMetrics([{ label: '航路全长', value: formatDistance(length(line, { units: 'kilometers' })) }, { label: '状态', value: `已选 ${picks.length}/2` }]);
  }
}

export const lineSliceExample: TurfExample = {
  id: 'line-slice',
  title: '航路区间截取',
  summary: '在参考航路上选择起止两点，吸附后截取其间的子航段（lineSlice）并计算区间长度。',
  turfFunctions: ['lineSlice', 'nearestPointOnLine', 'length'],
  steps: ['进入后展示参考航路', '点击选择起点、再点击选择止点', '绿色高亮为截取出的子航段'],
  activate(ctx) {
    picks = [];
    ctx.setStatus('在航路附近点击起止两点，截取子航段。');
    render(ctx);
    flyTo(ctx, 112, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    if (picks.length >= 2) {
      picks = [];
    }
    picks.push(position);
    render(ctx);
  },
  reset(ctx) {
    picks = [];
    render(ctx);
    ctx.setStatus('已清空，重新选择起止点。');
  },
};
