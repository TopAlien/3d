import { bezierSpline, lineString } from '@turf/turf';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 控制点集合。 */
let controls: LonLat[] = [];

/** 重绘控制折线与贝塞尔平滑曲线。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  controls.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.slate, pixelSize: 8, label: `${index + 1}` });
  });

  let smoothVertices = 0;

  if (controls.length >= 2) {
    addPolyline(ctx, controls, { color: TURF_PALETTE.slate, width: 1.5 });
  }

  if (controls.length >= 3) {
    const smooth = bezierSpline(lineString(controls), { resolution: 12000, sharpness: 0.9 });
    renderLineGeometry(ctx, smooth.geometry, { color: TURF_PALETTE.mint, width: 3, glow: true });
    smoothVertices = smooth.geometry.coordinates.length;
  }

  ctx.setMetrics([
    { label: '控制点', value: `${controls.length}` },
    { label: '平滑曲线点', value: controls.length >= 3 ? `${smoothVertices}` : '需 ≥3 点' },
    { label: '锐度', value: '0.9' },
  ]);
}

export const bezierSplineExample: TurfExample = {
  id: 'bezier-spline',
  title: '贝塞尔平滑曲线',
  summary: '把折线控制点转成平滑的贝塞尔样条曲线，常用于把粗糙路径美化为顺滑走线。',
  turfFunctions: ['bezierSpline', 'lineString'],
  steps: ['依次点击放置控制点', '灰色为原始折线', '绿色为平滑后的贝塞尔曲线'],
  activate(ctx) {
    controls = [];
    ctx.setStatus('依次点击放置控制点，生成平滑贝塞尔曲线。');
    render(ctx);
    flyTo(ctx, 110, 32, 5_600_000);
  },
  handleClick(ctx, position) {
    controls.push(position);
    render(ctx);
  },
  reset(ctx) {
    controls = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置控制点。');
  },
};
