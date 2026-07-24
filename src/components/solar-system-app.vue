<script setup lang="ts">
import { computed, ref } from 'vue';
import BodyInspector from './body-inspector.vue';
import ControlPanel from './control-panel.vue';
import UniverseScene from './universe-scene.vue';
import { CELESTIAL_BODIES, DEFAULT_SELECTED_BODY_ID } from '../data/celestial-bodies';
import {
  OrbitDisplayModeEnum,
  SimulationPlaybackStateEnum,
  SimulationTimeScaleEnum,
  type OrbitDisplayMode,
  type SimulationPlaybackState,
  type SimulationTimeScale,
} from '../data/simulation-enums';

const selectedBodyId = ref(DEFAULT_SELECTED_BODY_ID);
const playbackState = ref<SimulationPlaybackState>(SimulationPlaybackStateEnum.Playing);
const timeScale = ref<SimulationTimeScale>(SimulationTimeScaleEnum.Fast);
const orbitDisplayMode = ref<OrbitDisplayMode>(OrbitDisplayModeEnum.All);
const showLabels = ref(true);
const sceneResetKey = ref(0);

const selectedBody = computed(() => {
  const body = CELESTIAL_BODIES.find((item) => item.id === selectedBodyId.value);

  if (!body) {
    throw new Error(`Unknown celestial body id: ${selectedBodyId.value}`);
  }

  return body;
});

function selectBody(id: string) {
  selectedBodyId.value = id;
}

function resetView() {
  selectedBodyId.value = DEFAULT_SELECTED_BODY_ID;
  sceneResetKey.value += 1;
}
</script>

<template>
  <div class="app-shell">
    <UniverseScene
      class="app-shell__scene"
      :selected-body-id="selectedBodyId"
      :playback-state="playbackState"
      :time-scale="timeScale"
      :orbit-display-mode="orbitDisplayMode"
      :show-labels="showLabels"
      :reset-key="sceneResetKey"
      @select-body="selectBody"
    />

    <div class="app-shell__brand">
      <span>宇宙模拟器</span>
      <strong>Solar system lab</strong>
    </div>

    <ControlPanel
      class="app-shell__controls"
      :playback-state="playbackState"
      :time-scale="timeScale"
      :orbit-display-mode="orbitDisplayMode"
      :show-labels="showLabels"
      @update:playback-state="playbackState = $event"
      @update:time-scale="timeScale = $event"
      @update:orbit-display-mode="orbitDisplayMode = $event"
      @update:show-labels="showLabels = $event"
      @reset-view="resetView"
    />

    <BodyInspector
      class="app-shell__inspector"
      :selected-body="selectedBody"
      @select-body="selectBody"
    />
  </div>
</template>
