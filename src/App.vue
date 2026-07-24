<script setup lang="ts">
import { ref } from 'vue';
import SolarSystemApp from './components/solar-system-app.vue';
import TurfLab from './map-engine/map/map-view.vue';
import CesiumLab from './map-engine/map/cesium-lab-view.vue';
import { AppViewEnum, type AppView } from './data/app-view-enums';

const activeView = ref<AppView>(AppViewEnum.CesiumLab);

function switchView(view: AppView) {
  activeView.value = view;
}
</script>

<template>
  <main class="app-root">
    <nav class="view-switch" aria-label="视图切换">
      <button
        v-for="item in AppViewEnum.items"
        :key="item.value"
        type="button"
        class="view-switch__button"
        :class="{ 'is-active': item.value === activeView }"
        @click="switchView(item.value)"
      >
        {{ item.label }}
      </button>
    </nav>

    <SolarSystemApp v-if="activeView === AppViewEnum.SolarSystem" />
    <TurfLab v-else-if="activeView === AppViewEnum.TurfLab" />
    <CesiumLab v-else />
  </main>
</template>

<style scoped>
.app-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  overflow: hidden;
  background: #03030a;
}

.view-switch {
  position: absolute;
  top: 20px;
  left: 50%;
  z-index: 20;
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--panel-border);
  border-radius: 999px;
  background:
    linear-gradient(180deg, rgba(19, 23, 34, 0.82), rgba(4, 6, 12, 0.8)),
    var(--panel-bg);
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(18px);
  transform: translateX(-50%);
}

.view-switch__button {
  min-height: 36px;
  padding: 0 18px;
  color: var(--panel-strong);
  border: none;
  border-radius: 999px;
  background: transparent;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition:
    color 160ms ease,
    background 160ms ease;
}

.view-switch__button:hover {
  background: rgba(103, 232, 249, 0.12);
}

.view-switch__button.is-active {
  color: #071018;
  background: var(--cyan);
}

@media (max-width: 760px) {
  .view-switch {
    top: 12px;
  }

  .view-switch__button {
    padding: 0 12px;
    font-size: 12px;
  }
}
</style>
