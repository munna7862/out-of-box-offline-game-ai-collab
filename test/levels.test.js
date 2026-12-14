'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine');
const Q = require('../src/quirks');
const levels = require('../levels/levels');
const { solve } = require('../tools/solve');

test('there are five streets with unique ids', () => {
  assert.equal(levels.length, 5);
  assert.equal(new Set(levels.map((l) => l.id)).size, levels.length);
});

for (const level of levels) {
  test(`${level.id}: well formed`, () => {
    assert.ok(level.title && level.intro && level.start, 'title, intro and start are set');
    assert.ok(level.cards.length > 0);
    assert.equal(new Set(level.cards).size, level.cards.length, 'cards are unique');
    for (const id of level.cards) assert.ok(Q.byId[id], `known villager ${id}`);
    assert.ok(Number.isInteger(level.shared) && level.shared >= 0);
    assert.ok(level.branches.length === 1 || level.branches.length === 2);
    for (const b of level.branches) {
      assert.ok(b.crier && b.target);
      assert.ok(Number.isInteger(b.benches) && b.benches > 0);
      assert.notEqual(E.text(E.tokens(b.target)), E.text(E.tokens(level.start)), 'target differs from start');
      assert.equal(b.target, b.target.toUpperCase(), 'targets are written in capitals');
    }
    assert.equal(level.start, level.start.toUpperCase());
  });

  test(`${level.id}: solvable, and an empty plan does not win`, () => {
    const r = solve(level);
    assert.ok(r.solutions.length > 0, 'at least one winning seating');
    for (const plan of r.solutions) assert.equal(E.run(level, plan).won, true);
    assert.equal(E.run(level, E.emptyPlan(level)).won, false);
  });
}

const byId = Object.fromEntries(levels.map((l) => [l.id, l]));

test('tutorial: exactly one order works, and swapping it leaves A DUCK', () => {
  const l = byId['duck-truck'];
  assert.equal(solve(l).solutions.length, 1);
  assert.equal(E.run(l, { shared: [], branches: [['ilse', 'bram']] }).won, true);
  assert.equal(E.text(E.run(l, { shared: [], branches: [['bram', 'ilse']] }).headlines[0]), 'A DUCK');
});

test('market: Pip has to speak before Grandma Ilse', () => {
  const l = byId.market;
  assert.equal(E.run(l, { shared: [], branches: [['pip', 'ilse', 'bram']] }).won, true);
  const wrong = E.run(l, { shared: [], branches: [['ilse', 'pip', 'bram']] });
  assert.equal(E.text(wrong.headlines[0]), 'THE DUCK STOVE A BOAT');
});

test('ferry: Juno must move the duke to the end before Bram rhymes', () => {
  const l = byId.ferry;
  assert.equal(E.run(l, { shared: [], branches: [['juno', 'ilse', 'bram']] }).won, true);
  assert.equal(E.text(E.run(l, { shared: [], branches: [['bram', 'juno', 'ilse']] }).headlines[0]), 'THE BOAT RODE A DUCK');
});

test('tea garden: Bram before Juno, Nell after Juno', () => {
  const l = byId['tea-garden'];
  assert.equal(E.run(l, { shared: [], branches: [['bram', 'juno', 'wren', 'nell']] }).won, true);
  assert.equal(E.text(E.run(l, { shared: [], branches: [['juno', 'bram', 'wren', 'nell']] }).headlines[0]), 'THE CAKE STOLE A VERY SMALL HAT AGAIN');
});

test('finale: Ilse belongs before the fork, Bram does not', () => {
  const l = byId['two-headlines'];
  const win = E.run(l, { shared: ['ilse'], branches: [['bram', 'nell'], ['bea', 'hal']] });
  assert.equal(win.won, true);
  const shared = E.run(l, { shared: ['bram'], branches: [['ilse', 'nell'], ['bea', 'hal']] });
  assert.deepEqual(shared.solved, [true, false]);
  assert.equal(E.text(shared.headlines[1]), 'A DUKE TOWED THE BOAT');
  for (const plan of solve(l).solutions) assert.deepEqual(plan.shared, ['ilse']);
});
