import { Enum } from 'enum-plus';

/** 应用顶层视图，用于在太阳系模拟、Turf 地理实验室与 Cesium 工具实验室之间切换。 */
export const AppViewEnum = Enum(
  {
    SolarSystem: { value: 'solar-system', label: '太阳系模拟' },
    TurfLab: { value: 'turf-lab', label: 'Turf 地理实验室' },
    CesiumLab: { value: 'cesium-lab', label: 'Cesium 工具实验室' },
  },
  { name: 'AppView' },
);

export type AppView = typeof AppViewEnum.valueType;
