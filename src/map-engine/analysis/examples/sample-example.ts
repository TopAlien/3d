import { featureCollection, point, sample } from '@turf/turf';
import { addPoint, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 抽样数量。 */
const SAMPLE_SIZE = 12;
/** 总体点数量。 */
const POPULATION_SIZE = 60;

/** 总体点集合。 */
let population: LonLat[] = [];
/** 当前抽样计数，用于每次点击变化种子。 */
let drawCount = 0;

/** 生成固定总体点。 */
function seedPopulation(): LonLat[] {
  const random = createSeededRandom(20260717);
  const result: LonLat[] = [];
  for (let index = 0; index < POPULATION_SIZE; index += 1) {
    result.push([102 + random() * 20, 25 + random() * 13]);
  }
  return result;
}

/** 从总体中随机抽取子集并高亮。 */
function render(ctx: TurfExampleContext, doSample: boolean): void {
  ctx.dataSource.entities.removeAll();

  const collection = featureCollection(population.map((position) => point(position)));
  const sampledKeys = new Set<string>();

  if (doSample) {
    const sampled = sample(collection, SAMPLE_SIZE);
    sampled.features.forEach((feature) => sampledKeys.add((feature.geometry.coordinates as LonLat).join(',')));
  }

  population.forEach((position) => {
    const picked = sampledKeys.has(position.join(','));
    addPoint(ctx, position, { color: picked ? TURF_PALETTE.solar : TURF_PALETTE.slate, pixelSize: picked ? 11 : 5 });
  });

  ctx.setMetrics([
    { label: '总体点数', value: `${population.length}` },
    { label: '抽样数量', value: `${SAMPLE_SIZE}` },
    { label: '抽样批次', value: doSample ? `${drawCount}` : '待抽样' },
  ]);
}

export const sampleExample: TurfExample = {
  id: 'sample',
  title: '随机抽样',
  summary: '从大量总体点中随机抽取固定数量的子集（sample），点击可反复重抽，用于抽检与快速预览。',
  turfFunctions: ['sample', 'featureCollection'],
  steps: ['进入后展示全部总体点', '点击地图执行一次随机抽样', '金色放大点为被抽中的样本'],
  activate(ctx) {
    population = seedPopulation();
    drawCount = 0;
    ctx.setStatus('点击地图从总体中随机抽取样本，可反复重抽。');
    render(ctx, false);
    flyTo(ctx, 111, 31, 6_000_000);
  },
  handleClick(ctx) {
    drawCount += 1;
    render(ctx, true);
  },
  reset(ctx) {
    drawCount = 0;
    render(ctx, false);
    ctx.setStatus('已重置，点击重新抽样。');
  },
};
