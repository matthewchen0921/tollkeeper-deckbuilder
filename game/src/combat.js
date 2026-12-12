// Turn-based card combat. Pure state transitions on the run object G: every
// function returns animation events ({kind, target, amount}) for ui.js to
// float as damage numbers, and appends plain lines to the combat log.
//
// The hook: the Chime. Every card played lights a pip; at three pips the
// great bell tolls — damage to every enemy and Block for the Tollkeeper —
// then the pips reset. Cheap decks and pip cards toll often.

import { cardDef, cardName } from './cards.js';
import { ENEMY_BY_ID, scaleForFloor } from './enemies.js';

let uidCounter = 1;
export const nextUid = () => uidCounter++;

export function hasRelic(G, id) { return G.relics.includes(id); }

function log(C, line) {
  C.log.push(line);
  if (C.log.length > 40) C.log.shift();
}

export function startCombat(G, enemyIds, kind) {
  const scale = scaleForFloor(G.floor);
  const enemies = enemyIds.map((id) => {
    const def = ENEMY_BY_ID[id];
    // Elites and the boss carry their own HP; floor scaling is for the rank
    // and file, or the Bell would outgrow any deck the tower can build.
    const mul = def.boss ? 1 : def.elite ? 1.08 : scale.hpMul;
    const hp = Math.round(G.rng.int(def.hp[0], def.hp[1]) * mul);
    const enemy = {
      uid: nextUid(), defId: id, name: def.name, art: def.art, hue: def.hue,
      hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, frail: 0, poison: 0,
      ritual: 0, metal: 0, elite: !!def.elite, boss: !!def.boss, intent: null,
      lastMoveKind: null, dmgAdd: scale.dmgAdd,
    };
    enemy.intent = rollIntent(G, enemy, true);
    return enemy;
  });
  const C = {
    kind, enemies,
    draw: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [], powers: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, dex: 0,
    vuln: 0, weak: 0, frail: 0, poison: 0, thorns: 0, regen: 0,
    chime: 0, cardsThisTurn: 0, turn: 1, over: false, won: false,
    anchorUsed: false, firstCardPlayed: false, log: [],
  };
  if (hasRelic(G, 'oilskin-coat')) C.block += 8;
  if (hasRelic(G, 'heavy-boots')) C.dex += 1;
  if (hasRelic(G, 'whetstone-chip')) C.str += 1;
  G.combat = C;
  log(C, kind === 'boss' ? 'The Ninth Bell swings toward you.'
    : kind === 'elite' ? 'Something old guards this floor.'
    : 'The flood brings company.');
  drawCards(G, 5 + (hasRelic(G, 'tide-chart') ? 1 : 0));
  return C;
}

export function rollIntent(G, enemy, first = false) {
  const def = ENEMY_BY_ID[enemy.defId];
  if (first && def.opener != null) {
    const move = { ...def.moves[def.opener] };
    if (move.dmg) move.dmg += enemy.dmgAdd;
    enemy.lastMoveKind = move.kind;
    return move;
  }
  let move = G.rng.weighted(def.moves);
  // Never buff or hex twice running; re-roll once toward violence.
  if (move.kind !== 'attack' && move.kind === enemy.lastMoveKind) {
    move = G.rng.weighted(def.moves.filter((m) => m.kind === 'attack'));
  }
  enemy.lastMoveKind = move.kind;
  const out = { ...move };
  if (out.dmg) out.dmg += enemy.dmgAdd;
  return out;
}

export function drawCards(G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.draw.length) {
      if (!C.discard.length) return;
      C.draw = G.rng.shuffle(C.discard);
      C.discard = [];
      log(C, 'The discard pile is shuffled back in.');
    }
    C.hand.push(C.draw.pop());
  }
}

function gainBlock(G, amount, events) {
  const C = G.combat;
  let gained = amount + C.dex;
  if (C.frail > 0) gained = Math.floor(gained * 0.75);
  C.block += gained;
  events.push({ kind: 'block', target: 'hero', amount: gained });
  return gained;
}

