import { booleanContains, booleanIntersects, booleanOverlap, booleanWithin, circle, polygon } from '@turf/turf';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定参考区域。 */
const REGION_RING: number[][] = [
  [106, 28],
  [118, 28],
  [118, 37],
  [106, 37],
  [106, 28],
];
/** 焦点圆半径，单位公里。 */
const FOCUS_RADIUS_KM = 260;

/** 焦点圆中心。 */
let center: LonLat | null = null;

/** 把布尔判定结果转成“是/否”文案。 */
function yesNo(value: boolean): string {
  return value ? '是' : '否';
}

/** 重绘参考区域与焦点圆，并列出四种拓扑关系判定。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  const region = polygon([REGION_RING]);
  addPolygon(ctx, REGION_RING, { color: TURF_PALETTE.cyan, fillAlpha: 0.1, outlineWidth: 2 });

  if (!center) {
    ctx.setMetrics([{ label: '状态', value: '点击放置焦点圆' }]);
    return;
  }

  const focus = circle(center, FOCUS_RADIUS_KM, { units: 'kilometers', steps: 64 });
  renderPolygonGeometry(ctx, focus.geometry, { color: TURF_PALETTE.solar, fillAlpha: 0.22, outlineWidth: 2 });
  addPoint(ctx, center, { color: TURF_PALETTE.rose, pixelSize: 9 });

  ctx.setMetrics([
    { label: '区域包含圆', value: yesNo(booleanContains(region, focus)) },
    { label: '圆位于区域内', value: yesNo(booleanWithin(focus, region)) },
    { label: '部分重叠', value: yesNo(booleanOverlap(region, focus)) },
    { label: '存在相交', value: yesNo(booleanIntersects(region, focus)) },
  ]);
}

export const booleanRelationsExample: TurfExample = {
  id: 'boolean-relations',
  title: '拓扑关系判定',
  summary: '在参考区域与焦点圆之间同时判定包含、被包含、部分重叠、相交四种空间拓扑关系。',
  turfFunctions: ['booleanContains', 'booleanWithin', 'booleanOverlap', 'booleanIntersects'],
  steps: ['青色为固定参考区域', '点击地图放置焦点圆', '侧栏实时给出四种关系判定'],
  activate(ctx) {
    center = null;
    ctx.setStatus('点击地图放置焦点圆，判定它与区域的拓扑关系。');
    render(ctx);
    flyTo(ctx, 112, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    center = position;
    render(ctx);
  },
  reset(ctx) {
    center = null;
    render(ctx);
    ctx.setStatus('已清空焦点圆。');
  },
};
