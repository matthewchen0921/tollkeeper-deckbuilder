// Rendering: every screen is an HTML string built from the run state, and
// main.js swaps it into #app and delegates clicks by data-action. Cards,
// intents, the map and the Chime are all sized to read at a glance.

import { CARD_BY_ID, cardDef, cardName, describeCard, TYPE_LABEL } from './cards.js';
import { intentLabel, intentDetail } from './enemies.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relics.js';
import { NODE_INFO, reachableIds } from './map.js';
import { figureSVG, cardArtSVG } from './art.js';
import { canPlay } from './combat.js';

export const esc = (s) => String(s).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TYPE_HUE = { attack: 8, skill: 212, power: 275, curse: 265 };

export function cardHTML(inst, { cls = '', action = '', index = -1, price = null, keyHint = null } = {}) {
  const def = cardDef(inst);
  const cost = def.type === 'curse' ? '—' : def.cost;
  return `<button class="card rarity-${def.rarity} ${cls}" style="--hue:${TYPE_HUE[def.type]}"
    ${action ? `data-action="${action}" data-index="${index}"` : ''}
    title="${esc(cardName(inst))} — ${esc(describeCard(inst))}">
    <span class="cost">${cost}</span>
    <span class="name">${esc(cardName(inst))}</span>
    <span class="art">${cardArtSVG(inst.id, def.type)}</span>
    <span class="type">${TYPE_LABEL[def.type]} · ${def.rarity}</span>
    <span class="text">${esc(describeCard(inst))}</span>
    ${keyHint ? `<span class="key-hint">${keyHint}</span>` : ''}
    ${price != null ? `<span class="price">◈ ${price} gold</span>` : ''}
  </button>`;
}

export function topBarHTML(G, muted) {
  const relics = G.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  const potions = [0, 1, 2].map((i) => {
    const id = G.potions[i];
    if (!id) return `<span class="potion-chip empty" title="Empty potion slot">·</span>`;
    const p = POTION_BY_ID[id];
    return `<button class="potion-chip" style="color:${p.color}" data-action="potion" data-index="${i}"
      title="${esc(p.name)} — ${esc(p.text)} (click to drink)">${p.icon}</button>`;
  }).join('');
  const hpPct = Math.max(0, Math.round((G.hp / G.maxHp) * 100));
  return `<div id="topbar">
    <span class="brand">Tollkeeper</span>
    <span class="stat" title="Health">♥ <b>${G.hp}/${G.maxHp}</b>
      <span class="hpbar"><i style="width:${hpPct}%"></i></span></span>
    <span class="stat" title="Gold">◈ <b>${G.gold}</b></span>
    <span class="stat" title="Floor">Floor <b>${Math.min(G.floor, 16)}/16</b></span>
    <span class="relics">${relics}</span>
    <span class="spacer"></span>
    <span style="display:flex;gap:6px">${potions}</span>
    <button class="icon-btn" data-action="deck" title="View deck (D)">Deck ${G.deck.length}</button>
    <button class="icon-btn" data-action="mute" title="Sound (M)">${muted ? '♪̸ Muted' : '♪ Sound'}</button>
    <button class="icon-btn" data-action="pause" title="Pause (Esc)">❚❚</button>
  </div>`;
}

export function titleHTML(best, seedText) {
  return `<div class="screen" id="title-screen">
    <div>${figureSVG('hero', 42, 'hero-figure')}</div>
    <h1 class="title">Tollkeeper</h1>
    <p class="subtitle">A roguelike deckbuilder — climb the drowned bell tower,
      build your deck, and silence the Ninth Bell.</p>
    <div class="panel howto">
      <b>The run:</b> fifteen floors of branching rooms — combat, elites, rests,
      shops, events, treasure — under one boss. Win fights to draft cards,
      relics and potions into a deck that sings.<br>
      <b>The Chime:</b> every card you play lights a pip; at three pips the great
      bell tolls, striking every enemy and shielding you. Enemy <b>intents</b> are
      shown before they land — plan around them.<br>
      <b>Controls:</b> click a card, then its target · keys <b>1–9</b> play cards ·
      <b>E</b> ends the turn · <b>D</b> deck · <b>Esc</b> pause.
    </div>
    <button class="big-btn" data-action="start">Begin the Climb</button>
    <div class="seed-row">
      <label for="seed-input">Run seed</label>
      <input id="seed-input" value="${esc(seedText)}" maxlength="24" spellcheck="false">
      <span>(same seed, same tower)</span>
    </div>
    ${best ? `<p class="best-line">Best run: ${best.score} points · grade ${best.grade} · ${best.victory ? 'the bell was silenced' : `fell on floor ${best.floor}`}</p>` : ''}
  </div>`;
}

