import type { CesiumEffect, CesiumEffectContext } from './effect-types'

type CesiumModule = typeof import('cesium')
type CesiumParticleSystem = import('cesium').ParticleSystem

/** 生成一张径向渐变贴图，作为火焰/烟雾粒子的纹理。 */
function createRadialParticleTexture(inner: string, outer: string): HTMLCanvasElement {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, inner)
    gradient.addColorStop(1, outer)
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }

  return canvas
}

/** 火灾场景：在焦点处叠加火焰与烟雾两套粒子系统。 */
export function createFireEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  const originMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(
    Cesium.Cartesian3.fromDegrees(focus.longitude, focus.latitude, 0)
  )

  let fire: CesiumParticleSystem | null = null
  let smoke: CesiumParticleSystem | null = null

  function buildFire(cesium: CesiumModule): CesiumParticleSystem {
    return new cesium.ParticleSystem({
      image: createRadialParticleTexture('rgba(255, 220, 120, 1)', 'rgba(255, 90, 0, 0)'),
      startColor: new cesium.Color(1.0, 0.65, 0.2, 1.0),
      endColor: new cesium.Color(1.0, 0.15, 0.0, 0.0),
      startScale: 1.0,
      endScale: 4.0,
      minimumParticleLife: 1.0,
      maximumParticleLife: 1.6,
      minimumSpeed: 4.0,
      maximumSpeed: 7.0,
      imageSize: new cesium.Cartesian2(6, 6),
      emissionRate: 80,
      sizeInMeters: true,
      lifetime: 16.0,
      modelMatrix: originMatrix,
      emitter: new cesium.ConeEmitter(cesium.Math.toRadians(22.0))
    })
  }

  function buildSmoke(cesium: CesiumModule): CesiumParticleSystem {
    return new cesium.ParticleSystem({
      image: createRadialParticleTexture('rgba(90, 90, 90, 0.7)', 'rgba(40, 40, 40, 0)'),
      startColor: new cesium.Color(0.35, 0.35, 0.35, 0.6),
      endColor: new cesium.Color(0.2, 0.2, 0.2, 0.0),
      startScale: 3.0,
      endScale: 12.0,
      minimumParticleLife: 2.0,
      maximumParticleLife: 3.4,
      minimumSpeed: 3.0,
      maximumSpeed: 5.0,
      imageSize: new cesium.Cartesian2(10, 10),
      emissionRate: 30,
      sizeInMeters: true,
      lifetime: 16.0,
      modelMatrix: originMatrix,
      // 烟雾发射口略高于火焰。
      emitterModelMatrix: cesium.Matrix4.fromTranslation(new cesium.Cartesian3(0, 0, 8)),
      emitter: new cesium.ConeEmitter(cesium.Math.toRadians(16.0))
    })
  }

  return {
    enable() {
      if (fire) {
        return
      }

      fire = viewer.scene.primitives.add(buildFire(Cesium)) as CesiumParticleSystem
      smoke = viewer.scene.primitives.add(buildSmoke(Cesium)) as CesiumParticleSystem
    },
    disable() {
      if (fire) {
        viewer.scene.primitives.remove(fire)
        fire = null
      }
      if (smoke) {
        viewer.scene.primitives.remove(smoke)
        smoke = null
      }
    }
  }
}
