import { Enum } from 'enum-plus';

/** 天体在模拟器中的业务分类，用于决定材质、标签和信息分组。 */
export const CelestialBodyCategoryEnum = Enum(
  {
    Star: { value: 'star', label: '恒星', orbitColor: '#f7c948' },
    RockyPlanet: { value: 'rocky-planet', label: '岩质行星', orbitColor: '#7dd3fc' },
    GasGiant: { value: 'gas-giant', label: '气态巨行星', orbitColor: '#f59e0b' },
    IceGiant: { value: 'ice-giant', label: '冰巨星', orbitColor: '#67e8f9' },
    DwarfPlanet: { value: 'dwarf-planet', label: '矮行星', orbitColor: '#d6d3d1' },
  },
  { name: 'CelestialBodyCategory' },
);

export type CelestialBodyCategory = typeof CelestialBodyCategoryEnum.valueType;

/** 模拟播放状态，控制 Cesium 时钟是否推进。 */
export const SimulationPlaybackStateEnum = Enum(
  {
    Playing: { value: 'playing', label: '运行' },
    Paused: { value: 'paused', label: '暂停' },
  },
  { name: 'SimulationPlaybackState' },
);

export type SimulationPlaybackState = typeof SimulationPlaybackStateEnum.valueType;

/** 时间推进倍速，基准为每现实秒推进多少个模拟日，用于让行星公转在演示中可见。 */
export const SimulationTimeScaleEnum = Enum(
  {
    /** 慢速观察内行星位置变化。 */
    Slow: { value: 1, label: '1x' },
    /** 常规观察水星和金星运动。 */
    Normal: { value: 8, label: '8x' },
    /** 默认演示速度，兼顾内行星和外行星的可见变化。 */
    Fast: { value: 32, label: '32x' },
    /** 快速观察地球到木星的公转差异。 */
    Faster: { value: 96, label: '96x' },
    /** 高速观察外行星相对位移。 */
    Fastest: { value: 240, label: '240x' },
  },
  { name: 'SimulationTimeScale' },
);

export type SimulationTimeScale = typeof SimulationTimeScaleEnum.valueType;

/** 轨道显示模式，用于在复杂场景中控制视觉密度。 */
export const OrbitDisplayModeEnum = Enum(
  {
    All: { value: 'all', label: '全部轨道' },
    Selected: { value: 'selected', label: '当前轨道' },
    Hidden: { value: 'hidden', label: '隐藏轨道' },
  },
  { name: 'OrbitDisplayMode' },
);

export type OrbitDisplayMode = typeof OrbitDisplayModeEnum.valueType;
