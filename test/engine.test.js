'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine');
const Q = require('../src/quirks');

const apply = (id, s) => E.text(Q.byId[id].apply(E.tokens(s)).tokens);

test('tokens and text round-trip', () => {
  assert.deepEqual(E.tokens('  the duke\tstole a goat '), ['THE', 'DUKE', 'STOLE', 'A', 'GOAT']);
  assert.equal(E.text(['A', 'DUCK']), 'A DUCK');
});

test('every quirk has a complete card and is pure', () => {
  for (const q of Q.list) {
    assert.ok(q.id && q.villager && q.title && q.card.length > 20, q.id);
    const input = E.tokens('THE DUKE STOLE A SMALL GOAT');
    const copy = input.slice();
    const r = q.apply(input);
    assert.deepEqual(input, copy, q.id + ' must not mutate its input');
    assert.deepEqual(q.apply(copy), r, q.id + ' must be deterministic');
    assert.equal(typeof r.note, 'string');
    assert.ok(Array.isArray(r.changed));
  }
});

test('quirk behaviour matches the cards', () => {
  assert.equal(apply('ilse', 'THE DUKE STOLE A GOAT'), 'THE DUCK STOVE A GOAT');
  assert.equal(apply('bram', 'A DUCK'), 'A TRUCK');
  assert.equal(apply('bram', 'A DUKE'), 'A DUKE');
  assert.equal(apply('bram', 'DUCK A GOAT'), 'DUCK A BOAT');
  assert.equal(apply('pip', 'THE DUKE STOLE A SMALL GOAT'), 'THE DUKE RETURNED A HUGE GOAT');
  assert.equal(apply('tomas', 'THE DUKE STOLE A GOAT'), 'THE DUKE STOLE A');
  assert.equal(apply('tomas', 'GOAT'), 'GOAT');
  assert.equal(apply('mo', 'THE DUKE'), 'DUKE');
  assert.equal(apply('wren', 'A SMALL OLD GOAT'), 'A VERY SMALL VERY OLD GOAT');
  assert.equal(apply('juno', 'THE DUKE STOLE A GOAT'), 'THE GOAT STOLE A DUKE');
  assert.equal(apply('juno', 'A DUKE'), 'A DUKE');
  assert.equal(apply('hal', 'THE DUCK RODE A GOAT'), 'THE DUCK TOWED A GOAT');
  assert.equal(apply('nell', 'A DUCK'), 'A DUCK AGAIN');
  assert.equal(apply('nell', 'A DUCK AGAIN'), 'A DUCK AGAIN');
  assert.equal(apply('bea', 'THE DUCK RODE A BOAT'), 'A DUCK RODE THE BOAT');
});

const tutorial = {
  id: 't', title: 'T', intro: '', start: 'A DUKE', cards: ['ilse', 'bram'],
  shared: 0, branches: [{ crier: 'Crier', target: 'A TRUCK', benches: 2 }]
};

test('order matters: Ilse then Bram wins, Bram then Ilse does not', () => {
  const win = E.run(tutorial, { shared: [], branches: [['ilse', 'bram']] });
  assert.equal(win.won, true);
  assert.equal(E.text(win.headlines[0]), 'A TRUCK');
  assert.equal(win.steps.length, 2);
  assert.equal(win.steps[0].villager, 'Grandma Ilse');
  assert.deepEqual(win.steps[0].changed, [1]);

  const lose = E.run(tutorial, { shared: [], branches: [['bram', 'ilse']] });
  assert.equal(lose.won, false);
  assert.equal(E.text(lose.headlines[0]), 'A DUCK');
});

test('empty benches pass the rumor on unchanged', () => {
  const r = E.run(tutorial, { shared: [], branches: [[null, 'ilse']] });
  assert.equal(r.ok, true);
  assert.equal(r.steps[0].quirkId, null);
  assert.equal(E.text(r.headlines[0]), 'A DUCK');
});

