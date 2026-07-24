import { TURF_PALETTE } from '../../core/palette';

type CesiumModule = typeof import('cesium');
type CesiumColor = import('cesium').Color;

/** 将 CSS 颜色字符串解析为带指定透明度的 Cesium 颜色。 */
export function cssColor(Cesium: CesiumModule, css: string, alpha = 1): CesiumColor {
  return Cesium.Color.fromCssColorString(css).withAlpha(alpha);
}

/** 依据数值区间生成从冷色到暖色的过渡颜色，用于网格/热力着色。 */
export function rampColor(Cesium: CesiumModule, ratio: number): CesiumColor {
  const clamped = Math.min(Math.max(ratio, 0), 1);
  const cold = Cesium.Color.fromCssColorString(TURF_PALETTE.cyan);
  const warm = Cesium.Color.fromCssColorString(TURF_PALETTE.rose);

  return Cesium.Color.lerp(cold, warm, clamped, new Cesium.Color());
}
