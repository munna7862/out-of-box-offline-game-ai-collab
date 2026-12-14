/*
 * Whisper Lane: rumor engine.
 * Pure and deterministic: no DOM, no randomness, no clock.
 * Load order in the browser: src/quirks.js, then src/engine.js.
 * In Node: require('./engine') (it requires ./quirks itself).
 */
(function (root) {
  'use strict';

  var Quirks = (typeof module === 'object' && module.exports)
    ? require('./quirks')
    : root.WhisperQuirks;

  function tokens(text) {
    return String(text).trim().toUpperCase().split(/\s+/).filter(Boolean);
  }

  function text(toks) {
    return toks.join(' ');
  }

  function sameTokens(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function emptyPlan(level) {
    var fill = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(null); return a; };
    return {
      shared: fill(level.shared || 0),
      branches: level.branches.map(function (b) { return fill(b.benches); })
    };
  }

  function err(code, message) { return { code: code, message: message }; }

  function benches(n) { return n + (n === 1 ? ' bench' : ' benches'); }

  // A lane is valid when it is a real array of exactly `n` seats, each seat
  // either an explicit null (empty bench) or a villager id string.
  // Holes, undefined and other values are rejected so run() never sees them.
  function checkLane(lane, n, label, errors) {
    if (!Array.isArray(lane)) {
      errors.push(err('bad-shape', label + ' must be a list of ' + benches(n) + '.'));
      return false;
    }
    if (lane.length !== n) {
      errors.push(err('bench-count', label + ' has ' + benches(n) + '.'));
      return false;
    }
    for (var i = 0; i < n; i++) {
      var seat = lane[i];
      if (!(i in lane) || (seat !== null && typeof seat !== 'string')) {
        errors.push(err('bad-seat', label + ', bench ' + (i + 1) + ' must be empty (null) or a villager.'));
        return false;
      }
    }
    return true;
  }

  function validatePlan(level, plan) {
    var errors = [];
    if (!plan || typeof plan !== 'object' || !Array.isArray(plan.shared) || !Array.isArray(plan.branches)) {
      return { ok: false, errors: [err('bad-shape', 'A plan needs a shared list and a list of branches.')] };
    }
    var lanes = [];
    if (checkLane(plan.shared, level.shared || 0, 'The shared lane', errors)) lanes.push(plan.shared);
    if (plan.branches.length !== level.branches.length) {
      errors.push(err('branch-count', 'This street has ' + level.branches.length + ' lane(s).'));
    } else {
      level.branches.forEach(function (b, i) {
        if (checkLane(plan.branches[i], b.benches, 'Lane ' + (i + 1), errors)) lanes.push(plan.branches[i]);
      });
    }
    var seen = Object.create(null);
    lanes.forEach(function (lane) {
      lane.forEach(function (id) {
        if (id === null) return;
        if (!Quirks.byId[id]) { errors.push(err('unknown-card', 'Nobody called "' + id + '" lives here.')); return; }
        if (level.cards.indexOf(id) === -1) { errors.push(err('card-not-in-level', Quirks.byId[id].villager + ' is not on this street.')); return; }
        if (seen[id]) { errors.push(err('card-used-twice', Quirks.byId[id].villager + ' can only sit on one bench.')); }
        seen[id] = true;
      });
    });
    return { ok: errors.length === 0, errors: errors };
  }

  function walk(start, lane, ids, steps) {
    var cur = start;
    ids.forEach(function (id, bench) {
      if (id === null) {
        steps.push({ lane: lane, bench: bench, quirkId: null, villager: null, before: cur, after: cur, changed: [], note: 'An empty bench' });
        return;
      }
      var q = Quirks.byId[id];
      var r = q.apply(cur.slice());
      steps.push({ lane: lane, bench: bench, quirkId: id, villager: q.villager, before: cur, after: r.tokens, changed: r.changed, note: r.note });
      cur = r.tokens;
    });
    return cur;
  }

  function run(level, plan) {
    var v = validatePlan(level, plan);
    if (!v.ok) return { ok: false, errors: v.errors, steps: [], headlines: [], solved: [], won: false };
    var steps = [];
    var afterShared = walk(tokens(level.start), 'shared', plan.shared, steps);
    var headlines = level.branches.map(function (b, i) { return walk(afterShared, i, plan.branches[i], steps); });
    var solved = headlines.map(function (h, i) { return sameTokens(h, tokens(level.branches[i].target)); });
    return {
      ok: true,
      errors: [],
      steps: steps,
      headlines: headlines,
      solved: solved,
      won: solved.every(Boolean)
    };
  }

  var WhisperEngine = Object.freeze({
    tokens: tokens,
    text: text,
    sameTokens: sameTokens,
    emptyPlan: emptyPlan,
    validatePlan: validatePlan,
    run: run,
    quirks: Quirks
  });

  if (typeof module === 'object' && module.exports) module.exports = WhisperEngine;
  else root.WhisperEngine = WhisperEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
