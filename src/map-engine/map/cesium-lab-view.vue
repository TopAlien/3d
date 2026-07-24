<script setup lang="ts">
  import { markRaw, onMounted, onUnmounted, ref, shallowRef } from 'vue'
  import { DEFAULT_VIEW_CENTER } from './camera'
  import { BASE_MAP_SOURCES, DEFAULT_BASE_MAP_ID } from '../layers/base-map-sources'
  import CesiumToolPanel from '../controls/cesium-tool-panel.vue'
  import CesiumStatusBar from '../controls/cesium-status-bar.vue'
  import CesiumCompass from '../controls/cesium-compass.vue'
  import CesiumNavigation from '../controls/cesium-navigation.vue'
  import {
    CESIUM_TOOL_META,
    createEffects,
    type CesiumToolId
  } from '../adapters/cesium/effects/effect-registry'
  import type { CesiumEffect } from '../adapters/cesium/effects/effect-types'

  type CesiumModule = typeof import('cesium')
  type CesiumViewer = import('cesium').Viewer

  /** Natural Earth II 离线底图相对路径（在线影像加载失败时的兜底底图）。 */
  const OFFLINE_IMAGERY_PATH = 'Assets/Textures/NaturalEarthII'

  /** 场景焦点：复用默认视角中心（呼和浩特市赛罕区）。 */
  const SCENE_FOCUS = { longitude: DEFAULT_VIEW_CENTER[0], latitude: DEFAULT_VIEW_CENTER[1] }

  /** 一套相机机位：相对焦点的南向偏移（度）、高度（米）、俯角（度，负值向下）。 */
  interface CameraFrame {
    readonly southOffset: number
    readonly height: number
    readonly pitch: number
  }

  /** 无效果时的默认俯视机位。 */
  const DEFAULT_FRAME: CameraFrame = { southOffset: 0.008, height: 820, pitch: -42 }

  /** 定位机位：正对焦点上方的顶视，用于导航组件“定位到焦点”。 */
  const LOCATE_FRAME: CameraFrame = { southOffset: 0, height: 3000, pitch: -90 }

  /**
   * 各效果启用时的推荐机位：
   * 雨/雾为屏幕效果，用较高较广视角看整片场景；火灾/洪灾贴地斜看；
   * 下挖/管道采用接近顶视（-75°）的机位，几乎垂直俯瞰基坑与地下管网，
   * 同时保留少许俯角以呈现坑壁厚度与管道埋深的立体层次。
   * 顶视时相机近乎在焦点正上方，故南向偏移收小（视线水平落点≈height/tan75°≈0.001°），让焦点居中。
   */
  const CAMERA_FRAMES: Record<CesiumToolId, CameraFrame> = {
    rain: { southOffset: 0.01, height: 1200, pitch: -24 },
    fog: { southOffset: 0.01, height: 1200, pitch: -24 },
    fire: { southOffset: 0.006, height: 520, pitch: -30 },
    flood: { southOffset: 0.006, height: 560, pitch: -30 },
    excavation: { southOffset: 0.001, height: 430, pitch: -75 },
    pipeline: { southOffset: 0.001, height: 430, pitch: -75 }
  }

  const containerElement = ref<HTMLDivElement | null>(null)
  const isLoading = ref(true)
  const sceneError = ref('')
  const activeTools = ref<CesiumToolId[]>([])

  const viewerRef = shallowRef<CesiumViewer | null>(null)
  const cesiumRef = shallowRef<CesiumModule | null>(null)

  let CesiumLibrary: CesiumModule | null = null
  let effects: Record<CesiumToolId, CesiumEffect> | null = null
  let componentIsAlive = true

  onMounted(() => {
    void initializeScene()
  })

  onUnmounted(() => {
    componentIsAlive = false
    destroyScene()
  })

  async function initializeScene() {
    if (!containerElement.value) {
      sceneError.value = 'Cesium container is missing.'
      isLoading.value = false
      return
    }

    try {
      CesiumLibrary = markRaw(await import('cesium')) as CesiumModule

      if (!componentIsAlive || !containerElement.value) {
        return
      }

      const Cesium = CesiumLibrary
      const viewer = markRaw(
        new Cesium.Viewer(containerElement.value, {
          animation: false,
          baseLayer: false,
          baseLayerPicker: false,
          fullscreenButton: false,
          geocoder: false,
          homeButton: false,
          infoBox: false,
          navigationHelpButton: false,
          sceneModePicker: false,
          selectionIndicator: false,
          timeline: false
        })
      )

      viewerRef.value = viewer
      cesiumRef.value = Cesium
      // 隐藏 Cesium ion 版权 logo 容器（右下/左下角 credit）。
      ;(viewer.cesiumWidget.creditContainer as HTMLElement).style.display = 'none'
      // 粒子系统与洪水回调依赖时钟推进，开启动画。
      viewer.clock.shouldAnimate = true

      await applyDefaultBaseMap(Cesium, viewer)

      if (!componentIsAlive) {
        return
      }

      configureCamera(Cesium, viewer)

      effects = createEffects({ Cesium, viewer, focus: SCENE_FOCUS })
      isLoading.value = false
    } catch (error) {
      sceneError.value =
        error instanceof Error ? error.message : 'Cesium lab initialization failed.'
      isLoading.value = false
    }
  }

  /** 加载默认底图源；失败时回退离线底图，保证地球始终可见。 */
  async function applyDefaultBaseMap(Cesium: CesiumModule, viewer: CesiumViewer) {
    const source = BASE_MAP_SOURCES.find(
      (item) => item.id === DEFAULT_BASE_MAP_ID && item.available
    )

    if (source) {
      try {
        for (const provider of source.createProviders(Cesium)) {
          viewer.imageryLayers.addImageryProvider(provider)
        }
        return
      } catch (error) {
        console.error('Default base map failed, falling back to offline base map.', error)
      }
    }

    const offlineImagery = await Cesium.TileMapServiceImageryProvider.fromUrl(
      Cesium.buildModuleUrl(OFFLINE_IMAGERY_PATH)
    )
    viewer.imageryLayers.addImageryProvider(offlineImagery)
  }

  /** 配置相机初始机位：默认俯视机位，正对焦点区域（瞬时定位，不做飞行）。 */
  function configureCamera(Cesium: CesiumModule, viewer: CesiumViewer) {
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 50

    viewer.camera.setView({
      destination: frameDestination(Cesium, DEFAULT_FRAME),
      orientation: frameOrientation(Cesium, DEFAULT_FRAME)
    })
  }

  /** 计算某机位对应的相机目标点。 */
  function frameDestination(Cesium: CesiumModule, frame: CameraFrame) {
    return Cesium.Cartesian3.fromDegrees(
      SCENE_FOCUS.longitude,
      SCENE_FOCUS.latitude - frame.southOffset,
      frame.height
    )
  }

  /** 计算某机位对应的相机朝向。 */
  function frameOrientation(Cesium: CesiumModule, frame: CameraFrame) {
    return {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(frame.pitch),
      roll: 0
    }
  }

  /** 平滑飞到某机位。 */
  function flyToFrame(frame: CameraFrame) {
    const Cesium = CesiumLibrary
    const viewer = viewerRef.value

    if (!Cesium || !viewer || viewer.isDestroyed()) {
      return
    }

    viewer.camera.flyTo({
      destination: frameDestination(Cesium, frame),
      orientation: frameOrientation(Cesium, frame),
      duration: 1.2
    })
  }

  /** 开关某个工具效果；启用时飞到该效果的推荐机位，让视图聚焦到可视区域。 */
  function toggleTool(id: CesiumToolId) {
    if (!effects) {
      return
    }

    const effect = effects[id]

    if (activeTools.value.includes(id)) {
      effect.disable()
      activeTools.value = activeTools.value.filter((item) => item !== id)
    } else {
      effect.enable()
      activeTools.value = [...activeTools.value, id]
      flyToFrame(CAMERA_FRAMES[id])
    }
  }

  /** 导航组件“重置视图”：飞回默认俯视机位。 */
  function handleReset() {
    flyToFrame(DEFAULT_FRAME)
  }

  /** 导航组件“定位到焦点”：飞到焦点正上方顶视。 */
  function handleLocate() {
    flyToFrame(LOCATE_FRAME)
  }

  function destroyScene() {
    if (effects) {
      for (const id of activeTools.value) {
        effects[id].disable()
      }
      effects = null
    }

    activeTools.value = []

    if (viewerRef.value && !viewerRef.value.isDestroyed()) {
      viewerRef.value.destroy()
    }

    viewerRef.value = null
    cesiumRef.value = null
    CesiumLibrary = null
  }
