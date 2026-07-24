import { createGcj02TilingScheme } from '../adapters/cesium/gcj02-tiling-scheme'

type CesiumModule = typeof import('cesium')
type CesiumImageryProvider = import('cesium').ImageryProvider

/** 天地图访问令牌（tk），从环境变量读取；缺失时天地图源不可用。 */
const TIANDITU_KEY = import.meta.env.VITE_TIANDITU_KEY ?? ''

/** 天地图 WMTS 瓦片子域名（t0~t7 轮询，缓解并发瓶颈）。 */
const TIANDITU_SUBDOMAINS = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']

/** 天地图最大瓦片层级。 */
const TIANDITU_MAX_LEVEL = 18

/** 高德瓦片子域名（webst01~04 轮询）。 */
const AMAP_SUBDOMAINS = ['webst01', 'webst02', 'webst03', 'webst04']

/** 高德最大瓦片层级。 */
const AMAP_MAX_LEVEL = 18

/** 腾讯瓦片子域名（p0~p3 轮询）。 */
const TENCENT_SUBDOMAINS = ['0', '1', '2', '3']

/** 腾讯最大瓦片层级。 */
const TENCENT_MAX_LEVEL = 18

/** Google 瓦片子域名（mt0~mt3 轮询）。 */
const GOOGLE_SUBDOMAINS = ['0', '1', '2', '3']

/** Google 最大瓦片层级。 */
const GOOGLE_MAX_LEVEL = 20

/** Sentinel-2 无云影像（EOX s2cloudless）使用的年份版本，取当前可用的最新年份。 */
const SENTINEL2_YEAR = 2024

/** Sentinel-2 无云影像最大瓦片层级（10m 分辨率，层级过高无更多细节）。 */
const SENTINEL2_MAX_LEVEL = 16

/**
 * 构造天地图 WMTS 瓦片地址模板。影像为 CGCS2000 坐标（≈WGS-84），与 WGS-84 叠加图层对齐。
 * @param layer 图层标识：img=影像底图，cia=影像注记。
 */
function buildTiandituUrl(layer: 'img' | 'cia'): string {
  return (
    `https://{s}.tianditu.gov.cn/${layer}_w/wmts?SERVICE=WMTS&REQUEST=GetTile` +
    `&VERSION=1.0.0&LAYER=${layer}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles` +
    `&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TIANDITU_KEY}`
  )
}

/** 构造高德瓦片地址模板。style=6 为卫星影像，style=8 为影像路网标注。 */
function buildAmapUrl(style: 6 | 8): string {
  return `https://{s}.is.autonavi.com/appmaptile?style=${style}&x={x}&y={y}&z={z}`
}

/** 单个底图源的定义。 */
export interface BaseMapSource {
  /** 唯一标识。 */
  readonly id: string
  /** 展示名称。 */
  readonly label: string
  /** 简要说明（新鲜度、坐标特性等）。 */
  readonly description: string
  /** 当前环境下是否可用（例如天地图缺少 key 时为 false）。 */
  readonly available: boolean
  /**
   * 创建该源的影像提供者（可含多层，如影像层 + 注记层，按由下到上的顺序返回）。
   * @param Cesium 动态导入的 Cesium 模块。
   */
  createProviders(Cesium: CesiumModule): CesiumImageryProvider[]
}

/** 全部底图源。上层界面据此渲染切换控件。 */
export const BASE_MAP_SOURCES: BaseMapSource[] = [
  {
    id: 'tianditu',
    label: '天地图影像',
    description: '国家测绘官方影像，坐标已对齐（CGCS2000≈WGS-84）',
    available: Boolean(TIANDITU_KEY),
    createProviders(Cesium) {
      return [
        new Cesium.UrlTemplateImageryProvider({
          url: buildTiandituUrl('img'),
          subdomains: TIANDITU_SUBDOMAINS,
          maximumLevel: TIANDITU_MAX_LEVEL,
          credit: new Cesium.Credit('影像 © 天地图')
        }),
        new Cesium.UrlTemplateImageryProvider({
          url: buildTiandituUrl('cia'),
          subdomains: TIANDITU_SUBDOMAINS,
          maximumLevel: TIANDITU_MAX_LEVEL
        })
      ]
    }
  },
  {
    id: 'amap',
    label: '高德影像',
    description: '高德卫星影像，国内城市更新较勤，已做 GCJ-02 坐标纠偏',
    available: true,
    createProviders(Cesium) {
      const tilingScheme = createGcj02TilingScheme(Cesium)
      return [
        new Cesium.UrlTemplateImageryProvider({
          url: buildAmapUrl(6),
          subdomains: AMAP_SUBDOMAINS,
          tilingScheme,
          maximumLevel: AMAP_MAX_LEVEL,
          credit: new Cesium.Credit('影像 © 高德地图')
        }),
        new Cesium.UrlTemplateImageryProvider({
          url: buildAmapUrl(8),
          subdomains: AMAP_SUBDOMAINS,
          tilingScheme,
          maximumLevel: AMAP_MAX_LEVEL
        })
      ]
    }
  },
  {
    id: 'tencent',
    label: '腾讯影像',
    description: '腾讯卫星影像，与高德不同拍摄批次，已做 GCJ-02 坐标纠偏',
    available: true,
    createProviders(Cesium) {
      // 腾讯瓦片采用 TMS（Y 轴翻转，原点在左下），且按每 16 个瓦片分目录存放。
      return [
        new Cesium.UrlTemplateImageryProvider({
          url: 'https://p{s}.map.gtimg.com/sateTiles/{z}/{gx}/{gy}/{x}_{reverseY}.jpg',
          subdomains: TENCENT_SUBDOMAINS,
          tilingScheme: createGcj02TilingScheme(Cesium),
          maximumLevel: TENCENT_MAX_LEVEL,
          credit: new Cesium.Credit('影像 © 腾讯地图'),
          customTags: {
            gx: (_provider: unknown, x: number) => Math.floor(x / 16),
            gy: (_provider: unknown, _x: number, y: number, level: number) =>
              Math.floor((Math.pow(2, level) - 1 - y) / 16)
          }
        })
      ]
    }
  },
  {
    id: 'google',
    label: 'Google 影像（需代理）',
    description: '全球通常最新，但你的网络需能访问 Google；已做 GCJ-02 坐标纠偏',
    available: true,
    createProviders(Cesium) {
      return [
        new Cesium.UrlTemplateImageryProvider({
          url: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
          subdomains: GOOGLE_SUBDOMAINS,
          tilingScheme: createGcj02TilingScheme(Cesium),
          maximumLevel: GOOGLE_MAX_LEVEL,
          credit: new Cesium.Credit('影像 © Google')
        })
      ]
    }
  },
  {
    id: 'sentinel2',
    label: 'Sentinel-2 近期',
    description: '欧空局近一年无云影像，时相较新但分辨率约 10m，看不清单栋建筑',
    available: true,
    createProviders(Cesium) {
      return [
        new Cesium.UrlTemplateImageryProvider({
          url: `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-${SENTINEL2_YEAR}_3857/default/g/{z}/{y}/{x}.jpg`,
          maximumLevel: SENTINEL2_MAX_LEVEL,
          credit: new Cesium.Credit(`Sentinel-2 cloudless ${SENTINEL2_YEAR} © EOX`)
        })
      ]
    }
  }
]

/** 默认选中的底图源：优先第一个可用源，全部不可用时退回第一个。 */
export const DEFAULT_BASE_MAP_ID =
  BASE_MAP_SOURCES.find((source) => source.available)?.id ?? BASE_MAP_SOURCES[0].id
