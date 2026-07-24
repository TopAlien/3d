import { area, buffer, featureCollection, point, union } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { formatArea } from '../example-kit';
import { addPoint, DEFAULT_VIEW_CENTER, DEFAULT_VIEW_HEIGHT, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 每个设施点的服务半径，单位公里。 */
const BUFFER_RADIUS_KM = 180;

/** 已放置的设施点集合，进入示例时重置。 */
let facilities: LonLat[] = [];

/** 根据当前设施点重绘缓冲区，并计算合并覆盖面积。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const buffers: Feature<Polygon>[] = [];

  for (const [index, facility] of facilities.entries()) {
    const centerFeature = point(facility);
    const bufferFeature = buffer(centerFeature, BUFFER_RADIUS_KM, { units: 'kilometers' });

    if (bufferFeature && bufferFeature.geometry.type === 'Polygon') {
      buffers.push(bufferFeature as Feature<Polygon>);
      renderPolygonGeometry(ctx, bufferFeature.geometry, { color: TURF_PALETTE.cyan, fillAlpha: 0.16 });
    }

    addPoint(ctx, facility, { color: TURF_PALETTE.solar, label: `设施 ${index + 1}` });
  }

  let coverageSquareMeters = 0;

  if (buffers.length === 1) {
    coverageSquareMeters = area(buffers[0]);
  } else if (buffers.length > 1) {
    const merged = union(featureCollection(buffers));
    coverageSquareMeters = merged ? area(merged) : 0;
  }

  ctx.setMetrics([
    { label: '设施数量', value: `${facilities.length}` },
    { label: '单点半径', value: `${BUFFER_RADIUS_KM} km` },
    { label: '合并覆盖面积', value: facilities.length ? formatArea(coverageSquareMeters) : '—' },
  ]);
}

export const bufferExample: TurfExample = {
  id: 'buffer',
  title: '服务缓冲区',
  summary: '为每个设施点生成固定半径的服务范围，并计算多点合并后的真实覆盖面积。',
  turfFunctions: ['buffer', 'union', 'area'],
  steps: ['在地图上点击放置设施点', '每个点会生成 180km 服务缓冲区', '侧栏显示合并去重后的覆盖面积'],
  activate(ctx) {
    facilities = [];
    ctx.setStatus('点击地图放置设施，观察服务缓冲区叠加与合并面积。');
    render(ctx);
    flyTo(ctx, DEFAULT_VIEW_CENTER[0], DEFAULT_VIEW_CENTER[1], DEFAULT_VIEW_HEIGHT);
  },
  handleClick(ctx, position) {
    facilities.push(position);
    render(ctx);
  },
  reset(ctx) {
    facilities = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置设施点。');
  },
};
