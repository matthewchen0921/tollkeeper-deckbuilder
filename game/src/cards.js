// The card pool: 38 cards plus one curse. A card definition is data only;
// combat.js interprets the fx block, and describeCard() prints the rules text
// from the same numbers, so a card can never promise what it does not do.
//
// fx keys: dmg, hits, block, draw, energy, chime (extra Chime pips), vuln,
// weak, frail, poison, poisonAll, weakAll, vulnAll, str, dex, heal, selfHp
// (lose HP), discard (random discards), thorns, regen, cleanse, blockAsDmg,
// dmgIfVuln, dmgPerPip, power {block, draw, chime, str, poisonAll, dmgAll,
// energy} applied at the start of each of your turns.

const C = (id, name, type, rarity, cost, target, fx, up = {}, extra = {}) =>
  ({ id, name, type, rarity, cost, target, fx, up, ...extra });

export const CARDS = [
  // ---- starter deck -------------------------------------------------------
  C('toll', 'Toll', 'attack', 'starter', 1, 'enemy', { dmg: 6 }, { fx: { dmg: 9 } }),
  C('brace', 'Brace', 'skill', 'starter', 1, 'self', { block: 5 }, { fx: { block: 8 } }),
  C('kindle', 'Kindle', 'skill', 'starter', 0, 'self', { chime: 1, draw: 1 },
    { fx: { chime: 2, draw: 1 } }),

  // ---- common -------------------------------------------------------------
  C('rusty-hook', 'Rusty Hook', 'attack', 'common', 1, 'enemy', { dmg: 8 }, { fx: { dmg: 11 } }),
  C('double-peal', 'Double Peal', 'attack', 'common', 1, 'enemy', { dmg: 4, hits: 2 },
    { fx: { dmg: 5, hits: 2 } }),
  C('low-toll', 'Low Toll', 'attack', 'common', 0, 'enemy', { dmg: 4 }, { fx: { dmg: 6 } }),
  C('shatter', 'Shatter', 'attack', 'common', 2, 'enemy', { dmg: 13 }, { fx: { dmg: 17 } }),
  C('brine-cut', 'Brine Cut', 'attack', 'common', 1, 'enemy', { dmg: 6, poison: 2 },
    { fx: { dmg: 8, poison: 3 } }),
  C('trip-rope', 'Trip Rope', 'attack', 'common', 1, 'enemy', { dmg: 5, weak: 1 },
    { fx: { dmg: 7, weak: 2 } }),
  C('bell-rope', 'Bell Rope', 'attack', 'common', 1, 'enemy', { dmg: 7, chime: 1 },
    { fx: { dmg: 9, chime: 1 } }),
  C('tarpaulin', 'Tarpaulin', 'skill', 'common', 1, 'self', { block: 8 }, { fx: { block: 11 } }),
  C('footing', 'Sure Footing', 'skill', 'common', 1, 'self', { block: 5, draw: 1 },
    { fx: { block: 7, draw: 1 } }),
  C('oil-lamp', 'Oil Lamp', 'skill', 'common', 0, 'self', { draw: 2 }, { fx: { draw: 3 } },
    { exhaust: true }),
  C('deep-breath', 'Deep Breath', 'skill', 'common', 1, 'self', { energy: 1, draw: 1 },
    { fx: { energy: 1, draw: 2 } }, { exhaust: true }),
  C('sandbag', 'Sandbag', 'skill', 'common', 1, 'self', { block: 11, discard: 1 },
    { fx: { block: 13, discard: 0 } }),
  C('listen', 'Listen Below', 'skill', 'common', 1, 'enemy', { vuln: 2 }, { fx: { vuln: 3 } }),
  C('slack-water', 'Slack Water', 'skill', 'common', 1, 'self', { heal: 4, block: 4 },
    { fx: { heal: 6, block: 6 } }, { exhaust: true }),

  // ---- uncommon -----------------------------------------------------------
  C('resonant-strike', 'Resonant Strike', 'attack', 'uncommon', 1, 'enemy',
    { dmg: 6, dmgPerPip: 3 }, { fx: { dmg: 8, dmgPerPip: 4 } }),
  C('undertow', 'Undertow', 'attack', 'uncommon', 2, 'all', { dmg: 9, weakAll: 1 },
    { fx: { dmg: 12, weakAll: 1 } }),
  C('eel-bite', 'Eel Bite', 'attack', 'uncommon', 1, 'enemy', { dmg: 4, poison: 4 },
    { fx: { dmg: 6, poison: 5 } }),
  C('heavy-clapper', 'Heavy Clapper', 'attack', 'uncommon', 2, 'enemy', { dmg: 18, selfWeak: 1 },
    { fx: { dmg: 23, selfWeak: 1 } }),
  C('counterweight', 'Counterweight', 'attack', 'uncommon', 1, 'enemy', { blockAsDmg: 1 },
    { fx: { blockAsDmg: 2 } }),
  C('bulwark', 'Bulwark', 'skill', 'uncommon', 2, 'self', { block: 16 }, { fx: { block: 21 } }),
  C('riposte', 'Riposte', 'skill', 'uncommon', 1, 'self', { block: 6, thorns: 3 },
    { fx: { block: 8, thorns: 4 } }),
  C('second-wind', 'Second Wind', 'skill', 'uncommon', 1, 'self', { heal: 6 },
    { fx: { heal: 9 } }, { exhaust: true }),
  C('echo', 'Echo', 'skill', 'uncommon', 1, 'self', { draw: 3, discard: 1 },
    { fx: { draw: 3, discard: 0 } }),
  C('surge', 'Surge', 'skill', 'uncommon', 0, 'self', { energy: 2, selfHp: 2 },
    { fx: { energy: 2, selfHp: 0 } }, { exhaust: true }),
  C('iron-choir', 'Iron Choir', 'power', 'uncommon', 2, 'self', { power: { block: 4 } },
    { fx: { power: { block: 6 } } }),
  C('venom-rite', 'Venom Rite', 'power', 'uncommon', 1, 'self', { power: { poisonAll: 2 } },
    { fx: { power: { poisonAll: 3 } } }),
  C('whetstone', 'Whetstone', 'power', 'uncommon', 1, 'self', { power: { str: 1 } },
    { cost: 0, fx: { power: { str: 1 } } }),

  // ---- rare ---------------------------------------------------------------
  C('ninth-toll', 'The Ninth Toll', 'attack', 'rare', 3, 'all', { dmg: 24 },
    { fx: { dmg: 30 } }, { exhaust: true }),
  C('executioner', "Abbot's End", 'attack', 'rare', 2, 'enemy', { dmg: 16, dmgIfVuln: 10 },
    { fx: { dmg: 20, dmgIfVuln: 12 } }),
  C('perfect-peal', 'Perfect Peal', 'attack', 'rare', 1, 'enemy', { dmg: 9, chime: 2, draw: 1 },
    { fx: { dmg: 12, chime: 2, draw: 1 } }),
  C('aegis-of-ash', 'Aegis of Ash', 'skill', 'rare', 2, 'self', { block: 14, dex: 1 },
    { fx: { block: 18, dex: 1 } }),
  C('master-key', 'Master Key', 'skill', 'rare', 1, 'self', { draw: 4, energy: 1 },
    { fx: { draw: 4, energy: 2 } }, { exhaust: true }),
  C('stillwater', 'Stillwater', 'skill', 'rare', 1, 'self', { heal: 10, cleanse: 1 },
    { fx: { heal: 14, cleanse: 1 } }, { exhaust: true }),
  C('drown-the-choir', 'Drown the Choir', 'power', 'rare', 2, 'self',
    { power: { dmgAll: 5, chime: 1 } }, { fx: { power: { dmgAll: 7, chime: 1 } } }),
  C('leviathan-heart', 'Leviathan Heart', 'power', 'rare', 3, 'self',
    { str: 3, regen: 2 }, { cost: 2, fx: { str: 3, regen: 2 } }),

  // ---- curse (events only, never offered as a reward) ---------------------
  C('waterlogged', 'Waterlogged', 'curse', 'curse', 99, 'none', {}, {}),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function starterDeck() {
  return ['toll', 'toll', 'toll', 'toll', 'brace', 'brace', 'brace', 'brace', 'kindle', 'kindle'];
}

// Effective definition of a card instance ({id, up}) with upgrades applied.
export function cardDef(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up) return base;
  return {
    ...base,
    cost: base.up.cost ?? base.cost,
    fx: { ...base.fx, ...(base.up.fx || {}) },
  };
}

