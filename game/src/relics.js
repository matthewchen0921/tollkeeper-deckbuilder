// Relics bend the rules of a run; potions are one-shot saves. combat.js and
// main.js check relic ids at the moments named in each description.

export const RELICS = [
  { id: 'brass-clapper', name: 'Brass Clapper', icon: '◉',
    text: 'The Chime tolls for +4 damage and +3 Block.' },
  { id: 'tide-chart', name: 'Tide Chart', icon: '≋',
    text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'oilskin-coat', name: 'Oilskin Coat', icon: '⛨',
    text: 'Start each combat with 8 Block.' },
  { id: 'ferry-token', name: 'Ferry Token', icon: '◎',
    text: 'Gain 25% more gold from combat.' },
  { id: 'eel-tooth', name: 'Eel Tooth', icon: '⌁',
    text: 'Poison you apply is +1.' },
  { id: 'heavy-boots', name: 'Heavy Boots', icon: '▽',
    text: 'Start each combat with 1 Dexterity.' },
  { id: 'whetstone-chip', name: 'Whetstone Chip', icon: '△',
    text: 'Start each combat with 1 Strength.' },
  { id: 'lantern-heart', name: 'Lantern Heart', icon: '✦',
    text: 'Heal 3 HP after each combat.' },
  { id: 'second-bell', name: 'Second Bell', icon: '♪',
    text: 'The first card you play each combat lights 2 extra Chime pips.' },
  { id: 'glass-eye', name: 'Glass Eye', icon: '◍',
    text: 'Card rewards offer 4 cards instead of 3.' },
  { id: 'iron-lung', name: 'Iron Lung', icon: '♡',
    text: '+12 Max HP. Heal 12 now.' },
  { id: 'gamblers-coin', name: "Gambler's Coin", icon: '◐',
    text: 'Shop prices are 20% lower.' },
  { id: 'ashen-censer', name: 'Ashen Censer', icon: '♨',
    text: 'At the start of your turn, apply 1 Poison to ALL enemies.' },
  { id: 'anchor-chain', name: 'Anchor Chain', icon: '⚓',
    text: 'The first time you would take unblocked damage each combat, take 6 less.' },
  { id: 'sounding-line', name: 'Sounding Line', icon: '⌇',
    text: 'Rest sites also upgrade a random card when you rest.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function rollRelic(rng, owned) {
  const left = RELICS.filter((r) => !owned.includes(r.id));
  return left.length ? rng.pick(left).id : null;
}

export function relicPrice(rng) {
  return Math.round(140 * (0.9 + rng.next() * 0.3));
}

export const POTIONS = [
  { id: 'ember-flask', name: 'Ember Flask', icon: '♨', color: '#e2703a',
    text: 'Deal 14 damage to ALL enemies.' },
  { id: 'brine-tonic', name: 'Brine Tonic', icon: '✚', color: '#4fae8a',
    text: 'Heal 14 HP.' },
  { id: 'iron-draught', name: 'Iron Draught', icon: '⛨', color: '#8fa3bf',
    text: 'Gain 14 Block.' },
  { id: 'quickening', name: 'Quickening', icon: '»', color: '#d9b44a',
    text: 'Gain 2 Energy. Draw 2 cards.' },
  { id: 'venom-vial', name: 'Venom Vial', icon: '⌁', color: '#7fbf4f',
    text: 'Apply 8 Poison to a random enemy.' },
  { id: 'bell-oil', name: 'Bell Oil', icon: '♪', color: '#b48ae0',
    text: 'Light 3 Chime pips (the bell tolls).' },
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export function rollPotion(rng) {
  return rng.pick(POTIONS).id;
}

export function potionPrice(rng) {
  return Math.round(45 * (0.9 + rng.next() * 0.3));
}
