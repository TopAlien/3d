import { clustersKmeans, featureCollection, point } from '@turf/turf';
import { addPoint, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 聚类簇数。 */
const CLUSTER_COUNT = 5;
/** 每簇分配的颜色。 */
const CLUSTER_COLORS = [
  TURF_PALETTE.cyan,
  TURF_PALETTE.solar,
  TURF_PALETTE.violet,
  TURF_PALETTE.emerald,
  TURF_PALETTE.rose,
];

/** 参与聚类的点集合。 */
let dots: LonLat[] = [];

/** 生成一批带聚集趋势的初始点。 */
function seedDots(): LonLat[] {
  const random = createSeededRandom(20260713);
  const centers: LonLat[] = [
    [106, 30],
    [115, 35],
    [112, 27],
    [118, 31],
  ];
  const result: LonLat[] = [];

  for (const center of centers) {
    for (let index = 0; index < 12; index += 1) {
      result.push([center[0] + (random() - 0.5) * 6, center[1] + (random() - 0.5) * 5]);
    }
  }

  return result;
}

/** 对当前点集做 K 均值聚类并按簇着色。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  const clustered = clustersKmeans(featureCollection(dots.map((position) => point(position))), {
    numberOfClusters: CLUSTER_COUNT,
  });

  const centroids = new Map<number, LonLat>();

  clustered.features.forEach((feature) => {
    const cluster = Number(feature.properties.cluster ?? 0);
    const coordinates = feature.geometry.coordinates as LonLat;
    addPoint(ctx, coordinates, { color: CLUSTER_COLORS[cluster % CLUSTER_COLORS.length], pixelSize: 8 });

    const centroid = feature.properties.centroid;
    if (Array.isArray(centroid)) {
      centroids.set(cluster, [centroid[0], centroid[1]]);
    }
  });

  centroids.forEach((coordinates, cluster) => {
    addPoint(ctx, coordinates, { color: CLUSTER_COLORS[cluster % CLUSTER_COLORS.length], pixelSize: 16, label: `簇${cluster + 1}` });
  });

  ctx.setMetrics([
    { label: '样本点', value: `${dots.length}` },
    { label: '簇数量', value: `${CLUSTER_COUNT}` },
    { label: '大点为', value: '各簇质心' },
  ]);
}

export const clustersKmeansExample: TurfExample = {
  id: 'clusters-kmeans',
  title: 'K 均值聚类',
  summary: '把点集划分为 K 个簇并标注各簇质心，是网点选址、区域划分的常用无监督聚类方法。',
  turfFunctions: ['clustersKmeans', 'featureCollection'],
  steps: ['进入后展示预置样本的聚类结果', '点击地图追加样本点', '聚类与质心实时刷新'],
  activate(ctx) {
    dots = seedDots();
    ctx.setStatus('点击追加样本点，K 均值聚类结果实时刷新。');
    render(ctx);
    flyTo(ctx, 112, 31, 6_000_000);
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