function statusChips(c, isHero) {
  const chips = [];
  const add = (label, n, cls) => { if (n > 0) chips.push(`<span class="chip ${cls}">${label} ${n}</span>`); };
  add('Str', c.str, 'good');
  if (isHero) add('Dex', c.dex, 'good');
  add('Vuln', c.vuln, 'bad');
  add('Weak', c.weak, 'bad');
  add('Frail', c.frail, 'bad');
  add('Poison', c.poison, 'poison');
  if (isHero) { add('Thorns', c.thorns, 'good'); add('Regen', c.regen, 'good'); }
  else { add('Ritual', c.ritual, 'good'); add('Metal', c.metal, 'good'); }
  return `<div class="chips">${chips.join('')}</div>`;
}

function combatantHTML(G, enemy, selected) {
  const C = G.combat;
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const move = enemy.intent;
  const calm = !move.dmg;
  const dead = enemy.hp <= 0;
  return `<div class="combatant ${enemy.boss ? 'boss' : enemy.elite ? 'elite' : ''} ${dead ? 'dead' : ''} ${selected ? 'targetable' : ''}"
      data-enemy="${enemy.uid}" ${selected && !dead ? `data-action="target" data-uid="${enemy.uid}"` : ''}>
    ${dead ? '<div class="intent calm">drowned</div>'
      : `<div class="intent ${calm ? 'calm' : ''}" title="${esc(intentDetail(move, enemy))}">${esc(intentLabel(move, enemy))}</div>`}
    ${figureSVG(enemy.art, enemy.hue)}
    ${enemy.block > 0 ? `<span class="block-badge">⛨ ${enemy.block}</span>` : ''}
    <div class="cname">${esc(enemy.name)}</div>
    <div class="hpwrap"><div class="hpbar"><i style="width:${hpPct}%"></i>
      <span>${enemy.hp} / ${enemy.maxHp}</span></div></div>
    ${statusChips(enemy, false)}
  </div>`;
}

export function combatHTML(G, ui) {
  const C = G.combat;
  const hpPct = Math.max(0, Math.round((G.hp / G.maxHp) * 100));
  const hand = C.hand.map((inst, i) => {
    const playable = canPlay(G, inst) && !ui.busy;
    return cardHTML(inst, {
      cls: `${playable ? 'playable' : 'unplayable'} ${ui.selected === i ? 'selected' : ''}`,
      action: 'card', index: i, keyHint: i < 9 ? String(i + 1) : null,
    });
  }).join('');
  const pips = [0, 1, 2].map((i) => `<span class="pip ${C.chime > i ? 'lit' : ''}"></span>`).join('');
  const logLines = C.log.slice(-6).map((line, i, arr) =>
    `<div class="${i === arr.length - 1 ? 'last' : ''}">${esc(line)}</div>`).join('');
  const powers = C.powers.length
    ? `<div class="chips">${C.powers.map((p) =>
        `<span class="chip good" title="${esc(describeCard(p))}">✦ ${esc(cardName(p))}</span>`).join('')}</div>`
    : '';
  return `<div class="screen" id="combat-screen">
    <div id="arena">
      <div id="combat-log">${logLines}</div>
      <div id="turn-banner">${ui.banner || ''}</div>
      <div id="toll-ring"></div>
      <div id="hero-zone">
        <div class="combatant" data-enemy="hero">
          <div class="intent calm" title="Your Block absorbs damage and fades at the start of your turn">⛨ Block ${C.block}</div>
          ${figureSVG('hero', 42)}
          ${C.block > 0 ? `<span class="block-badge">⛨ ${C.block}</span>` : ''}
          <div class="cname">The Tollkeeper</div>
          <div class="hpwrap"><div class="hpbar"><i style="width:${hpPct}%"></i>
            <span>${G.hp} / ${G.maxHp}</span></div></div>
          ${statusChips(C, true)}${powers}
        </div>
      </div>
      <div id="enemy-zone">
        ${C.enemies.map((e) => combatantHTML(G, e, ui.selected != null)).join('')}
      </div>
    </div>
    <div id="hand-row">
      <div id="energy-zone">
        <div id="energy-orb" title="Energy — refills each turn">${C.energy}/${C.maxEnergy}</div>
        <div id="chime-zone">THE CHIME<div id="chime-pips">${pips}</div>
          <div style="margin-top:3px">3 pips: bell tolls<br>6 dmg all · 5 Block</div></div>
      </div>
      <div id="hand">${hand || '<p style="color:#9fb4c7;font-size:18px;padding-bottom:80px">No cards in hand — end the turn.</p>'}</div>
      <div id="side-zone">
        <div class="pile-row">
          <div class="pile" title="Draw pile">Draw<b>${C.draw.length}</b></div>
          <div class="pile" title="Discard pile">Discard<b>${C.discard.length}</b></div>
          <div class="pile" title="Exhausted cards leave the fight">Exhaust<b>${C.exhaust.length}</b></div>
        </div>
        <button class="big-btn" id="end-turn" data-action="end-turn" ${ui.busy || C.over ? 'disabled' : ''}>
          End Turn ⏎</button>
        <div style="text-align:center;color:#9fb4c7;font-size:14px">Turn ${C.turn} · floor ${Math.min(G.floor, 16)}</div>
      </div>
    </div>
    <div id="hint-line">${esc(ui.hint || 'Click a card to play it. Attack cards then ask for a target.')}</div>
  </div>`;
}

