import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import { createSquareRing } from './effect-geometry'

type CesiumEntity = import('cesium').Entity

/** 基坑半边长（米）。 */
const PIT_HALF_SIZE = 300

/** 下挖深度（米）。 */
const PIT_DEPTH = 60

/**
 * 地图下挖：用 globe 裁剪多边形在地表挖出一个矩形基坑，并绘制坑壁与坑底，
 * 露出地下空间（可配合地下管道效果一起使用）。
 */
export function createExcavationEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  const ring = createSquareRing(Cesium, focus.longitude, focus.latitude, PIT_HALF_SIZE)
  // 坑壁需要闭合，故首点补到末尾。
  const wallPositions = ring.concat([ring[0]])

  let wall: CesiumEntity | null = null
  let floor: CesiumEntity | null = null
  let clippingApplied = false
  // 记录启用前的地形深度测试开关，关闭效果时还原，避免污染其他场景。
  let previousDepthTestAgainstTerrain: boolean | null = null

  return {
    enable() {
      if (clippingApplied) {
        return
      }

      const globe = viewer.scene.globe
      // 以焦点处真实地表高度为基准（未加载地形时为 0），让坑口贴合地表、坑底在其下 PIT_DEPTH 处。
      const focusCartographic = Cesium.Cartographic.fromDegrees(focus.longitude, focus.latitude)
      const groundHeight = globe.getHeight(focusCartographic) ?? 0
      const pitTopHeight = groundHeight
      const pitBottomHeight = groundHeight - PIT_DEPTH
      const maximumHeights = wallPositions.map(() => pitTopHeight)
      const minimumHeights = wallPositions.map(() => pitBottomHeight)

      // 开启地形深度测试，让坑外地表正确遮挡坑壁/坑底，坑壁与裁剪洞口贴合，形成“挖进去”的实感。
      previousDepthTestAgainstTerrain = globe.depthTestAgainstTerrain
      globe.depthTestAgainstTerrain = true

      globe.clippingPolygons = new Cesium.ClippingPolygonCollection({
        polygons: [new Cesium.ClippingPolygon({ positions: ring })],
        // 默认即裁掉多边形内部，形成向下的基坑（inverse 为 true 会反过来只保留内部、挖掉整个地球）。
        inverse: false
      })
      clippingApplied = true

      wall = viewer.entities.add({
        wall: {
          positions: wallPositions,
          maximumHeights,
          minimumHeights,
          material: new Cesium.Color(0.45, 0.34, 0.24, 1.0)
        }
      })

      floor = viewer.entities.add({
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(ring),
          height: pitBottomHeight,
          material: new Cesium.Color(0.32, 0.26, 0.2, 1.0),
          outline: false
        }
      })
    },
    disable() {
      if (clippingApplied) {
        // 置为空集合即可关闭裁剪。
        viewer.scene.globe.clippingPolygons = new Cesium.ClippingPolygonCollection()
        clippingApplied = false
      }
      if (previousDepthTestAgainstTerrain !== null) {
        viewer.scene.globe.depthTestAgainstTerrain = previousDepthTestAgainstTerrain
        previousDepthTestAgainstTerrain = null
      }
      if (wall) {
        viewer.entities.remove(wall)
        wall = null
      }
      if (floor) {
        viewer.entities.remove(floor)
        floor = null
      }
    }
  }
}
