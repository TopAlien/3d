<script setup lang="ts">
  import { onMounted, onUnmounted, ref } from 'vue'

  type CesiumModule = typeof import('cesium')
  type CesiumViewer = import('cesium').Viewer
  type CesiumCartesian3 = import('cesium').Cartesian3
  type CesiumMatrix4 = import('cesium').Matrix4

  const props = defineProps<{
    cesium: CesiumModule
    viewer: CesiumViewer
  }>()

  /** 内圈半径（像素）：小于此半径视为俯仰控制区/复位按钮区，否则为方位环。 */
  const INNER_RADIUS = 28

  /** 拖拽判定为“移动”而非“点击”的像素阈值。 */
  const CLICK_MOVE_THRESHOLD = 3

  /** 俯仰拖拽灵敏度：每像素对应的弧度增量。 */
  const PITCH_DRAG_SENSITIVITY = 0.006

  /** 相机方位角（度），驱动罗盘刻度环旋转，使 N 始终指向真实北方。 */
  const headingDegrees = ref(0)

  const compassElement = ref<HTMLElement | null>(null)

  let removePostRender: (() => void) | null = null
  let lastUpdateTime = 0

  // 拖拽过程中的锁定状态：以按下瞬间的视点中心为轴，避免拖拽中参数漂移。
  let dragging = false
  let dragMode: 'heading' | 'pitch' | null = null
  let dragTransform: CesiumMatrix4 | null = null
  let dragRange = 0
  let dragStartHeading = 0
  let dragStartPitch = 0
  let dragStartClientY = 0
  let dragStartClientX = 0
  let compassCenterX = 0
  let compassCenterY = 0
  let movedDuringDrag = false

  onMounted(() => {
    const removeListener = props.viewer.scene.postRender.addEventListener(onPostRender)
    removePostRender = removeListener
  })

  onUnmounted(() => {
    if (removePostRender) {
      removePostRender()
      removePostRender = null
    }
    detachWindowListeners()
  })

  /** 节流刷新罗盘指针朝向。 */
  function onPostRender(): void {
    const now = performance.now()
    if (now - lastUpdateTime < 120) {
      return
    }
    lastUpdateTime = now
    headingDegrees.value = props.cesium.Math.toDegrees(props.viewer.scene.camera.heading)
  }

  /** 拾取屏幕中心对应的地表点，作为环绕旋转的中心轴；拾取不到时返回 null。 */
  function pickViewCenter(): CesiumCartesian3 | null {
    const { cesium, viewer } = props
    const scene = viewer.scene
    const canvas = scene.canvas
    const centerPixel = new cesium.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2)
    const ray = scene.camera.getPickRay(centerPixel)
    if (ray) {
      const picked = scene.globe.pick(ray, scene)
      if (picked) {
        return picked
      }
    }
    return scene.camera.pickEllipsoid(centerPixel, scene.globe.ellipsoid) ?? null
  }

  /** 以视点中心为轴，绝对设置相机的方位与俯仰。 */
  function applyOrientation(heading: number, pitch: number): void {
    const { cesium, viewer } = props
    if (!dragTransform) {
      return
    }
    const camera = viewer.scene.camera
    camera.lookAtTransform(
      dragTransform,
      new cesium.HeadingPitchRange(heading, pitch, dragRange)
    )
    camera.lookAtTransform(cesium.Matrix4.IDENTITY)
  }

  function beginDrag(event: MouseEvent): void {
    const element = compassElement.value
    if (!element) {
      return
    }

    const center = pickViewCenter()
    if (!center) {
      return
    }

    const { cesium, viewer } = props
    const camera = viewer.scene.camera
    dragTransform = cesium.Transforms.eastNorthUpToFixedFrame(center)
    dragRange = cesium.Cartesian3.distance(camera.positionWC, center)
    dragStartHeading = camera.heading
    dragStartPitch = camera.pitch

    const rect = element.getBoundingClientRect()
    compassCenterX = rect.left + rect.width / 2
    compassCenterY = rect.top + rect.height / 2
    const radius = Math.hypot(event.clientX - compassCenterX, event.clientY - compassCenterY)
    dragMode = radius <= INNER_RADIUS ? 'pitch' : 'heading'

    dragStartClientX = event.clientX
    dragStartClientY = event.clientY
    dragging = true
    movedDuringDrag = false

    window.addEventListener('mousemove', onDragMove)
    window.addEventListener('mouseup', endDrag)
    event.preventDefault()
  }

  function onDragMove(event: MouseEvent): void {
    if (!dragging) {
      return
    }

    if (
      Math.abs(event.clientX - dragStartClientX) > CLICK_MOVE_THRESHOLD ||
      Math.abs(event.clientY - dragStartClientY) > CLICK_MOVE_THRESHOLD
    ) {
      movedDuringDrag = true
    }

    if (dragMode === 'heading') {
      const deltaX = event.clientX - compassCenterX
      const deltaY = event.clientY - compassCenterY
      // 屏幕正上方为北，顺时针为正，与 Cesium heading 定义一致。
      const heading = Math.atan2(deltaX, -deltaY)
      applyOrientation(heading, dragStartPitch)
    } else if (dragMode === 'pitch') {
      const deltaY = event.clientY - dragStartClientY
      const pitch = clampPitch(dragStartPitch - deltaY * PITCH_DRAG_SENSITIVITY)
      applyOrientation(dragStartHeading, pitch)
    }
  }

  function endDrag(): void {
    // 在内圈按下且几乎未移动，视为点击中心：复位正北。
    if (dragMode === 'pitch' && !movedDuringDrag) {
      resetToNorth()
    }
    dragging = false
    dragMode = null
    dragTransform = null
    detachWindowListeners()
  }

  function detachWindowListeners(): void {
    window.removeEventListener('mousemove', onDragMove)
    window.removeEventListener('mouseup', endDrag)
  }

  /** 复位到正北朝向，保持当前俯仰与距离。 */
  function resetToNorth(): void {
    const center = pickViewCenter()
    if (!center) {
      return
    }
    const { cesium, viewer } = props
    const camera = viewer.scene.camera
    dragTransform = cesium.Transforms.eastNorthUpToFixedFrame(center)
    dragRange = cesium.Cartesian3.distance(camera.positionWC, center)
    applyOrientation(0, camera.pitch)
  }

  /** 限制俯仰范围，避免翻转或贴到地平线抖动。 */
  function clampPitch(pitch: number): number {
    const maxDown = -props.cesium.Math.PI_OVER_TWO + 0.02
    const maxUp = -0.05
    return Math.min(Math.max(pitch, maxDown), maxUp)
  }
