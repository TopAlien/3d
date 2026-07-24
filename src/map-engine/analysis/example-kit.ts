/**
 * 示例统一门面：把地图引擎各分层（core/map/layers/overlays/adapters）与分析辅助能力
 * 收敛到一个入口，供 `examples/` 下的空间分析示例引用，避免示例散落依赖多层路径。
 */

// 核心类型与工具
export type { LonLat, TurfExample, TurfExampleContext, TurfMetric } from '../core/types';
export { TURF_PALETTE } from '../core/palette';
export { createSeededRandom } from '../core/random';

// 视图与相机
export { DEFAULT_VIEW_CENTER, DEFAULT_VIEW_HEIGHT, flyTo } from '../map/camera';

// 覆盖物与矢量渲染
export { addPoint } from '../overlays/marker';
export {
  addPolygon,
  addPolyline,
  lineSegments,
  outerRings,
  renderLineGeometry,
  renderPolygonGeometry,
} from '../layers/vector-renderer';

// 引擎适配的颜色能力
export { cssColor, rampColor } from '../adapters/cesium/color';

// 分析辅助
export { formatArea, formatBearing, formatDistance } from './format';
export { buildValuedGrid, fieldAt, FIELD_BBOX } from './field-util';
export type { FieldPeak } from './field-util';
