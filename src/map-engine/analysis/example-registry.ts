import { alongRouteExample } from './examples/along-route-example';
import { areaCentroidExample } from './examples/area-centroid-example';
import { bboxEnvelopeExample } from './examples/bbox-envelope-example';
import { bezierSplineExample } from './examples/bezier-spline-example';
import { booleanOpsExample } from './examples/boolean-ops-example';
import { booleanRelationsExample } from './examples/boolean-relations-example';
import { bufferExample } from './examples/buffer-example';
import { centerComparisonExample } from './examples/center-comparison-example';
import { circleExample } from './examples/circle-example';
import { clustersDbscanExample } from './examples/clusters-dbscan-example';
import { clustersKmeansExample } from './examples/clusters-kmeans-example';
import { concaveHullExample } from './examples/concave-hull-example';
import { convexHullExample } from './examples/convex-hull-example';
import { dissolveExample } from './examples/dissolve-example';
import { ellipseExample } from './examples/ellipse-example';
import { explodeKinksExample } from './examples/explode-kinks-example';
import { greatCircleExample } from './examples/great-circle-example';
import { hexGridExample } from './examples/hex-grid-example';
import { interpolateExample } from './examples/interpolate-example';
import { isobandsExample } from './examples/isobands-example';
import { isolinesExample } from './examples/isolines-example';
import { lineChunkExample } from './examples/line-chunk-example';
import { lineIntersectExample } from './examples/line-intersect-example';
import { lineOffsetExample } from './examples/line-offset-example';
import { lineSliceExample } from './examples/line-slice-example';
import { lineSplitExample } from './examples/line-split-example';
import { maskExample } from './examples/mask-example';
import { midpointDestinationExample } from './examples/midpoint-destination-example';
import { nearestPointExample } from './examples/nearest-point-example';
import { nearestPointOnLineExample } from './examples/nearest-point-on-line-example';
import { pointGridExample } from './examples/point-grid-example';
import { pointInPolygonExample } from './examples/point-in-polygon-example';
import { pointsWithinPolygonExample } from './examples/points-within-polygon-example';
import { polygonLineConvertExample } from './examples/polygon-line-convert-example';
import { randomPointsExample } from './examples/random-points-example';
import { randomPolygonExample } from './examples/random-polygon-example';
import { rhumbLineExample } from './examples/rhumb-line-example';
import { sampleExample } from './examples/sample-example';
import { sectorExample } from './examples/sector-example';
import { shortestPathExample } from './examples/shortest-path-example';
import { simplifyExample } from './examples/simplify-example';
import { squareGridExample } from './examples/square-grid-example';
import { tagExample } from './examples/tag-example';
import { tesselateExample } from './examples/tesselate-example';
import { tinExample } from './examples/tin-example';
import { transformRotateExample } from './examples/transform-rotate-example';
import { transformScaleExample } from './examples/transform-scale-example';
import { transformTranslateExample } from './examples/transform-translate-example';
import { triangleGridExample } from './examples/triangle-grid-example';
import { voronoiExample } from './examples/voronoi-example';
import type { TurfExample } from '../core/types';

/** 一个示例分组。 */
export interface TurfExampleGroup {
  /** 分组标题。 */
  title: string;
  /** 该分组下的示例。 */
  examples: TurfExample[];
}

/** 全部 50 个 Turf 示例，按主题分组。 */
export const TURF_EXAMPLE_GROUPS: TurfExampleGroup[] = [
  {
    title: '测量与基础几何',
    examples: [
      bufferExample,
      greatCircleExample,
      rhumbLineExample,
      midpointDestinationExample,
      bboxEnvelopeExample,
      circleExample,
      ellipseExample,
      sectorExample,
      areaCentroidExample,
      centerComparisonExample,
    ],
  },
  {
    title: '网格与采样',
    examples: [
      hexGridExample,
      squareGridExample,
      triangleGridExample,
      pointGridExample,
      randomPointsExample,
      randomPolygonExample,
      sampleExample,
    ],
  },
  {
    title: '插值与聚类',
    examples: [interpolateExample, isolinesExample, isobandsExample, tinExample, clustersKmeansExample, clustersDbscanExample],
  },
  {
    title: '形状生成与变换',
    examples: [
      convexHullExample,
      concaveHullExample,
      tesselateExample,
      simplifyExample,
      bezierSplineExample,
      transformRotateExample,
      transformTranslateExample,
      transformScaleExample,
      dissolveExample,
      maskExample,
      explodeKinksExample,
      polygonLineConvertExample,
    ],
  },
  {
    title: '点面关系',
    examples: [
      nearestPointExample,
      pointInPolygonExample,
      pointsWithinPolygonExample,
      tagExample,
      voronoiExample,
      booleanRelationsExample,
      booleanOpsExample,
    ],
  },
  {
    title: '线操作',
    examples: [
      nearestPointOnLineExample,
      lineSliceExample,
      lineChunkExample,
      lineOffsetExample,
      lineIntersectExample,
      lineSplitExample,
      shortestPathExample,
      alongRouteExample,
    ],
  },
];

/** 展平后的全部示例，供实验室主逻辑按 id 查找。 */
export const TURF_EXAMPLES: TurfExample[] = TURF_EXAMPLE_GROUPS.flatMap((group) => group.examples);

/** 默认进入的示例 id。 */
export const DEFAULT_EXAMPLE_ID = bufferExample.id;
