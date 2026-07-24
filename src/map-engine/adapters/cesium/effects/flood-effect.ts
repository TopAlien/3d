import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import { createSquareRing } from './effect-geometry'

type CesiumEntity = import('cesium').Entity

/** 洪水覆盖范围（正方形半边长，米）。 */
const FLOOD_HALF_SIZE = 400

/** 洪水最终水位高度（米）。 */
const FLOOD_MAX_HEIGHT = 30

/** 洪水上涨速度（米/秒）。 */
const FLOOD_RISE_SPEED = 3

/** 洪灾模拟：在焦点区域生成一片随时间上涨的半透明水面。 */
export function createFloodEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  const ring = createSquareRing(Cesium, focus.longitude, focus.latitude, FLOOD_HALF_SIZE)
  let entity: CesiumEntity | null = null

  return {
    enable() {
      if (entity) {
        return
      }

      const startTime = performance.now()

      entity = viewer.entities.add({
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(ring),
          height: 0,
          // 用回调属性让水位随时间从 0 抬升到最大高度，模拟涨水。
          extrudedHeight: new Cesium.CallbackProperty(() => {
            const elapsedSeconds = (performance.now() - startTime) / 1000
            return Math.min(FLOOD_MAX_HEIGHT, elapsedSeconds * FLOOD_RISE_SPEED)
          }, false),
          material: new Cesium.Color(0.16, 0.45, 0.75, 0.55),
          outline: false
        }
      })
    },
    disable() {
      if (!entity) {
        return
      }

      viewer.entities.remove(entity)
      entity = null
    }
  }
}
