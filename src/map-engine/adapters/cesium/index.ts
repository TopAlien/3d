/** Cesium 适配层统一出口：屏蔽 Cesium 具体 API，向上层提供坐标、颜色、实体渲染能力。 */
export { toCartesianArray } from './coordinate';
export { cssColor, rampColor } from './color';
export { addPoint, addPolygon, addPolyline } from './entity-factory';
