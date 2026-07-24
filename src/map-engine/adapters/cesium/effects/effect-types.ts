type CesiumModule = typeof import('cesium')
type CesiumViewer = import('cesium').Viewer

/** Cesium 效果运行所需的上下文。 */
export interface CesiumEffectContext {
  /** 动态导入的 Cesium 模块。 */
  readonly Cesium: CesiumModule
  /** 当前场景的 Cesium Viewer。 */
  readonly viewer: CesiumViewer
  /** 定点效果（火灾/洪灾/下挖/管道）的场景焦点经纬度，单位：度。 */
  readonly focus: {
    readonly longitude: number
    readonly latitude: number
  }
}

/** 单个 Cesium 效果：可开启、可关闭；关闭后必须完全还原场景，不留副作用。 */
export interface CesiumEffect {
  enable(): void
  disable(): void
}

/** 效果工厂：给定上下文创建一个效果实例。 */
export type CesiumEffectFactory = (context: CesiumEffectContext) => CesiumEffect
