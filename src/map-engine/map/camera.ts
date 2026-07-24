import type { LonLat, TurfExampleContext } from '../core/types';

/** 地图默认视角中心：内蒙古呼和浩特市赛罕区（经度, 纬度）。 */
export const DEFAULT_VIEW_CENTER: LonLat = [111.72, 40.79];

/** 地图默认视角相机高度（米）：约 30km，进入时即可看清呼和浩特市赛罕区城市面貌。 */
export const DEFAULT_VIEW_HEIGHT = 30_000;

/** 将相机平滑飞到指定经纬度上方的观察高度。 */
export function flyTo(ctx: TurfExampleContext, longitude: number, latitude: number, height: number): void {
  ctx.viewer.camera.flyTo({
    destination: ctx.Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
    duration: 1.1,
  });
}
