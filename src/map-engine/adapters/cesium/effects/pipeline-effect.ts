import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import { createCircleCrossSection, offsetByMeters } from './effect-geometry'

type CesiumModule = typeof import('cesium')
type CesiumEntity = import('cesium').Entity
type CesiumCartesian3 = import('cesium').Cartesian3

/** 管道埋深（米）。 */
const PIPE_DEPTH = 12

/** 管道半径（米）。 */
const PIPE_RADIUS = 1.5

/** 单条管道的定义：折线路径（东/北偏移量，米）与颜色。 */
interface PipeDefinition {
  readonly waypoints: Array<[number, number]>
  readonly color: [number, number, number]
}

/** 地下管网布局：主干管 + 支管，颜色区分。 */
const PIPE_DEFINITIONS: PipeDefinition[] = [
  { waypoints: [[-260, 0], [260, 0]], color: [0.95, 0.6, 0.15] },
  { waypoints: [[0, -260], [0, 260]], color: [0.3, 0.75, 0.95] },
  { waypoints: [[80, 0], [80, 200], [200, 200]], color: [0.4, 0.85, 0.45] }
]

/** 把某条管道的偏移折线转换为埋深处的 Cesium 世界坐标序列。埋深以地表高度 groundHeight 为基准。 */
function buildPipePositions(
  Cesium: CesiumModule,
  longitude: number,
  latitude: number,
  groundHeight: number,
  waypoints: Array<[number, number]>
): CesiumCartesian3[] {
  const flat: number[] = []
  const pipeHeight = groundHeight - PIPE_DEPTH

  for (const [east, north] of waypoints) {
    const [lon, lat] = offsetByMeters(Cesium, longitude, latitude, east, north)
    flat.push(lon, lat, pipeHeight)
  }

  return Cesium.Cartesian3.fromDegreesArrayHeights(flat)
}

/**
 * 地下管道渲染：在地下埋深处绘制若干立体管道，并把地表设为半透明以透视地下。
 * 关闭时还原地表透明度设置。
 */
export function createPipelineEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  const shape = createCircleCrossSection(Cesium, PIPE_RADIUS)
  const entities: CesiumEntity[] = []
  let previousGlobeState: {
    translucencyEnabled: boolean
    frontFaceAlpha: number
    depthTestAgainstTerrain: boolean
  } | null = null

  return {
    enable() {
      if (entities.length > 0) {
        return
      }

      const globe = viewer.scene.globe
      // 记录并调整地表状态，让地表半透明、关闭地形深度测试，从而能看见地下管道。
      previousGlobeState = {
        translucencyEnabled: globe.translucency.enabled,
        frontFaceAlpha: globe.translucency.frontFaceAlpha,
        depthTestAgainstTerrain: globe.depthTestAgainstTerrain
      }
      globe.translucency.enabled = true
      globe.translucency.frontFaceAlpha = 0.5
      globe.depthTestAgainstTerrain = false

      // 以焦点处真实地表高度为基准（未加载地形时为 0），让管道埋深贴合地表。
      const focusCartographic = Cesium.Cartographic.fromDegrees(focus.longitude, focus.latitude)
      const groundHeight = globe.getHeight(focusCartographic) ?? 0

      for (const definition of PIPE_DEFINITIONS) {
        const positions = buildPipePositions(
          Cesium,
          focus.longitude,
          focus.latitude,
          groundHeight,
          definition.waypoints
        )
        entities.push(
          viewer.entities.add({
            polylineVolume: {
              positions,
              shape,
              material: new Cesium.Color(definition.color[0], definition.color[1], definition.color[2], 1.0),
              cornerType: Cesium.CornerType.ROUNDED
            }
          })
        )
      }
    },
    disable() {
      for (const entity of entities) {
        viewer.entities.remove(entity)
      }
      entities.length = 0

      if (previousGlobeState) {
        const globe = viewer.scene.globe
        globe.translucency.enabled = previousGlobeState.translucencyEnabled
        globe.translucency.frontFaceAlpha = previousGlobeState.frontFaceAlpha
        globe.depthTestAgainstTerrain = previousGlobeState.depthTestAgainstTerrain
        previousGlobeState = null
      }
    }
  }
}
