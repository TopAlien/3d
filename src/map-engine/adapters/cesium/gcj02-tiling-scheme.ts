import { gcj02ToWgs84, wgs84ToGcj02 } from '../../core/coordinate-transform'

type CesiumModule = typeof import('cesium')
type CesiumTilingScheme = import('cesium').WebMercatorTilingScheme
type CesiumCartographic = import('cesium').Cartographic
type CesiumCartesian3 = import('cesium').Cartesian3
type CesiumWebMercatorProjection = import('cesium').WebMercatorProjection

/**
 * 构造一个带 GCJ-02 纠偏的 Web 墨卡托瓦片方案，供高德等 GCJ-02 影像使用。
 *
 * 原理：Cesium 地球以 WGS-84 组织瓦片，而高德瓦片内容按 GCJ-02 排布。这里改写瓦片
 * 方案内部投影的 project / unproject —— 地理坐标进入投影前先 WGS-84→GCJ-02 加偏，
 * 反投影出来后再 GCJ-02→WGS-84 去偏。如此 Cesium 在某个 WGS-84 位置请求到的，正是
 * 高德中对应同一真实地点的瓦片，从而与 WGS-84 叠加图层对齐。
 */
export function createGcj02TilingScheme(Cesium: CesiumModule): CesiumTilingScheme {
  const tilingScheme = new Cesium.WebMercatorTilingScheme()

  // 独立的标准墨卡托投影，用于纠偏前后的实际投影计算，避免与被改写的投影相互递归。
  const baseProjection = new Cesium.WebMercatorProjection()

  // tilingScheme.projection 是内部 WebMercatorProjection 实例，改写其 project / unproject
  // 即可让 positionToTileXY、tileXYToRectangle 自动带上纠偏。此处按引擎适配需要重写方法。
  const projection = tilingScheme.projection as CesiumWebMercatorProjection & {
    project: (cartographic: CesiumCartographic, result?: CesiumCartesian3) => CesiumCartesian3
    unproject: (cartesian: CesiumCartesian3, result?: CesiumCartographic) => CesiumCartographic
  }

  projection.project = (cartographic: CesiumCartographic, result?: CesiumCartesian3) => {
    const [longitude, latitude] = wgs84ToGcj02(
      Cesium.Math.toDegrees(cartographic.longitude),
      Cesium.Math.toDegrees(cartographic.latitude)
    )
    const shifted = Cesium.Cartographic.fromDegrees(longitude, latitude, cartographic.height)
    return baseProjection.project(shifted, result)
  }

  projection.unproject = (cartesian: CesiumCartesian3, result?: CesiumCartographic) => {
    const projected = baseProjection.unproject(cartesian, result)
    const [longitude, latitude] = gcj02ToWgs84(
      Cesium.Math.toDegrees(projected.longitude),
      Cesium.Math.toDegrees(projected.latitude)
    )
    projected.longitude = Cesium.Math.toRadians(longitude)
    projected.latitude = Cesium.Math.toRadians(latitude)
    return projected
  }

  return tilingScheme
}
