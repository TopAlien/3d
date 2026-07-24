<script setup lang="ts">
import { markRaw, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import {
  CELESTIAL_BODIES,
  OVERVIEW_CAMERA_DISTANCE,
  SOLAR_SYSTEM_VISUAL_RADIUS,
  type CelestialBody,
} from '../data/celestial-bodies';
import {
  CelestialBodyCategoryEnum,
  OrbitDisplayModeEnum,
  SimulationPlaybackStateEnum,
  type SimulationTimeScale,
  type OrbitDisplayMode,
  type SimulationPlaybackState,
} from '../data/simulation-enums';

type CesiumModule = typeof import('cesium');
type CesiumViewer = import('cesium').Viewer;
type CesiumEntity = import('cesium').Entity;
type CesiumScreenSpaceEventHandler = import('cesium').ScreenSpaceEventHandler;
type CesiumPointPrimitiveCollection = import('cesium').PointPrimitiveCollection;
type CesiumJulianDate = import('cesium').JulianDate;

const props = defineProps<{
  selectedBodyId: string;
  playbackState: SimulationPlaybackState;
  timeScale: SimulationTimeScale;
  orbitDisplayMode: OrbitDisplayMode;
  showLabels: boolean;
  resetKey: number;
}>();

const emit = defineEmits<{
  'select-body': [id: string];
}>();

/** 模拟纪元起点，用固定日期保证每次刷新时行星相位一致。 */
const SIMULATION_EPOCH_ISO = '2026-01-01T00:00:00.000Z';
/** 天文动画换算单位，Cesium 时钟使用秒，业务数据使用地球日。 */
const SECONDS_PER_DAY = 86_400;
/** 轨道曲线采样点数量，越高越圆滑但会增加实体计算量。 */
const ORBIT_SEGMENT_COUNT = 192;
/** 背景星点数量，控制宇宙深空密度和 GPU 点图元数量。 */
const STAR_FIELD_COUNT = 1_100;
/** 背景星点半径，单位为 Cesium 米，需要覆盖太阳系总览视角。 */
const STAR_FIELD_RADIUS = 46_000_000;
/** 木星和土星条纹重复次数，用于模拟气态巨行星云带。 */
const GAS_GIANT_STRIPE_REPEAT = 18;
/** 总览包围半径，单位为 Cesium 米；取当前天体轨道和可视半径，避免遗漏冥王星轨道。 */
const OVERVIEW_BOUNDING_RADIUS = Math.max(
  SOLAR_SYSTEM_VISUAL_RADIUS,
  ...CELESTIAL_BODIES.map((body) => body.orbitRadius + body.visualRadius),
);
/** 回到总览的镜头动画时长，单位为秒；初次加载使用 0 秒避免首屏飞行动画偏移。 */
const OVERVIEW_CAMERA_FLIGHT_SECONDS = 1.2;

const containerElement = ref<HTMLDivElement | null>(null);
const isLoading = ref(true);
const sceneError = ref('');
const viewerRef = shallowRef<CesiumViewer | null>(null);
const inputHandlerRef = shallowRef<CesiumScreenSpaceEventHandler | null>(null);
const starCollectionRef = shallowRef<CesiumPointPrimitiveCollection | null>(null);

let CesiumLibrary: CesiumModule | null = null;
let simulationStartTime: CesiumJulianDate | null = null;
let componentIsAlive = true;

const bodyEntityMap = new Map<string, CesiumEntity>();
const orbitEntityMap = new Map<string, CesiumEntity>();

onMounted(() => {
  void initializeScene();
});

onUnmounted(() => {
  componentIsAlive = false;
  destroyScene();
});

watch(
  () => props.playbackState,
  () => {
    syncClockState();
  },
);

watch(
  () => props.timeScale,
  () => {
    syncClockState();
  },
);

watch(
  () => props.showLabels,
  () => {
    updateLabelVisibility();
  },
);

watch(
  () => props.orbitDisplayMode,
  () => {
    updateOrbitVisibility();
  },
);

watch(
  () => props.selectedBodyId,
  (currentBodyId, previousBodyId) => {
    updateOrbitVisibility();

    if (currentBodyId !== previousBodyId) {
      focusBody(currentBodyId);
    }
  },
);

watch(
  () => props.resetKey,
  () => {
    flyToOverview();
  },
);

async function initializeScene() {
  if (!containerElement.value) {
    sceneError.value = 'Cesium container is missing.';
    isLoading.value = false;
    return;
  }

  try {
    CesiumLibrary = markRaw(await import('cesium')) as CesiumModule;

    if (!componentIsAlive || !containerElement.value) {
      return;
    }

    const Cesium = CesiumLibrary;
    simulationStartTime = Cesium.JulianDate.fromDate(new Date(SIMULATION_EPOCH_ISO));

    const viewer = markRaw(
      new Cesium.Viewer(containerElement.value, {
        animation: false,
        baseLayer: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        shouldAnimate: true,
        skyAtmosphere: false,
        skyBox: false,
        timeline: false,
      }),
    );

    viewerRef.value = viewer;
    configureScene(Cesium, viewer);
    createStarField(Cesium, viewer);
    createSolarSystem(Cesium, viewer);
    bindScenePicking(Cesium, viewer);
    syncClockState();
    updateLabelVisibility();
    updateOrbitVisibility();
    flyToOverview(0);
    isLoading.value = false;
  } catch (error) {
    sceneError.value = error instanceof Error ? error.message : 'Cesium scene initialization failed.';
    isLoading.value = false;
  }
}

function configureScene(Cesium: CesiumModule, viewer: CesiumViewer) {
  if (!simulationStartTime) {
    throw new Error('Simulation start time has not been initialized.');
  }

  viewer.scene.globe.show = false;
  if (viewer.scene.moon) {
    viewer.scene.moon.show = false;
  }
  if (viewer.scene.sun) {
    viewer.scene.sun.show = false;
  }
  viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#03030a');
  viewer.scene.highDynamicRange = true;
  viewer.scene.screenSpaceCameraController.enableCollisionDetection = false;
  viewer.scene.screenSpaceCameraController.inertiaSpin = 0.4;
  viewer.scene.screenSpaceCameraController.minimumZoomDistance = 260_000;
  viewer.scene.screenSpaceCameraController.maximumZoomDistance = 68_000_000;
  viewer.clock.startTime = simulationStartTime.clone();
  viewer.clock.currentTime = simulationStartTime.clone();
  viewer.clock.stopTime = Cesium.JulianDate.addDays(simulationStartTime, 365 * 220, new Cesium.JulianDate());
  viewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP;
  viewer.clock.multiplier = props.timeScale * SECONDS_PER_DAY;
  viewer.clock.shouldAnimate = props.playbackState === SimulationPlaybackStateEnum.Playing;
}

function createStarField(Cesium: CesiumModule, viewer: CesiumViewer) {
  const random = createSeededRandom(20260615);
  const stars = markRaw(viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection()));

  for (let index = 0; index < STAR_FIELD_COUNT; index += 1) {
    const longitude = random() * Math.PI * 2;
    const latitudeFactor = random() * 2 - 1;
    const radius = STAR_FIELD_RADIUS * (0.72 + random() * 0.28);
    const latitudeScale = Math.sqrt(1 - latitudeFactor * latitudeFactor);
    const brightness = Math.floor(150 + random() * 105);
    const opacity = Math.floor(120 + random() * 120);

    stars.add({
      position: new Cesium.Cartesian3(
        radius * latitudeScale * Math.cos(longitude),
        radius * latitudeScale * Math.sin(longitude),
        radius * latitudeFactor,
      ),
      color: Cesium.Color.fromBytes(brightness, brightness, 255, opacity),
      pixelSize: 1 + random() * 1.9,
    });
  }

  starCollectionRef.value = stars;
}

