import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import {
  CITY_AREA_MASK_GLSL,
  CITY_EFFECT_INNER_RADIUS,
  CITY_EFFECT_OUTER_RADIUS
} from './effect-geometry'

type CesiumPostProcessStage = import('cesium').PostProcessStage

/**
 * 雨天后期处理着色器：在屏幕空间叠加倾斜的雨丝条纹，
 * 并用区域遮罩把雨丝限制在焦点城市（呼和浩特市赛罕区）范围内，城市外不显示。
 */
const RAIN_FRAGMENT_SHADER = `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform vec3 focusWorldPosition;
uniform float innerRadius;
uniform float outerRadius;
in vec2 v_textureCoordinates;

${CITY_AREA_MASK_GLSL}

float hash(float x) {
  return fract(sin(x * 133.3) * 13.5453);
}

void main() {
  float time = czm_frameNumber / 60.0;
  vec2 resolution = czm_viewport.zw;
  vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);

  float angle = 0.3;
  float s = sin(angle);
  float c = cos(angle);
  uv *= mat2(c, -s, s, c);
  uv *= length(uv + vec2(0.0, 3.0)) * 0.3 + 1.0;

  float column = hash(floor(uv.x * 90.0));
  float rain = clamp(abs(sin(18.0 * time * (1.0 - column) + uv.y * 6.0)) - 0.93, 0.0, 1.0) * 18.0;
  vec3 dropColor = vec3(0.65, 0.72, 0.8) * (1.0 - column) * rain;

  float areaMask = cityAreaMask(
    gl_FragCoord.xy,
    v_textureCoordinates,
    depthTexture,
    focusWorldPosition,
    innerRadius,
    outerRadius
  );

  vec4 sceneColor = texture(colorTexture, v_textureCoordinates);
  out_FragColor = sceneColor + vec4(dropColor, 0.0) * 0.5 * areaMask;
}
`

/** 雨天场景：叠加一个雨丝后期处理阶段，仅作用于焦点城市区域。 */
export function createRainEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  let stage: CesiumPostProcessStage | null = null

  return {
    enable() {
      if (stage) {
        return
      }

      stage = new Cesium.PostProcessStage({
        name: 'cesium-lab-rain',
        fragmentShader: RAIN_FRAGMENT_SHADER,
        uniforms: {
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
