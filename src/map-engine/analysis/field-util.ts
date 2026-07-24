import { distance, point, pointGrid } from '@turf/turf';
import type { BBox, FeatureCollection, Point } from 'geojson';

/** 标量场覆盖范围。 */
export const FIELD_BBOX: BBox = [100, 24, 122, 40];

/** 一个高斯“山峰”，用于合成连续标量场。 */
export interface FieldPeak {
  lon: number;
  lat: number;
  height: number;
  scaleKm: number;
}

/** 计算某坐标处的标量场取值：所有山峰高斯衰减之和。 */
export function fieldAt(longitude: number, latitude: number, peaks: FieldPeak[]): number {
  let value = 0;

  for (const peak of peaks) {
    const d = distance(point([longitude, latitude]), point([peak.lon, peak.lat]), { units: 'kilometers' });
    value += peak.height * Math.exp(-((d / peak.scaleKm) ** 2));
  }

  return value;
}

/** 基于标量场构建一张带指定属性值的规则点栅格，用于等值线/等值面计算。 */
export function buildValuedGrid(cellSideKm: number, peaks: FieldPeak[], property: string): FeatureCollection<Point> {
  const grid = pointGrid(FIELD_BBOX, cellSideKm, { units: 'kilometers' });

  for (const feature of grid.features) {
    const [longitude, latitude] = feature.geometry.coordinates;
    feature.properties = { [property]: fieldAt(longitude, latitude, peaks) };
  }

  return grid;
}
