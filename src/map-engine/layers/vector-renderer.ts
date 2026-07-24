import type { Geometry } from 'geojson';
import { addPolygon, addPolyline } from '../adapters/cesium/entity-factory';
import type { TurfExampleContext } from '../core/types';

export { addPolygon, addPolyline };

/** 从 Polygon 或 MultiPolygon 几何中取出全部外环坐标序列。 */
export function outerRings(geometry: Geometry): number[][][] {
  if (geometry.type === 'Polygon') {
    return [geometry.coordinates[0]];
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.map((polygon) => polygon[0]);
  }

  return [];
}

interface RenderPolygonOptions {
  color: string;
  fillAlpha?: number;
  outlineWidth?: number;
}

/** 将 Turf 输出的 Polygon/MultiPolygon 几何渲染为地图多边形（逐外环）。 */
export function renderPolygonGeometry(
  ctx: TurfExampleContext,
  geometry: Geometry,
  options: RenderPolygonOptions,
): void {
  for (const ring of outerRings(geometry)) {
    addPolygon(ctx, ring, options);
  }
}

/** 从 LineString 或 MultiLineString 几何中取出全部坐标段。 */
export function lineSegments(geometry: Geometry): number[][][] {
  if (geometry.type === 'LineString') {
    return [geometry.coordinates];
  }

  if (geometry.type === 'MultiLineString') {
    return geometry.coordinates;
  }

  return [];
}

interface RenderLineOptions {
  color: string;
  width?: number;
  glow?: boolean;
}

/** 将 Turf 输出的 LineString/MultiLineString 几何渲染为地图折线（逐段）。 */
export function renderLineGeometry(
  ctx: TurfExampleContext,
  geometry: Geometry,
  options: RenderLineOptions,
): void {
  for (const segment of lineSegments(geometry)) {
    addPolyline(ctx, segment, options);
  }
}
