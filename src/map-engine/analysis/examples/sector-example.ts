import { area, lineArc, sector } from '@turf/turf';
import { formatArea } from '../example-kit';
import { addPoint, flyTo, TURF_PALETTE } from '../example-kit';
import { renderLineGeometry, renderPolygonGeometry } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 扇形半径，单位公里。 */
const SECTOR_RADIUS_KM = 400;
/** 扇形张角，单位度。 */
const SECTOR_SPAN = 70;

/** 已放置的扇形顶点及其起始方位。 */
let sectors: { center: LonLat; bearing: number }[] = [];

/** 重绘全部扇形与其外弧。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  let totalArea = 0;

  sectors.forEach((item) => {
    const bearing1 = item.bearing;
    const bearing2 = item.bearing + SECTOR_SPAN;
    const wedge = sector(item.center, SECTOR_RADIUS_KM, bearing1, bearing2, { units: 'kilometers' });
    renderPolygonGeometry(ctx, wedge.geometry, { color: TURF_PALETTE.solar, fillAlpha: 0.2 });

    const arc = lineArc(item.center, SECTOR_RADIUS_KM, bearing1, bearing2, { units: 'kilometers' });
    renderLineGeometry(ctx, arc.geometry, { color: TURF_PALETTE.rose, width: 2, glow: true });

    addPoint(ctx, item.center, { color: TURF_PALETTE.cyan, label: `${bearing1}°` });
    totalArea += area(wedge);
  });

  ctx.setMetrics([
    { label: '扇形数量', value: `${sectors.length}` },
    { label: '半径/张角', value: `${SECTOR_RADIUS_KM}km/${SECTOR_SPAN}°` },
    { label: '总面积', value: sectors.length ? formatArea(totalArea) : '—' },
  ]);
}

export const sectorExample: TurfExample = {
  id: 'sector',
  title: '扇形与圆弧',
  summary: '以点击位置为顶点生成扇形覆盖区并绘制其外弧，常用于雷达/信号扇区表达。',
  turfFunctions: ['sector', 'lineArc', 'area'],
  steps: ['点击地图放置扇形顶点', '每个扇形起始方位递增', '红色为扇形外弧'],
  activate(ctx) {
    sectors = [];
    ctx.setStatus('点击地图放置扇形顶点，观察扇区覆盖与外弧。');
    render(ctx);
    flyTo(ctx, 108, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    sectors.push({ center: position, bearing: (sectors.length * 55) % 360 });
    render(ctx);
  },
  reset(ctx) {
    sectors = [];
    render(ctx);
    ctx.setStatus('已清空，重新点击放置扇形顶点。');
  },
};
