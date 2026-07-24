import { featureCollection, nearestPoint, point } from '@turf/turf';
import type { Feature, Point } from 'geojson';
import { formatDistance } from '../example-kit';
import { addPoint, addPolyline, createSeededRandom, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 预置候选设施的经纬度范围，覆盖华东到华中区域。 */
const REGION = { minLon: 104, maxLon: 122, minLat: 24, maxLat: 40 } as const;
/** 预置候选设施数量。 */
const FACILITY_COUNT = 14;

/** 预置的候选设施点。 */
let facilities: LonLat[] = [];

/** 使用固定种子生成一组稳定的候选设施点。 */
function seedFacilities(): LonLat[] {
  const random = createSeededRandom(20260713);
  const result: LonLat[] = [];

  for (let index = 0; index < FACILITY_COUNT; index += 1) {
    const longitude = REGION.minLon + random() * (REGION.maxLon - REGION.minLon);
    const latitude = REGION.minLat + random() * (REGION.maxLat - REGION.minLat);
    result.push([Number(longitude.toFixed(3)), Number(latitude.toFixed(3))]);
  }

  return result;
}

/** 重绘候选设施；当传入目标点时高亮最近设施并连线。 */
function render(ctx: TurfExampleContext, target?: LonLat): void {
  ctx.dataSource.entities.removeAll();

  const collection = featureCollection(facilities.map((facility) => point(facility)));

  if (!target) {
    facilities.forEach((facility) => addPoint(ctx, facility, { color: TURF_PALETTE.slate, pixelSize: 9 }));
    ctx.setMetrics([
      { label: '候选设施', value: `${facilities.length}` },
      { label: '最近设施', value: '待查询' },
      { label: '直线距离', value: '—' },
    ]);
    return;
  }

  const targetFeature = point(target);
  const nearest = nearestPoint(targetFeature, collection) as Feature<Point, { featureIndex: number; distanceToPoint: number }>;
  const nearestIndex = nearest.properties.featureIndex;

  facilities.forEach((facility, index) => {
    addPoint(ctx, facility, {
      color: index === nearestIndex ? TURF_PALETTE.emerald : TURF_PALETTE.slate,
      pixelSize: index === nearestIndex ? 13 : 9,
      label: index === nearestIndex ? '最近' : undefined,
    });
  });

  const nearestCoordinates = nearest.geometry.coordinates as LonLat;
  addPolyline(ctx, [target, nearestCoordinates], { color: TURF_PALETTE.emerald, width: 2, glow: true });
  addPoint(ctx, target, { color: TURF_PALETTE.solar, label: '目标' });

  ctx.setMetrics([
    { label: '候选设施', value: `${facilities.length}` },
    { label: '最近设施', value: `编号 ${nearestIndex + 1}` },
    { label: '直线距离', value: formatDistance(nearest.properties.distanceToPoint) },
  ]);
}

export const nearestPointExample: TurfExample = {
  id: 'nearest-point',
  title: '最近设施查询',
  summary: '在预置候选设施中，实时查找距离目标点最近的一个并连线，常用于最近网点/救援站点定位。',
  turfFunctions: ['nearestPoint', 'featureCollection'],
  steps: ['地图上已预置若干候选设施', '点击任意位置作为目标点', '绿色高亮即为最近设施'],
  activate(ctx) {
    facilities = seedFacilities();
    ctx.setStatus('点击地图选择目标点，自动查找最近的候选设施。');
    render(ctx);
    flyTo(ctx, 113, 32, 5_600_000);
  },
  handleClick(ctx, position) {
    render(ctx, position);
  },
  reset(ctx) {
    render(ctx);
    ctx.setStatus('已重置，重新点击查询最近设施。');
  },
};
