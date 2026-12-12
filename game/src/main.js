// Tollkeeper — run state machine and input. Screens: title, map, combat,
// reward, shop, rest, event, treasure, card picker, victory, defeat; deck
// and pause ride above as overlays. Combat maths lives in combat.js, every
// screen's HTML in ui.js; this file wires them together and animates.

import { makeRng } from './rng.js';
import { starterDeck, rollRewardCards, shopPrice, CARD_BY_ID } from './cards.js';
import { rollEncounter } from './enemies.js';
import { rollRelic, rollPotion, relicPrice, potionPrice } from './relics.js';
import { generateMap, nodeById } from './map.js';
import {
  startCombat, playCard, usePotion, endPlayerTurn, enemyAct, beginPlayerTurn,
  combatSpoils, nextUid,
} from './combat.js';
import { rollEvent, applyChoice } from './events.js';
import { paintBackdrop } from './art.js';
import { sfx, bell, isMuted, toggleMute } from './audio.js';
import * as ui from './ui.js';

const app = document.getElementById('app');
const floaters = document.getElementById('floaters');
const params = new URLSearchParams(location.search);

let G = null;
const view = { selected: null, busy: false, overlay: null, hint: '', banner: '' };
let toastTimer = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const inst = (id, up = false) => ({ uid: nextUid(), id, up });

function bestRun() {
  try { return JSON.parse(localStorage.getItem('tollkeeper-best') || 'null'); }
  catch { return null; }
}

function newRun(seedText) {
  const rng = makeRng(seedText);
  G = {
    seedText, rng, screen: 'map',
    hp: 78, maxHp: 78, gold: 99,
    deck: starterDeck().map((id) => inst(id)),
    relics: [], potions: [],
    map: generateMap(rng), nodeId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, eventOutcome: null,
    treasure: null, pickMode: null,
    stats: { kills: 0, elites: 0, cardsPlayed: 0, turns: 0 },
    startedAt: Date.now(), elapsed: 0,
  };
  view.selected = null; view.overlay = null; view.busy = false; view.hint = '';
  return G;
}

function render() {
  if (!G || G.screen === 'title') {
    app.innerHTML = ui.titleHTML(bestRun(), params.get('seed') || defaultSeed());
    return;
  }
  let body = '';
  if (G.screen === 'map') body = ui.mapHTML(G);
  else if (G.screen === 'combat') body = ui.combatHTML(G, view);
  else if (G.screen === 'reward') body = ui.rewardHTML(G);
  else if (G.screen === 'shop') body = ui.shopHTML(G);
  else if (G.screen === 'rest') body = ui.restHTML(G);
  else if (G.screen === 'event') body = ui.eventHTML(G);
  else if (G.screen === 'treasure') body = ui.treasureHTML(G);
  else if (G.screen === 'pick') {
    body = G.pickMode === 'upgrade'
      ? ui.pickCardHTML(G, 'Smith a Card', 'Choose a card to upgrade for the rest of the run.', 'pick-upgrade')
      : ui.pickCardHTML(G, 'Cut a Card', 'Choose a card to remove from your deck for good.', 'pick-remove');
  } else if (G.screen === 'victory' || G.screen === 'defeat') {
    const { score, grade } = runScore();
    body = ui.endHTML(G, score, grade);
  }
  let overlay = '';
  if (view.overlay === 'deck') overlay = ui.deckOverlayHTML(G);
  if (view.overlay === 'pause') overlay = ui.pauseOverlayHTML(G);
  app.innerHTML = ui.topBarHTML(G, isMuted()) + body + overlay;
}

function defaultSeed() {
  return `bell-${Math.floor(Math.random() * 90000 + 10000)}`;
}

function toast(text) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

function runScore() {
  const won = G.screen === 'victory';
  const score = Math.min(G.floor, 16) * 100 + G.stats.kills * 25 + G.stats.elites * 150 +
    (won ? 1000 : 0) + G.hp * 5 + G.gold + G.relics.length * 60;
  const grade = score >= 3400 ? 'S' : score >= 2800 ? 'A' : score >= 2100 ? 'B'
    : score >= 1400 ? 'C' : 'D';
  return { score, grade };
}

