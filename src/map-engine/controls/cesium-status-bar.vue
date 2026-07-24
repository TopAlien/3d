<script setup lang="ts">
  import { onMounted, onUnmounted, ref } from 'vue'

  type CesiumModule = typeof import('cesium')
  type CesiumViewer = import('cesium').Viewer

  const props = defineProps<{
    cesium: CesiumModule
    viewer: CesiumViewer
  }>()

  /** 比例尺可用的“整齐”距离刻度（米），选取不超过目标像素宽度的最大值。 */
  const SCALE_DISTANCES = [
    1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 20000, 30000,
    50000, 100000, 200000, 300000, 500000, 1000000, 2000000, 3000000, 5000000, 10000000
  ]

  /** 比例尺目标最大像素宽度。 */
  const SCALE_MAX_WIDTH_PX = 120

  /** 相机状态、比例尺刷新间隔（毫秒）。 */
  const STATE_REFRESH_INTERVAL = 200

  /** FPS/帧时间采样窗口（毫秒）。 */
  const FPS_SAMPLE_INTERVAL = 500

  const longitudeText = ref('--')
  const latitudeText = ref('--')
  const zoomLevel = ref(0)
  const headingText = ref('0.0')
  const pitchText = ref('0.0')
  const rollText = ref('0.0')
  const heightText = ref('0.00')
  const frameTimeText = ref('0.00')
  const fpsText = ref('0')
  const scaleLabel = ref('')
  const scaleWidthPx = ref(0)

  let removePostRender: (() => void) | null = null
  let canvasElement: HTMLCanvasElement | null = null

  let frameCount = 0
  let fpsSampleStart = 0
  let lastStateUpdate = 0

  onMounted(() => {
    canvasElement = props.viewer.scene.canvas
    removePostRender = props.viewer.scene.postRender.addEventListener(onPostRender)
    canvasElement.addEventListener('mousemove', onCanvasMouseMove)
    canvasElement.addEventListener('mouseleave', onCanvasMouseLeave)
  })

  onUnmounted(() => {
    if (removePostRender) {
      removePostRender()
      removePostRender = null
    }
    if (canvasElement) {
      canvasElement.removeEventListener('mousemove', onCanvasMouseMove)
      canvasElement.removeEventListener('mouseleave', onCanvasMouseLeave)
      canvasElement = null
    }
  })

  function onPostRender(): void {
    const now = performance.now()

    // FPS / 帧时间统计。
    frameCount += 1
    if (fpsSampleStart === 0) {
      fpsSampleStart = now
    }
    const sampleElapsed = now - fpsSampleStart
    if (sampleElapsed >= FPS_SAMPLE_INTERVAL) {
      fpsText.value = ((frameCount * 1000) / sampleElapsed).toFixed(0)
      frameTimeText.value = (sampleElapsed / frameCount).toFixed(2)
      frameCount = 0
      fpsSampleStart = now
    }

    // 相机状态与比例尺按较低频率刷新，避免频繁触发视图更新。
    if (now - lastStateUpdate >= STATE_REFRESH_INTERVAL) {
      lastStateUpdate = now
      updateCameraState()
      updateScaleBar()
    }
  }

  function updateCameraState(): void {
    const { cesium, viewer } = props
    const camera = viewer.scene.camera
    headingText.value = cesium.Math.toDegrees(camera.heading).toFixed(1)
    pitchText.value = cesium.Math.toDegrees(camera.pitch).toFixed(1)
    rollText.value = cesium.Math.toDegrees(camera.roll).toFixed(1)

    const height = camera.positionCartographic.height
    heightText.value = height.toFixed(2)
    zoomLevel.value = estimateZoomLevel(height)
  }

  /** 依据视高估算的近似 web 地图层级（仅供参考显示，非瓦片真实层级）。 */
  function estimateZoomLevel(height: number): number {
    if (height <= 0) {
      return 22
    }
    const level = Math.round(Math.log2(75000000 / height))
    return Math.min(Math.max(level, 0), 22)
  }

  function updateScaleBar(): void {
    const { cesium, viewer } = props
    const scene = viewer.scene
    const canvas = scene.canvas
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width < 40 || height < 40) {
      scaleWidthPx.value = 0
      return
    }

    const ellipsoid = scene.globe.ellipsoid
    const midY = Math.round(height / 2)
    const left = scene.camera.pickEllipsoid(
      new cesium.Cartesian2(width / 2 - 50, midY),
      ellipsoid
    )
    const right = scene.camera.pickEllipsoid(
      new cesium.Cartesian2(width / 2 + 50, midY),
      ellipsoid
    )
    if (!left || !right) {
      scaleWidthPx.value = 0
      return
    }

    const leftCarto = ellipsoid.cartesianToCartographic(left)
    const rightCarto = ellipsoid.cartesianToCartographic(right)
    const geodesic = new cesium.EllipsoidGeodesic(leftCarto, rightCarto)
    const metersPer100Px = geodesic.surfaceDistance
    if (!Number.isFinite(metersPer100Px) || metersPer100Px <= 0) {
      scaleWidthPx.value = 0
      return
    }

    const metersPerPixel = metersPer100Px / 100
    const maxDistance = metersPerPixel * SCALE_MAX_WIDTH_PX
    let picked = SCALE_DISTANCES[0]
    for (const distance of SCALE_DISTANCES) {
      if (distance <= maxDistance) {
        picked = distance
      }
    }

    scaleWidthPx.value = Math.round(picked / metersPerPixel)
    scaleLabel.value = picked >= 1000 ? `${picked / 1000} km` : `${picked} m`
  }

  function onCanvasMouseMove(event: MouseEvent): void {
    const { cesium, viewer } = props
    const scene = viewer.scene
    const rect = scene.canvas.getBoundingClientRect()
    const pixel = new cesium.Cartesian2(event.clientX - rect.left, event.clientY - rect.top)
    const cartesian = scene.camera.pickEllipsoid(pixel, scene.globe.ellipsoid)
    if (!cartesian) {
      longitudeText.value = '--'
      latitudeText.value = '--'
      return
    }
    const carto = scene.globe.ellipsoid.cartesianToCartographic(cartesian)
    longitudeText.value = cesium.Math.toDegrees(carto.longitude).toFixed(4)
    latitudeText.value = cesium.Math.toDegrees(carto.latitude).toFixed(4)
  }

  function onCanvasMouseLeave(): void {
    longitudeText.value = '--'
    latitudeText.value = '--'
  }
