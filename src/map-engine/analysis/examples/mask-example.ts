import { mask, polygon } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { addPoint, cssColor, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 遮罩外框（限定遮罩范围，避免使用全球范围）。 */
const MASK_RECT: number[][] = [
  [98, 20],
  [128, 20],
  [128, 44],
  [98, 44],
  [98, 20],
];
/** 焦点区域半径，单位度。 */
const FOCUS_RADIUS_DEG = 3.2;

/** 焦点区域中心。 */
let center: LonLat = [112, 32];

/** 构建以中心为圆心的多边形焦点区。 */
function buildFocus(): Feature<Polygon> {
  const ring: number[][] = [];
  for (let step = 0; step <= 8; step += 1) {
    const angle = (step / 8) * Math.PI * 2;
    ring.push([center[0] + Math.cos(angle) * FOCUS_RADIUS_DEG, center[1] + Math.sin(angle) * FOCUS_RADIUS_DEG * 0.8]);
  }
  return polygon([ring]);
}

/** 渲染遮罩：焦点区外整体压暗，焦点区镂空高亮。 */
function render(ctx: TurfExampleContext): void {
  const { Cesium } = ctx;
  ctx.dataSource.entities.removeAll();

  const focus = buildFocus();
  const masked = mask(focus, polygon([MASK_RECT]));
  const coordinates = masked.geometry.coordinates;

  const outer = Cesium.Cartesian3.fromDegreesArray(coordinates[0].flat());
  const holes = coordinates.slice(1).map((ring) => new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(ring.flat())));

  ctx.dataSource.entities.add({
    polygon: {
      hierarchy: new Cesium.PolygonHierarchy(outer, holes),
      material: cssColor(Cesium, '#03030a', 0.62),
      outline: false,
    },
  });

  ctx.dataSource.entities.add({
    polyline: {
      positions: Cesium.Cartesian3.fromDegreesArray(focus.geometry.coordinates[0].flat()),
      width: 2,
      material: cssColor(Cesium, TURF_PALETTE.solar, 0.95),
      clampToGround: true,
    },
  });

  addPoint(ctx, center, { color: TURF_PALETTE.solar, pixelSize: 10, label: '焦点' });

  ctx.setMetrics([
    { label: '焦点中心', value: `${center[0].toFixed(1)},${center[1].toFixed(1)}` },
    { label: '焦点半径', value: `${FOCUS_RADIUS_DEG}°` },
    { label: '状态', value: '遮罩已生成' },
  ]);
}

export const maskExample: TurfExample = {
  id: 'mask',
  title: '区域遮罩聚焦',
  summary: '用 mask 生成“外框挖洞”多边形，把焦点区以外整体压暗，突出重点区域（聚光灯效果）。',
  turfFunctions: ['mask', 'polygon'],
  steps: ['进入后焦点区外被压暗', '点击地图移动焦点区', '焦点区始终保持镂空高亮'],
  activate(ctx) {
    center = [112, 32];
    ctx.setStatus('点击地图移动焦点区，区域外自动压暗。');
    render(ctx);
    flyTo(ctx, 112, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    center = position;
    render(ctx);
  },
  reset(ctx) {
    center = [112, 32];
    render(ctx);
    ctx.setStatus('已复位焦点区。');
  },
};
