<script setup lang="ts">
import type { CesiumToolId, CesiumToolMeta } from '../adapters/cesium/effects/effect-registry'

const props = defineProps<{
  tools: CesiumToolMeta[]
  activeIds: CesiumToolId[]
}>()

const emit = defineEmits<{
  toggle: [id: CesiumToolId]
}>()

function isActive(id: CesiumToolId): boolean {
  return props.activeIds.includes(id)
}

function toggle(id: CesiumToolId) {
  emit('toggle', id)
}
</script>

<template>
  <aside class="cesium-tool-panel" aria-label="Cesium 工具实验室">
    <header class="cesium-tool-panel__header">
      <h2 class="cesium-tool-panel__title">Cesium 工具实验室</h2>
      <p class="cesium-tool-panel__subtitle">点击开关切换场景效果，可叠加使用</p>
    </header>

    <ul class="cesium-tool-panel__list">
      <li v-for="tool in tools" :key="tool.id">
        <button
          type="button"
          class="cesium-tool-panel__item"
          :class="{ 'cesium-tool-panel__item--active': isActive(tool.id) }"
          :aria-pressed="isActive(tool.id)"
          @click="toggle(tool.id)"
        >
          <span class="cesium-tool-panel__item-head">
            <span class="cesium-tool-panel__item-label">{{ tool.label }}</span>
            <span class="cesium-tool-panel__item-state">{{ isActive(tool.id) ? '开' : '关' }}</span>
          </span>
          <span class="cesium-tool-panel__item-desc">{{ tool.description }}</span>
        </button>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.cesium-tool-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--panel-border, rgba(255, 255, 255, 0.12));
  border-radius: 8px;
  background: linear-gradient(180deg, rgba(19, 23, 34, 0.82), rgba(4, 6, 12, 0.8));
  box-shadow: 0 22px 80px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(6px);
  overflow-y: auto;
}

.cesium-tool-panel__title {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: var(--panel-strong, #e2e8f0);
}

.cesium-tool-panel__subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--panel-muted, rgba(226, 232, 240, 0.66));
}

.cesium-tool-panel__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cesium-tool-panel__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  padding: 10px 12px;
  text-align: left;
  color: var(--panel-strong, #e2e8f0);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background 160ms ease;
}

.cesium-tool-panel__item:hover {
  border-color: rgba(103, 232, 249, 0.6);
  background: rgba(103, 232, 249, 0.1);
}

.cesium-tool-panel__item--active {
  border-color: rgba(103, 232, 249, 0.72);
  background: rgba(103, 232, 249, 0.16);
}

.cesium-tool-panel__item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cesium-tool-panel__item-label {
  font-size: 14px;
  font-weight: 700;
}

.cesium-tool-panel__item-state {
  padding: 1px 8px;
  font-size: 11px;
  border-radius: 999px;
  color: var(--panel-muted, rgba(226, 232, 240, 0.66));
  background: rgba(255, 255, 255, 0.08);
}

.cesium-tool-panel__item--active .cesium-tool-panel__item-state {
  color: #071018;
  background: var(--cyan, #67e8f9);
}

.cesium-tool-panel__item-desc {
  font-size: 12px;
  color: var(--panel-muted, rgba(226, 232, 240, 0.66));
}
</style>