export function mapHTML(G) {
  const reach = reachableIds(G.map, G.nodeId);
  const byId = Object.fromEntries(G.map.nodes.map((n) => [n.id, n]));
  const edges = G.map.nodes.flatMap((n) => n.next.map((to) => {
    const t = byId[to];
    const live = n.id === G.nodeId || (G.nodeId == null && false);
    return `<line x1="${n.x * 100}" y1="${100 - n.y * 100}" x2="${t.x * 100}" y2="${100 - t.y * 100}"
      stroke="${live ? 'rgba(255,217,138,.85)' : 'rgba(140,165,195,.34)'}"
      stroke-width="${live ? 0.55 : 0.34}" stroke-dasharray="1.6 1.2"/>`;
  })).join('');
  const nodes = G.map.nodes.map((n) => {
    const info = NODE_INFO[n.type];
    const cls = ['map-node', n.type === 'boss' ? 'boss' : '',
      n.visited ? 'visited' : '', n.id === G.nodeId ? 'current' : '',
      reach.includes(n.id) ? 'reachable' : ''].join(' ');
    return `<button class="${cls}" style="left:${n.x * 100}%;bottom:${n.y * 100}%;color:${info.color}"
      ${reach.includes(n.id) ? `data-action="node" data-id="${n.id}"` : 'disabled'}
      title="Floor ${n.floor} — ${info.label}">${info.icon}</button>`;
  }).join('');
  const legend = ['combat', 'elite', 'rest', 'shop', 'event', 'treasure', 'boss']
    .map((t) => `<div><span class="dot" style="color:${NODE_INFO[t].color}">${NODE_INFO[t].icon}</span>${NODE_INFO[t].label}</div>`)
    .join('');
  return `<div class="screen" id="map-screen">
    <div id="map-wrap">
      <svg id="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div id="map-side">
      <h2>The Tower</h2>
      <p style="color:#c9d6e6;font-size:16.5px;line-height:1.5">
        ${G.nodeId == null
          ? 'The flood is at the door. Choose a room on the first floor and start climbing — every road ends at the Ninth Bell.'
          : `Floor ${Math.min(G.floor, 16)} of 16. The lit rooms are within reach; pick the road your deck can afford.`}
      </p>
      <div class="legend">${legend}</div>
      <p style="color:#9fb4c7;font-size:15px">Seed <b style="color:#ffe9bb">${esc(G.seedText)}</b> ·
        deck ${G.deck.length} cards · ${G.relics.length} relics</p>
      <button class="ghost-btn" data-action="deck">View Deck (D)</button>
    </div>
  </div>`;
}

export function rewardHTML(G) {
  const R = G.reward;
  const spoils = [`<span class="spoil">◈ +${R.gold} gold</span>`];
  if (R.potion) spoils.push(`<span class="spoil" style="color:${POTION_BY_ID[R.potion].color}">${POTION_BY_ID[R.potion].icon} ${POTION_BY_ID[R.potion].name}</span>`);
  if (R.relic) spoils.push(`<span class="spoil">${RELIC_BY_ID[R.relic].icon} ${RELIC_BY_ID[R.relic].name} — ${esc(RELIC_BY_ID[R.relic].text)}</span>`);
  const offers = R.cards.map((id, i) =>
    cardHTML({ id, up: false }, { cls: 'offer playable', action: 'reward-card', index: i })).join('');
  return `<div class="screen center-screen">
    <h2>${R.title}</h2>
    <p class="flavour">${esc(R.flavour)}</p>
    <div class="spoils">${spoils.join('')}</div>
    <p style="font-size:19px;color:#ffe9bb">Choose a card for your deck (${G.deck.length} cards) — or skip and stay lean.</p>
    <div class="offer-row">${offers}</div>
    <button class="ghost-btn" data-action="reward-skip">Skip the card</button>
  </div>`;
}

