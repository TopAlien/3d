import { area, concave, featureCollection, point } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 凹包最大边长阈值，单位公里；越小越贴合点集轮廓。 */
const MAX_EDGE_KM = 500;

/** 当前散点集合。 */
let scatter: LonLat[] = [];

/** 重绘散点并在点数足够时生成凹包。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let hullArea = 0;
  let hasHull = false;

  if (scatter.length >= 3) {
    const collection = featureCollection(scatter.map((position) => point(position)));
    const hull = concave(collection, { maxEdge: MAX_EDGE_KM, units: 'kilometers' });

    if (hull) {
      renderPolygonGeometry(ctx, hull.geometry, { color: TURF_PALETTE.emerald, fillAlpha: 0.16 });
      hullArea = area(hull);
      hasHull = true;
    }
  }

  scatter.forEach((position, index) => {
    addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9, label: `${index + 1}` });
  });

  ctx.setMetrics([
    { label: '散点数量', value: `${scatter.length}` },
    { label: '最大边长', value: `${MAX_EDGE_KM} km` },
    { label: '凹包面积', value: hasHull ? formatArea(hullArea) : '需更多点' },
  ]);
}

export const concaveHullExample: TurfExample = {
  id: 'concave-hull',
  title: '散点凹包',
  summary: '生成比凸包更贴合点集轮廓的凹包（concave hull），能反映点群真实形态与凹陷。',
  turfFunctions: ['concave', 'area'],
  steps: ['点击放置多个散点', '受最大边长约束生成凹包', '点越密凹包越贴合轮廓'],
  activate(ctx) {
    scatter = [];
    ctx.setStatus('点击放置散点，生成贴合轮廓的凹包。');
    render(ctx);
    flyTo(ctx, 110, 33, 5_200_000);
  },
  handleClick(ctx, position) {
    scatter.push(position);
    render(ctx);
  },
  reset(ctx) {
    scatter = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置散点。');
  },
};
