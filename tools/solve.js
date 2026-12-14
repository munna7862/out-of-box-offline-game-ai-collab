#!/usr/bin/env node
/*
 * Whisper Lane offline solver (development tool, not used by the game).
 * Tries every way of seating the street's villagers (each at most once,
 * empty benches allowed) and reports the winning plans.
 *
 *   node tools/solve.js            # summary for every level
 *   node tools/solve.js duck-truck # all solutions for one level
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'src', 'engine'));

function benchSlots(level) {
  const slots = [];
  for (let b = 0; b < (level.shared || 0); b++) slots.push(['shared', b]);
  level.branches.forEach((br, i) => { for (let b = 0; b < br.benches; b++) slots.push([i, b]); });
  return slots;
}

function* seatings(slots, cards) {
  const seat = new Array(slots.length).fill(null);
  const used = new Set();
  function* rec(k) {
    if (k === slots.length) { yield seat.slice(); return; }
    seat[k] = null;
    yield* rec(k + 1);
    for (const c of cards) {
      if (used.has(c)) continue;
      used.add(c); seat[k] = c;
      yield* rec(k + 1);
      used.delete(c); seat[k] = null;
    }
  }
  yield* rec(0);
}

function toPlan(level, slots, seat) {
  const plan = E.emptyPlan(level);
  slots.forEach(([lane, b], k) => {
    if (lane === 'shared') plan.shared[b] = seat[k];
    else plan.branches[lane][b] = seat[k];
  });
  return plan;
}

function villagers(plan) {
  return plan.shared.concat(...plan.branches).filter(Boolean);
}

// Plans are equivalent when every lane has the same villagers in the same order,
// ignoring where the empty benches are. Keep one representative per class.
function key(plan) {
  const lane = (l) => l.filter(Boolean).join('>');
  return [lane(plan.shared)].concat(plan.branches.map(lane)).join(' | ');
}

function solve(level) {
  const slots = benchSlots(level);
  const wins = new Map();
  let tried = 0;
  for (const seat of seatings(slots, level.cards)) {
    tried++;
    const plan = toPlan(level, slots, seat);
    if (E.run(level, plan).won) {
      const k = key(plan);
      if (!wins.has(k)) wins.set(k, plan);
    }
  }
  const solutions = [...wins.values()];
  const counts = solutions.map((p) => villagers(p).length);
  return {
    tried,
    solutions,
    keys: [...wins.keys()],
    fewestVillagers: counts.length ? Math.min(...counts) : null
  };
}

module.exports = { solve, key };

if (require.main === module) {
  const levels = require(path.join(__dirname, '..', 'levels', 'levels'));
  const only = process.argv[2];
  if (only && !levels.some((l) => l.id === only)) {
    console.error(`No street with id "${only}". Known ids: ${levels.map((l) => l.id).join(', ')}`);
    process.exit(2);
  }
  let bad = 0;
  for (const level of levels) {
    if (only && level.id !== only) continue;
    const r = solve(level);
    const status = r.solutions.length ? 'ok' : 'UNSOLVABLE';
    if (!r.solutions.length) bad++;
    console.log(`${level.id.padEnd(16)} ${status}  distinct solutions: ${r.solutions.length}  fewest villagers: ${r.fewestVillagers}  seatings tried: ${r.tried}`);
    if (only) r.keys.forEach((k) => console.log('   ', k));
  }
  process.exitCode = bad ? 1 : 0;
}
