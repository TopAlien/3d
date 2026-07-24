type CesiumModule = typeof import('cesium')
type CesiumCartesian3 = import('cesium').Cartesian3
type CesiumCartesian2 = import('cesium').Cartesian2

/** 纬度方向每度约对应的米数。 */
const METERS_PER_LATITUDE_DEGREE = 111320

/** 按米级偏移，把中心经纬度平移到目标经纬度。east/north 为向东、向北的偏移量（米）。 */
export function offsetByMeters(
  Cesium: CesiumModule,
  longitude: number,
  latitude: number,
  east: number,
  north: number
): [number, number] {
  const metersPerLongitudeDegree =
    METERS_PER_LATITUDE_DEGREE * Math.cos(Cesium.Math.toRadians(latitude))
  return [longitude + east / metersPerLongitudeDegree, latitude + north / METERS_PER_LATITUDE_DEGREE]
}

/** 以中心经纬度为心，生成边长约 2*halfSizeMeters 的正方形环（4 个角，逆时针）。 */
export function createSquareRing(
  Cesium: CesiumModule,
  longitude: number,
  latitude: number,
  halfSizeMeters: number
): CesiumCartesian3[] {
  const corners: number[] = []
  const offsets: Array<[number, number]> = [
    [-halfSizeMeters, -halfSizeMeters],
    [halfSizeMeters, -halfSizeMeters],
    [halfSizeMeters, halfSizeMeters],
    [-halfSizeMeters, halfSizeMeters]
  ]

  for (const [east, north] of offsets) {
    const [lon, lat] = offsetByMeters(Cesium, longitude, latitude, east, north)
    corners.push(lon, lat)
  }

  return Cesium.Cartesian3.fromDegreesArray(corners)
}

/**
 * 屏幕后期效果（雨/雾）的作用范围：以焦点（呼和浩特市赛罕区）为心的内/外半径（米）。
 * 距焦点小于内半径的区域效果满强度，内外半径之间平滑淡出，外半径之外不受影响。
 */
export const CITY_EFFECT_INNER_RADIUS = 5000
export const CITY_EFFECT_OUTER_RADIUS = 8000

/**
 * 区域遮罩 GLSL 函数字符串：把当前像素按其深度反投影到世界坐标（ECEF），
 * 按到焦点的距离在 [innerRadius, outerRadius] 间平滑淡出，返回 0~1 的强度遮罩。
 * 天空等无几何像素会落在远平面、距焦点极远，遮罩自动为 0，从而只作用于焦点城市区域。
 * 依赖 Cesium 内置：czm_readDepth、czm_windowToEyeCoordinates、czm_inverseView。
 */
export const CITY_AREA_MASK_GLSL = `
float cityAreaMask(
  vec2 fragCoord,
  vec2 texCoord,
  sampler2D depthTex,
  vec3 focusWorldPosition,
  float innerRadius,
  float outerRadius
) {
  float depth = czm_readDepth(depthTex, texCoord);
  vec4 eyeCoordinate = czm_windowToEyeCoordinates(fragCoord, depth);
  vec3 worldPosition = (czm_inverseView * vec4(eyeCoordinate.xyz / eyeCoordinate.w, 1.0)).xyz;
  float distanceToFocus = length(worldPosition - focusWorldPosition);
  return 1.0 - smoothstep(innerRadius, outerRadius, distanceToFocus);
}
`

/** 生成半径为 radius 的圆形截面（供管道 PolylineVolume 使用）。 */
export function createCircleCrossSection(
  Cesium: CesiumModule,
  radius: number,
  segments = 16
): CesiumCartesian2[] {
  const shape: CesiumCartesian2[] = []

  for (let index = 0; index < segments; index += 1) {
    const angle = (2 * Math.PI * index) / segments
    shape.push(new Cesium.Cartesian2(radius * Math.cos(angle), radius * Math.sin(angle)))
  }

  return shape
}