export function cardName(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up ? `${def.name}+` : def.name;
}

const RARITY_WEIGHT = { common: 62, uncommon: 30, rare: 8 };

// Roll n distinct reward cards; `rareBoost` shifts weight toward rare
// (elites and the boss reward better).
export function rollRewardCards(rng, n, rareBoost = 0) {
  const pool = CARDS.filter((c) => RARITY_WEIGHT[c.rarity]);
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const weights = { ...RARITY_WEIGHT, rare: RARITY_WEIGHT.rare + rareBoost,
      common: Math.max(10, RARITY_WEIGHT.common - rareBoost) };
    const rarity = rng.weighted(Object.entries(weights).map(([r, w]) => ({ r, w }))).r;
    const choices = pool.filter((c) => c.rarity === rarity && !out.includes(c.id));
    if (choices.length) out.push(rng.pick(choices).id);
  }
  return out;
}

export function shopPrice(def, rng) {
  const base = { common: 50, uncommon: 80, rare: 150 }[def.rarity] || 60;
  return Math.round(base * (0.9 + rng.next() * 0.25));
}

// Rules text, generated from fx so the numbers on the card are always true.
export function describeCard(inst) {
  const def = cardDef(inst);
  if (def.type === 'curse') return 'Unplayable. It only weighs the deck down.';
  const f = def.fx;
  const parts = [];
  if (f.dmg) {
    let s = `Deal ${f.dmg}${f.hits > 1 ? ` damage ${f.hits} times` : ' damage'}`;
    if (def.target === 'all') s += ' to ALL enemies';
    parts.push(s + '.');
  }
  if (f.blockAsDmg) parts.push(`Deal damage equal to your Block${f.blockAsDmg > 1 ? ` ×${f.blockAsDmg}` : ''}.`);
  if (f.dmgPerPip) parts.push(`+${f.dmgPerPip} damage per Chime pip lit.`);
  if (f.dmgIfVuln) parts.push(`+${f.dmgIfVuln} damage if the target is Vulnerable.`);
  if (f.poison) parts.push(`Apply ${f.poison} Poison.`);
  if (f.vuln) parts.push(`Apply ${f.vuln} Vulnerable.`);
  if (f.weak) parts.push(`Apply ${f.weak} Weak.`);
  if (f.weakAll) parts.push(`Apply ${f.weakAll} Weak to ALL enemies.`);
  if (f.block) parts.push(`Gain ${f.block} Block.`);
  if (f.thorns) parts.push(`Gain ${f.thorns} Thorns.`);
  if (f.str) parts.push(`Gain ${f.str} Strength.`);
  if (f.dex) parts.push(`Gain ${f.dex} Dexterity.`);
  if (f.regen) parts.push(`Gain ${f.regen} Regen.`);
  if (f.heal) parts.push(`Heal ${f.heal} HP.`);
  if (f.cleanse) parts.push('Remove your debuffs.');
  if (f.chime) parts.push(`Light ${f.chime} extra Chime pip${f.chime > 1 ? 's' : ''}.`);
  if (f.energy) parts.push(`Gain ${f.energy} Energy.`);
  if (f.draw) parts.push(`Draw ${f.draw} card${f.draw > 1 ? 's' : ''}.`);
  if (f.discard) parts.push(`Discard ${f.discard} random card${f.discard > 1 ? 's' : ''}.`);
  if (f.selfHp) parts.push(`Lose ${f.selfHp} HP.`);
  if (f.selfWeak) parts.push(`Gain ${f.selfWeak} Weak.`);
  if (f.power) {
    const p = f.power;
    if (p.block) parts.push(`At the start of your turn, gain ${p.block} Block.`);
    if (p.poisonAll) parts.push(`At the start of your turn, apply ${p.poisonAll} Poison to ALL enemies.`);
    if (p.dmgAll) parts.push(`At the start of your turn, deal ${p.dmgAll} damage to ALL enemies.`);
    if (p.str) parts.push(`At the start of your turn, gain ${p.str} Strength.`);
    if (p.chime) parts.push(`At the start of your turn, light ${p.chime} Chime pip.`);
    if (p.draw) parts.push(`At the start of your turn, draw ${p.draw} more card.`);
    if (p.energy) parts.push(`At the start of your turn, gain ${p.energy} Energy.`);
  }
  if (def.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const TYPE_LABEL = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse' };
