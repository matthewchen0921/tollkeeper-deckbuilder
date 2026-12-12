// The things below the flood. Each enemy is a small move table; combat.js
// rolls the next intent from it (never the same buff twice in a row, scripted
// openers for elites and the boss) and shows it before it lands.
//
// Move kinds: attack {dmg, hits}, block {amt}, buff {str|ritual|metal},
// debuff {weak|frail|vuln|poison} (applied to the Tollkeeper), and combos
// carrying both dmg and a debuff. `art` names a figure in art.js.

const E = (id, name, hp, art, hue, moves, extra = {}) =>
  ({ id, name, hp, art, hue, moves, ...extra });

export const ENEMIES = [
  E('drowned-rat', 'Drowned Rat', [12, 16], 'rat', 210, [
    { kind: 'attack', dmg: 5, w: 3 },
    { kind: 'attack', dmg: 3, hits: 2, w: 2 },
    { kind: 'debuff', weak: 1, w: 1 },
  ]),
  E('bell-bat', 'Bell Bat', [14, 18], 'bat', 265, [
    { kind: 'attack', dmg: 4, hits: 2, w: 3 },
    { kind: 'attack', dmg: 7, w: 2 },
    { kind: 'block', amt: 6, w: 1 },
  ]),
  E('silt-crab', 'Silt Crab', [20, 26], 'crab', 18, [
    { kind: 'attack', dmg: 8, w: 3 },
    { kind: 'block', amt: 9, w: 2 },
    { kind: 'attack', dmg: 6, frail: 1, w: 1 },
  ]),
  E('choir-eel', 'Choir Eel', [18, 24], 'eel', 160, [
    { kind: 'attack', dmg: 6, poison: 2, w: 3 },
    { kind: 'attack', dmg: 9, w: 2 },
    { kind: 'debuff', vuln: 1, w: 1 },
  ]),
  E('pale-acolyte', 'Pale Acolyte', [22, 28], 'acolyte', 45, [
    { kind: 'attack', dmg: 7, w: 3 },
    { kind: 'buff', ritual: 2, w: 1 },
    { kind: 'debuff', frail: 2, w: 2 },
  ]),
  E('rope-wraith', 'Rope Wraith', [26, 32], 'wraith', 190, [
    { kind: 'attack', dmg: 10, w: 3 },
    { kind: 'attack', dmg: 5, hits: 2, w: 2 },
    { kind: 'debuff', weak: 2, w: 1 },
  ]),
  E('gargoyle', 'Weeping Gargoyle', [34, 42], 'gargoyle', 230, [
    { kind: 'attack', dmg: 12, w: 3 },
    { kind: 'block', amt: 12, w: 2 },
    { kind: 'buff', metal: 3, w: 1 },
  ]),
  E('drowned-knight', 'Drowned Knight', [38, 46], 'knight', 205, [
    { kind: 'attack', dmg: 11, w: 3 },
    { kind: 'attack', dmg: 7, hits: 2, w: 2 },
    { kind: 'buff', str: 2, w: 1 },
  ]),
  E('lamprey-priest', 'Lamprey Priest', [32, 40], 'priest', 350, [
    { kind: 'attack', dmg: 8, poison: 3, w: 3 },
    { kind: 'debuff', vuln: 2, w: 2 },
    { kind: 'attack', dmg: 13, w: 2 },
  ]),
  E('tide-hound', 'Tide Hound', [28, 36], 'hound', 175, [
    { kind: 'attack', dmg: 6, hits: 3, w: 2 },
    { kind: 'attack', dmg: 12, w: 3 },
    { kind: 'debuff', weak: 1, frail: 1, w: 1 },
  ]),

  // ---- elites -------------------------------------------------------------
  E('bronze-warden', 'The Bronze Warden', [78, 86], 'warden', 35, [
    { kind: 'attack', dmg: 14, w: 3 },
    { kind: 'attack', dmg: 8, hits: 2, w: 2 },
    { kind: 'buff', metal: 4, w: 1 },
    { kind: 'debuff', frail: 2, w: 1 },
  ], { elite: true, opener: 0 }),
  E('mother-of-eels', 'Mother of Eels', [68, 76], 'mother', 150, [
    { kind: 'attack', dmg: 9, poison: 4, w: 3 },
    { kind: 'attack', dmg: 6, hits: 3, w: 2 },
    { kind: 'buff', ritual: 3, w: 1 },
  ], { elite: true, opener: 0 }),
  E('the-choirmaster', 'The Choirmaster', [72, 82], 'choirmaster', 280, [
    { kind: 'attack', dmg: 10, vuln: 2, w: 3 },
    { kind: 'attack', dmg: 16, w: 2 },
    { kind: 'debuff', weak: 2, frail: 1, w: 2 },
  ], { elite: true, opener: 0 }),

  // ---- boss ---------------------------------------------------------------
  E('ninth-bell', 'The Ninth Bell', [158, 172], 'bell', 42, [
    { kind: 'attack', dmg: 15, w: 3 },
    { kind: 'attack', dmg: 8, hits: 3, w: 2 },
    { kind: 'attack', dmg: 11, vuln: 2, w: 2 },
    { kind: 'buff', str: 2, w: 1 },
    { kind: 'debuff', frail: 2, weak: 1, w: 1 },
  ], { boss: true, opener: 0 }),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by depth: early floors are gentle, late floors bite.
export function rollEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['ninth-bell'];
  if (kind === 'elite') {
    return [rng.pick(ENEMIES.filter((e) => e.elite)).id];
  }
  const normals = ENEMIES.filter((e) => !e.elite && !e.boss);
  const tier = floor <= 4 ? normals.slice(0, 5)
    : floor <= 9 ? normals.slice(2, 8)
    : normals.slice(4);
  const count = floor <= 2 ? 1 : rng.weighted([{ n: 1, w: 3 }, { n: 2, w: 5 }, { n: 3, w: 2 }]).n;
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(tier).id);
  return group;
}