function finishRun(won) {
  G.screen = won ? 'victory' : 'defeat';
  G.elapsed = Math.round((Date.now() - G.startedAt) / 1000);
  const { score, grade } = runScore();
  const best = bestRun();
  if (!best || score > best.score) {
    try {
      localStorage.setItem('tollkeeper-best', JSON.stringify({
        score, grade, victory: won, floor: Math.min(G.floor, 16),
      }));
    } catch { /* private mode */ }
  }
  if (won) sfx.victory(); else sfx.defeat();
  render();
}

// ---- animation helpers -----------------------------------------------------
function floatText(target, text, color, size = 30) {
  const el = document.querySelector(`[data-enemy="${target}"]`);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = 'floater';
  node.textContent = text;
  node.style.left = `${rect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
  node.style.top = `${rect.top + rect.height * 0.34}px`;
  node.style.color = color;
  node.style.fontSize = `${size}px`;
  floaters.appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

function shake(target) {
  const el = document.querySelector(`[data-enemy="${target}"]`);
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
}

// Play a batch of combat events: sounds, floaters, shakes, the toll ring.
function showEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'dmg' && ev.amount > 0) {
      floatText(ev.target, `−${ev.amount}`, ev.target === 'hero' ? '#ff8a7a' : '#ffd98a',
        ev.amount >= 14 ? 40 : 30);
      shake(ev.target);
      if (ev.target === 'hero') sfx.hurt(); else sfx.hit(ev.amount >= 14);
    } else if (ev.kind === 'blocked') {
      floatText(ev.target, `⛨ ${ev.amount}`, '#a8c8e8', 22);
      sfx.block();
    } else if (ev.kind === 'heal' && ev.amount > 0) {
      floatText('hero', `+${ev.amount} ♥`, '#8fe3ae', 26);
    } else if (ev.kind === 'poison') {
      floatText(ev.target, `☣ ${ev.amount}`, '#b5e48c', 24);
      sfx.poison();
    } else if (ev.kind === 'debuff') {
      floatText(ev.target, ev.label || 'Hexed', '#d9a8e8', 22);
      sfx.debuff();
    } else if (ev.kind === 'buff') {
      floatText(ev.target, '▲', '#ffd98a', 26);
      sfx.buff();
    } else if (ev.kind === 'toll') {
      sfx.toll();
      const ring = document.getElementById('toll-ring');
      if (ring) { ring.classList.remove('ring'); void ring.offsetWidth; ring.classList.add('ring'); }
      view.hint = 'The bell tolls!';
    } else if (ev.kind === 'card') {
      sfx.card();
      if (ev.type === 'attack') {
        const hero = document.getElementById('hero-zone');
        if (hero) { hero.classList.remove('lunging'); void hero.offsetWidth; hero.classList.add('lunging'); }
      }
    } else if (ev.kind === 'death') {
      sfx.death();
    } else if (ev.kind === 'potion') {
      sfx.potion();
    }
  }
}

async function banner(text) {
  view.banner = text;
  render();
  const el = document.getElementById('turn-banner');
  if (el) el.classList.add('show');
  await sleep(620);
  view.banner = '';
}

// ---- room entry ------------------------------------------------------------
function enterNode(id) {
  const node = nodeById(G.map, id);
  node.visited = true;
  G.nodeId = id;
  G.floor = node.floor;
  view.selected = null;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const ids = rollEncounter(G.rng, node.floor, node.type);
    startCombat(G, ids, node.type);
    G.screen = 'combat';
    view.hint = node.type === 'boss'
      ? 'The Ninth Bell itself. Watch its intent and keep the Chime lit.'
      : 'Click a card to play it. Attack cards then ask for a target.';
    if (node.type === 'boss') bell(131, 0.4);
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    G.shop = {
      cards: rollRewardCards(G.rng, 4, 6).map((cid) => ({
        id: cid, price: shopPrice(CARD_BY_ID[cid], G.rng), sold: false,
      })),
      relic: (() => { const r = rollRelic(G.rng, G.relics);
        return r ? { id: r, price: relicPrice(G.rng), sold: false } : null; })(),
      potion: { id: rollPotion(G.rng), price: potionPrice(G.rng), sold: false },
      removePrice: 75, removed: false,
    };
    G.screen = 'shop';
  } else if (node.type === 'event') {
    G.event = rollEvent(G.rng);
    G.eventOutcome = null;
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    G.treasure = rollRelic(G.rng, G.relics);
    if (G.treasure) {
      G.relics.push(G.treasure);
      if (G.treasure === 'iron-lung') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
    } else G.gold += 60;
    G.screen = 'treasure';
    sfx.gold();
  }
  render();
}

async function combatWon() {
  const kind = G.combat.kind;
  if (kind === 'boss') { await sleep(500); finishRun(true); return; }
  const spoils = combatSpoils(G, kind);
  G.gold += spoils.gold;
  let potion = null;
  if (spoils.potion && G.potions.length < 3) {
    potion = rollPotion(G.rng);
    G.potions.push(potion);
  }
  let relic = null;
  if (kind === 'elite') {
    relic = rollRelic(G.rng, G.relics);
    if (relic) {
      G.relics.push(relic);
      if (relic === 'iron-lung') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
    }
  }
  if (G.relics.includes('lantern-heart')) G.hp = Math.min(G.maxHp, G.hp + 3);
  const offers = rollRewardCards(G.rng,
    G.relics.includes('glass-eye') ? 4 : 3, kind === 'elite' ? 14 : 0);
  G.reward = {
    title: kind === 'elite' ? 'Elite Felled' : 'Victory',
    flavour: kind === 'elite'
      ? 'The old guardian folds into the flood, and something brass surfaces in its place.'
      : 'The water stills. Among the wreckage, a page of the hymnal — a new card for the deck.',
    gold: spoils.gold, potion, relic, cards: offers,
  };
  G.screen = 'reward';
  sfx.gold();
  render();
}

async function afterCombatEvents(events) {
  render();
  showEvents(events);
  const C = G.combat;
  if (C.over && C.won) { view.busy = true; await sleep(950); view.busy = false; await combatWon(); }
  else if (C.over && !C.won) { view.busy = true; await sleep(1100); view.busy = false; finishRun(false); }
}

// ---- actions ---------------------------------------------------------------
async function doPlayCard(index, targetUid) {
  if (view.busy || G.screen !== 'combat') return;
  const C = G.combat;
  const card = C.hand[index];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (def.target === 'enemy' && targetUid == null &&
      C.enemies.filter((e) => e.hp > 0).length > 1 && view.selected !== index) {
    view.selected = index;
    view.hint = `${def.name}: now click the enemy it should strike.`;
    sfx.click();
    render();
    return;
  }
  view.selected = null;
  const result = playCard(G, index, targetUid);
  if (!result.ok) { toast(result.error); sfx.error(); render(); return; }
  view.hint = 'Click a card to play it. E or the button ends your turn.';
  await afterCombatEvents(result.events);
}

async function doEndTurn() {
  if (view.busy || G.screen !== 'combat' || G.combat.over) return;
  view.busy = true;
  view.selected = null;
  endPlayerTurn(G);
  await banner('Enemy Turn');
  for (const enemy of G.combat.enemies) {
    if (G.combat.over) break;
    if (enemy.hp <= 0) continue;
    const el = document.querySelector(`[data-enemy="${enemy.uid}"]`);
    if (el && enemy.intent.dmg) el.classList.add('lunging');
    const events = enemyAct(G, enemy);
    render();
    showEvents(events);
    await sleep(640);
  }
  if (!G.combat.over) {
    const events = beginPlayerTurn(G);
    view.busy = false;
    await banner('Your Turn');
    render();
    showEvents(events);
    sfx.draw();
    if (G.combat.over) await afterCombatEvents([]);
  } else {
    view.busy = false;
    await afterCombatEvents([]);
  }
  render();
}

const actions = {
  start() {
    const input = document.getElementById('seed-input');
    const seed = (input?.value || '').trim() || defaultSeed();
    newRun(seed);
    sfx.toll();
    render();
  },
  again() { newRun(G.seedText); render(); },
  restart() { view.overlay = null; newRun(G.seedText); render(); },
  title() { G = null; view.overlay = null; render(); },
  node(el) { sfx.click(); enterNode(Number(el.dataset.id)); },
  card(el) { doPlayCard(Number(el.dataset.index), null); },
  target(el) {
    if (view.selected != null) doPlayCard(view.selected, Number(el.dataset.uid));
  },
  'end-turn': () => doEndTurn(),
  async potion(el) {
    if (G.screen !== 'combat' || view.busy) { toast('Potions are drunk in combat.'); return; }
    const result = usePotion(G, Number(el.dataset.index));
    if (!result.ok) { toast(result.error); return; }
    await afterCombatEvents(result.events);
  },
  'reward-card'(el) {
    const id = G.reward.cards[Number(el.dataset.index)];
    G.deck.push(inst(id));
    toast(`${CARD_BY_ID[id].name} joins your deck.`);
    sfx.card();
    G.screen = 'map';
    render();
  },
  'reward-skip'() { G.screen = 'map'; render(); },
  leave() { G.screen = 'map'; G.eventOutcome = null; render(); },
  'rest-heal'() {
    const healed = Math.min(G.maxHp - G.hp, Math.round(G.maxHp * 0.3));
    G.hp += healed;
    let extra = '';
    if (G.relics.includes('sounding-line')) {
      const plain = G.deck.filter((c) => !c.up && c.id !== 'waterlogged');
      if (plain.length) {
        const card = G.rng.pick(plain);
        card.up = true;
        extra = ` The Sounding Line upgrades ${CARD_BY_ID[card.id].name}.`;
      }
    }
    toast(`You rest. +${healed} HP.${extra}`);
    sfx.buff();
    G.screen = 'map';
    render();
  },
  'rest-upgrade'() { G.screen = 'pick'; G.pickMode = 'upgrade'; render(); },
  'pick-upgrade'(el) {
    const card = G.deck[Number(el.dataset.index)];
    if (card.up) { toast('That card is already upgraded.'); return; }
    if (card.id === 'waterlogged') { toast('No smith can dry that out.'); return; }
    card.up = true;
    toast(`${CARD_BY_ID[card.id].name}+ — sharper than before.`);
    sfx.buff();
    G.screen = 'map';
    render();
  },
  'pick-remove'(el) {
    const [gone] = G.deck.splice(Number(el.dataset.index), 1);
    toast(`${CARD_BY_ID[gone.id].name} is cut from the deck.`);
    G.screen = 'shop';
    render();
  },
  'shop-card'(el) {
    const item = G.shop.cards[Number(el.dataset.index)];
    const price = Math.round(item.price * (G.relics.includes('gamblers-coin') ? 0.8 : 1));
    if (item.sold || G.gold < price) { toast('Not enough gold.'); sfx.error(); return; }
    G.gold -= price;
    item.sold = true;
    G.deck.push(inst(item.id));
    toast(`${CARD_BY_ID[item.id].name} joins your deck.`);
    sfx.gold();
    render();
  },
  'shop-relic'() {
    const item = G.shop.relic;
    const price = Math.round(item.price * (G.relics.includes('gamblers-coin') ? 0.8 : 1));
    if (!item || item.sold || G.gold < price) { toast('Not enough gold.'); sfx.error(); return; }
    G.gold -= price;
    item.sold = true;
    G.relics.push(item.id);
    if (item.id === 'iron-lung') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
    sfx.gold();
    render();
  },
  'shop-potion'() {
    const item = G.shop.potion;
    const price = Math.round(item.price * (G.relics.includes('gamblers-coin') ? 0.8 : 1));
    if (!item || item.sold || G.gold < price || G.potions.length >= 3) {
      toast(G.potions.length >= 3 ? 'Your potion belt is full.' : 'Not enough gold.');
      sfx.error(); return;
    }
    G.gold -= price;
    item.sold = true;
    G.potions.push(item.id);
    sfx.potion();
    render();
  },
  'shop-remove'() {
    const price = Math.round(G.shop.removePrice * (G.relics.includes('gamblers-coin') ? 0.8 : 1));
    if (G.gold < price || G.shop.removed) { toast('Not enough gold.'); sfx.error(); return; }
    G.gold -= price;
    G.shop.removed = true;
    G.screen = 'pick';
    G.pickMode = 'remove';
    render();
  },
  'event-choice'(el) {
    const index = Number(el.dataset.index);
    const ev = G.event;
    G.eventOutcome = applyChoice(G, ev.id, index);
    sfx.click();
    render();
  },
  deck() { view.overlay = 'deck'; render(); },
  pause() { if (G) { view.overlay = 'pause'; render(); } },
  'close-overlay'() { view.overlay = null; render(); },
  mute() { toggleMute(); render(); },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'close-overlay' && event.target.closest('[data-stop]') &&
      !event.target.closest('button')) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el, event);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.target.tagName === 'INPUT') {
    if (key === 'enter') actions.start();
    return;
  }
  if (key === 'm') { actions.mute(); return; }
  if (!G) {
    if (key === 'enter' || key === ' ') actions.start();
    return;
  }
  if (key === 'escape') {
    if (view.overlay) { view.overlay = null; render(); }
    else if (view.selected != null) { view.selected = null; render(); }
    else actions.pause();
    return;
  }
  if (view.overlay) return;
  if (key === 'd') { actions.deck(); return; }
  if (G.screen !== 'combat' || view.busy) return;
  if (key >= '1' && key <= '9') {
    const index = Number(key) - 1;
    if (index < G.combat.hand.length) doPlayCard(index, null);
  } else if (key === 'e' || key === ' ' || key === 'enter') {
    event.preventDefault();
    doEndTurn();
  }
});

// ---- screenshot staging ----------------------------------------------------
// ?shot=combat|map|reward|boss&seed=… builds a real mid-run state through the
// same code paths a player reaches, so screenshots are honest renders.
function stageShot(kind, seed) {
  newRun(seed);
  G.gold = 187;
  G.relics = ['brass-clapper', 'tide-chart', 'lantern-heart'];
  G.potions = ['ember-flask', 'brine-tonic'];
  for (const id of ['perfect-peal', 'undertow', 'eel-bite', 'iron-choir', 'bulwark', 'resonant-strike']) {
    G.deck.push(inst(id));
  }
  G.deck[0].up = true;
  if (kind === 'map') {
    // Walk a plausible road up to floor 7 so visited/current/reachable show.
    let current = G.map.startIds[0];
    for (let step = 0; step < 6; step++) {
      const node = nodeById(G.map, current);
      node.visited = true;
      G.nodeId = current;
      G.floor = node.floor;
      current = node.next[0];
    }
    G.hp = 54;
    G.screen = 'map';
  } else if (kind === 'reward') {
    G.floor = 9; G.hp = 47;
    G.reward = {
      title: 'Elite Felled',
      flavour: 'The Bronze Warden folds into the flood, and something brass surfaces in its place.',
      gold: 84, potion: 'bell-oil', relic: 'second-bell',
      cards: ['ninth-toll', 'perfect-peal', 'drown-the-choir'],
    };
    G.screen = 'reward';
  } else if (kind === 'boss') {
    G.floor = 16; G.hp = 41; G.maxHp = 84;
    G.relics.push('anchor-chain', 'ashen-censer');
    startCombat(G, ['ninth-bell'], 'boss');
    const C = G.combat;
    C.turn = 4; C.str = 2; C.block = 11; C.chime = 2; C.energy = 2;
    C.enemies[0].hp = 96; C.enemies[0].vuln = 2; C.enemies[0].poison = 5;
    C.hand = [inst('perfect-peal', true), inst('toll', true), inst('bulwark'),
      inst('eel-bite'), inst('kindle')];
    C.powers = [inst('iron-choir')];
    G.screen = 'combat';
    view.hint = 'The Ninth Bell itself. Two pips lit — one more card and the bell tolls.';
  } else {
    G.floor = 6; G.hp = 58;
    startCombat(G, ['drowned-knight', 'choir-eel'], 'combat');
    const C = G.combat;
    C.turn = 2; C.block = 8; C.chime = 2; C.energy = 3;
    C.enemies[0].hp = 27; C.enemies[0].vuln = 1;
    C.enemies[1].hp = 19; C.enemies[1].poison = 3;
    C.hand = [inst('toll', true), inst('brace'), inst('perfect-peal'),
      inst('eel-bite'), inst('kindle')];
    G.screen = 'combat';
    view.hint = 'Two Chime pips lit — play one more card and the great bell tolls.';
  }
  render();
}

// ---- boot ------------------------------------------------------------------
const backdrop = document.getElementById('backdrop');
paintBackdrop(backdrop);
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => paintBackdrop(backdrop), 180);
});

const shot = params.get('shot');
if (shot && shot !== 'title') stageShot(shot, params.get('seed') || 'tollkeeper');
else render();

// Exposed for headless play-tests; harmless in the browser.
window.__tollkeeper = { get G() { return G; }, newRun, enterNode, doPlayCard, doEndTurn, actions, render };
