import { CelestialBodyCategoryEnum } from './simulation-enums';

export type CelestialBodyCategory = typeof CelestialBodyCategoryEnum.valueType;

export interface CelestialBody {
  /** 天体唯一标识，用于实体选择和列表定位。 */
  id: string;
  /** 天体中文名称，用于界面展示。 */
  name: string;
  /** 天体英文名称，用于补充识别。 */
  englishName: string;
  /** 天体业务分类，取值来自 CelestialBodyCategoryEnum。 */
  category: CelestialBodyCategory;
  /** 模拟空间中的轨道半径，单位为 Cesium 米，已按可视化需求缩放。 */
  orbitRadius: number;
  /** 模拟空间中的天体半径，单位为 Cesium 米，已按可视化需求缩放。 */
  visualRadius: number;
  /** 绕日周期，单位为地球日，用于驱动动画角速度。 */
  orbitPeriodDays: number;
  /** 自转周期，单位为小时，用于信息展示。 */
  rotationPeriodHours: number;
  /** 与太阳平均距离，单位为百万千米，用于科普信息展示。 */
  distanceFromSunMillionKm: number;
  /** 真实平均直径，单位为千米，用于科普信息展示。 */
  diameterKm: number;
  /** 初始轨道相位，单位为度，用于避免天体在同一直线起步。 */
  phaseDegrees: number;
  /** 轨道倾角，单位为度，用于增强三维层次。 */
  inclinationDegrees: number;
  /** 天体主体颜色，来源为科普视觉近似色，不代表真实光谱测量。 */
  color: string;
  /** 天体表面辅助颜色，用于生成 Cesium 条纹材质。 */
  secondaryColor?: string;
  /** 是否使用发光材质，主要用于太阳。 */
  emissive: boolean;
  /** 天体简介，用于右侧介绍面板。 */
  description: string;
  /** 轨道或结构事实，用于解释该天体在太阳系中的特点。 */
  orbitFact: string;
}

/** 模拟空间最大轨道半径，单位为 Cesium 米；取自海王星轨道的可视化边界。 */
export const SOLAR_SYSTEM_VISUAL_RADIUS = 17_200_000;

/** 相机总览距离，单位为 Cesium 米；需要完整容纳海王星轨道和标签。 */
export const OVERVIEW_CAMERA_DISTANCE = 28_000_000;