export function shopHTML(G) {
  const S = G.shop;
  const discount = G.relics.includes('gamblers-coin') ? 0.8 : 1;
  const price = (p) => Math.round(p * discount);
  const cards = S.cards.map((item, i) => item.sold
    ? `<div class="shop-ware" style="opacity:.35"><span class="icon">✕</span><span class="wname">Sold</span></div>`
    : cardHTML({ id: item.id, up: false }, {
        cls: 'offer playable', action: 'shop-card', index: i, price: price(item.price),
      })).join('');
  const wares = [];
  if (S.relic) {
    const r = RELIC_BY_ID[S.relic.id];
    wares.push(S.relic.sold
      ? `<div class="shop-ware" style="opacity:.35"><span class="icon">✕</span><span class="wname">Sold</span></div>`
      : `<button class="shop-ware" data-action="shop-relic" ${G.gold < price(S.relic.price) ? 'disabled' : ''}>
           <span class="icon">${r.icon}</span><span class="wname">${esc(r.name)}</span>
           <span class="wtext">${esc(r.text)}</span><span class="price">◈ ${price(S.relic.price)}</span></button>`);
  }
  if (S.potion) {
    const p = POTION_BY_ID[S.potion.id];
    wares.push(S.potion.sold
      ? `<div class="shop-ware" style="opacity:.35"><span class="icon">✕</span><span class="wname">Sold</span></div>`
      : `<button class="shop-ware" data-action="shop-potion" ${G.gold < price(S.potion.price) || G.potions.length >= 3 ? 'disabled' : ''}>
           <span class="icon" style="color:${p.color}">${p.icon}</span><span class="wname">${esc(p.name)}</span>
           <span class="wtext">${esc(p.text)}</span><span class="price">◈ ${price(S.potion.price)}</span></button>`);
  }
  wares.push(`<button class="shop-ware" data-action="shop-remove" ${G.gold < price(S.removePrice) || S.removed ? 'disabled' : ''}>
      <span class="icon">✂</span><span class="wname">Card Removal</span>
      <span class="wtext">${S.removed ? 'The ferryman has cut one already.' : 'Cut one card from your deck for good.'}</span>
      <span class="price">◈ ${price(S.removePrice)}</span></button>`);
  return `<div class="screen center-screen">
    <h2>The Ferryman's Stall</h2>
    <p class="flavour">"Everything washed up is for sale, keeper. Everything."
      You carry <b style="color:#ffd98a">◈ ${G.gold} gold</b>.</p>
    <div class="offer-row">${cards}</div>
    <div class="shop-grid">${wares.join('')}</div>
    <button class="big-btn" data-action="leave">Leave the Stall</button>
  </div>`;
}

export function restHTML(G) {
  const heal = Math.round(G.maxHp * 0.3);
  return `<div class="screen center-screen">
    <h2>Rest Site</h2>
    <p class="flavour">A dry landing, a brazier, a moment above the waterline.
      HP ${G.hp}/${G.maxHp}. Choose one.</p>
    <div class="choice-col">
      <button class="choice-btn" data-action="rest-heal">Rest by the brazier
        <small>Heal ${heal} HP (30% of max)</small></button>
      <button class="choice-btn" data-action="rest-upgrade">Smith a card
        <small>Upgrade one card in your deck, permanently</small></button>
      <button class="choice-btn" data-action="leave">Climb on without resting
        <small>Save nothing, risk everything</small></button>
    </div>
  </div>`;
}

export function eventHTML(G) {
  const ev = G.event;
  if (G.eventOutcome) {
    return `<div class="screen center-screen">
      <h2>${esc(ev.title)}</h2>
      <p class="flavour">${esc(G.eventOutcome)}</p>
      <button class="big-btn" data-action="leave">Climb On</button>
    </div>`;
  }
  const choices = ev.choices.map((c, i) => {
    const can = !c.can || c.can(G);
    return `<button class="choice-btn" data-action="event-choice" data-index="${i}" ${can ? '' : 'disabled'}>
      ${esc(c.label)}<small>${esc(c.hint)}${can ? '' : ' — not possible now'}</small></button>`;
  }).join('');
  return `<div class="screen center-screen">
    <h2>${esc(ev.title)}</h2>
    <p class="flavour">${esc(ev.text)}</p>
    <div class="choice-col">${choices}</div>
  </div>`;
}