function createSolarSystem(Cesium: CesiumModule, viewer: CesiumViewer) {
  bodyEntityMap.clear();
  orbitEntityMap.clear();

  for (const body of CELESTIAL_BODIES) {
    if (body.orbitRadius > 0) {
      const orbitEntity = viewer.entities.add({
        id: `${body.id}-orbit`,
        name: `${body.name}轨道`,
        polyline: {
          positions: buildOrbitPositions(Cesium, body),
          width: body.id === 'pluto' ? 1.2 : 1.5,
          material: new Cesium.PolylineGlowMaterialProperty({
            color: getOrbitColor(Cesium, body).withAlpha(body.id === 'pluto' ? 0.32 : 0.42),
            glowPower: 0.14,
          }),
        },
      });

      orbitEntityMap.set(body.id, orbitEntity);
    }

    const bodyEntity = viewer.entities.add({
      id: body.id,
      name: body.name,
      position: new Cesium.CallbackPositionProperty((time) => {
        return getBodyPosition(Cesium, body, time);
      }, false),
      ellipsoid: {
        radii: new Cesium.Cartesian3(body.visualRadius, body.visualRadius, body.visualRadius),
        material: createBodyMaterial(Cesium, body),
      },
      label: {
        text: body.name,
        font: '600 14px Inter, system-ui, sans-serif',
        fillColor: Cesium.Color.WHITE.withAlpha(0.95),
        outlineColor: Cesium.Color.BLACK.withAlpha(0.75),
        outlineWidth: 4,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 42_000_000),
      },
    });

    bodyEntityMap.set(body.id, bodyEntity);

    if (body.emissive) {
      createSunHalo(Cesium, viewer, body);
    }

    if (body.id === 'saturn') {
      createSaturnRings(Cesium, viewer, body);
    }
  }
}