</script>

<template>
  <div class="status-bar" role="status" aria-label="地图状态栏">
    <div class="status-bar__group">
      <span class="status-bar__key">经度</span>
      <span class="status-bar__value">{{ longitudeText }}</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">纬度</span>
      <span class="status-bar__value">{{ latitudeText }}</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">层级</span>
      <span class="status-bar__value">{{ zoomLevel }}</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">方位</span>
      <span class="status-bar__value">{{ headingText }}°</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">俯仰</span>
      <span class="status-bar__value">{{ pitchText }}°</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">侧翻</span>
      <span class="status-bar__value">{{ rollText }}°</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__key">视高</span>
      <span class="status-bar__value">{{ heightText }}m</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__value">{{ frameTimeText }} MS</span>
    </div>
    <div class="status-bar__group">
      <span class="status-bar__value">{{ fpsText }} FPS</span>
    </div>
    <div class="status-bar__scale">
      <div class="status-bar__scale-bar" :style="{ width: `${scaleWidthPx}px` }"></div>
      <span class="status-bar__scale-label">{{ scaleLabel }}</span>
    </div>
  </div>
</template>

<style scoped>
  .status-bar {
    display: flex;
    align-items: center;
    gap: 20px;
    height: 34px;
    padding: 0 18px;
    color: var(--panel-strong, #e2e8f0);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    background: rgba(6, 10, 18, 0.82);
    border-top: 1px solid rgba(148, 163, 184, 0.2);
    backdrop-filter: blur(12px);
    overflow-x: auto;
    white-space: nowrap;
  }

  .status-bar__group {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .status-bar__key {
    color: rgba(148, 163, 184, 0.85);
    font-weight: 700;
  }

  .status-bar__value {
    min-width: 3ch;
    font-weight: 700;
  }

  .status-bar__scale {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    padding-left: 20px;
  }

  .status-bar__scale-bar {
    height: 8px;
    border: 1px solid rgba(226, 232, 240, 0.8);
    border-top: none;
    box-sizing: border-box;
  }

  .status-bar__scale-label {
    font-weight: 700;
  }
</style>