export function treasureHTML(G) {
  const r = G.treasure ? RELIC_BY_ID[G.treasure] : null;
  return `<div class="screen center-screen">
    <h2>Treasure</h2>
    <p class="flavour">A brass-bound chest, dry inside against all reason.</p>
    ${r ? `<div class="panel" style="text-align:center;min-width:340px">
        <div style="font-size:56px;color:#ffd98a">${r.icon}</div>
        <div style="font-size:26px;font-variant:small-caps;color:#f2d492">${esc(r.name)}</div>
        <p style="color:#c9d6e6;margin-top:6px">${esc(r.text)}</p></div>`
      : '<p class="flavour">Only gold dust remains. +60 gold.</p>'}
    <button class="big-btn" data-action="leave">Take It and Climb</button>
  </div>`;
}

export function pickCardHTML(G, title, flavour, action) {
  const cards = G.deck.map((inst, i) =>
    cardHTML(inst, { cls: 'small offer playable', action, index: i })).join('');
  return `<div class="screen center-screen" style="justify-content:flex-start">
    <h2>${esc(title)}</h2>
    <p class="flavour">${esc(flavour)}</p>
    <div class="deck-grid">${cards}</div>
    <button class="ghost-btn" data-action="leave">Never Mind</button>
  </div>`;
}

export function endHTML(G, score, grade) {
  const won = G.screen === 'victory';
  const rows = [
    ['Floors climbed', `${Math.min(G.floor, 16)} / 16`],
    ['Enemies drowned', G.stats.kills],
    ['Elites beaten', G.stats.elites],
    ['Cards played', G.stats.cardsPlayed],
    ['Deck size', G.deck.length],
    ['Relics held', G.relics.length],
    ['Gold carried', G.gold],
    ['HP remaining', `${G.hp} / ${G.maxHp}`],
    ['Run time', `${Math.floor(G.elapsed / 60)}:${String(G.elapsed % 60).padStart(2, '0')}`],
    ['Seed', G.seedText],
  ].map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('');
  return `<div class="screen center-screen">
    <h2>${won ? 'The Bell Is Silent' : 'The Water Takes You'}</h2>
    <p class="flavour">${won
      ? 'The Ninth Bell cracks along its seam and the flood, robbed of its voice, begins at last to ebb.'
      : `On floor ${Math.min(G.floor, 16)} the tower keeps another keeper. The bell tolls on without you.`}</p>
    <div style="display:flex;gap:44px;align-items:center;flex-wrap:wrap;justify-content:center">
      <div style="text-align:center"><div class="grade">${grade}</div>
        <div style="font-size:21px;color:#ffe9bb">${score} points</div></div>
      <div class="panel"><div class="end-stats">${rows}</div></div>
    </div>
    <div style="display:flex;gap:14px">
      <button class="big-btn" data-action="again">Climb Again</button>
      <button class="ghost-btn" data-action="title">Title Screen</button>
    </div>
  </div>`;
}

export function deckOverlayHTML(G) {
  const sorted = G.deck.slice().sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  const cards = sorted.map((inst) => cardHTML(inst, { cls: 'small' })).join('');
  return `<div class="overlay" data-action="close-overlay"><div class="panel" data-stop="1">
    <h2>Your Deck — ${G.deck.length} cards</h2>
    <div class="deck-grid">${cards}</div>
    <button class="big-btn" data-action="close-overlay">Close</button>
  </div></div>`;
}

export function pauseOverlayHTML(G) {
  return `<div class="overlay"><div class="panel" style="text-align:center;min-width:360px">
    <h2>Paused</h2>
    <p style="color:#c9d6e6;margin-bottom:18px">Seed ${esc(G.seedText)} · floor ${Math.min(G.floor, 16)} ·
      the water waits with you.</p>
    <div class="choice-col" style="width:100%">
      <button class="choice-btn" data-action="close-overlay">Resume<small>Back to the climb</small></button>
      <button class="choice-btn" data-action="deck">View Deck<small>${G.deck.length} cards</small></button>
      <button class="choice-btn" data-action="restart">Abandon Run<small>Start a fresh climb, same seed</small></button>
      <button class="choice-btn" data-action="title">Title Screen<small>Leave this run behind</small></button>
    </div>
  </div></div>`;
}
