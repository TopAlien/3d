import { area, lineToPolygon, lineString, polygon, polygonToLine } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { TurfExample, TurfExampleContext } from '../example-kit';

/** 固定示例多边形。 */
const BASE_RING: number[][] = [
  [106, 29],
  [116, 27],
  [119, 34],
  [112, 38],
  [104, 34],
  [106, 29],
];

/** 当前显示模式：false=多边形填充，true=转为边界线。 */
let asLine = false;

/** 重绘：在“多边形填充”与“边界线”之间切换展示。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  const base = polygon([BASE_RING]);

  if (asLine) {
    const outline = polygonToLine(base);
    if ('geometry' in outline) {
      renderLineGeometry(ctx, outline.geometry, { color: TURF_PALETTE.solar, width: 3, glow: true });
    } else {
      outline.features.forEach((feature) => renderLineGeometry(ctx, feature.geometry, { color: TURF_PALETTE.solar, width: 3, glow: true }));
    }
    ctx.setStatus('已用 polygonToLine 转为边界线。点击地图切回多边形。');
    ctx.setMetrics([{ label: '当前形态', value: '边界线' }, { label: '函数', value: 'polygonToLine' }, { label: '面积', value: '—' }]);
  } else {
    addPolygon(ctx, BASE_RING, { color: TURF_PALETTE.cyan, fillAlpha: 0.2, outlineWidth: 2 });
    const restored = lineToPolygon(lineString(BASE_RING));
    ctx.setStatus('多边形形态。点击地图用 polygonToLine 转为边界线。');
    ctx.setMetrics([
      { label: '当前形态', value: '多边形' },
      { label: '函数', value: 'lineToPolygon' },
      { label: '回转面积', value: formatArea(area(restored)) },
    ]);
  }
}

export const polygonLineConvertExample: TurfExample = {
  id: 'polygon-line-convert',
  title: '面线互转',
  summary: '演示多边形与边界线之间的相互转换（polygonToLine / lineToPolygon），常用于取轮廓与闭合成面。',
  turfFunctions: ['polygonToLine', 'lineToPolygon', 'area'],
  steps: ['进入后展示填充多边形', '点击地图转为边界线', '再次点击闭合还原为多边形'],
  activate(ctx) {
    asLine = false;
    render(ctx);
    flyTo(ctx, 111, 32, 6_000_000);
  },
  handleClick(ctx) {
    asLine = !asLine;
    render(ctx);
  },
  reset(ctx) {
    asLine = false;
    render(ctx);
  },
};
