type CesiumModule = typeof import('cesium');
type CesiumCartesian3 = import('cesium').Cartesian3;

/** GeoJSON 环坐标（[经度, 纬度] 数组）转换为 Cesium 展平经纬度数组。 */
function flattenLonLat(coordinates: number[][]): number[] {
  const flattened: number[] = [];

  for (const coordinate of coordinates) {
    flattened.push(coordinate[0], coordinate[1]);
  }

  return flattened;
}

/** GeoJSON 坐标序列转换为 Cesium 世界坐标数组。 */
export function toCartesianArray(Cesium: CesiumModule, coordinates: number[][]): CesiumCartesian3[] {
  return Cesium.Cartesian3.fromDegreesArray(flattenLonLat(coordinates));
}
