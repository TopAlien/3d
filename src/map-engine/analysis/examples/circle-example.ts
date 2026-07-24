import { area, circle } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 每次点击后半径递增序列，单位公里。 */
const RADII_KM = [120, 220, 340];

/** 已放置的圆心及其半径索引。 */
let circles: { center: LonLat; radiusIndex: number }[] = [];

/** 重绘全部测地圆。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let totalArea = 0;

  circles.forEach((item, index) => {
    const radius = RADII_KM[item.radiusIndex % RADII_KM.length];
    const shape = circle(item.center, radius, { units: 'kilometers', steps: 72 });
    renderPolygonGeometry(ctx, shape.geometry, { color: TURF_PALETTE.cyan, fillAlpha: 0.14 });
    addPoint(ctx, item.center, { color: TURF_PALETTE.solar, label: `${radius}km` });
    totalArea += area(shape);
    void index;
  });

  ctx.setMetrics([
    { label: '圆数量', value: `${circles.length}` },
    { label: '半径序列', value: '120/220/340km' },
    { label: '总面积', value: circles.length ? formatArea(totalArea) : '—' },
  ]);
}

export const circleExample: TurfExample = {
  id: 'circle',
  title: '测地圆生成',
  summary: '以点击位置为圆心生成真实的测地圆（沿球面等距），半径按序列递增。',
  turfFunctions: ['circle', 'area'],
  steps: ['点击地图放置圆心', '不同圆心使用递增半径', '侧栏累计所有圆面积'],
  activate(ctx) {
    circles = [];
    ctx.setStatus('点击地图放置圆心，生成测地圆。');
    render(ctx);
    flyTo(ctx, 108, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    circles.push({ center: position, radiusIndex: circles.length });
    render(ctx);
  },
  reset(ctx) {
    circles = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置圆心。');
  },
};
