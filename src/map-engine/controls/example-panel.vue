<script setup lang="ts">
import type { TurfExampleGroup } from '../analysis/example-registry';
import type { TurfExample, TurfMetric } from '../core/types';

const props = defineProps<{
  groups: TurfExampleGroup[];
  totalCount: number;
  activeId: string;
  activeExample: TurfExample;
  metrics: TurfMetric[];
  status: string;
}>();

const emit = defineEmits<{
  select: [id: string];
  reset: [];
}>();

/** 计算当前示例在全部示例中的序号，用于标题展示。 */
function activeOrder(): number {
  let order = 0;
  for (const group of props.groups) {
    for (const example of group.examples) {
      order += 1;
      if (example.id === props.activeId) {
        return order;
      }
    }
  }
  return order;
}

function selectExample(id: string) {
  emit('select', id);
}
</script>

<template>
  <aside class="turf-panel">
    <header class="turf-panel__header">
      <span class="eyebrow">Turf.js × Cesium · {{ activeOrder() }}/{{ totalCount }}</span>
      <h1>{{ activeExample.title }}</h1>
      <p class="turf-panel__summary">{{ activeExample.summary }}</p>
      <div class="turf-panel__tags">
        <code v-for="fn in activeExample.turfFunctions" :key="fn">{{ fn }}()</code>
      </div>
    </header>

    <section class="turf-panel__status">{{ status }}</section>

    <dl class="metrics-grid turf-panel__metrics">
      <div v-for="metric in metrics" :key="metric.label">
        <dt>{{ metric.label }}</dt>
        <dd>{{ metric.value }}</dd>
      </div>
    </dl>

    <section class="turf-panel__steps">
      <h2>操作步骤</h2>
      <ol>
        <li v-for="step in activeExample.steps" :key="step">{{ step }}</li>
      </ol>
    </section>

    <button class="command-button command-button--primary turf-panel__reset" type="button" @click="emit('reset')">
      重置示例
    </button>

    <nav class="turf-panel__list" aria-label="示例列表">
      <template v-for="group in groups" :key="group.title">
        <p class="turf-panel__group-title">{{ group.title }}</p>
        <button
          v-for="example in group.examples"
          :key="example.id"
          type="button"
          class="turf-panel__list-item"
          :class="{ 'is-active': example.id === activeId }"
          @click="selectExample(example.id)"
        >
          <span class="turf-panel__list-dot" :class="{ 'is-active': example.id === activeId }"></span>
          <span class="turf-panel__list-title">{{ example.title }}</span>
        </button>
      </template>
    </nav>
  </aside>
</template>

<style scoped>
.turf-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  overflow: auto;
  border: 1px solid var(--panel-border);
  border-radius: 8px;
  background:
    linear-gradient(180deg, rgba(19, 23, 34, 0.82), rgba(4, 6, 12, 0.8)),
    var(--panel-bg);
  box-shadow: 0 22px 80px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(18px);
}

.turf-panel__header h1 {
  margin: 10px 0 0;
  color: var(--panel-strong);
  font-size: clamp(24px, 2.6vw, 34px);
  font-weight: 820;
  line-height: 1.04;
}

.turf-panel__summary {
  margin: 8px 0 0;
  color: var(--panel-muted);
  font-size: 13px;
  line-height: 1.5;
}

.turf-panel__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.turf-panel__tags code {
  padding: 3px 7px;
  color: var(--cyan);
  background: rgba(103, 232, 249, 0.12);
  border: 1px solid rgba(103, 232, 249, 0.3);
  border-radius: 4px;
  font-family: "SFMono-Regular", ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
}

.turf-panel__status {
  padding: 10px 12px;
  color: var(--solar);
  background: rgba(248, 211, 106, 0.1);
  border-left: 3px solid var(--solar);
  border-radius: 4px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.45;
}

.turf-panel__metrics {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.turf-panel__steps h2 {
  margin: 0 0 8px;
  color: rgba(226, 232, 240, 0.66);
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.turf-panel__steps ol {
  display: grid;
  gap: 5px;
  margin: 0;
  padding-left: 18px;
  color: var(--panel-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.turf-panel__reset {
  width: 100%;
}

.turf-panel__list {
  display: grid;
  gap: 5px;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.turf-panel__group-title {
  margin: 12px 0 2px;
  color: rgba(226, 232, 240, 0.5);
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.turf-panel__group-title:first-child {
  margin-top: 4px;
}

.turf-panel__list-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 0 12px;
  color: var(--panel-strong);
  text-align: left;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background 160ms ease;
}

.turf-panel__list-item:hover {
  border-color: rgba(103, 232, 249, 0.6);
  background: rgba(103, 232, 249, 0.1);
}

.turf-panel__list-item.is-active {
  color: #071018;
  border-color: rgba(103, 232, 249, 0.72);
  background: var(--cyan);
}

.turf-panel__list-dot {
  flex: 0 0 auto;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.28);
}

.turf-panel__list-dot.is-active {
  background: #071018;
}

.turf-panel__list-title {
  font-size: 13px;
  font-weight: 800;
}
</style>
