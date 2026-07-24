import { featureCollection, point, polygon, tag } from '@turf/turf';
import type { Feature, Polygon } from 'geojson';
import { addPoint, addPolygon, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 用于归属打标的分区定义。 */
const REGIONS: { name: string; color: string; ring: number[][] }[] = [
  { name: '西区', color: TURF_PALETTE.cyan, ring: [[102, 26], [110, 26], [110, 38], [102, 38], [102, 26]] },
  { name: '中区', color: TURF_PALETTE.solar, ring: [[110, 26], [116, 26], [116, 38], [110, 38], [110, 26]] },
  { name: '东区', color: TURF_PALETTE.rose, ring: [[116, 26], [124, 26], [124, 38], [116, 38], [116, 26]] },
];

/** 待归属的点集合。 */
let dots: LonLat[] = [];

/** 生成初始随机散点。 */
function seedDots(): LonLat[] {
  const random = createSeededRandom(20260716);
  const result: LonLat[] = [];
  for (let index = 0; index < 30; index += 1) {
    result.push([103 + random() * 20, 27 + random() * 10]);
  }
  return result;
}

/** 用 tag 把每个点归属到所在分区并按分区着色。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  REGIONS.forEach((region) => {
    addPolygon(ctx, region.ring, { color: region.color, fillAlpha: 0.06, outlineWidth: 1.5 });
  });

  const polygons = featureCollection(REGIONS.map((region) => polygon([region.ring], { name: region.name }) as Feature<Polygon>));
  const tagged = tag(featureCollection(dots.map((position) => point(position))), polygons, 'name', 'region');

  const counts = new Map<string, number>();

  tagged.features.forEach((feature) => {
    const regionName = feature.properties?.region as string | undefined;
    const matched = REGIONS.find((region) => region.name === regionName);
    counts.set(regionName ?? '区外', (counts.get(regionName ?? '区外') ?? 0) + 1);
    addPoint(ctx, feature.geometry.coordinates as LonLat, { color: matched ? matched.color : TURF_PALETTE.slate, pixelSize: 8 });
  });

  ctx.setMetrics(REGIONS.map((region) => ({ label: region.name, value: `${counts.get(region.name) ?? 0}` })));
}

export const tagExample: TurfExample = {
  id: 'tag',
  title: '点归属打标',
  summary: '用 tag 将每个点归属到其所在的分区并写入区名属性，实现批量“点—面”空间连接。',
  turfFunctions: ['tag', 'polygon'],
  steps: ['进入后展示三个分区与随机点', '点击地图追加点', '点颜色对应其归属分区'],
  activate(ctx) {
    dots = seedDots();
    ctx.setStatus('点击追加点，自动归属到所在分区并着色。');
    render(ctx);
    flyTo(ctx, 113, 32, 6_000_000);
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
