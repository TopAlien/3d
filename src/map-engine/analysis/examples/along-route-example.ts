import { along, length, lineString } from '@turf/turf';
import type { Feature, LineString } from 'geojson';
import { formatDistance } from '../example-kit';
import { addPoint, addPolyline, flyTo, TURF_PALETTE } from '../example-kit';
import type { LonLat, TurfExample, TurfExampleContext } from '../example-kit';

/** 巡航速度，单位公里/帧步进（每 60ms 前进的距离）。 */
const CRUISE_STEP_KM = 12;
/** 动画帧间隔，单位毫秒。 */
const FRAME_INTERVAL_MS = 60;

/** 航路途经点集合。 */
let waypoints: LonLat[] = [];
/** 已构建的航路线要素。 */
let route: Feature<LineString> | null = null;
/** 航路总长度，单位公里。 */
let routeLengthKm = 0;
/** 当前巡航里程，单位公里。 */
let progressKm = 0;
/** 动画计时器句柄。 */
let timerId: ReturnType<typeof setInterval> | null = null;

/** 停止巡航动画。 */
function stopTimer(): void {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

/** 依据当前里程返回巡航点位置。 */
function currentPosition(): LonLat {
  if (!route) {
    return waypoints[0] ?? [0, 0];
  }

  const snapped = along(route, progressKm, { units: 'kilometers' });
  return snapped.geometry.coordinates as LonLat;
}

/** 重绘航路、途经点与移动巡航点。 */
function render(ctx: TurfExampleContext): void {
  const { Cesium } = ctx;
  ctx.dataSource.entities.removeAll();

  waypoints.forEach((waypoint, index) => {
    addPoint(ctx, waypoint, { color: TURF_PALETTE.slate, pixelSize: 8, label: `${index + 1}` });
  });

  if (route) {
    addPolyline(ctx, waypoints, { color: TURF_PALETTE.cyan, width: 2 });

    // 巡航点位置由 CallbackProperty 每帧根据 progressKm 求值，实现平滑移动。
    ctx.dataSource.entities.add({
      position: new Cesium.CallbackPositionProperty(() => {
        const [longitude, latitude] = currentPosition();
        return Cesium.Cartesian3.fromDegrees(longitude, latitude);
      }, false),
      point: {
        pixelSize: 14,
        color: Cesium.Color.fromCssColorString(TURF_PALETTE.solar),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  updateMetrics(ctx);
}

/** 更新里程相关度量。 */
function updateMetrics(ctx: TurfExampleContext): void {
  ctx.setMetrics([
    { label: '途经点', value: `${waypoints.length}` },
    { label: '航路总长', value: route ? formatDistance(routeLengthKm) : '需 ≥2 点' },
    { label: '已巡航', value: route ? formatDistance(progressKm) : '—' },
  ]);
}

/** 在航路构建完成后启动循环巡航。 */
function startCruise(ctx: TurfExampleContext): void {
  stopTimer();

  if (!route) {
    return;
  }

  timerId = setInterval(() => {
    progressKm += CRUISE_STEP_KM;

    if (progressKm > routeLengthKm) {
      progressKm = 0;
    }

    updateMetrics(ctx);
  }, FRAME_INTERVAL_MS);
}

export const alongRouteExample: TurfExample = {
  id: 'along-route',
  title: '沿航路巡航',
  summary: '将途经点连成航路，利用 turf.along 按里程插值，驱动一个巡航点沿线循环移动。',
  turfFunctions: ['lineString', 'length', 'along'],
  steps: ['依次点击放置航路途经点', '放置 2 个以上即自动开始巡航', '巡航点会沿航路循环前进'],
  activate(ctx) {
    waypoints = [];
    route = null;
    routeLengthKm = 0;
    progressKm = 0;
    stopTimer();
    ctx.setStatus('依次点击放置途经点，巡航点会沿航路持续移动。');
    render(ctx);
    flyTo(ctx, 110, 32, 6_000_000);
  },
  handleClick(ctx, position) {
    waypoints.push(position);

    if (waypoints.length >= 2) {
      route = lineString(waypoints);
      routeLengthKm = length(route, { units: 'kilometers' });
      progressKm = 0;
      render(ctx);
      startCruise(ctx);
    } else {
      render(ctx);
    }
  },
  reset(ctx) {
    waypoints = [];
    route = null;
    routeLengthKm = 0;
    progressKm = 0;
    stopTimer();
    render(ctx);
    ctx.setStatus('已清空航路，重新点击放置途经点。');
  },
  deactivate() {
    stopTimer();
  },
};
