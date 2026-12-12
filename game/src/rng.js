// Seeded randomness for Tollkeeper. One mulberry32 stream per run drives the
// map, shuffles, rewards and enemy choices, so ?seed= replays a run exactly.
// A second, cosmetic stream (particles, name flavour) never touches gameplay.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  if (a === 0) a = 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    // Weighted pick over [{w, ...}] entries.
    weighted(list) {
      let total = 0;
      for (const e of list) total += e.w;
      let roll = next() * total;
      for (const e of list) { roll -= e.w; if (roll <= 0) return e; }
      return list[list.length - 1];
    },
    sample(list, n) { return this.shuffle(list).slice(0, n); },
    // A child stream seeded from this one, for a subsystem that must not
    // perturb the parent sequence (shop stock, event flavour).
    fork(tag) { return makeRng(hashSeed(`${tag}:${Math.floor(next() * 1e9)}`)); },
  };
}

export const cosmeticRng = makeRng((Date.now() % 2147483647) ^ 0x51ab);
