import { clustersDbscan, featureCollection, point } from '@turf/turf';
import { addPoint, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 邻域半径，单位公里。 */
const MAX_DISTANCE_KM = 120;
/** 构成核心点的最小邻居数。 */
const MIN_POINTS = 3;
/** 各簇分配的颜色。 */
const CLUSTER_COLORS = [TURF_PALETTE.cyan, TURF_PALETTE.solar, TURF_PALETTE.violet, TURF_PALETTE.emerald, TURF_PALETTE.rose];

/** 参与聚类的点集合。 */
let dots: LonLat[] = [];

/** 生成若干密集簇 + 少量离散噪声点。 */
function seedDots(): LonLat[] {
  const random = createSeededRandom(20260714);
  const centers: LonLat[] = [
    [106, 30],
    [116, 34],
    [112, 28],
  ];
  const result: LonLat[] = [];

  for (const center of centers) {
    for (let index = 0; index < 14; index += 1) {
      result.push([center[0] + (random() - 0.5) * 2.4, center[1] + (random() - 0.5) * 2]);
    }
  }

  for (let index = 0; index < 8; index += 1) {
    result.push([101 + random() * 20, 25 + random() * 13]);
  }

  return result;
}

/** 对当前点集做 DBSCAN 密度聚类，噪声点用灰色标注。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const clustered = clustersDbscan(featureCollection(dots.map((position) => point(position))), MAX_DISTANCE_KM, {
    units: 'kilometers',
    minPoints: MIN_POINTS,
  });

  let noiseCount = 0;
  const clusterIds = new Set<number>();

  clustered.features.forEach((feature) => {
    const type = feature.properties.dbscan;
    const coordinates = feature.geometry.coordinates as LonLat;

    if (type === 'noise' || feature.properties.cluster === undefined) {
      noiseCount += 1;
      addPoint(ctx, coordinates, { color: TURF_PALETTE.slate, pixelSize: 6 });
      return;
    }

    const cluster = Number(feature.properties.cluster);
    clusterIds.add(cluster);
    addPoint(ctx, coordinates, {
      color: CLUSTER_COLORS[cluster % CLUSTER_COLORS.length],
      pixelSize: type === 'core' ? 10 : 7,
    });
  });

  ctx.setMetrics([
    { label: '样本点', value: `${dots.length}` },
    { label: '识别簇数', value: `${clusterIds.size}` },
    { label: '噪声点', value: `${noiseCount}` },
  ]);
}

export const clustersDbscanExample: TurfExample = {
  id: 'clusters-dbscan',
  title: 'DBSCAN 密度聚类',
  summary: '按密度自动识别任意形状的簇并剔除离群噪声点（灰色），无需预设簇数。',
  turfFunctions: ['clustersDbscan', 'featureCollection'],
  steps: ['进入后展示密度聚类结果', '点击地图追加样本点', '灰色为被判定的噪声点'],
  activate(ctx) {
    dots = seedDots();
    ctx.setStatus('点击追加样本点，DBSCAN 密度聚类实时刷新。');
    render(ctx);
    flyTo(ctx, 111, 31, 6_000_000);
  },
  handleClick(ctx, position) {
    dots.push(position);
    render(ctx);
  },
  reset(ctx) {
    dots = seedDots();
    render(ctx);
    ctx.setStatus('已恢复初始样本点。');
  },
};