export function damageEnemy(G, enemy, raw, events, { ignoreBlock = false, source = '' } = {}) {
  const C = G.combat;
  if (enemy.hp <= 0) return 0;
  let amount = raw;
  if (!ignoreBlock && enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  let dealt = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    dealt = amount - absorbed;
    if (absorbed) events.push({ kind: 'blocked', target: enemy.uid, amount: absorbed });
  }
  enemy.hp -= dealt;
  events.push({ kind: 'dmg', target: enemy.uid, amount: dealt, source });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    G.stats.kills++;
    if (enemy.elite) G.stats.elites++;
    log(C, `${enemy.name} goes under.`);
    events.push({ kind: 'death', target: enemy.uid });
  }
  checkEnd(G, events);
  return dealt;
}

export function damageHero(G, raw, events, { ignoreBlock = false, source = '' } = {}) {
  const C = G.combat;
  let amount = raw;
  if (!ignoreBlock && C.vuln > 0) amount = Math.floor(amount * 1.5);
  let dealt = amount;
  if (!ignoreBlock && C.block > 0) {
    const absorbed = Math.min(C.block, amount);
    C.block -= absorbed;
    dealt = amount - absorbed;
    if (absorbed) events.push({ kind: 'blocked', target: 'hero', amount: absorbed });
  }
  if (dealt > 0 && hasRelic(G, 'anchor-chain') && !C.anchorUsed) {
    const saved = Math.min(6, dealt);
    dealt -= saved;
    C.anchorUsed = true;
    log(C, `The Anchor Chain takes ${saved} of the blow.`);
  }
  G.hp -= dealt;
  if (dealt > 0) events.push({ kind: 'dmg', target: 'hero', amount: dealt, source });
  if (G.hp <= 0) { G.hp = 0; checkEnd(G, events); }
  return dealt;
}

function checkEnd(G, events) {
  const C = G.combat;
  if (C.over) return;
  if (G.hp <= 0) {
    C.over = true; C.won = false;
    events.push({ kind: 'defeat' });
  } else if (C.enemies.every((e) => e.hp <= 0)) {
    C.over = true; C.won = true;
    events.push({ kind: 'victory' });
  }
}

function applyPoison(G, enemy, amount, events) {
  const total = amount + (hasRelic(G, 'eel-tooth') ? 1 : 0);
  enemy.poison += total;
  events.push({ kind: 'poison', target: enemy.uid, amount: total });
}

// Light Chime pips; at three the bell tolls and the count resets.
export function lightChime(G, pips, events) {
  const C = G.combat;
  C.chime += pips;
  while (C.chime >= 3 && !C.over) {
    C.chime -= 3;
    const dmg = 6 + (hasRelic(G, 'brass-clapper') ? 4 : 0);
    const blk = 5 + (hasRelic(G, 'brass-clapper') ? 3 : 0);
    log(C, `The bell tolls: ${dmg} to all, ${blk} Block.`);
    events.push({ kind: 'toll' });
    for (const e of C.enemies) if (e.hp > 0) damageEnemy(G, e, dmg, events, { source: 'toll' });
    if (!C.over) gainBlock(G, blk, events);
  }
}

export function canPlay(G, inst) {
  const def = cardDef(inst);
  return def.type !== 'curse' && def.cost <= G.combat.energy && !G.combat.over;
}