</script>

<template>
  <div
    ref="compassElement"
    class="compass"
    role="group"
    aria-label="视角万向轮"
    title="拖拽外环旋转方位，内圈上下拖拽调整俯仰，点击中心复位正北"
    @mousedown="beginDrag"
  >
    <!-- 刻度环随相机方位反向旋转，使 N 恒指真实北方。 -->
    <div class="compass__ring" :style="{ transform: `rotate(${-headingDegrees}deg)` }">
      <span class="compass__label compass__label--n">N</span>
      <span class="compass__label compass__label--e">E</span>
      <span class="compass__label compass__label--s">S</span>
      <span class="compass__label compass__label--w">W</span>
      <span class="compass__needle"></span>
    </div>
    <span class="compass__center"></span>
  </div>
</template>

<style scoped>
  .compass {
    position: relative;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: radial-gradient(circle at 50% 45%, rgba(20, 28, 42, 0.9), rgba(4, 6, 12, 0.92));
    border: 1px solid rgba(148, 163, 184, 0.28);
    box-shadow: 0 10px 32px rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(10px);
    cursor: grab;
    user-select: none;
  }

  .compass:active {
    cursor: grabbing;
  }

  .compass__ring {
    position: absolute;
    inset: 0;
    will-change: transform;
  }

  .compass__label {
    position: absolute;
    left: 50%;
    color: var(--panel-strong, #cbd5e1);
    font-size: 12px;
    font-weight: 800;
    transform: translateX(-50%);
  }

  .compass__label--n {
    top: 6px;
    color: #f87171;
  }

  .compass__label--s {
    bottom: 6px;
    transform: translateX(-50%);
  }

  .compass__label--e {
    top: 50%;
    left: auto;
    right: 7px;
    transform: translateY(-50%);
  }

  .compass__label--w {
    top: 50%;
    left: 7px;
    transform: translateY(-50%);
  }

  /* 指北针：上半段红色三角，指示 N 方向。 */
  .compass__needle {
    position: absolute;
    top: 20px;
    left: 50%;
    width: 0;
    height: 0;
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-bottom: 22px solid rgba(248, 113, 113, 0.85);
    transform: translateX(-50%);
  }

  .compass__center {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: rgba(226, 232, 240, 0.9);
    border: 2px solid rgba(4, 6, 12, 0.6);
    transform: translate(-50%, -50%);
  }
</style>
