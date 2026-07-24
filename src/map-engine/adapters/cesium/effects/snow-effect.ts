import type { CesiumEffect, CesiumEffectContext } from './effect-types'
import {
  CITY_AREA_MASK_GLSL,
  CITY_EFFECT_INNER_RADIUS,
  CITY_EFFECT_OUTER_RADIUS
} from './effect-geometry'

type CesiumPostProcessStage = import('cesium').PostProcessStage

/**
 * 下雪后期处理着色器：分三层网格散布飘落的雪花点，近层大而快、远层小而慢，
 * 并用区域遮罩把雪限制在焦点城市（呼和浩特市赛罕区）范围内，城市外不下雪。
 */
const SNOW_FRAGMENT_SHADER = `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform vec3 focusWorldPosition;
uniform float innerRadius;
uniform float outerRadius;
in vec2 v_textureCoordinates;

${CITY_AREA_MASK_GLSL}

float snowHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  float time = czm_frameNumber / 60.0;
  vec2 resolution = czm_viewport.zw;
  float aspect = resolution.x / resolution.y;
  vec2 uv = gl_FragCoord.xy / resolution;

  float snow = 0.0;
  for (float layer = 0.0; layer < 3.0; layer += 1.0) {
    float scale = 14.0 + layer * 10.0;
    float speed = 0.18 + layer * 0.12;
    vec2 grid = vec2(uv.x * aspect, uv.y) * scale;
    // 下落 + 侧向飘动。
    grid.y += time * speed * scale * 0.16;
    grid.x += sin(grid.y * 0.5 + layer * 3.1) * 0.5;

    vec2 cellId = floor(grid);
    vec2 cellUv = fract(grid) - 0.5;
    float rnd = snowHash(cellId + layer * 57.0);
    vec2 flakeCenter = (vec2(rnd, fract(rnd * 13.37)) - 0.5) * 0.6;
    float dist = length(cellUv - flakeCenter);
    // 仅部分格子出现雪花，近层更亮。
    float flake = smoothstep(0.09, 0.0, dist) * step(0.62, rnd);
    snow += flake * (0.55 + 0.45 * layer / 2.0);
  }

  float areaMask = cityAreaMask(
    gl_FragCoord.xy,
    v_textureCoordinates,
    depthTexture,
    focusWorldPosition,
    innerRadius,
    outerRadius
  );

  vec4 sceneColor = texture(colorTexture, v_textureCoordinates);
  out_FragColor = sceneColor + vec4(vec3(snow), 0.0) * 0.85 * areaMask;
}
`

/** 下雪场景：叠加一个雪花后期处理阶段，仅作用于焦点城市区域。 */
export function createSnowEffect({ Cesium, viewer, focus }: CesiumEffectContext): CesiumEffect {
  let stage: CesiumPostProcessStage | null = null

  return {
    enable() {
      if (stage) {
        return
      }

      stage = new Cesium.PostProcessStage({
        name: 'cesium-lab-snow',
        fragmentShader: SNOW_FRAGMENT_SHADER,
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
