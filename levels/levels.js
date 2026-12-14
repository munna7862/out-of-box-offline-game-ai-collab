/*
 * Whisper Lane: the five streets.
 * Classic script: sets globalThis.WhisperLevels in the browser, module.exports in Node.
 * Schema: docs/ENGINE.md. Every street is proven solvable by test/levels.test.js.
 */
(function (root) {
  'use strict';

  var WhisperLevels = [
    {
      id: 'duck-truck',
      title: 'The Bakery Door',
      intro: 'A duke walked past the bakery. By lunchtime the whole street will have heard something else entirely.',
      start: 'A DUKE',
      cards: ['ilse', 'bram'],
      shared: 0,
      branches: [{ crier: 'The town crier', target: 'A TRUCK', benches: 2 }]
    },
    {
      id: 'market',
      title: 'Market Square',
      intro: 'The duke took a goat from the market. Pip insists it went the other way.',
      start: 'THE DUKE STOLE A GOAT',
      cards: ['ilse', 'bram', 'pip', 'tomas'],
      shared: 0,
      branches: [{ crier: 'The market crier', target: 'THE DUCK RETURNED A BOAT', benches: 3 }]
    },
    {
      id: 'ferry',
      title: 'The Ferry Steps',
      intro: 'Down by the river, every story gets turned around. Bram can only rhyme what comes last.',
      start: 'THE DUKE RODE A GOAT',
      cards: ['bram', 'juno', 'ilse', 'hal', 'nell'],
      shared: 0,
      branches: [{ crier: 'The harbour crier', target: 'THE GOAT RODE A TRUCK', benches: 3 }]
    },
    {
      id: 'tea-garden',
      title: 'The Tea Garden',
      intro: 'Nobody in the tea garden has ever told a story the same size twice, or in the same order.',
      start: 'THE CAT STOLE A SMALL CAKE',
      cards: ['bram', 'juno', 'wren', 'nell', 'hal', 'pip', 'tomas'],
      shared: 0,
      branches: [{ crier: 'The garden crier', target: 'THE LAKE STOLE A VERY SMALL CAT AGAIN', benches: 4 }]
    },
    {
      id: 'two-headlines',
      title: 'One Whisper, Two Headlines',
      intro: 'The lane forks at the well. Both criers must shout exactly their own headline, and everyone you seat before the fork is heard by both.',
      start: 'THE DUKE RODE A GOAT',
      cards: ['ilse', 'bram', 'hal', 'nell', 'bea', 'juno'],
      shared: 1,
      branches: [
        { crier: 'The north crier', target: 'THE DUCK RODE A BOAT AGAIN', benches: 2 },
        { crier: 'The south crier', target: 'A DUCK TOWED THE GOAT', benches: 2 }
      ]
    }
  ];

  if (typeof module === 'object' && module.exports) module.exports = WhisperLevels;
  else root.WhisperLevels = WhisperLevels;
})(typeof globalThis !== 'undefined' ? globalThis : this);