// HP and damage scale a little with the floor so a grown deck still sweats.
export function scaleForFloor(floor) {
  return { hpMul: 1 + Math.max(0, floor - 1) * 0.026, dmgAdd: Math.floor(Math.max(0, floor - 6) / 4) };
}

export function intentLabel(move, enemy) {
  const parts = [];
  if (move.dmg) {
    const per = move.dmg + (enemy.str || 0);
    parts.push(`⚔ ${per}${move.hits > 1 ? `×${move.hits}` : ''}`);
  }
  if (move.kind === 'block') parts.push(`⛨ ${move.amt}`);
  if (move.str || move.ritual || move.metal) parts.push('▲ buff');
  if (move.weak || move.frail || move.vuln || move.poison) parts.push('▼ hex');
  return parts.join(' · ') || '…';
}

export function intentDetail(move, enemy) {
  const bits = [];
  if (move.dmg) bits.push(`attacks for ${move.dmg + (enemy.str || 0)}${move.hits > 1 ? `, ${move.hits} times` : ''}`);
  if (move.kind === 'block') bits.push(`gains ${move.amt} Block`);
  if (move.str) bits.push(`gains ${move.str} Strength`);
  if (move.ritual) bits.push(`gains ${move.ritual} Ritual (Strength each turn)`);
  if (move.metal) bits.push(`gains ${move.metal} Metallicize (Block each turn)`);
  if (move.weak) bits.push(`applies ${move.weak} Weak to you`);
  if (move.frail) bits.push(`applies ${move.frail} Frail to you`);
  if (move.vuln) bits.push(`applies ${move.vuln} Vulnerable to you`);
  if (move.poison) bits.push(`applies ${move.poison} Poison to you`);
  return `${enemy.name} intends to ${bits.join(' and ')}.`;
}