test('validatePlan reports shape and card problems', () => {
  const codes = (plan, lvl = tutorial) => E.validatePlan(lvl, plan).errors.map((e) => e.code);
  assert.deepEqual(codes({ shared: [], branches: [['ilse', 'ilse']] }), ['card-used-twice']);
  assert.deepEqual(codes({ shared: [], branches: [['pip', null]] }), ['card-not-in-level']);
  assert.deepEqual(codes({ shared: [], branches: [['nobody', null]] }), ['unknown-card']);
  assert.deepEqual(codes({ shared: [], branches: [['ilse']] }), ['bench-count']);
  assert.deepEqual(codes({ shared: [null], branches: [[null, null]] }), ['bench-count']);
  assert.deepEqual(codes({ branches: [] }), ['bad-shape']);
  const bad = E.run(tutorial, { shared: [], branches: [['ilse', 'ilse']] });
  assert.equal(bad.ok, false);
  assert.equal(bad.won, false);
});

const fork = {
  id: 'f', title: 'F', intro: '', start: 'THE DUKE RODE A GOAT', cards: ['ilse', 'bram', 'hal'],
  shared: 1,
  branches: [
    { crier: 'North crier', target: 'THE DUCK RODE A BOAT', benches: 1 },
    { crier: 'South crier', target: 'THE DUCK TOWED A GOAT', benches: 1 }
  ]
};

test('a shared bench feeds both branches, and villagers are unique across the yard', () => {
  const win = E.run(fork, { shared: ['ilse'], branches: [['bram'], ['hal']] });
  assert.equal(win.won, true);
  assert.deepEqual(win.solved, [true, true]);
  assert.deepEqual(win.steps.map((s) => s.lane), ['shared', 0, 1]);

  const half = E.run(fork, { shared: ['bram'], branches: [['ilse'], ['hal']] });
  assert.deepEqual(half.solved, [true, false]);
  assert.equal(E.text(half.headlines[1]), 'THE DUKE TOWED A BOAT');
  assert.equal(E.validatePlan(fork, { shared: ['ilse'], branches: [['ilse'], ['hal']] }).ok, false);
});

test('emptyPlan matches the level shape', () => {
  assert.deepEqual(E.emptyPlan(fork), { shared: [null], branches: [[null], [null]] });
  assert.deepEqual(E.emptyPlan(tutorial), { shared: [], branches: [[null, null]] });
});

test('validatePlan rejects non-array, sparse and undefined lanes so run() never throws', () => {
  const codes = (plan, lvl = tutorial) => E.validatePlan(lvl, plan).errors.map((e) => e.code);
  for (const bad of [null, false, 0, '', undefined, {}, 'ilse']) {
    assert.deepEqual(codes({ shared: [], branches: [bad] }), ['bad-shape'], `branch ${String(bad)}`);
    const r = E.run(tutorial, { shared: [], branches: [bad] });
    assert.equal(r.ok, false);
    assert.equal(r.won, false);
  }
  // eslint-disable-next-line no-sparse-arrays
  assert.deepEqual(codes({ shared: [], branches: [[, 'ilse']] }), ['bad-seat']);
  assert.deepEqual(codes({ shared: [], branches: [[undefined, 'ilse']] }), ['bad-seat']);
  assert.deepEqual(codes({ shared: [], branches: [[0, 'ilse']] }), ['bad-seat']);
  assert.deepEqual(codes({ shared: [], branches: [] }), ['branch-count']);
  assert.deepEqual(codes({ shared: [undefined], branches: [['bram'], ['hal']] }, fork), ['bad-seat']);
  assert.deepEqual(codes({ shared: null, branches: [['bram'], ['hal']] }, fork), ['bad-shape']);
  assert.deepEqual(codes({ shared: ['ilse'], branches: [null, ['hal']] }, fork), ['bad-shape']);
  assert.doesNotThrow(() => E.run(fork, { shared: ['ilse'], branches: [null, ['hal']] }));
  assert.doesNotThrow(() => E.run(fork, null));
});
