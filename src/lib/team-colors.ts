/**
 * Pre-validated team color palette (AD-9).
 * This array is the single source of truth for valid team colors — imported
 * both client-side (color-swatch component) and server-side (API validation).
 * All colors are chosen to remain legible against surface (#0a1929) in dark mode.
 */
export const TEAM_COLORS: string[] = [
  '#00e5ff', // Electric Cyan
  '#a855f7', // Violet
  '#f43f5e', // Rose
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#ec4899', // Pink
]

/**
 * Returns true if the given hex string is in the validated team color palette.
 */
export function isValidTeamColor(hex: string): boolean {
  return TEAM_COLORS.includes(hex.toLowerCase())
}