/** 行星数据使用真实科普数值加可视化缩放半径，避免真实比例导致内行星不可见。 */
export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    id: 'sun',
    name: '太阳',
    englishName: 'Sun',
    category: CelestialBodyCategoryEnum.Star,
    orbitRadius: 0,
    visualRadius: 760_000,
    orbitPeriodDays: 1,
    rotationPeriodHours: 609.12,
    distanceFromSunMillionKm: 0,
    diameterKm: 1_392_700,
    phaseDegrees: 0,
    inclinationDegrees: 0,
    color: '#f8d36a',
    secondaryColor: '#ff7a1a',
    emissive: true,
    description: '太阳占据太阳系绝大多数质量，是行星轨道和光照的中心。',
    orbitFact: '太阳不是静止背景，它也会随太阳系质心轻微摆动，本模拟以太阳为参考中心展示。'
  },
  {
    id: 'mercury',
    name: '水星',
    englishName: 'Mercury',
    category: CelestialBodyCategoryEnum.RockyPlanet,
    orbitRadius: 1_450_000,
    visualRadius: 76_000,
    orbitPeriodDays: 87.97,
    rotationPeriodHours: 1407.6,
    distanceFromSunMillionKm: 57.9,
    diameterKm: 4_879,
    phaseDegrees: 24,
    inclinationDegrees: 7,
    color: '#9f9b8f',
    secondaryColor: '#d1c7b7',
    emissive: false,
    description: '水星是距离太阳最近的行星，昼夜温差极大，表面布满撞击坑。',
    orbitFact: '水星轨道偏心率在八大行星中最高，因此近日点和远日点差距明显。'
  },
  {
    id: 'venus',
    name: '金星',
    englishName: 'Venus',
    category: CelestialBodyCategoryEnum.RockyPlanet,
    orbitRadius: 2_250_000,
    visualRadius: 112_000,
    orbitPeriodDays: 224.7,
    rotationPeriodHours: -5832.5,
    distanceFromSunMillionKm: 108.2,
    diameterKm: 12_104,
    phaseDegrees: 78,
    inclinationDegrees: 3.4,
    color: '#d7b46a',
    secondaryColor: '#fff0b8',
    emissive: false,
    description: '金星大小接近地球，但浓厚二氧化碳大气让地表成为高温高压环境。',
    orbitFact: '金星自转方向与多数行星相反，而且自转周期长于公转周期。'
  },
  {
    id: 'earth',
    name: '地球',
    englishName: 'Earth',
    category: CelestialBodyCategoryEnum.RockyPlanet,
    orbitRadius: 3_120_000,
    visualRadius: 120_000,
    orbitPeriodDays: 365.25,
    rotationPeriodHours: 23.93,
    distanceFromSunMillionKm: 149.6,
    diameterKm: 12_742,
    phaseDegrees: 146,
    inclinationDegrees: 0,
    color: '#2f80ed',
    secondaryColor: '#45c17a',
    emissive: false,
    description: '地球拥有液态水、稳定大气和活跃地质循环，是目前已知唯一孕育生命的行星。',
    orbitFact: '地球轨道近似圆形，轴倾角让一年中出现明显季节变化。'
  },
  {
    id: 'mars',
    name: '火星',
    englishName: 'Mars',
    category: CelestialBodyCategoryEnum.RockyPlanet,
    orbitRadius: 4_050_000,
    visualRadius: 94_000,
    orbitPeriodDays: 686.98,
    rotationPeriodHours: 24.62,
    distanceFromSunMillionKm: 227.9,
    diameterKm: 6_779,
    phaseDegrees: 210,
    inclinationDegrees: 1.85,
    color: '#c85a36',
    secondaryColor: '#f2b080',
    emissive: false,
    description: '火星拥有太阳系最高火山和巨型峡谷，也是人类深空探测的重要目标。',
    orbitFact: '火星年接近 687 个地球日，季节持续时间约为地球的两倍。'
  },
  {
    id: 'jupiter',
    name: '木星',
    englishName: 'Jupiter',
    category: CelestialBodyCategoryEnum.GasGiant,
    orbitRadius: 6_250_000,
    visualRadius: 310_000,
    orbitPeriodDays: 4332.59,
    rotationPeriodHours: 9.93,
    distanceFromSunMillionKm: 778.5,
    diameterKm: 139_820,
    phaseDegrees: 296,
    inclinationDegrees: 1.3,
    color: '#d39c6a',
    secondaryColor: '#f4ddbd',
    emissive: false,
    description: '木星是太阳系最大的行星，快速自转拉伸出显著云带和大红斑风暴系统。',
    orbitFact: '木星质量足以明显影响太阳系质心，许多小天体轨道也受它扰动。'
  },
  {
    id: 'saturn',
    name: '土星',
    englishName: 'Saturn',
    category: CelestialBodyCategoryEnum.GasGiant,
    orbitRadius: 8_600_000,
    visualRadius: 270_000,
    orbitPeriodDays: 10759.22,
    rotationPeriodHours: 10.7,
    distanceFromSunMillionKm: 1432,
    diameterKm: 116_460,
    phaseDegrees: 340,
    inclinationDegrees: 2.49,
    color: '#d6bd7a',
    secondaryColor: '#f7e7b0',
    emissive: false,
    description: '土星以明亮环系闻名，环主要由冰粒和岩石碎片构成。',
    orbitFact: '土星环并非实体盘面，而是大量碎片在引力约束下形成的薄层结构。'
  },
  {
    id: 'uranus',
    name: '天王星',
    englishName: 'Uranus',
    category: CelestialBodyCategoryEnum.IceGiant,
    orbitRadius: 11_400_000,
    visualRadius: 210_000,
    orbitPeriodDays: 30688.5,
    rotationPeriodHours: -17.24,
    distanceFromSunMillionKm: 2867,
    diameterKm: 50_724,
    phaseDegrees: 52,
    inclinationDegrees: 0.77,
    color: '#82d6d9',
    secondaryColor: '#d4fbff',
    emissive: false,
    description: '天王星的自转轴几乎躺在轨道平面上，季节光照极端漫长。',
    orbitFact: '天王星可能在早期被巨大天体撞击，导致接近 98 度的轴倾角。'
  },
  {
    id: 'neptune',
    name: '海王星',
    englishName: 'Neptune',
    category: CelestialBodyCategoryEnum.IceGiant,
    orbitRadius: SOLAR_SYSTEM_VISUAL_RADIUS,
    visualRadius: 205_000,
    orbitPeriodDays: 60182,
    rotationPeriodHours: 16.11,
    distanceFromSunMillionKm: 4515,
    diameterKm: 49_244,
    phaseDegrees: 124,
    inclinationDegrees: 1.77,
    color: '#4067ff',
    secondaryColor: '#8fd0ff',
    emissive: false,
    description: '海王星是最外侧的八大行星，拥有高速大气风暴和深蓝色外观。',
    orbitFact: '海王星绕太阳一周约需 165 个地球年，人类发现它后才完成过一次完整公转。'
  },
  {
    id: 'pluto',
    name: '冥王星',
    englishName: 'Pluto',
    category: CelestialBodyCategoryEnum.DwarfPlanet,
    orbitRadius: 19_200_000,
    visualRadius: 64_000,
    orbitPeriodDays: 90560,
    rotationPeriodHours: -153.29,
    distanceFromSunMillionKm: 5906,
    diameterKm: 2_377,
    phaseDegrees: 268,
    inclinationDegrees: 17.16,
    color: '#b9a58f',
    secondaryColor: '#f0ded0',
    emissive: false,
    description: '冥王星是柯伊伯带矮行星，拥有复杂冰质地貌和稀薄大气。',
    orbitFact: '冥王星轨道倾角大且偏心，部分时期比海王星更接近太阳。'
  },
];

export const DEFAULT_SELECTED_BODY_ID = 'earth';
