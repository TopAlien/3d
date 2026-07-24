import { lineString, simplify } from '@turf/turf';
import { addPolyline, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry } from '../example-kit';
import type { TurfExample, TurfExampleContext } from '../example-kit';

/** 可循环切换的简化容差（单位：度）。 */
const TOLERANCES = [0, 0.15, 0.4, 0.9];
/** 原始抖动折线顶点数。 */
const SOURCE_VERTEX_COUNT = 120;

/** 生成一条带随机抖动的原始折线。 */
function buildSource(): number[][] {
  const random = createSeededRandom(20260713);
  const coordinates: number[][] = [];

  for (let index = 0; index < SOURCE_VERTEX_COUNT; index += 1) {
    const progress = index / (SOURCE_VERTEX_COUNT - 1);
    const longitude = 100 + progress * 22 + (random() - 0.5) * 1.6;
    const latitude = 28 + Math.sin(progress * Math.PI * 3) * 4 + (random() - 0.5) * 1.6;
    coordinates.push([Number(longitude.toFixed(4)), Number(latitude.toFixed(4))]);
  }

  return coordinates;
}

let source: number[][] = [];
let toleranceIndex = 0;

/** 重绘原始折线与简化折线。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();
  addPolyline(ctx, source, { color: TURF_PALETTE.slate, width: 1.5 });

  const tolerance = TOLERANCES[toleranceIndex];
  let simplifiedCount = source.length;

  if (tolerance > 0) {
    const simplified = simplify(lineString(source), { tolerance, highQuality: true });
    renderLineGeometry(ctx, simplified.geometry, { color: TURF_PALETTE.solar, width: 3, glow: true });
    simplifiedCount = simplified.geometry.coordinates.length;
  } else {
    addPolyline(ctx, source, { color: TURF_PALETTE.solar, width: 3, glow: true });
  }

  ctx.setStatus(`容差 ${tolerance}°：点击地图切换到下一档简化强度。`);
  ctx.setMetrics([
    { label: '原始顶点', value: `${source.length}` },
    { label: '简化容差', value: `${tolerance}°` },
    { label: '简化后顶点', value: `${simplifiedCount}` },
  ]);
}

export const simplifyExample: TurfExample = {
  id: 'simplify',
  title: '折线抽稀简化',
  summary: '用 Douglas-Peucker 算法对抖动折线抽稀，点击循环切换容差，直观看到顶点数下降。',
  turfFunctions: ['simplify', 'lineString'],
  steps: ['进入后展示一条抖动折线', '点击地图循环增大简化容差', '金色为简化结果'],
  activate(ctx) {
    source = buildSource();
    toleranceIndex = 0;
    render(ctx);
    flyTo(ctx, 111, 30, 6_400_000);
  },
  handleClick(ctx) {
    toleranceIndex = (toleranceIndex + 1) % TOLERANCES.length;
    render(ctx);
  },
  reset(ctx) {
    toleranceIndex = 0;
    render(ctx);
  },
};