function createSunHalo(Cesium: CesiumModule, viewer: CesiumViewer, body: CelestialBody) {
  if (!simulationStartTime) {
    throw new Error('Simulation start time has not been initialized.');
  }

  for (const [index, scale] of [1.45, 2.05, 2.85].entries()) {
    viewer.entities.add({
      id: `sun-halo-${index}`,
      position: getBodyPosition(Cesium, body, simulationStartTime),
      ellipsoid: {
        radii: new Cesium.Cartesian3(
          body.visualRadius * scale,
          body.visualRadius * scale,
          body.visualRadius * scale,
        ),
        material: Cesium.Color.fromCssColorString(body.secondaryColor ?? body.color).withAlpha(0.16 / scale),
      },
    });
  }
}

function createSaturnRings(Cesium: CesiumModule, viewer: CesiumViewer, body: CelestialBody) {
  for (const [index, ringScale] of [1.75, 2.2].entries()) {
    viewer.entities.add({
      id: `saturn-ring-${index}`,
      polyline: {
        positions: new Cesium.CallbackProperty((time) => {
          const center = getBodyPosition(Cesium, body, time);
          return buildLocalRingPositions(Cesium, center, body.visualRadius * ringScale, body.visualRadius * 0.62);
        }, false),
        width: index === 0 ? 3.2 : 1.6,
        material: new Cesium.PolylineGlowMaterialProperty({
          color: Cesium.Color.fromCssColorString('#f5dfad').withAlpha(index === 0 ? 0.64 : 0.38),
          glowPower: 0.18,
        }),
      },
    });
  }
}

