<script setup lang="ts">
import { Crosshair, Ruler, ScanLine, Sparkles } from 'lucide-vue-next';
import type { CelestialBody } from '../data/celestial-bodies';
import { CELESTIAL_BODIES } from '../data/celestial-bodies';
import { CelestialBodyCategoryEnum } from '../data/simulation-enums';

defineProps<{
  selectedBody: CelestialBody;
}>();

const emit = defineEmits<{
  'select-body': [id: string];
}>();

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value);
}
</script>

<template>
  <aside class="body-inspector" aria-label="天体介绍">
    <div class="body-inspector__heading">
      <div>
        <span class="eyebrow">{{ CelestialBodyCategoryEnum.label(selectedBody.category) }}</span>
        <h1>{{ selectedBody.name }}</h1>
        <p>{{ selectedBody.englishName }}</p>
      </div>
      <Sparkles :size="24" aria-hidden="true" />
    </div>

    <p class="body-inspector__description">{{ selectedBody.description }}</p>

    <dl class="metrics-grid">
      <div>
        <dt><Ruler :size="15" />平均直径</dt>
        <dd>{{ formatNumber(selectedBody.diameterKm) }} km</dd>
      </div>
      <div>
        <dt><Crosshair :size="15" />距日均值</dt>
        <dd>{{ formatNumber(selectedBody.distanceFromSunMillionKm) }} 百万 km</dd>
      </div>
      <div>
        <dt><ScanLine :size="15" />公转周期</dt>
        <dd>{{ formatNumber(selectedBody.orbitPeriodDays) }} 日</dd>
      </div>
    </dl>

    <div class="orbit-note">
      <span>轨道注记</span>
      <p>{{ selectedBody.orbitFact }}</p>
    </div>

    <div class="body-list" aria-label="天体列表">
      <button
        v-for="body in CELESTIAL_BODIES"
        :key="body.id"
        :class="{ 'is-active': body.id === selectedBody.id }"
        type="button"
        @click="emit('select-body', body.id)"
      >
        <span class="body-list__swatch" :style="{ backgroundColor: body.color }"></span>
        <span>{{ body.name }}</span>
      </button>
    </div>
  </aside>
</template>
