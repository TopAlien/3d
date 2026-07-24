/** 按数量级格式化面积：小于 1 平方公里显示为平方米，否则显示平方公里。 */
export function formatArea(squareMeters: number): string {
  if (squareMeters < 1_000_000) {
    return `${Math.round(squareMeters).toLocaleString('zh-CN')} m²`;
  }

  return `${(squareMeters / 1_000_000).toLocaleString('zh-CN', { maximumFractionDigits: 1 })} km²`;
}

/** 按数量级格式化距离：小于 1 公里显示为米，否则显示公里。 */
export function formatDistance(kilometers: number): string {
  if (kilometers < 1) {
    return `${Math.round(kilometers * 1000).toLocaleString('zh-CN')} m`;
  }

  return `${kilometers.toLocaleString('zh-CN', { maximumFractionDigits: 1 })} km`;
}

/** 格式化角度为整数度数。 */
export function formatBearing(degrees: number): string {
  const normalized = (degrees + 360) % 360;
  return `${normalized.toFixed(0)}°`;
}
