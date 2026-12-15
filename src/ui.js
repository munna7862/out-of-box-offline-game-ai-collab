/* Whisper Lane's offline, classic-script interface. */
(function () {
  'use strict';
  const E = globalThis.WhisperEngine;
  const Q = globalThis.WhisperQuirks;
  const levels = globalThis.WhisperLevels;
  const $ = (id) => document.getElementById(id);
  if (!E || !Q || !Array.isArray(levels) || !levels.length) {
    $('intro').textContent = 'The village files are missing. Keep index.html, styles.css, src, and levels together, then reopen index.html.';
    for (const id of ['run', 'step', 'undo', 'reset', 'return']) $(id).disabled = true;
    return;
  }

  let levelIndex = 0;
  let plan = E.emptyPlan(levels[0]);
  let selected = null;
  let history = [];
  let result = null;
  let visibleFrames = 0;
  const cleared = new Set();

  function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function button(cls, key, onClick) {
    const el = element('button', cls);
    el.type = 'button';
    el.dataset.focusKey = key;
    el.addEventListener('click', onClick);
    return el;
  }
  function announce(message) {
    $('status').textContent = message;
  }
  function current() {
    return levels[levelIndex];
  }
  function clonePlan(p) {
    return { shared: p.shared.slice(), branches: p.branches.map((lane) => lane.slice()) };
  }
  function laneName(lane) {
    if (lane === 'shared') return 'Shared lane';
    return current().branches.length === 1 ? 'Main lane' : current().branches[lane].crier;
  }
  function seatName(lane, bench) {
    return laneName(lane) + ', bench ' + (bench + 1);
  }
  function seats(p, lane) {
    return lane === 'shared' ? p.shared : p.branches[lane];
  }
  function where(p, id) {
    let i = p.shared.indexOf(id);
    if (i >= 0) return { lane: 'shared', bench: i };
    for (let lane = 0; lane < p.branches.length; lane++) {
      i = p.branches[lane].indexOf(id);
      if (i >= 0) return { lane, bench: i };
    }
    return null;
  }
  function remember() {
    history.push(clonePlan(plan));
    if (history.length > 100) history.shift();
  }
  function clearComic() {
    result = null;
    visibleFrames = 0;
  }
  function select(id) {
    selected = id === selected ? null : id;
    renderYard();
    announce(selected ? Q.byId[selected].villager + ' selected. Choose a bench.' : 'Villager deselected.');
  }
  function chooseBench(lane, bench) {
    const occupied = seats(plan, lane)[bench];
    if (!selected) {
      if (occupied) select(occupied);
      else announce('Choose a villager in the village square, then choose this bench.');
      return;
    }
    if (selected === occupied) {
      select(occupied);
      return;
    }
    const origin = where(plan, selected);
    remember();
    if (origin) seats(plan, origin.lane)[origin.bench] = occupied;
    seats(plan, lane)[bench] = selected;
    const name = Q.byId[selected].villager;
    selected = null;
    clearComic();
    render();
    announce(name + ' seated at ' + seatName(lane, bench) +
      (occupied ? (origin ? '. Villagers swapped.' : '. Previous villager returned to the square.') : '.'));
  }
  function restoreFocus(key) {
    if (!key) return;
    const item = Array.from(document.querySelectorAll('[data-focus-key]')).find((el) => el.dataset.focusKey === key);
    if (item && !item.disabled && document.activeElement !== item) item.focus({ preventScroll: true });
  }
  function renderStreets() {
    const key = document.activeElement?.dataset.focusKey;
    const entries = levels.map((level, i) => {
      const li = element('li');
      const b = button('street', 'street-' + i, () => { if (i !== levelIndex) loadStreet(i, true); });
      const done = cleared.has(level.id);
      b.textContent = String(i + 1).padStart(2, '0') + ' · ' + level.title + (done ? ' ✓' : '');
      b.setAttribute('aria-label', 'Street ' + (i + 1) + ': ' + level.title + (done ? ', cleared' : ''));
      if (i === levelIndex) b.setAttribute('aria-current', 'step');
      li.append(b);
      return li;
    });
    $('streets').replaceChildren(...entries);
    restoreFocus(key);
  }
  function renderYard() {
    const key = document.activeElement?.dataset.focusKey;
    const level = current();
    const lanes = [];
    if (plan.shared.length) lanes.push('shared');
    level.branches.forEach((_, i) => lanes.push(i));
    $('lanes').replaceChildren(...lanes.map((lane) => {
      const group = element('section', 'lane' + (lane === 'shared' ? ' shared' : ''));
      const title = element('h3', null, lane === 'shared' ? 'Before the fork' : laneName(lane));
      title.id = 'lane-' + lane;
      group.setAttribute('aria-labelledby', title.id);
      const caption = element('p', 'target', lane === 'shared' ? 'Both criers hear this version.' : 'Wanted headline: ');
      if (lane !== 'shared') caption.append(element('strong', null, level.branches[lane].target));
      const row = element('div', 'benches');
      seats(plan, lane).forEach((id, bench) => {
        const b = button('bench', 'bench-' + lane + '-' + bench, () => chooseBench(lane, bench));
        const name = id ? Q.byId[id].villager : 'Empty';
        b.setAttribute('aria-label', seatName(lane, bench) + ': ' + name);
        b.setAttribute('aria-pressed', String(Boolean(id && id === selected)));
        b.append(element('span', null, 'Bench ' + (bench + 1)), element('span', null, name));
        row.append(b);
      });
      group.append(title, caption, row);
      return group;
    }));
    $('cards').replaceChildren(...level.cards.map((id) => {
      const q = Q.byId[id];
      const pos = where(plan, id);
      const b = button('card', 'card-' + id, () => select(id));
      const name = element('span', 'card-name');
      const seal = element('span', 'seal', q.villager[0]);
      seal.setAttribute('aria-hidden', 'true');
      name.append(seal, document.createTextNode(q.villager));
      const description = element('span', 'card-rule', q.card);
      description.id = 'rule-' + id;
      b.setAttribute('aria-label', q.villager);
      b.setAttribute('aria-describedby', description.id + ' seated-' + id);
      b.setAttribute('aria-pressed', String(selected === id));
      const location = element('span', 'card-seat', pos ? seatName(pos.lane, pos.bench) : 'In the square');
      location.id = 'seated-' + id;
      b.append(name, description, location);
      return b;
    }));
    $('bench-hint').textContent = selected
      ? Q.byId[selected].villager + ' selected. Choose a bench.'
      : 'Choose a villager from the square, then choose a bench.';
    $('return').disabled = !(selected && where(plan, selected));
    $('undo').disabled = history.length === 0;
    $('reset').disabled = !plan.shared.some(Boolean) && !plan.branches.some((lane) => lane.some(Boolean));
    restoreFocus(key);
  }
  function renderComic() {
    const final = result && result.ok && visibleFrames === result.steps.length;
    const frames = result && result.ok ? result.steps.slice(0, visibleFrames) : [];
    $('comic-intro').textContent = !result
      ? 'Send a whisper to see who said what. Wrong headlines make good comics too.'
      : !result.ok ? result.errors.map((e) => e.message).join(' ')
      : final ? (result.won ? 'Special edition! Every headline matches.' : 'A different edition! Read the trail, then try another seating.')
      : 'Frame ' + visibleFrames + ' of ' + result.steps.length + '.';
    $('frames').replaceChildren(...frames.map((f, i) => {
      const card = element('li', 'frame' + (i === frames.length - 1 ? ' active' : ''));
      card.append(element('span', 'kicker', String(i + 1).padStart(2, '0') + ' · ' + seatName(f.lane, f.bench)),
        element('h3', null, f.villager || 'An empty bench'),
        element('p', 'before', 'Heard: ' + E.text(f.before)));
      const bubble = element('p', 'bubble');
      bubble.append(document.createTextNode('Said: '));
      f.after.forEach((word, k) => {
        if (k) bubble.append(document.createTextNode(' '));
        bubble.append(f.changed.includes(k) ? element('mark', null, word) : document.createTextNode(word));
      });
      card.append(bubble, element('p', 'hint', f.note));
      return card;
    }));
    $('edition').hidden = !final;
    $('edition').replaceChildren(...(final ? result.headlines.map((words, i) => {
      const hit = result.solved[i];
      const sheet = element('article', 'headline ' + (hit ? 'hit' : 'miss'));
      sheet.append(element('span', 'kicker', hit ? 'Exact match' : 'Not quite the headline'),
        element('h3', null, current().branches[i].crier),
        element('p', 'print', E.text(words)),
        element('p', 'hint', 'Wanted: ' + current().branches[i].target));
      return sheet;
    }) : []));
    $('comic-nav').hidden = !(result && result.ok);
    $('previous').disabled = visibleFrames === 0;
    $('next-frame').disabled = !result || visibleFrames >= result.steps.length;
    $('next-street').hidden = !(final && result.won && levelIndex < levels.length - 1);
  }
  function render() {
    renderStreets();
    renderYard();
    renderComic();
  }
  function loadStreet(i, focusHeading) {
    levelIndex = i;
    plan = E.emptyPlan(current());
    selected = null;
    history = [];
    clearComic();
    $('chapter').textContent = 'Street ' + (i + 1) + ' of ' + levels.length;
    $('street-title').textContent = current().title;
    $('intro').textContent = current().intro;
    $('first-whisper').textContent = current().start;
    render();
    if (focusHeading) {
      $('street-title').tabIndex = -1;
      $('street-title').focus();
      announce('Street ' + (i + 1) + ' opened.');
    }
  }
  function reveal(n) {
    if (!result) return;
    visibleFrames = Math.min(result.steps.length, Math.max(0, n));
    if (result.won && visibleFrames === result.steps.length) {
      cleared.add(current().id);
      renderStreets();
    }
    renderComic();
    if (!result.ok) announce('Invalid seating. ' + result.errors.map((e) => e.message).join(' '));
    else if (visibleFrames === result.steps.length) {
      const headlines = result.headlines.map((tokens, i) =>
        current().branches[i].crier + ': ' + E.text(tokens) + (result.solved[i] ? ', match' : ', not a match'));
      announce((result.won ? 'Street cleared. ' : 'Headline mismatch. ') + headlines.join('. '));
    } else if (visibleFrames > 0) {
      const f = result.steps[visibleFrames - 1];
      announce('Frame ' + visibleFrames + ': ' + (f.villager || 'Empty bench') + ' said ' + E.text(f.after) + '.');
    } else announce('Before the first bench: ' + current().start + '.');
  }

  $('run').addEventListener('click', () => {
    result = E.run(current(), plan);
    reveal(result.steps.length);
    $('comic-title').tabIndex = -1;
    $('comic-title').focus();
  });
  $('step').addEventListener('click', () => {
    if (!result) result = E.run(current(), plan);
    reveal(visibleFrames + 1);
  });
  $('previous').addEventListener('click', () => reveal(visibleFrames - 1));
  $('next-frame').addEventListener('click', () => reveal(visibleFrames + 1));
  $('next-street').addEventListener('click', () => loadStreet(levelIndex + 1, true));
  $('undo').addEventListener('click', () => {
    if (!history.length) return;
    plan = history.pop();
    selected = null;
    clearComic();
    render();
    announce('Last seating change undone.');
  });
  $('reset').addEventListener('click', () => {
    remember();
    plan = E.emptyPlan(current());
    selected = null;
    clearComic();
    render();
    announce('Benches cleared.');
  });
  $('return').addEventListener('click', () => {
    const pos = selected && where(plan, selected);
    if (!pos) return;
    remember();
    seats(plan, pos.lane)[pos.bench] = null;
    const name = Q.byId[selected].villager;
    selected = null;
    clearComic();
    render();
    announce(name + ' returned to the square.');
  });
  loadStreet(0, false);
})();