export function playCard(G, handIndex, targetUid) {
  const C = G.combat;
  const inst = C.hand[handIndex];
  if (!inst) return { ok: false, error: 'No card there.' };
  const def = cardDef(inst);
  if (def.type === 'curse') return { ok: false, error: 'Waterlogged cannot be played.' };
  if (def.cost > C.energy) return { ok: false, error: 'Not enough Energy.' };
  const living = C.enemies.filter((e) => e.hp > 0);
  let target = living.find((e) => e.uid === targetUid) || living[0];
  if (def.target === 'enemy' && !target) return { ok: false, error: 'No target.' };

  const events = [];
  C.energy -= def.cost;
  C.hand.splice(handIndex, 1);
  C.cardsThisTurn++;
  G.stats.cardsPlayed++;
  const f = def.fx;
  log(C, `You play ${cardName(inst)}.`);
  events.push({ kind: 'card', cardId: inst.id, type: def.type });

  const pipsBefore = C.chime;
  // Attacks first, so a killing blow lands before the bell tolls.
  if (f.dmg || f.blockAsDmg) {
    let base = f.blockAsDmg ? C.block * f.blockAsDmg : f.dmg + C.str;
    if (f.dmgPerPip) base += f.dmgPerPip * pipsBefore;
    if (f.dmgIfVuln && target && target.vuln > 0) base += f.dmgIfVuln;
    if (C.weak > 0 && f.dmg) base = Math.floor(base * 0.75);
    const hits = f.hits || 1;
    const targets = def.target === 'all' ? living : [target];
    for (const t of targets) {
      for (let i = 0; i < hits && t.hp > 0; i++) damageEnemy(G, t, base, events);
    }
  }
  if (!C.over) {
    if (f.poison && target) applyPoison(G, target, f.poison, events);
    if (f.vuln && target) { target.vuln += f.vuln; events.push({ kind: 'debuff', target: target.uid, amount: f.vuln, label: 'Vuln' }); }
    if (f.weak && target) { target.weak += f.weak; events.push({ kind: 'debuff', target: target.uid, amount: f.weak, label: 'Weak' }); }
    if (f.weakAll) for (const t of living) t.weak += f.weakAll;
    if (f.block) gainBlock(G, f.block, events);
    if (f.thorns) C.thorns += f.thorns;
    if (f.str) C.str += f.str;
    if (f.dex) C.dex += f.dex;
    if (f.regen) C.regen += f.regen;
    if (f.heal) { const healed = Math.min(G.maxHp - G.hp, f.heal); G.hp += healed; events.push({ kind: 'heal', target: 'hero', amount: healed }); }
    if (f.cleanse) { C.vuln = 0; C.weak = 0; C.frail = 0; C.poison = 0; }
    if (f.energy) C.energy += f.energy;
    if (f.selfHp) damageHero(G, f.selfHp, events, { ignoreBlock: true });
    if (f.selfWeak) C.weak += f.selfWeak;
    if (f.draw) drawCards(G, f.draw);
    if (f.discard) {
      for (let i = 0; i < f.discard && C.hand.length; i++) {
        const idx = G.rng.int(0, C.hand.length - 1);
        const [gone] = C.hand.splice(idx, 1);
        C.discard.push(gone);
        log(C, `Discarded ${cardName(gone)}.`);
      }
    }
  }

  if (def.type === 'power') C.powers.push(inst);
  else if (def.exhaust) C.exhaust.push(inst);
  else C.discard.push(inst);

  // The Chime counts every card, plus any extra pips the card lights.
  let pips = 1 + (f.chime || 0);
  if (!C.firstCardPlayed && hasRelic(G, 'second-bell')) pips += 2;
  C.firstCardPlayed = true;
  if (!C.over) lightChime(G, pips, events);
  return { ok: true, events };
}

export function usePotion(G, index) {
  const C = G.combat;
  const id = G.potions[index];
  if (!id || C.over) return { ok: false, error: 'No potion there.' };
  const events = [{ kind: 'potion', potionId: id }];
  const living = C.enemies.filter((e) => e.hp > 0);
  if (id === 'ember-flask') for (const e of living) damageEnemy(G, e, 14, events);
  else if (id === 'brine-tonic') { const h = Math.min(G.maxHp - G.hp, 14); G.hp += h; events.push({ kind: 'heal', target: 'hero', amount: h }); }
  else if (id === 'iron-draught') gainBlock(G, 14, events);
  else if (id === 'quickening') { C.energy += 2; drawCards(G, 2); }
  else if (id === 'venom-vial' && living.length) applyPoison(G, G.rng.pick(living), 8, events);
  else if (id === 'bell-oil') lightChime(G, 3, events);
  G.potions.splice(index, 1);
  log(C, 'You drink a potion.');
  return { ok: true, events };
}

// End the player's turn: hand to discard, statuses tick down, then each
// living enemy acts in order (main.js animates them one by one).
export function endPlayerTurn(G) {
  const C = G.combat;
  const events = [];
  C.discard.push(...C.hand);
  C.hand = [];
  C.chime = 0;
  C.cardsThisTurn = 0;
  if (C.vuln > 0) C.vuln--;
  if (C.weak > 0) C.weak--;
  if (C.frail > 0) C.frail--;
  return events;
}

