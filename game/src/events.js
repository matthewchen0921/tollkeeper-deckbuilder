// Flooded rooms with a choice in them. Each event offers two or three ways
// through; applyChoice mutates the run and returns the outcome line shown
// before the player returns to the map.

import { rollRewardCards, CARD_BY_ID, cardName } from './cards.js';
import { rollRelic, RELIC_BY_ID, rollPotion, POTION_BY_ID } from './relics.js';

export const EVENTS = [
  {
    id: 'ferryman',
    title: 'The Ferryman',
    text: 'A hooded figure poles a raft of pews across the flooded nave. ' +
      '"Coin for the crossing, keeper. Or swim, and let the water decide."',
    choices: [
      { label: 'Pay 40 gold', hint: 'Gain a relic', can: (G) => G.gold >= 40 },
      { label: 'Swim for it', hint: 'Lose 9 HP, gain 70 gold' },
      { label: 'Walk away', hint: 'Nothing happens' },
    ],
  },
  {
    id: 'chapel',
    title: 'Drowned Chapel',
    text: 'Candles still burn under a hand of black water, impossibly. ' +
      'The altar holds a chalice, a hymnal, and a knife for cutting rope.',
    choices: [
      { label: 'Drink from the chalice', hint: 'Heal 16 HP' },
      { label: 'Take the hymnal', hint: 'Gain a rare card, add Waterlogged' },
      { label: 'Cut a card free', hint: 'Remove a random card from your deck' },
    ],
  },
  {
    id: 'choir',
    title: 'Choir of Eels',
    text: 'Eels hang in the archway like organ pipes, humming a note that ' +
      'makes your teeth ache. They seem to be waiting for a conductor.',
    choices: [
      { label: 'Conduct them', hint: 'Upgrade 2 random cards, lose 6 HP' },
      { label: 'Feed them gold', hint: 'Pay 30 gold, gain a potion', can: (G) => G.gold >= 30 },
      { label: 'Back away slowly', hint: 'Nothing happens' },
    ],
  },
  {
    id: 'vault',
    title: 'The Sunken Vault',
    text: 'A strongbox chained to the stair rail, its lock green with age. ' +
      'Something inside shifts when the tower sways.',
    choices: [
      { label: 'Force it open', hint: 'Gain 90 gold, lose 7 HP' },
      { label: 'Pick the lock', hint: 'Gain a relic' },
      { label: 'Leave it chained', hint: 'Heal 8 HP' },
    ],
  },
  {
    id: 'mirror',
    title: 'Still Mirror',
    text: 'A mirror above the floodline shows the tower dry and sunlit, ' +
      'and you, older, still climbing. Your reflection holds out a card.',
    choices: [
      { label: 'Take the card', hint: 'Duplicate a random card in your deck' },
      { label: 'Shatter the mirror', hint: 'Gain 50 gold, add Waterlogged' },
      { label: 'Look away', hint: 'Nothing happens' },
    ],
  },
  {
    id: 'beggar',
    title: 'The Bell Beggar',
    text: 'An old woman sits on the landing ringing a handbell at the water. ' +
      '"A coin for the drowned, keeper. They spend it below."',
    choices: [
      { label: 'Give 25 gold', hint: 'Max HP +6, heal 6', can: (G) => G.gold >= 25 },
      { label: 'Give a potion', hint: 'Gain a relic', can: (G) => G.potions.length > 0 },
      { label: 'Pass by', hint: 'Nothing happens' },
    ],
  },
];

export function rollEvent(rng) {
  return rng.pick(EVENTS);
}

function gainRelic(G) {
  const id = rollRelic(G.rng, G.relics);
  if (!id) { G.gold += 60; return 'No relic remains unclaimed; you take 60 gold instead.'; }
  G.relics.push(id);
  if (id === 'iron-lung') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
  return `You gain the ${RELIC_BY_ID[id].name}.`;
}

export function applyChoice(G, eventId, index) {
  const key = `${eventId}:${index}`;
  switch (key) {
    case 'ferryman:0': G.gold -= 40; return `The ferryman poles you across in silence. ${gainRelic(G)}`;
    case 'ferryman:1': G.hp = Math.max(1, G.hp - 9); G.gold += 70;
      return 'The water is colder than death and full of other people\'s pockets. +70 gold, −9 HP.';
    case 'chapel:0': { const h = Math.min(G.maxHp - G.hp, 16); G.hp += h;
      return `The chalice tastes of rain and iron. Heal ${h} HP.`; }
    case 'chapel:1': {
      const [id] = rollRewardCards(G.rng, 1, 60);
      G.deck.push({ uid: 0, id, up: false }, { uid: 0, id: 'waterlogged', up: false });
      return `The hymnal's last page is a card: ${CARD_BY_ID[id].name}. The wet pages follow you.`;
    }
    case 'chapel:2': {
      if (G.deck.length <= 5) return 'The knife finds nothing you can spare.';
      const i = G.rng.int(0, G.deck.length - 1);
      const [gone] = G.deck.splice(i, 1);
      return `The rope parts. ${cardName(gone)} sinks out of your deck.`;
    }
    case 'choir:0': {
      G.hp = Math.max(1, G.hp - 6);
      const plain = G.deck.filter((c) => !c.up && c.id !== 'waterlogged');
      const picked = G.rng.sample(plain, Math.min(2, plain.length));
      for (const c of picked) c.up = true;
      return `The note rearranges something in you. Upgraded: ${picked.map(cardName).join(', ') || 'nothing'}. −6 HP.`;
    }
    case 'choir:1': {
      G.gold -= 30;
      if (G.potions.length >= 3) return 'The eels swallow the coins; your belt has no room for their vial.';
      const id = rollPotion(G.rng);
      G.potions.push(id);
      return `The eels swallow the coins and spit back a ${POTION_BY_ID[id].name}.`;
    }
    case 'vault:0': G.gold += 90; G.hp = Math.max(1, G.hp - 7);
      return 'The lid gives with a scream of hinges. +90 gold, −7 HP.';
    case 'vault:1': return `The lock sighs open. ${gainRelic(G)}`;
    case 'vault:2': { const h = Math.min(G.maxHp - G.hp, 8); G.hp += h;
      return `You rest against the rail and breathe. Heal ${h} HP.`; }
    case 'mirror:0': {
      const src = G.rng.pick(G.deck.filter((c) => c.id !== 'waterlogged')) || G.deck[0];
      G.deck.push({ ...src });
      return `Your reflection nods. A second ${cardName(src)} joins your deck.`;
    }
    case 'mirror:1': G.gold += 50; G.deck.push({ uid: 0, id: 'waterlogged', up: false });
      return 'Behind the glass: a hoard of drowned coin. +50 gold, and wet shoes.';
    case 'beggar:0': G.gold -= 25; G.maxHp += 6; G.hp = Math.min(G.maxHp, G.hp + 6);
      return 'She rings the bell once, for you. Max HP +6.';
    case 'beggar:1': G.potions.shift();
      return `She drinks it like communion wine. ${gainRelic(G)}`;
    default: return 'You move on, and the water closes behind you.';
  }
}
