<script setup lang="ts">
import { computed } from 'vue';
import { BadgeInfo, Eye, EyeOff, Gauge, Orbit, Pause, Play, RotateCcw } from 'lucide-vue-next';
import {
  OrbitDisplayModeEnum,
  SimulationPlaybackStateEnum,
  SimulationTimeScaleEnum,
  type OrbitDisplayMode,
  type SimulationPlaybackState,
  type SimulationTimeScale,
} from '../data/simulation-enums';

const emit = defineEmits<{
  'update:playback-state': [value: SimulationPlaybackState];
  'update:time-scale': [value: SimulationTimeScale];
  'update:orbit-display-mode': [value: OrbitDisplayMode];
  'update:show-labels': [value: boolean];
  'reset-view': [];
}>();

const props = defineProps<{
  playbackState: SimulationPlaybackState;
  timeScale: SimulationTimeScale;
  orbitDisplayMode: OrbitDisplayMode;
  showLabels: boolean;
}>();

const timeScaleDescription = computed(() => `当前 ${props.timeScale} 模拟日/秒`);
</script>

<template>
  <section class="control-panel" aria-label="模拟器控制台">
    <div class="control-panel__primary">
      <button
        class="command-button command-button--primary"
        :data-tooltip="playbackState === SimulationPlaybackStateEnum.Playing ? '暂停模拟' : '继续模拟'"
        type="button"
        @click="
          emit(
            'update:playback-state',
            playbackState === SimulationPlaybackStateEnum.Playing
              ? SimulationPlaybackStateEnum.Paused
              : SimulationPlaybackStateEnum.Playing,
          )
        "
      >
        <Pause v-if="playbackState === SimulationPlaybackStateEnum.Playing" :size="18" />
        <Play v-else :size="18" />
        <span>{{ SimulationPlaybackStateEnum.label(playbackState) }}</span>
      </button>

      <button
        class="icon-button"
        data-tooltip="回到总览"
        type="button"
        aria-label="回到总览"
        @click="emit('reset-view')"
      >
        <RotateCcw :size="18" />
      </button>
    </div>

    <div class="control-group" aria-label="时间倍速">
      <div class="control-group__label">
        <Gauge :size="16" />
        <span>时间倍速</span>
      </div>
      <div class="segmented-control">
        <button
          v-for="option in SimulationTimeScaleEnum.items"
          :key="option.value"
          :class="{ 'is-active': timeScale === option.value }"
          type="button"
          @click="emit('update:time-scale', option.value)"
        >
          {{ option.label }}
        </button>
      </div>
      <p class="control-group__hint">{{ timeScaleDescription }}</p>
    </div>

    <div class="control-group" aria-label="轨道显示">
      <div class="control-group__label">
        <Orbit :size="16" />
        <span>轨道</span>
      </div>
      <div class="segmented-control segmented-control--wide">
        <button
          v-for="mode in OrbitDisplayModeEnum.items"
          :key="mode.value"
          :class="{ 'is-active': orbitDisplayMode === mode.value }"
          type="button"
          @click="emit('update:orbit-display-mode', mode.value)"
        >
          {{ mode.label }}
        </button>
      </div>
    </div>

    <label class="switch-row">
      <span class="switch-row__text">
        <BadgeInfo :size="16" />
        <span>天体标签</span>
      </span>
      <button
        class="icon-button"
        :data-tooltip="showLabels ? '隐藏标签' : '显示标签'"
        type="button"
        :aria-pressed="showLabels"
        @click="emit('update:show-labels', !showLabels)"
      >
        <Eye v-if="showLabels" :size="18" />
        <EyeOff v-else :size="18" />
      </button>
    </label>
  </section>
</template>
