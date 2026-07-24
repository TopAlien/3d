import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import { offsetByMeters } from './effect-geometry'

type CesiumCustomDataSource = import('cesium').CustomDataSource

/** 生成的点位数量：用 Cesium 原生点聚合可轻松承载数千点。 */
const POINT_COUNT = 4000

/** 点位分布半径（米）：以焦点为心的圆形散布范围。 */
const SPREAD_RADIUS = 8000

/** 聚合触发的屏幕像素半径：像素距离小于此值的点合并为一簇。 */
const CLUSTER_PIXEL_RANGE = 60

/** 形成一簇的最小点数。 */
const MINIMUM_CLUSTER_SIZE = 5

/**
 * 原生高性能聚合大点：向自定义数据源批量添加点位，启用 Cesium 内置聚合，
 * 按簇内点数分级设置聚合点的大小与颜色，并以标签显示计数。
 * 使用 point 图元（非图片 billboard），在大数据量下保持高帧率。
 */
export function createClusteringEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  let dataSource: CesiumCustomDataSource | null = null
  let removeClusterListener: (() => void) | null = null

  return {
    enable() {
      if (dataSource) {
        return
      }

      const source = new Cesium.CustomDataSource('cluster-points')

      for (let index = 0; index < POINT_COUNT; index += 1) {
        // 面积均匀的随机散布：半径按 sqrt 采样，避免中心过密。
        const angle = Math.random() * Math.PI * 2
        const radius = Math.sqrt(Math.random()) * SPREAD_RADIUS
        const east = Math.cos(angle) * radius
        const north = Math.sin(angle) * radius
        const [longitude, latitude] = offsetByMeters(
          Cesium,
          focus.longitude,
          focus.latitude,
          east,
          north
        )

        source.entities.add({
          position: Cesium.Cartesian3.fromDegrees(longitude, latitude),
          point: {
            pixelSize: 8,
            color: Cesium.Color.fromCssColorString('#38bdf8'),
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 1,
            // 点贴地显示，不被地形/地球遮挡。
            disableDepthTestDistance: Number.POSITIVE_INFINITY
          }
        })
      }

      viewer.dataSources.add(source)

      const clustering = source.clustering
      clustering.enabled = true
      clustering.pixelRange = CLUSTER_PIXEL_RANGE
      clustering.minimumClusterSize = MINIMUM_CLUSTER_SIZE

      removeClusterListener = clustering.clusterEvent.addEventListener(
        (clusteredEntities, cluster) => {
          const count = clusteredEntities.length

          // 用 point + label 呈现聚合簇，隐藏默认 billboard。
          cluster.billboard.show = false
          cluster.point.show = true
          cluster.point.pixelSize = count > 500 ? 36 : count > 100 ? 28 : count > 30 ? 22 : 16
          cluster.point.color =
            count > 500
              ? Cesium.Color.fromCssColorString('#ef4444')
              : count > 100
                ? Cesium.Color.fromCssColorString('#f59e0b')
                : Cesium.Color.fromCssColorString('#22c55e')
          cluster.point.outlineColor = Cesium.Color.WHITE
          cluster.point.outlineWidth = 2
          cluster.point.disableDepthTestDistance = Number.POSITIVE_INFINITY

          cluster.label.show = true
          cluster.label.text = String(count)
          cluster.label.font = 'bold 13px sans-serif'
          cluster.label.fillColor = Cesium.Color.WHITE
          cluster.label.horizontalOrigin = Cesium.HorizontalOrigin.CENTER
          cluster.label.verticalOrigin = Cesium.VerticalOrigin.CENTER
          cluster.label.disableDepthTestDistance = Number.POSITIVE_INFINITY
        }
      )
    },
    disable() {
      if (removeClusterListener) {
        removeClusterListener()
        removeClusterListener = null
      }
      if (dataSource) {
        viewer.dataSources.remove(dataSource, true)
        dataSource = null
      }
    }
  }
}
