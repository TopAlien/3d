<script setup lang="ts">
import type { BaseMapSource } from '../layers/base-map-sources'

const props = defineProps<{
  sources: BaseMapSource[]
  activeId: string
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

/** 仅展示当前环境可用的底图源。 */
const availableSources = () => props.sources.filter((source) => source.available)

function selectSource(id: string) {
  if (id !== props.activeId) {
    emit('select', id)
  }
}
</script>

<template>
  <div class="base-map-switcher" role="group" aria-label="底图切换">
    <span class="base-map-switcher__title">底图</span>
    <button
      v-for="source in availableSources()"
      :key="source.id"
      type="button"
      class="base-map-switcher__item"
      :class="{ 'base-map-switcher__item--active': source.id === activeId }"
      :title="source.description"
      :aria-pressed="source.id === activeId"
      @click="selectSource(source.id)"
    >
      {{ source.label }}
    </button>
  </div>
</template>

<style scoped>
.base-map-switcher {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid var(--panel-border, rgba(255, 255, 255, 0.12));
  border-radius: 8px;
  background:
    linear-gradient(180deg, rgba(19, 23, 34, 0.82), rgba(4, 6, 12, 0.8));
  box-shadow: 0 22px 80px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(6px);
}

.base-map-switcher__title {
  margin-right: 2px;
  font-size: 12px;
  color: var(--panel-muted, rgba(226, 232, 240, 0.66));
}

.base-map-switcher__item {
  padding: 5px 12px;
  font-size: 13px;
  color: var(--panel-strong, #e2e8f0);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background 160ms ease,
    color 160ms ease;
}

.base-map-switcher__item:hover {
  border-color: rgba(103, 232, 249, 0.6);
  background: rgba(103, 232, 249, 0.1);
}

.base-map-switcher__item--active {
  color: #071018;
  border-color: rgba(103, 232, 249, 0.72);
  background: var(--cyan, #67e8f9);
}
</style>