</script>

<template>
  <section class="cesium-lab" aria-label="Cesium 工具实验室">
    <div ref="containerElement" class="cesium-lab__canvas"></div>

    <div v-if="isLoading" class="scene-status">正在加载 Cesium 场景</div>
    <div v-else-if="sceneError" class="scene-status scene-status--error">{{ sceneError }}</div>

    <CesiumToolPanel
      v-if="!isLoading && !sceneError"
      class="cesium-lab__panel"
      :tools="CESIUM_TOOL_META"
      :active-ids="activeTools"
      @toggle="toggleTool"
    />

    <template v-if="!isLoading && !sceneError && cesiumRef && viewerRef">
      <div class="cesium-lab__nav">
        <CesiumCompass :cesium="cesiumRef" :viewer="viewerRef" />
        <CesiumNavigation
          :cesium="cesiumRef"
          :viewer="viewerRef"
          @reset="handleReset"
          @locate="handleLocate"
        />
      </div>

      <CesiumStatusBar class="cesium-lab__status" :cesium="cesiumRef" :viewer="viewerRef" />
    </template>
  </section>
</template>

<style scoped>
  .cesium-lab {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  .cesium-lab__canvas {
    position: absolute;
    inset: 0;
  }

  .cesium-lab__panel {
    position: absolute;
    top: 24px;
    right: 24px;
    bottom: 24px;
    z-index: 5;
    width: min(360px, calc(100vw - 48px));
  }

  /* 万向轮 + 缩放/重置/定位组：置于右侧工具面板左侧。 */
  .cesium-lab__nav {
    position: absolute;
    top: 24px;
    right: 400px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }

  .cesium-lab__status {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
  }

  .scene-status {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 6;
    padding: 12px 20px;
    color: var(--panel-strong, #e2e8f0);
    font-size: 14px;
    border-radius: 8px;
    background: rgba(4, 6, 12, 0.7);
    transform: translate(-50%, -50%);
  }

  .scene-status--error {
    color: #fca5a5;
  }

  @media (max-width: 1080px) {
    .cesium-lab__panel {
      top: 16px;
      right: 16px;
      bottom: 16px;
      width: min(320px, calc(100vw - 32px));
    }

    .cesium-lab__nav {
      top: 16px;
      right: 352px;
    }
  }

  @media (max-width: 760px) {
    .cesium-lab__panel {
      top: auto;
      left: 12px;
      right: 12px;
      bottom: 12px;
      width: auto;
      max-height: 50svh;
    }

    /* 小屏底部空间留给工具面板，导航组移到右上，状态栏隐藏。 */
    .cesium-lab__nav {
      top: 16px;
      right: 16px;
    }

    .cesium-lab__status {
      display: none;
    }
  }
</style>
