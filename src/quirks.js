/*
 * Whisper Lane: villager quirks.
 * Each quirk is a pure function from a sentence (array of UPPERCASE word tokens)
 * to a new sentence. The `card` text is the complete rule, so a player can predict
 * every change from the card alone. Classic script: works from file:// and Node.
 */
(function (root) {
  'use strict';

  function table(map) {
    return Object.freeze(Object.assign(Object.create(null), map));
  }

  function tableText(map) {
    return Object.keys(map)
      .map(function (k) { return k + ' → ' + map[k]; })
      .join(', ');
  }

  // Replace every word found in `map`; report which positions changed.
  function replaceAll(tokens, map) {
    var changed = [];
    var out = tokens.map(function (w, i) {
      if (map[w] !== undefined) { changed.push(i); return map[w]; }
      return w;
    });
    return { tokens: out, changed: changed };
  }

  var MISHEAR = table({ DUKE: 'DUCK', STOLE: 'STOVE', KING: 'RING', BREAD: 'BED', PEARS: 'BEARS', MAYOR: 'MARE' });
  var RHYME = table({ DUCK: 'TRUCK', GOAT: 'BOAT', COAT: 'BOAT', CAT: 'HAT', CAKE: 'LAKE', BED: 'SHED', RING: 'SWING', BEARS: 'STAIRS', SPOON: 'MOON', MARE: 'CHAIR' });
  var OPPOSITE = table({ STOLE: 'RETURNED', RETURNED: 'STOLE', SMALL: 'HUGE', HUGE: 'SMALL', LOVES: 'HATES', HATES: 'LOVES', LOST: 'FOUND', FOUND: 'LOST', NEVER: 'ALWAYS', ALWAYS: 'NEVER', UP: 'DOWN', DOWN: 'UP' });
  var ADJECTIVES = ['SMALL', 'HUGE', 'OLD', 'LOUD', 'SHY', 'HUNGRY', 'TALL', 'SLEEPY'];
  var SEA_VERBS = table({ RODE: 'TOWED', STOLE: 'ROWED', WALKED: 'SWAM', ATE: 'FISHED', FOUND: 'NETTED' });
  var ARTICLES = table({ THE: 'A', A: 'THE' });

  var list = [
    {
      id: 'ilse',
      villager: 'Grandma Ilse',
      title: 'hears things a little wrong',
      card: 'Changes every one of these words wherever it appears: ' + tableText(MISHEAR) + '.',
      apply: function (t) {
        var r = replaceAll(t, MISHEAR);
        return { tokens: r.tokens, changed: r.changed, note: r.changed.length ? 'Ilse misheard ' + r.changed.map(function (i) { return t[i]; }).join(' and ') : 'Ilse heard it right, for once' };
      }
    },
    {
      id: 'bram',
      villager: 'Bram the baker',
      title: 'rhymes the last word',
      card: 'Looks up only the LAST word in his rhyme book and swaps it: ' + tableText(RHYME) + '. Any other last word stays.',
      apply: function (t) {
        var i = t.length - 1;
        if (i < 0 || RHYME[t[i]] === undefined) return { tokens: t.slice(), changed: [], note: 'Bram found no rhyme' };
        var out = t.slice(); out[i] = RHYME[t[i]];
        return { tokens: out, changed: [i], note: 'Bram rhymed ' + t[i] + ' into ' + out[i] };
      }
    },
    {
      id: 'pip',
      villager: 'Pip',
      title: 'lives on opposite day',
      card: 'Flips every one of these words wherever it appears: ' + tableText(OPPOSITE) + '.',
      apply: function (t) {
        var r = replaceAll(t, OPPOSITE);
        return { tokens: r.tokens, changed: r.changed, note: r.changed.length ? 'Pip said the opposite' : 'Pip had nothing to flip' };
      }
    },
    {
      id: 'tomas',
      villager: 'Old Tomas',
      title: 'nods off at the end',
      card: 'Falls asleep before the end: the LAST word is dropped. A one-word rumor stays as it is.',
      apply: function (t) {
        if (t.length <= 1) return { tokens: t.slice(), changed: [], note: 'Tomas stayed awake' };
        return { tokens: t.slice(0, -1), changed: [t.length - 1], note: 'Tomas dozed off before ' + t[t.length - 1] };
      }
    },
    {
      id: 'mo',
      villager: 'Mo',
      title: 'mumbles the start',
      card: 'Mumbles so the FIRST word is lost. A one-word rumor stays as it is.',
      apply: function (t) {
        if (t.length <= 1) return { tokens: t.slice(), changed: [], note: 'Mo said it clearly' };
        return { tokens: t.slice(1), changed: [0], note: 'Mo swallowed ' + t[0] };
      }
    },
    {
      id: 'wren',
      villager: 'Wren',
      title: 'loves a drama',
      card: 'Puts VERY in front of every one of these words: ' + ADJECTIVES.join(', ') + '.',
      apply: function (t) {
        var out = []; var changed = [];
        t.forEach(function (w) {
          if (ADJECTIVES.indexOf(w) !== -1) { changed.push(out.length); out.push('VERY'); }
          out.push(w);
        });
        return { tokens: out, changed: changed, note: changed.length ? 'Wren made it VERY dramatic' : 'Wren found nothing to exaggerate' };
      }
    },
    {
      id: 'juno',
      villager: 'Juno',
      title: 'gets it backwards',
      card: 'Swaps the SECOND word and the LAST word. With fewer than three words, nothing changes.',
      apply: function (t) {
        if (t.length < 3) return { tokens: t.slice(), changed: [], note: 'Juno could not mix it up' };
        var out = t.slice(); var j = t.length - 1;
        out[1] = t[j]; out[j] = t[1];
        return { tokens: out, changed: t[1] === t[j] ? [] : [1, j], note: 'Juno swapped ' + t[1] + ' and ' + t[j] };
      }
    },
    {
      id: 'hal',
      villager: 'Hal the ferryman',
      title: 'turns everything nautical',
      card: 'Swaps every one of these words for sea talk: ' + tableText(SEA_VERBS) + '.',
      apply: function (t) {
        var r = replaceAll(t, SEA_VERBS);
        return { tokens: r.tokens, changed: r.changed, note: r.changed.length ? 'Hal made it a sea story' : 'Hal found nothing salty' };
      }
    },
    {
      id: 'nell',
      villager: 'Nosy Nell',
      title: 'has heard it before',
      card: 'Adds AGAIN at the very end, unless it already ends with AGAIN.',
      apply: function (t) {
        if (t[t.length - 1] === 'AGAIN') return { tokens: t.slice(), changed: [], note: 'Nell nodded knowingly' };
        return { tokens: t.concat(['AGAIN']), changed: [t.length], note: 'Nell added AGAIN' };
      }
    },
    {
      id: 'bea',
      villager: 'Bea the beekeeper',
      title: 'is never sure which one',
      card: 'Swaps ' + tableText(ARTICLES) + ' everywhere.',
      apply: function (t) {
        var r = replaceAll(t, ARTICLES);
        return { tokens: r.tokens, changed: r.changed, note: r.changed.length ? 'Bea mixed up her THE and A' : 'Bea had nothing to mix up' };
      }
    }
  ];

  var byId = Object.create(null);
  list.forEach(function (q) { Object.freeze(q); byId[q.id] = q; });

  var WhisperQuirks = Object.freeze({ list: Object.freeze(list), byId: Object.freeze(byId) });

  if (typeof module === 'object' && module.exports) module.exports = WhisperQuirks;
  else root.WhisperQuirks = WhisperQuirks;
})(typeof globalThis !== 'undefined' ? globalThis : this);
