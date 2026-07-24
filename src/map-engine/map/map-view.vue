<script setup lang="ts">
  import { computed, markRaw, onMounted, onUnmounted, ref, shallowRef } from 'vue'
  import { DEFAULT_EXAMPLE_ID, TURF_EXAMPLES, TURF_EXAMPLE_GROUPS } from '../analysis/example-registry'
  import { DEFAULT_VIEW_CENTER, DEFAULT_VIEW_HEIGHT } from './camera'
  import type { TurfExample, TurfExampleContext, TurfMetric } from '../core/types'
  import { pickLonLat } from '../interaction/picking'
  import TurfExamplePanel from '../controls/example-panel.vue'
  import BaseMapSwitcher from '../controls/base-map-switcher.vue'
  import { BASE_MAP_SOURCES, DEFAULT_BASE_MAP_ID } from '../layers/base-map-sources'

  type CesiumModule = typeof import('cesium')
  type CesiumViewer = import('cesium').Viewer
  type CesiumCustomDataSource = import('cesium').CustomDataSource
  type CesiumScreenSpaceEventHandler = import('cesium').ScreenSpaceEventHandler
  type CesiumImageryLayer = import('cesium').ImageryLayer

  /** Natural Earth II 离线底图在 Cesium 静态资源目录中的相对路径（在线影像加载失败时的兜底底图）。 */
  const OFFLINE_IMAGERY_PATH = 'Assets/Textures/NaturalEarthII'

  const containerElement = ref<HTMLDivElement | null>(null)
  const isLoading = ref(true)
  const sceneError = ref('')
  const activeId = ref(DEFAULT_EXAMPLE_ID)
  const metrics = ref<TurfMetric[]>([])
  const status = ref('')

  const viewerRef = shallowRef<CesiumViewer | null>(null)
  const inputHandlerRef = shallowRef<CesiumScreenSpaceEventHandler | null>(null)
  const dataSourceRef = shallowRef<CesiumCustomDataSource | null>(null)

  const activeBaseMapId = ref(DEFAULT_BASE_MAP_ID)
  /** 当前底图已挂载的影像图层，切换底图时据此移除旧图层。 */
  let baseMapLayers: CesiumImageryLayer[] = []

  let CesiumLibrary: CesiumModule | null = null
  let exampleContext: TurfExampleContext | null = null
  let currentExample: TurfExample | null = null
  let componentIsAlive = true

  const activeExample = computed(() => {
    const example = TURF_EXAMPLES.find((item) => item.id === activeId.value)

    if (!example) {
      throw new Error(`Unknown turf example id: ${activeId.value}`)
    }

    return example
  })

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
      await configureGlobe(Cesium, viewer)

      if (!componentIsAlive) {
        return
      }

      const dataSource = markRaw(new Cesium.CustomDataSource('turf-lab'))
      await viewer.dataSources.add(dataSource)
      dataSourceRef.value = dataSource

      exampleContext = {
        Cesium,
        viewer,
        dataSource,
        setMetrics: (nextMetrics) => {
          metrics.value = nextMetrics
        },
        setStatus: (text) => {
          status.value = text
        }
      }

      bindScenePicking(Cesium, viewer)
      activateExample(activeId.value)
      isLoading.value = false
    } catch (error) {
      sceneError.value = error instanceof Error ? error.message : 'Cesium globe initialization failed.'
      isLoading.value = false
    }
  }

  async function configureGlobe(Cesium: CesiumModule, viewer: CesiumViewer) {
    await applyBaseMap(Cesium, viewer, activeBaseMapId.value)

    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#0b1220')
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#03030a')

    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.show = true
    }

    viewer.scene.screenSpaceCameraController.enableCollisionDetection = true
    // 允许相机贴近到约 300m，才能看清城市街区、村庄与建筑。
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 300

    // 初始相机定位到默认视角中心（呼和浩特市赛罕区）。
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        DEFAULT_VIEW_CENTER[0],
        DEFAULT_VIEW_CENTER[1],
        DEFAULT_VIEW_HEIGHT
      )
    })
  }

  /**
   * 加载指定底图源：移除旧底图图层后挂载新源的影像图层；
   * 源不可用或加载失败时回退到随包发布的离线 Natural Earth II 底图，保证地球始终可见。
   */
  async function applyBaseMap(Cesium: CesiumModule, viewer: CesiumViewer, sourceId: string) {
    // 先移除当前底图图层，避免多套影像叠加。
    for (const layer of baseMapLayers) {
      viewer.imageryLayers.remove(layer, true)
    }
    baseMapLayers = []

    const source = BASE_MAP_SOURCES.find((item) => item.id === sourceId)

    if (source && source.available) {
      try {
        for (const provider of source.createProviders(Cesium)) {
          baseMapLayers.push(viewer.imageryLayers.addImageryProvider(provider))
        }
        return
      } catch (error) {
        // 在线影像加载失败时，退回离线底图，保证地球始终可见。
        console.error(`Base map "${sourceId}" failed, falling back to offline base map.`, error)
        for (const layer of baseMapLayers) {
          viewer.imageryLayers.remove(layer, true)
        }
        baseMapLayers = []
      }
    }

    const offlineImagery = await Cesium.TileMapServiceImageryProvider.fromUrl(
      Cesium.buildModuleUrl(OFFLINE_IMAGERY_PATH)
    )
    baseMapLayers.push(viewer.imageryLayers.addImageryProvider(offlineImagery))
  }

  /** 切换底图源。 */
  function switchBaseMap(sourceId: string) {
    const viewer = viewerRef.value

    if (!viewer || !CesiumLibrary || sourceId === activeBaseMapId.value) {
      return
    }

    activeBaseMapId.value = sourceId
    void applyBaseMap(CesiumLibrary, viewer, sourceId)
  }

  function bindScenePicking(Cesium: CesiumModule, viewer: CesiumViewer) {
    const handler = markRaw(new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas))

    handler.setInputAction((movement: import('cesium').ScreenSpaceEventHandler.PositionedEvent) => {
      const position = pickLonLat(Cesium, viewer, movement.position)

      if (position && currentExample?.handleClick && exampleContext) {
        currentExample.handleClick(exampleContext, position)
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

    inputHandlerRef.value = handler
  }

  function activateExample(id: string) {
    const dataSource = dataSourceRef.value

    if (!exampleContext || !dataSource) {
      return
    }

    const nextExample = TURF_EXAMPLES.find((item) => item.id === id)

    if (!nextExample) {
      throw new Error(`Unknown turf example id: ${id}`)
    }

    if (currentExample?.deactivate) {
      currentExample.deactivate(exampleContext)
    }

    dataSource.entities.removeAll()
    metrics.value = []
    status.value = ''
    currentExample = nextExample
    activeId.value = id
    nextExample.activate(exampleContext)
  }

  function selectExample(id: string) {
    if (id !== activeId.value) {
      activateExample(id)
    }
  }

  function resetExample() {
    if (currentExample?.reset && exampleContext) {
      currentExample.reset(exampleContext)
    }
  }

  function destroyScene() {
    if (currentExample?.deactivate && exampleContext) {
      currentExample.deactivate(exampleContext)
    }

    if (inputHandlerRef.value && !inputHandlerRef.value.isDestroyed()) {
      inputHandlerRef.value.destroy()
    }

    if (viewerRef.value && !viewerRef.value.isDestroyed()) {
      viewerRef.value.destroy()
    }

    inputHandlerRef.value = null
    dataSourceRef.value = null
    viewerRef.value = null
    exampleContext = null
    currentExample = null
    baseMapLayers = []
  }
</script>

<template>
  <section class="turf-lab" aria-label="Turf 地理空间分析实验室">
    <div ref="containerElement" class="turf-lab__canvas"></div>

    <div v-if="isLoading" class="scene-status">正在加载地球底图</div>
    <div v-else-if="sceneError" class="scene-status scene-status--error">{{ sceneError }}</div>

    <BaseMapSwitcher
      v-if="!isLoading && !sceneError"
      class="turf-lab__base-map"
      :sources="BASE_MAP_SOURCES"
      :active-id="activeBaseMapId"
      @select="switchBaseMap"
    />

    <TurfExamplePanel
      v-if="!isLoading && !sceneError"
      class="turf-lab__panel"
      :groups="TURF_EXAMPLE_GROUPS"
      :total-count="TURF_EXAMPLES.length"
      :active-id="activeId"
      :active-example="activeExample"
      :metrics="metrics"
      :status="status"
      @select="selectExample"
      @reset="resetExample"
    />
  </section>
</template>

<style scoped>
  .turf-lab {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  .turf-lab__canvas {
    position: absolute;
    inset: 0;
  }

  .turf-lab__base-map {
    position: absolute;
    top: 24px;
    left: 24px;
    z-index: 5;
  }

  @media (max-width: 1080px) {
    .turf-lab__base-map {
      top: 16px;
      left: 16px;
    }
  }

  @media (max-width: 760px) {
    .turf-lab__base-map {
      top: 12px;
      left: 12px;
    }
  }

  .turf-lab__panel {
    position: absolute;
    top: 24px;
    right: 24px;
    bottom: 24px;
    z-index: 5;
    width: min(392px, calc(100vw - 48px));
  }

  @media (max-width: 1080px) {
    .turf-lab__panel {
      top: 16px;
      right: 16px;
      bottom: 16px;
      width: min(360px, calc(100vw - 32px));
    }
  }

  @media (max-width: 760px) {
    .turf-lab__panel {
      top: auto;
      left: 12px;
      right: 12px;
      bottom: 12px;
      width: auto;
      max-height: 56svh;
    }
  }
</style>
