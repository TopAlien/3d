import { featureCollection, point, pointsWithinPolygon, polygon } from '@turf/turf';
import { addPoint, addPolygon, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 固定筛选区域。 */
const REGION_RING: number[][] = [
  [106, 28],
  [116, 27],
  [118, 34],
  [110, 37],
  [104, 33],
  [106, 28],
];

/** 待筛选的点集合（含初始随机点与用户新增点）。 */
let dots: LonLat[] = [];

/** 生成初始随机散点。 */
function seedDots(): LonLat[] {
  const random = createSeededRandom(20260715);
  const result: LonLat[] = [];
  for (let index = 0; index < 40; index += 1) {
    result.push([101 + random() * 22, 24 + random() * 15]);
  }
  return result;
}

/** 用 pointsWithinPolygon 筛选落在区域内的点并高亮。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  addPolygon(ctx, REGION_RING, { color: TURF_PALETTE.violet, fillAlpha: 0.1, outlineWidth: 2 });

  const region = polygon([REGION_RING]);
  const inside = pointsWithinPolygon(featureCollection(dots.map((position) => point(position))), region);
  const insideKeys = new Set(inside.features.map((feature) => (feature.geometry.coordinates as LonLat).join(',')));

  dots.forEach((position) => {
    const isInside = insideKeys.has(position.join(','));
    addPoint(ctx, position, { color: isInside ? TURF_PALETTE.emerald : TURF_PALETTE.slate, pixelSize: isInside ? 9 : 6 });
  });

  ctx.setMetrics([
    { label: '点总数', value: `${dots.length}` },
    { label: '区域内', value: `${insideKeys.size}` },
    { label: '区域外', value: `${dots.length - insideKeys.size}` },
  ]);
}

export const pointsWithinPolygonExample: TurfExample = {
  id: 'points-within-polygon',
  title: '范围内点筛选',
  summary: '一次性从大量点中筛选出落在目标多边形内的所有点（pointsWithinPolygon），批量空间查询。',
  turfFunctions: ['pointsWithinPolygon', 'polygon'],
  steps: ['进入后展示随机点与筛选区域', '点击地图追加点', '绿色为落在区域内的点'],
  activate(ctx) {
    dots = seedDots();
    ctx.setStatus('点击追加点，实时筛选落在紫色区域内的点。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    dots.push(position);
    render(ctx);
  },
  reset(ctx) {
    dots = seedDots();
    render(ctx);
    ctx.setStatus('已恢复初始随机点。');
  },
};
