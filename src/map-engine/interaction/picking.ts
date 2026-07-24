import type { LonLat } from '../core/types';

type CesiumModule = typeof import('cesium');
type CesiumViewer = import('cesium').Viewer;
type CesiumCartesian2 = import('cesium').Cartesian2;

/** 将屏幕坐标转换为地球表面的 [经度, 纬度]；点击到太空返回 null。 */
export function pickLonLat(
  Cesium: CesiumModule,
  viewer: CesiumViewer,
  screenPosition: CesiumCartesian2,
): LonLat | null {
  const cartesian = viewer.camera.pickEllipsoid(screenPosition, viewer.scene.globe.ellipsoid);

  if (!cartesian) {
    return null;
  }

  const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
  const longitude = Cesium.Math.toDegrees(cartographic.longitude);
  const latitude = Cesium.Math.toDegrees(cartographic.latitude);

  return [Number(longitude.toFixed(4)), Number(latitude.toFixed(4))];
}
