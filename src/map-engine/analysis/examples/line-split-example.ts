import { length, lineSplit, lineString } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 被分割的固定主航路。 */
const MAIN_LINE: number[][] = [
  [102, 31],
  [108, 34],
  [114, 30],
  [120, 33],
];
/** 分割段交替颜色。 */
const PIECE_COLORS = [TURF_PALETTE.cyan, TURF_PALETTE.solar, TURF_PALETTE.violet, TURF_PALETTE.emerald, TURF_PALETTE.rose];

/** 用户绘制的分割线顶点。 */
let splitter: LonLat[] = [];

/** 重绘主航路，并在分割线就绪后按段着色。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  splitter.forEach((position, index) => addPoint(ctx, position, { color: TURF_PALETTE.rose, pixelSize: 7, label: `${index + 1}` }));

  if (splitter.length >= 2) {
    addPolyline(ctx, splitter, { color: TURF_PALETTE.rose, width: 1.5 });
    const pieces = lineSplit(lineString(MAIN_LINE), lineString(splitter));

    pieces.features.forEach((piece, index) => {
      renderLineGeometry(ctx, piece.geometry, { color: PIECE_COLORS[index % PIECE_COLORS.length], width: 4 });
    });

    const longest = Math.max(...pieces.features.map((piece) => length(piece, { units: 'kilometers' })));
    ctx.setMetrics([
      { label: '分割段数', value: `${pieces.features.length}` },
      { label: '最长段', value: formatDistance(longest) },
      { label: '状态', value: '已分割' },
    ]);
  } else {
    addPolyline(ctx, MAIN_LINE, { color: TURF_PALETTE.slate, width: 3 });
    ctx.setMetrics([{ label: '分割线顶点', value: `${splitter.length}` }, { label: '状态', value: '需 ≥2 点' }]);
  }
}

export const lineSplitExample: TurfExample = {
  id: 'line-split',
  title: '航路按线分割',
  summary: '用一条绘制的分割线把主航路切成多段（lineSplit），各段独立着色，可用于分段管理。',
  turfFunctions: ['lineSplit', 'length'],
  steps: ['灰色为待分割的主航路', '点击绘制一条穿过它的分割线', '主航路被切成多段并分别着色'],
  activate(ctx) {
    splitter = [];
    ctx.setStatus('点击绘制分割线，穿过灰色主航路将其切段。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    splitter.push(position);
    render(ctx);
  },
  reset(ctx) {
    splitter = [];
    render(ctx);
    ctx.setStatus('已清空分割线。');
  },
};
