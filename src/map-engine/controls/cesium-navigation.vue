<script setup lang="ts">
  import { Plus, Minus, RotateCcw, LocateFixed } from 'lucide-vue-next'

  type CesiumModule = typeof import('cesium')
  type CesiumViewer = import('cesium').Viewer

  const props = defineProps<{
    cesium: CesiumModule
    viewer: CesiumViewer
  }>()

  const emit = defineEmits<{
    /** 重置到默认机位。 */
    reset: []
    /** 定位到场景焦点。 */
    locate: []
  }>()

  /** 单次缩放按当前视高的比例推进，保证不同尺度下手感一致。 */
  const ZOOM_STEP_RATIO = 0.4

  /** 当前相机离地高度（米）。 */
  function currentHeight(): number {
    return props.viewer.scene.camera.positionCartographic.height
  }

  function zoomIn(): void {
    props.viewer.scene.camera.zoomIn(currentHeight() * ZOOM_STEP_RATIO)
  }

  function zoomOut(): void {
    props.viewer.scene.camera.zoomOut(currentHeight() * ZOOM_STEP_RATIO)
  }
</script>

<template>
  <div class="nav-cluster" role="group" aria-label="视图缩放与重置">
    <button type="button" class="nav-cluster__button" title="放大" @click="zoomIn">
      <Plus :size="20" :stroke-width="2.4" />
    </button>
    <button type="button" class="nav-cluster__button" title="重置视图" @click="emit('reset')">
      <RotateCcw :size="18" :stroke-width="2.4" />
    </button>
    <button type="button" class="nav-cluster__button" title="缩小" @click="zoomOut">
      <Minus :size="20" :stroke-width="2.4" />
    </button>
    <button type="button" class="nav-cluster__button nav-cluster__button--locate" title="定位到焦点" @click="emit('locate')">
      <LocateFixed :size="18" :stroke-width="2.4" />
    </button>
  </div>
</template>

<style scoped>
  .nav-cluster {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .nav-cluster__button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 0;
    color: var(--panel-strong, #e2e8f0);
    border: 1px solid rgba(148, 163, 184, 0.28);
    border-radius: 50%;
    background: rgba(6, 10, 18, 0.72);
    cursor: pointer;
    backdrop-filter: blur(10px);
    transition:
      color 160ms ease,
      background 160ms ease,
      border-color 160ms ease;
  }

  .nav-cluster__button:hover {
    color: #071018;
    border-color: transparent;
    background: var(--cyan, #67e8f9);
  }

  .nav-cluster__button:active {
    transform: scale(0.94);
  }

  .nav-cluster__button--locate {
    margin-top: 4px;
  }
</style>
