/**
 * Converts a hex color string to an rgba() CSS value with the given opacity.
 * Handles both shorthand (#rgb) and full (#rrggbb) formats.
 */
export function hexToRgba(hex: string, opacity: number): string {
  const cleaned = hex ? hex.replace('#', '') : ''
  if (!cleaned || (cleaned.length !== 3 && cleaned.length !== 6)) {
    return 'rgba(0, 0, 0, 0)'
  }
  let r: number, g: number, b: number

  if (cleaned.length === 3) {
    r = parseInt(cleaned[0] + cleaned[0], 16)
    g = parseInt(cleaned[1] + cleaned[1], 16)
    b = parseInt(cleaned[2] + cleaned[2], 16)
  } else {
    r = parseInt(cleaned.substring(0, 2), 16)
    g = parseInt(cleaned.substring(2, 4), 16)
    b = parseInt(cleaned.substring(4, 6), 16)
  }

  return `rgba(${r}, ${g}, ${b}, ${opacity})`
}
