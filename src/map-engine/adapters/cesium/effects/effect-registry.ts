import type { CesiumEffect, CesiumEffectContext, CesiumEffectFactory } from './effect-types'
import { createRainEffect } from './rain-effect'
import { createFogEffect } from './fog-effect'
import { createFireEffect } from './fire-effect'
import { createFloodEffect } from './flood-effect'
import { createExcavationEffect } from './excavation-effect'
import { createPipelineEffect } from './pipeline-effect'

/** Cesium 工具标识。 */
export type CesiumToolId = 'rain' | 'fog' | 'fire' | 'flood' | 'excavation' | 'pipeline'

/** 单个工具的定义：元数据 + 效果工厂。 */
export interface CesiumToolDefinition {
  readonly id: CesiumToolId
  readonly label: string
  readonly description: string
  readonly factory: CesiumEffectFactory
}

/** 供界面展示的工具元数据（不含工厂）。 */
export type CesiumToolMeta = Omit<CesiumToolDefinition, 'factory'>

/** 全部 Cesium 工具定义。界面按此顺序渲染。 */
export const CESIUM_TOOL_DEFINITIONS: CesiumToolDefinition[] = [
  {
    id: 'rain',
    label: '雨天场景',
    description: '屏幕空间叠加倾斜雨丝，营造下雨氛围',
    factory: createRainEffect
  },
  {
    id: 'fog',
    label: '雾天场景',
    description: '按视深做指数雾，越远越白',
    factory: createFogEffect
  },
  {
    id: 'fire',
    label: '火灾场景',
    description: '焦点处火焰 + 烟雾粒子系统',
    factory: createFireEffect
  },
  {
    id: 'flood',
    label: '洪灾模拟',
    description: '焦点区域水位随时间上涨的半透明水面',
    factory: createFloodEffect
  },
  {
    id: 'excavation',
    label: '地图下挖',
    description: '裁剪地表挖出基坑，显示坑壁与坑底',
    factory: createExcavationEffect
  },
  {
    id: 'pipeline',
    label: '地下管道渲染',
    description: '地表半透明，透视地下埋设的立体管网',
    factory: createPipelineEffect
  }
]

/** 供界面使用的工具元数据列表。 */
export const CESIUM_TOOL_META: CesiumToolMeta[] = CESIUM_TOOL_DEFINITIONS.map(
  ({ id, label, description }) => ({ id, label, description })
)

/** 为给定上下文实例化全部效果，返回按工具标识索引的映射。 */
export function createEffects(context: CesiumEffectContext): Record<CesiumToolId, CesiumEffect> {
  const effects = {} as Record<CesiumToolId, CesiumEffect>

  for (const definition of CESIUM_TOOL_DEFINITIONS) {
    effects[definition.id] = definition.factory(context)
  }

  return effects
}