function bindScenePicking(Cesium: CesiumModule, viewer: CesiumViewer) {
  const handler = markRaw(new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas));
  handler.setInputAction((movement: import('cesium').ScreenSpaceEventHandler.PositionedEvent) => {
    const picked = viewer.scene.pick(movement.position);
    const pickedEntity = picked?.id as CesiumEntity | undefined;
    const pickedBodyId = typeof pickedEntity?.id === 'string' ? pickedEntity.id : '';

    if (bodyEntityMap.has(pickedBodyId)) {
      emit('select-body', pickedBodyId);
      focusBody(pickedBodyId);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  inputHandlerRef.value = handler;
}

function syncClockState() {
  const viewer = viewerRef.value;

  if (!viewer) {
    return;
  }

  viewer.clock.multiplier = props.timeScale * SECONDS_PER_DAY;
  viewer.clock.shouldAnimate = props.playbackState === SimulationPlaybackStateEnum.Playing;
}

function updateLabelVisibility() {
  const Cesium = CesiumLibrary;

  if (!Cesium) {
    return;
  }

  for (const entity of bodyEntityMap.values()) {
    if (entity.label) {
      entity.label.show = new Cesium.ConstantProperty(props.showLabels);
    }
  }
}

function updateOrbitVisibility() {
  for (const [bodyId, orbitEntity] of orbitEntityMap.entries()) {
    orbitEntity.show =
      props.orbitDisplayMode === OrbitDisplayModeEnum.All ||
      (props.orbitDisplayMode === OrbitDisplayModeEnum.Selected && bodyId === props.selectedBodyId);
  }
}

function focusBody(bodyId: string) {
  const Cesium = CesiumLibrary;
  const viewer = viewerRef.value;
  const entity = bodyEntityMap.get(bodyId);

  if (!Cesium || !viewer || !entity) {
    return;
  }

  const body = getBodyById(bodyId);
  const range = body.id === 'sun' ? body.visualRadius * 8 : Math.max(body.visualRadius * 12, 680_000);

  viewer.trackedEntity = undefined;
  void viewer.flyTo(entity, {
    duration: 1.15,
    offset: new Cesium.HeadingPitchRange(Cesium.Math.toRadians(34), Cesium.Math.toRadians(-28), range),
  });
}

function flyToOverview(durationSeconds = OVERVIEW_CAMERA_FLIGHT_SECONDS) {
  const Cesium = CesiumLibrary;
  const viewer = viewerRef.value;

  if (!Cesium || !viewer) {
    return;
  }

  viewer.trackedEntity = undefined;
  viewer.camera.flyToBoundingSphere(
    new Cesium.BoundingSphere(Cesium.Cartesian3.ZERO, OVERVIEW_BOUNDING_RADIUS),
    {
      duration: durationSeconds,
      offset: new Cesium.HeadingPitchRange(
        0,
        Cesium.Math.toRadians(-62),
        OVERVIEW_CAMERA_DISTANCE,
      ),
    },
  );
}

function destroyScene() {
  if (inputHandlerRef.value && !inputHandlerRef.value.isDestroyed()) {
    inputHandlerRef.value.destroy();
  }

  if (viewerRef.value && !viewerRef.value.isDestroyed()) {
    viewerRef.value.destroy();
  }

  inputHandlerRef.value = null;
  starCollectionRef.value = null;
  viewerRef.value = null;
  bodyEntityMap.clear();
  orbitEntityMap.clear();
}

function getBodyById(bodyId: string) {
  const body = CELESTIAL_BODIES.find((item) => item.id === bodyId);

  if (!body) {
    throw new Error(`Unknown celestial body id: ${bodyId}`);
  }

  return body;
}

function getBodyPosition(Cesium: CesiumModule, body: CelestialBody, time?: CesiumJulianDate) {
  if (body.orbitRadius === 0 || !time || !simulationStartTime) {
    return new Cesium.Cartesian3(0, 0, 0);
  }

  const elapsedDays = Cesium.JulianDate.secondsDifference(time, simulationStartTime) / SECONDS_PER_DAY;
  const phaseRadians = Cesium.Math.toRadians(body.phaseDegrees);
  const orbitRadians = (elapsedDays / body.orbitPeriodDays) * Math.PI * 2 + phaseRadians;
  const inclinationRadians = Cesium.Math.toRadians(body.inclinationDegrees);
  const x = Math.cos(orbitRadians) * body.orbitRadius;
  const y = Math.sin(orbitRadians) * body.orbitRadius * Math.cos(inclinationRadians);
  const z = Math.sin(orbitRadians) * body.orbitRadius * Math.sin(inclinationRadians);

  return new Cesium.Cartesian3(x, y, z);
}

function buildOrbitPositions(Cesium: CesiumModule, body: CelestialBody) {
  const inclinationRadians = Cesium.Math.toRadians(body.inclinationDegrees);
  const positions: import('cesium').Cartesian3[] = [];

  for (let segment = 0; segment <= ORBIT_SEGMENT_COUNT; segment += 1) {
    const radians = (segment / ORBIT_SEGMENT_COUNT) * Math.PI * 2;
    const x = Math.cos(radians) * body.orbitRadius;
    const y = Math.sin(radians) * body.orbitRadius * Math.cos(inclinationRadians);
    const z = Math.sin(radians) * body.orbitRadius * Math.sin(inclinationRadians);
    positions.push(new Cesium.Cartesian3(x, y, z));
  }

  return positions;
}

function buildLocalRingPositions(
  Cesium: CesiumModule,
  center: import('cesium').Cartesian3,
  majorRadius: number,
  minorRadius: number,
) {
  const positions: import('cesium').Cartesian3[] = [];
  const tiltRadians = Cesium.Math.toRadians(23);

  for (let segment = 0; segment <= ORBIT_SEGMENT_COUNT; segment += 1) {
    const radians = (segment / ORBIT_SEGMENT_COUNT) * Math.PI * 2;
    const localY = Math.sin(radians) * minorRadius;
    positions.push(
      new Cesium.Cartesian3(
        center.x + Math.cos(radians) * majorRadius,
        center.y + localY * Math.cos(tiltRadians),
        center.z + localY * Math.sin(tiltRadians),
      ),
    );
  }

  return positions;
}

function createBodyMaterial(Cesium: CesiumModule, body: CelestialBody) {
  const primaryColor = Cesium.Color.fromCssColorString(body.color);

  if (body.category !== CelestialBodyCategoryEnum.GasGiant || !body.secondaryColor) {
    return new Cesium.ColorMaterialProperty(primaryColor);
  }

  return new Cesium.StripeMaterialProperty({
    evenColor: primaryColor.withAlpha(0.96),
    oddColor: Cesium.Color.fromCssColorString(body.secondaryColor).withAlpha(0.88),
    repeat: GAS_GIANT_STRIPE_REPEAT,
    orientation: Cesium.StripeOrientation.HORIZONTAL,
  });
}

function getOrbitColor(Cesium: CesiumModule, body: CelestialBody) {
  return Cesium.Color.fromCssColorString(
    CelestialBodyCategoryEnum.raw(body.category).orbitColor,
  );
}

function createSeededRandom(seed: number) {
  let value = seed;

  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}
</script>

<template>
  <section class="universe-scene" aria-label="三维宇宙模拟场景">
    <div ref="containerElement" class="universe-scene__canvas"></div>
    <div v-if="isLoading" class="scene-status">正在校准轨道</div>
    <div v-else-if="sceneError" class="scene-status scene-status--error">{{ sceneError }}</div>
  </section>
</template>
