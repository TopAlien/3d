type CesiumModule = typeof import('cesium');
type CesiumViewer = import('cesium').Viewer;
type CesiumCustomDataSource = import('cesium').CustomDataSource;

/** 经纬度坐标，遵循 Turf/GeoJSON 约定的 [经度, 纬度] 顺序。 */
export type LonLat = [number, number];

/** 侧栏展示的单条度量指标。 */
export interface TurfMetric {
  /** 指标名称，例如“覆盖面积”。 */
  label: string;
  /** 已格式化的指标值，例如“128.4 km²”。 */
  value: string;
}

/**
 * 传递给每个示例的运行时上下文。
 * 示例通过它访问当前引擎（Cesium）、Viewer 以及专属实体容器，
 * 并回传状态文案与度量指标给侧栏展示。
 */
export interface TurfExampleContext {
  /** 动态加载的 Cesium 模块命名空间。 */
  Cesium: CesiumModule;
  /** 当前地球场景的 Viewer 实例。 */
  viewer: CesiumViewer;
  /** 示例专属的实体容器，切换示例时会被整体清空。 */
  dataSource: CesiumCustomDataSource;
  /** 更新侧栏度量指标。 */
  setMetrics: (metrics: TurfMetric[]) => void;
  /** 更新侧栏顶部的操作提示文案。 */
  setStatus: (text: string) => void;
}

/**
 * 单个 Turf 示例的统一接口。
 * 生命周期：activate（进入）→ 若干 handleClick / reset →（切走时）deactivate。
 */
export interface TurfExample {
  /** 示例唯一标识，同时用于列表选中态。 */
  id: string;
  /** 示例标题。 */
  title: string;
  /** 一句话说明示例演示的空间分析能力。 */
  summary: string;
  /** 本示例主要使用到的 Turf 函数名，用于侧栏标签展示。 */
  turfFunctions: string[];
  /** 交互操作步骤，逐条展示在侧栏。 */
  steps: string[];
  /** 进入示例：初始化内部状态、布置初始要素、飞行相机。 */
  activate: (ctx: TurfExampleContext) => void;
  /** 地图左键点击回调，坐标为 [经度, 纬度]；不需要点击交互的示例可省略。 */
  handleClick?: (ctx: TurfExampleContext, position: LonLat) => void;
  /** 清空用户输入并恢复到初始状态。 */
  reset?: (ctx: TurfExampleContext) => void;
  /** 离开示例：停止计时器等副作用；实体容器由外层统一清空。 */
  deactivate?: (ctx: TurfExampleContext) => void;
}
