/**
 * 火星坐标系（GCJ-02）与 WGS-84 之间的经纬度互转。
 *
 * 国内的高德、腾讯等在线地图影像使用 GCJ-02 加偏坐标，而 Cesium 地球与本项目
 * 的 turf 叠加图层使用 WGS-84。若不纠偏，高德影像会相对真实位置偏移约 500 米。
 * 本模块提供纯数学转换，不依赖任何视图或地图引擎。
 */

/** 圆周率（与国测局加偏算法保持同一精度）。 */
const PI = 3.1415926535897932384626

/** 克拉索夫斯基椭球长半轴（米）。 */
const SEMI_MAJOR_AXIS = 6378245.0

/** 克拉索夫斯基椭球第一偏心率的平方。 */
const ECCENTRICITY_SQUARED = 0.00669342162296594323

/** 经纬度对（[经度, 纬度]，单位：度）。 */
export type LonLatDegrees = [number, number]

/** 判断坐标是否落在中国境外；境外不加偏，直接返回原值。 */
function isOutOfChina(longitude: number, latitude: number): boolean {
  return !(longitude > 73.66 && longitude < 135.05 && latitude > 3.86 && latitude < 53.55)
}

/** 加偏算法的纬度分量偏移量。 */
function transformLatitudeOffset(x: number, y: number): number {
  let offset =
    -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  offset += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  offset += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0
  offset += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0
  return offset
}

/** 加偏算法的经度分量偏移量。 */
function transformLongitudeOffset(x: number, y: number): number {
  let offset =
    300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
  offset += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  offset += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0
  offset += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0
  return offset
}

/** WGS-84 经纬度转 GCJ-02（加偏）。 */
export function wgs84ToGcj02(longitude: number, latitude: number): LonLatDegrees {
  if (isOutOfChina(longitude, latitude)) {
    return [longitude, latitude]
  }

  let deltaLatitude = transformLatitudeOffset(longitude - 105.0, latitude - 35.0)
  let deltaLongitude = transformLongitudeOffset(longitude - 105.0, latitude - 35.0)

  const radiansLatitude = (latitude / 180.0) * PI
  let magic = Math.sin(radiansLatitude)
  magic = 1 - ECCENTRICITY_SQUARED * magic * magic
  const sqrtMagic = Math.sqrt(magic)

  deltaLatitude =
    (deltaLatitude * 180.0) /
    (((SEMI_MAJOR_AXIS * (1 - ECCENTRICITY_SQUARED)) / (magic * sqrtMagic)) * PI)
  deltaLongitude =
    (deltaLongitude * 180.0) / ((SEMI_MAJOR_AXIS / sqrtMagic) * Math.cos(radiansLatitude) * PI)

  return [longitude + deltaLongitude, latitude + deltaLatitude]
}

/**
 * GCJ-02 经纬度转 WGS-84（去偏）。
 * 加偏无解析逆运算，此处用一次「粗加偏取反」近似，误差在米级，足够底图对齐使用。
 */
export function gcj02ToWgs84(longitude: number, latitude: number): LonLatDegrees {
  if (isOutOfChina(longitude, latitude)) {
    return [longitude, latitude]
  }

  const [encryptedLongitude, encryptedLatitude] = wgs84ToGcj02(longitude, latitude)
  return [longitude * 2 - encryptedLongitude, latitude * 2 - encryptedLatitude]
}
