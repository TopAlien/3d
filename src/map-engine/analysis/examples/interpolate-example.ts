import { featureCollection, interpolate, point } from '@turf/turf';
import type { Feature, Point } from 'geojson';
import { fieldAt, type FieldPeak } from '../example-kit';
import { addPoint, flyTo, rampColor, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 插值输出栅格的单元尺寸，单位公里。 */
const CELL_SIZE_KM = 70;
/** 参与插值的观测值属性名。 */
const VALUE_PROPERTY = 'value';

/** 合成观测值时使用的固定山峰。 */
const BASE_PEAKS: FieldPeak[] = [
  { lon: 106, lat: 30, height: 80, scaleKm: 500 },
  { lon: 118, lat: 34, height: 60, scaleKm: 450 },
];

/** 用户点击新增的观测站点。 */
let samples: LonLat[] = [];

/** 依据观测点做反距离加权插值并栅格化着色。 */
function render(ctx: TurfExampleContext): void {
  const { Cesium } = ctx;
  ctx.dataSource.entities.removeAll();

  const observationPoints = samples.map((position) => {
    const value = fieldAt(position[0], position[1], BASE_PEAKS) + 40;
    return point(position, { [VALUE_PROPERTY]: value });
  });

  if (observationPoints.length >= 3) {
    const grid = interpolate(featureCollection(observationPoints), CELL_SIZE_KM, {
      gridType: 'square',
      property: VALUE_PROPERTY,
      units: 'kilometers',
      weight: 2,
    });

    const values = grid.features.map((cell) => Number(cell.properties?.[VALUE_PROPERTY] ?? 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;

    grid.features.forEach((cell) => {
      if (cell.geometry.type !== 'Polygon') {
        return;
      }
      const value = Number(cell.properties?.[VALUE_PROPERTY] ?? 0);
      const positions = Cesium.Cartesian3.fromDegreesArray(cell.geometry.coordinates[0].flat());
      ctx.dataSource.entities.add({
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(positions),
          material: rampColor(Cesium, (value - min) / span).withAlpha(0.55),
          outline: false,
        },
      });
    });
  }

  samples.forEach((position) => addPoint(ctx, position, { color: TURF_PALETTE.solar, pixelSize: 9 }));

  ctx.setMetrics([
    { label: '观测点', value: `${samples.length}` },
    { label: '插值方式', value: 'IDW (w=2)' },
    { label: '栅格尺寸', value: samples.length >= 3 ? `${CELL_SIZE_KM} km` : '需 ≥3 点' },
  ]);
}

export const interpolateExample: TurfExample = {
  id: 'interpolate',
  title: 'IDW 反距离插值',
  summary: '由离散观测点做反距离加权（IDW）插值，栅格化为连续场并热力着色，如气温/污染扩散。',
  turfFunctions: ['interpolate', 'featureCollection'],
  steps: ['点击放置至少 3 个观测点', '自动插值为连续栅格场', '颜色由冷到暖表示取值高低'],
  activate(ctx) {
    samples = [];
    ctx.setStatus('点击放置观测点（≥3），反距离插值出连续场。');
    render(ctx);
    flyTo(ctx, 111, 32, 6_400_000);
  },
  handleClick(ctx, position) {
    samples.push(position);
    render(ctx);
  },
  reset(ctx) {
    samples = [];
    render(ctx);
    ctx.setStatus('已清空观测点，重新点击放置。');
  },
};
