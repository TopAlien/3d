import type { LonLat, TurfExampleContext } from '../../core/types';
import { cssColor } from './color';
import { toCartesianArray } from './coordinate';

type CesiumEntity = import('cesium').Entity;

interface PointOptions {
  /** 点的 CSS 颜色。 */
  color: string;
  /** 像素直径，默认 11。 */
  pixelSize?: number;
  /** 可选文字标签。 */
  label?: string;
}

/** 在示例容器中添加一个始终可见的标记点。 */
export function addPoint(ctx: TurfExampleContext, position: LonLat, options: PointOptions): CesiumEntity {
  const { Cesium } = ctx;

  return ctx.dataSource.entities.add({
    position: Cesium.Cartesian3.fromDegrees(position[0], position[1]),
    point: {
      pixelSize: options.pixelSize ?? 11,
      color: cssColor(Cesium, options.color),
      outlineColor: Cesium.Color.WHITE.withAlpha(0.9),
      outlineWidth: 2,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: options.label
      ? {
          text: options.label,
          font: '600 13px Inter, system-ui, sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK.withAlpha(0.8),
          outlineWidth: 4,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        }
      : undefined,
  });
}

interface PolygonOptions {
  /** 填充与描边的 CSS 颜色。 */
  color: string;
  /** 填充透明度，默认 0.22。 */
  fillAlpha?: number;
  /** 描边线宽，默认 2。 */
  outlineWidth?: number;
}

/** 在示例容器中添加一个贴地多边形（含描边）。 */
export function addPolygon(ctx: TurfExampleContext, ring: number[][], options: PolygonOptions): CesiumEntity {
  const { Cesium } = ctx;
  const positions = toCartesianArray(Cesium, ring);

  return ctx.dataSource.entities.add({
    polygon: {
      hierarchy: new Cesium.PolygonHierarchy(positions),
      material: cssColor(Cesium, options.color, options.fillAlpha ?? 0.22),
      outline: false,
    },
    polyline: {
      positions,
      width: options.outlineWidth ?? 2,
      material: cssColor(Cesium, options.color, 0.95),
      clampToGround: true,
    },
  });
}

interface PolylineOptions {
  /** 线条 CSS 颜色。 */
  color: string;
  /** 线宽，默认 3。 */
  width?: number;
  /** 是否使用发光材质，默认 false。 */
  glow?: boolean;
}

/** 在示例容器中添加一条贴地折线（大圆/测距等使用）。 */
export function addPolyline(ctx: TurfExampleContext, coordinates: number[][], options: PolylineOptions): CesiumEntity {
  const { Cesium } = ctx;
  const material = options.glow
    ? new Cesium.PolylineGlowMaterialProperty({
        color: cssColor(Cesium, options.color, 0.95),
        glowPower: 0.2,
      })
    : cssColor(Cesium, options.color, 0.95);

  return ctx.dataSource.entities.add({
    polyline: {
      positions: toCartesianArray(Cesium, coordinates),
      width: options.width ?? 3,
      material,
      clampToGround: true,
    },
  });
}
