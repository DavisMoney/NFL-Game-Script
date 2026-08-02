/** Deterministic string hash (FNV-1a) so variant choices stay stable across runs. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministically picks one of `templates` from a stable seed. */
export function pickVariant<T>(templates: readonly T[], seed: string): T {
  return templates[hashString(seed) % templates.length];
}
