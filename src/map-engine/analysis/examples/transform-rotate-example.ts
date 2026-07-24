import { polygon, transformRotate } from '@turf/turf';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 基准多边形（一个矩形）。 */
const BASE_RING: number[][] = [
  [108, 30],
  [116, 30],
  [116, 36],
  [108, 36],
  [108, 30],
];
/** 每次点击叠加的旋转角，单位度。 */
const ANGLE_STEP = 30;

/** 当前旋转枢轴与累计角度。 */
let pivot: LonLat = [112, 33];
let angle = 0;

/** 重绘基准多边形、枢轴与旋转结果。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  renderPolygonGeometry(ctx, polygon([BASE_RING]).geometry, { color: TURF_PALETTE.slate, fillAlpha: 0.06, outlineWidth: 1.5 });

  const rotated = transformRotate(polygon([BASE_RING]), angle, { pivot });
  renderPolygonGeometry(ctx, rotated.geometry, { color: TURF_PALETTE.solar, fillAlpha: 0.24, outlineWidth: 2.5 });
  addPoint(ctx, pivot, { color: TURF_PALETTE.rose, pixelSize: 12, label: '枢轴' });

  ctx.setStatus(`绕枢轴旋转 ${angle}°。点击地图设定新枢轴并继续旋转。`);
  ctx.setMetrics([
    { label: '累计角度', value: `${angle}°` },
    { label: '枢轴经度', value: pivot[0].toFixed(2) },
    { label: '枢轴纬度', value: pivot[1].toFixed(2) },
  ]);
}

export const transformRotateExample: TurfExample = {
  id: 'transform-rotate',
  title: '多边形旋转',
  summary: '绕指定枢轴对多边形做几何旋转（transformRotate），点击可改变枢轴并叠加旋转角。',
  turfFunctions: ['transformRotate', 'polygon'],
  steps: ['进入后展示基准矩形', '点击地图设定旋转枢轴', '每次点击叠加旋转 30°'],
  activate(ctx) {
    pivot = [112, 33];
    angle = 0;
    render(ctx);
    flyTo(ctx, 112, 33, 6_400_000);
  },
  handleClick(ctx, position) {
    pivot = position;
    angle = (angle + ANGLE_STEP) % 360;
    render(ctx);
  },
  reset(ctx) {
    pivot = [112, 33];
    angle = 0;
    render(ctx);
  },
};
