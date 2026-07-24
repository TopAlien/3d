import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import {
  CITY_AREA_MASK_GLSL,
  CITY_EFFECT_INNER_RADIUS,
  CITY_EFFECT_OUTER_RADIUS
} from './effect-geometry'

type CesiumPostProcessStage = import('cesium').PostProcessStage

/** 雾天密度：数值越大雾越浓（按视距指数衰减）。 */
const FOG_DENSITY = 0.0006

/**
 * 雾天后期处理着色器：按每像素视深做指数雾，越远越白，
 * 并用区域遮罩把雾限制在焦点城市（呼和浩特市赛罕区）范围内，城市外不起雾。
 * depthTexture 由 Cesium 自动注入，czm_readDepth / czm_windowToEyeCoordinates 为内置函数。
 */
const FOG_FRAGMENT_SHADER = `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform vec4 fogColor;
uniform float fogDensity;
uniform vec3 focusWorldPosition;
uniform float innerRadius;
uniform float outerRadius;
in vec2 v_textureCoordinates;

${CITY_AREA_MASK_GLSL}

void main() {
  vec4 sceneColor = texture(colorTexture, v_textureCoordinates);
  float depth = czm_readDepth(depthTexture, v_textureCoordinates);
  vec4 eyeCoordinate = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth);
  float viewDistance = length(eyeCoordinate.xyz / eyeCoordinate.w);
  float fog = 1.0 - exp(-pow(viewDistance * fogDensity, 2.0));

  float areaMask = cityAreaMask(
    gl_FragCoord.xy,
    v_textureCoordinates,
    depthTexture,
    focusWorldPosition,
    innerRadius,
    outerRadius
  );

  out_FragColor = mix(sceneColor, fogColor, clamp(fog * areaMask, 0.0, 1.0));
}
`

/** 雾天场景：叠加一个基于视深的指数雾后期处理阶段，仅作用于焦点城市区域。 */
export function createFogEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  let stage: CesiumPostProcessStage | null = null

  return {
    enable() {
      if (stage) {
        return
      }

      stage = new Cesium.PostProcessStage({
        name: 'cesium-lab-fog',
        fragmentShader: FOG_FRAGMENT_SHADER,
        uniforms: {
          fogColor: new Cesium.Color(0.82, 0.85, 0.88, 1.0),
          fogDensity: FOG_DENSITY,
          focusWorldPosition: Cesium.Cartesian3.fromDegrees(focus.longitude, focus.latitude),
          innerRadius: CITY_EFFECT_INNER_RADIUS,
          outerRadius: CITY_EFFECT_OUTER_RADIUS
        }
      })
      viewer.scene.postProcessStages.add(stage)
    },
    disable() {
      if (!stage) {
        return
      }

      viewer.scene.postProcessStages.remove(stage)
      stage = null
    }
  }
}
