/**
 * Converts a team name into a URL-safe slug.
 * Strips diacritics, lowercases, replaces non-alphanumeric runs with hyphens.
 */
export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
