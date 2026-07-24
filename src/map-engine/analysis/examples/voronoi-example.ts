import { featureCollection, point, voronoi } from '@turf/turf';
import type { BBox } from 'geojson';
import { addPoint, addPolygon, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** Voronoi 计算与裁剪使用的边界框 [minLon, minLat, maxLon, maxLat]。 */
const CLIP_BBOX: BBox = [100, 24, 122, 40];
/** 依次为每个站点分配的高亮颜色。 */
const CELL_COLORS = [
  TURF_PALETTE.cyan,
  TURF_PALETTE.solar,
  TURF_PALETTE.violet,
  TURF_PALETTE.emerald,
  TURF_PALETTE.rose,
  TURF_PALETTE.copper,
  TURF_PALETTE.mint,
];

/** 已放置的站点集合。 */
let sites: LonLat[] = [];

/** 将坐标限制在裁剪框内，避免越界站点导致泰森多边形异常。 */
function clampToBBox(position: LonLat): LonLat {
  const longitude = Math.min(Math.max(position[0], CLIP_BBOX[0]), CLIP_BBOX[2]);
  const latitude = Math.min(Math.max(position[1], CLIP_BBOX[1]), CLIP_BBOX[3]);
  return [longitude, latitude];
}

/** 重绘裁剪框、泰森多边形单元与站点。 */
function render(ctx: TurfExampleContext): void {
  ctx.dataSource.entities.removeAll();

  addPolygon(
    ctx,
    [
      [CLIP_BBOX[0], CLIP_BBOX[1]],
      [CLIP_BBOX[2], CLIP_BBOX[1]],
      [CLIP_BBOX[2], CLIP_BBOX[3]],
      [CLIP_BBOX[0], CLIP_BBOX[3]],
      [CLIP_BBOX[0], CLIP_BBOX[1]],
    ],
    { color: TURF_PALETTE.slate, fillAlpha: 0.04, outlineWidth: 1 },
  );

  if (sites.length >= 2) {
    const collection = featureCollection(sites.map((site) => point(site)));
    const cells = voronoi(collection, { bbox: CLIP_BBOX });

    cells.features.forEach((cell, index) => {
      if (cell && cell.geometry.type === 'Polygon') {
        addPolygon(ctx, cell.geometry.coordinates[0], {
          color: CELL_COLORS[index % CELL_COLORS.length],
          fillAlpha: 0.2,
          outlineWidth: 1.5,
        });
      }
    });
  }

  sites.forEach((site, index) => {
    addPoint(ctx, site, { color: CELL_COLORS[index % CELL_COLORS.length], pixelSize: 10, label: `${index + 1}` });
  });

  ctx.setMetrics([
    { label: '站点数量', value: `${sites.length}` },
    { label: '泰森单元', value: sites.length >= 2 ? `${sites.length}` : '需 ≥2 点' },
    { label: '裁剪范围', value: '100°~122°E' },
  ]);
}

export const voronoiExample: TurfExample = {
  id: 'voronoi',
  title: '泰森多边形',
  summary: '为一组站点生成泰森多边形（Voronoi），每个单元代表离该站点最近的势力范围。',
  turfFunctions: ['voronoi', 'featureCollection'],
  steps: ['在灰色边框范围内点击放置站点', '放置 2 个以上会生成势力范围划分', '不同颜色对应不同站点'],
  activate(ctx) {
    sites = [];
    ctx.setStatus('在边框范围内点击放置站点，自动划分最近势力范围。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    sites.push(clampToBBox(position));
    render(ctx);
  },
  reset(ctx) {
    sites = [];
    render(ctx);
    ctx.setStatus('已清空站点，重新点击放置。');
  },
};