export function enemyAct(G, enemy) {
  const C = G.combat;
  const events = [];
  if (enemy.hp <= 0 || C.over) return events;
  // Poison ticks before it can move, and ignores Block.
  if (enemy.poison > 0) {
    damageEnemy(G, enemy, enemy.poison, events, { ignoreBlock: true, source: 'poison' });
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.hp <= 0 || C.over) return events;
  }
  enemy.block = 0;
  const move = enemy.intent;
  log(C, `${enemy.name} acts.`);
  if (move.dmg) {
    let per = move.dmg + enemy.str;
    if (enemy.weak > 0) per = Math.floor(per * 0.75);
    for (let i = 0; i < (move.hits || 1) && !C.over; i++) {
      damageHero(G, per, events, { source: enemy.name });
      if (C.thorns > 0 && enemy.hp > 0) {
        damageEnemy(G, enemy, C.thorns, events, { source: 'thorns' });
      }
    }
  }
  if (!C.over) {
    if (move.kind === 'block') {
      enemy.block += enemy.frail > 0 ? Math.floor(move.amt * 0.75) : move.amt;
    }
    if (move.str) enemy.str += move.str;
    if (move.ritual) enemy.ritual += move.ritual;
    if (move.metal) enemy.metal += move.metal;
    if (move.weak) C.weak += move.weak;
    if (move.frail) C.frail += move.frail;
    if (move.vuln) C.vuln += move.vuln;
    if (move.poison) C.poison += move.poison;
    if (move.weak || move.frail || move.vuln || move.poison) {
      events.push({ kind: 'debuff', target: 'hero', label: 'Hexed' });
    }
    if (move.str || move.ritual || move.metal || move.kind === 'block') {
      events.push({ kind: 'buff', target: enemy.uid });
    }
  }
  if (enemy.vuln > 0) enemy.vuln--;
  if (enemy.weak > 0) enemy.weak--;
  if (enemy.frail > 0) enemy.frail--;
  if (enemy.ritual > 0) enemy.str += enemy.ritual;
  if (enemy.metal > 0) enemy.block += enemy.metal;
  if (enemy.hp > 0) enemy.intent = rollIntent(G, enemy);
  return events;
}

export function beginPlayerTurn(G) {
  const C = G.combat;
  const events = [];
  C.turn++;
  G.stats.turns++;
  C.block = 0;
  C.energy = C.maxEnergy;
  if (C.poison > 0) {
    damageHero(G, C.poison, events, { ignoreBlock: true, source: 'poison' });
    C.poison = Math.max(0, C.poison - 1);
    if (C.over) return events;
  }
  if (C.regen > 0) {
    const healed = Math.min(G.maxHp - G.hp, C.regen);
    G.hp += healed;
    if (healed) events.push({ kind: 'heal', target: 'hero', amount: healed });
  }
  let extraDraw = 0;
  for (const inst of C.powers) {
    const p = cardDef(inst).fx.power || {};
    if (p.block) gainBlock(G, p.block, events);
    if (p.str) C.str += p.str;
    if (p.energy) C.energy += p.energy;
    if (p.draw) extraDraw += p.draw;
    if (p.poisonAll) for (const e of C.enemies) if (e.hp > 0) applyPoison(G, e, p.poisonAll, events);
    if (p.dmgAll) for (const e of C.enemies) if (e.hp > 0) damageEnemy(G, e, p.dmgAll, events);
    if (p.chime && !C.over) lightChime(G, p.chime, events);
    if (C.over) return events;
  }
  if (hasRelic(G, 'ashen-censer')) {
    for (const e of C.enemies) if (e.hp > 0) applyPoison(G, e, 1, events);
  }
  drawCards(G, 5 + extraDraw);
  log(C, `Turn ${C.turn}.`);
  return events;
}

// Gold and spoils for a won fight, by kind and floor.
export function combatSpoils(G, kind) {
  const base = kind === 'boss' ? 120 : kind === 'elite' ? G.rng.int(55, 80) : G.rng.int(18, 34);
  const gold = Math.round((base + G.floor * 2) * (hasRelic(G, 'ferry-token') ? 1.25 : 1));
  return { gold, potion: G.rng.chance(kind === 'combat' ? 0.35 : 0.6) };
}
