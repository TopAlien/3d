import { lineIntersect, lineString } from '@turf/turf';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定参考折线。 */
const FIXED_LINE: number[][] = [
  [102, 28],
  [110, 36],
  [118, 28],
  [122, 34],
];

/** 用户绘制的折线顶点。 */
let drawn: LonLat[] = [];

/** 重绘两条折线并标注交点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  addPolyline(ctx, FIXED_LINE, { color: TURF_PALETTE.cyan, width: 3 });

  if (drawn.length >= 2) {
    addPolyline(ctx, drawn, { color: TURF_PALETTE.solar, width: 3 });
    const crossings = lineIntersect(lineString(FIXED_LINE), lineString(drawn));
    crossings.features.forEach((crossing) => {
      addPoint(ctx, crossing.geometry.coordinates as LonLat, { color: TURF_PALETTE.rose, pixelSize: 13, label: '交点' });
    });

    ctx.setMetrics([
      { label: '绘制顶点', value: `${drawn.length}` },
      { label: '交点数量', value: `${crossings.features.length}` },
      { label: '状态', value: '已求交' },
    ]);
  } else {
    drawn.forEach((position, index) => addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 8, label: `${index + 1}` }));
    ctx.setMetrics([{ label: '绘制顶点', value: `${drawn.length}` }, { label: '状态', value: '需 ≥2 点' }]);
  }
}

export const lineIntersectExample: TurfExample = {
  id: 'line-intersect',
  title: '折线求交点',
  summary: '绘制一条折线与固定参考折线求全部交点（lineIntersect），常用于路网交叉口检测。',
  turfFunctions: ['lineIntersect', 'lineString'],
  steps: ['青色为固定参考折线', '点击绘制自己的折线', '红点标注两线所有交点'],
  activate(ctx) {
    drawn = [];
    ctx.setStatus('点击绘制折线，与青色参考线求交点。');
    render(ctx);
    flyTo(ctx, 112, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    drawn.push(position);
    render(ctx);
  },
  reset(ctx) {
    drawn = [];
    render(ctx);
    ctx.setStatus('已清空绘制折线。');
  },
};
