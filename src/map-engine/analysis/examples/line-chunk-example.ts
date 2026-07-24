import { length, lineChunk, lineString } from '@turf/turf';
import { formatDistance } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 每段等分长度，单位公里。 */
const SEGMENT_LENGTH_KM = 200;
/** 分段交替使用的颜色。 */
const SEGMENT_COLORS = [TURF_PALETTE.cyan, TURF_PALETTE.solar];

/** 航路途经点。 */
let waypoints: LonLat[] = [];

/** 重绘航路并按等长切分着色。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  waypoints.forEach((waypoint, index) => {
    addPoint(ctx, waypoint, { color: TURF_PALETTE.slate, pixelSize: 8, label: `${index + 1}` });
  });

  if (waypoints.length < 2) {
    ctx.setMetrics([{ label: '途经点', value: `${waypoints.length}` }, { label: '状态', value: '需 ≥2 点' }]);
    return;
  }

  const line = lineString(waypoints);
  const chunks = lineChunk(line, SEGMENT_LENGTH_KM, { units: 'kilometers' });

  chunks.features.forEach((chunk, index) => {
    renderLineGeometry(ctx, chunk.geometry, { color: SEGMENT_COLORS[index % SEGMENT_COLORS.length], width: 4 });
  });

  ctx.setMetrics([
    { label: '航路全长', value: formatDistance(length(line, { units: 'kilometers' })) },
    { label: '等分段长', value: `${SEGMENT_LENGTH_KM} km` },
    { label: '分段数', value: `${chunks.features.length}` },
  ]);
}

export const lineChunkExample: TurfExample = {
  id: 'line-chunk',
  title: '航路等距分段',
  summary: '把航路按固定里程等距切分为多段（lineChunk），交替着色，常用于里程桩、巡检分段。',
  turfFunctions: ['lineChunk', 'length'],
  steps: ['依次点击放置航路途经点', '航路自动按 200km 等距切分', '相邻段交替着色'],
  activate(ctx) {
    waypoints = [];
    ctx.setStatus('依次点击放置途经点，航路按等距切分。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    waypoints.push(position);
    render(ctx);
  },
  reset(ctx) {
    waypoints = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置途经点。');
  },
};
