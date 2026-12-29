/**
 * Escapes regex metacharacters so user-supplied search strings cannot trigger
 * unintended patterns or catastrophic backtracking (ReDoS).
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
