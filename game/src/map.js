// The tower map: fifteen floors of branching rooms under the Ninth Bell.
// Generated per run from the seed; every node is reachable from the entrance
// and every path ends at the boss, so the road ahead is always readable.

export const FLOORS = 15;
const COLS = 4;

export const NODE_INFO = {
  combat:   { icon: '⚔', label: 'Combat',   color: '#c9553e' },
  elite:    { icon: '♞', label: 'Elite',    color: '#a04fd9' },
  rest:     { icon: '♨', label: 'Rest site', color: '#4fae8a' },
  shop:     { icon: '◈', label: 'Shop',     color: '#d9b44a' },
  event:    { icon: '?', label: 'Event',    color: '#5b8fd9' },
  treasure: { icon: '✦', label: 'Treasure', color: '#e0c35a' },
  boss:     { icon: '♛', label: 'The Ninth Bell', color: '#e23b3b' },
  start:    { icon: '⌂', label: 'Entrance', color: '#9fb4c7' },
};

function rollType(rng, floor) {
  if (floor <= 2) return 'combat';
  if (floor === 8) return 'treasure';
  if (floor === FLOORS) return 'rest';
  const table = [
    { t: 'combat', w: 46 },
    { t: 'event', w: 16 },
    { t: 'rest', w: 10 },
    { t: 'shop', w: 9 },
    { t: 'treasure', w: 3 },
  ];
  if (floor >= 5) table.push({ t: 'elite', w: 13 });
  return rng.weighted(table).t;
}

export function generateMap(rng) {
  const rows = [];
  let id = 0;
  for (let floor = 1; floor <= FLOORS; floor++) {
    const count = floor === 1 ? rng.int(2, 3) : rng.int(2, 4);
    const cols = rng.sample([0, 1, 2, 3], count).sort((a, b) => a - b);
    const row = cols.map((col) => ({
      id: id++,
      floor,
      col,
      x: (col + 0.5) / COLS + (rng.next() - 0.5) * 0.06,
      y: (floor - 0.5) / (FLOORS + 1),
      type: rollType(rng, floor),
      next: [],
      visited: false,
    }));
    rows.push(row);
  }
  const boss = {
    id: id++, floor: FLOORS + 1, col: 1.5, x: 0.5, y: (FLOORS + 0.5) / (FLOORS + 1),
    type: 'boss', next: [], visited: false,
  };
  // Edges upward: each node reaches 1-2 rooms on the next floor near its
  // column; then any orphaned room above gets a parent, so nothing dangles.
  const allRows = [...rows, [boss]];
  for (let f = 0; f < allRows.length - 1; f++) {
    const here = allRows[f];
    const above = allRows[f + 1];
    for (const node of here) {
      const near = above
        .filter((n) => Math.abs(n.col - node.col) <= 1.5)
        .sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      const targets = near.length ? near : above;
      node.next.push(targets[0].id);
      if (targets.length > 1 && rng.chance(0.45)) node.next.push(targets[1].id);
      node.next = [...new Set(node.next)];
    }
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const parent = here.slice().sort(
          (a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        parent.next.push(up.id);
      }
    }
  }
  // Guarantee the interesting rooms exist: at least two elites to hunt for
  // relics and one shop to spend in, whatever the dice said.
  const nodes = allRows.flat();
  const ensure = (type, min, floorLo, floorHi) => {
    let have = nodes.filter((n) => n.type === type).length;
    const candidates = rng.shuffle(nodes.filter((n) =>
      n.type === 'combat' && n.floor >= floorLo && n.floor <= floorHi));
    while (have < min && candidates.length) { candidates.pop().type = type; have++; }
  };
  ensure('elite', 2, 5, 13);
  ensure('shop', 1, 3, 13);
  ensure('rest', 2, 4, 14);
  return { nodes, rows: allRows, bossId: boss.id, startIds: rows[0].map((n) => n.id) };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

// Rooms the player may enter next: the entrance row at first, then the
// outgoing edges of the room they stand in.
export function reachableIds(map, currentId) {
  if (currentId == null) return map.startIds.slice();
  const cur = nodeById(map, currentId);
  return cur ? cur.next.slice() : [];
}

export function countByType(map) {
  const counts = {};
  for (const n of map.nodes) counts[n.type] = (counts[n.type] || 0) + 1;
  return counts;
}
