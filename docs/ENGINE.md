# Whisper Lane engine

The engine turns a seating plan into a rumor's journey. It is pure and deterministic: no DOM, no randomness, no clock, no network.

## Files and loading

| File | Global in the browser | Node |
| --- | --- | --- |
| `src/quirks.js` | `WhisperQuirks` | `require('./src/quirks')` |
| `src/engine.js` | `WhisperEngine` | `require('./src/engine')` |
| `levels/levels.js` | `WhisperLevels` | `require('./levels/levels')` |

They are classic scripts, not ES modules, so `index.html` works straight from `file://`. Load them in this order:

```html
<script src="src/quirks.js"></script>
<script src="src/engine.js"></script>
<script src="levels/levels.js"></script>
```

Run the engine tests with `node --test` from the repository root. No install step.

## Sentences

A sentence is an array of UPPERCASE word tokens.

- `WhisperEngine.tokens("the duke")` gives `["THE", "DUKE"]`
- `WhisperEngine.text(["A", "DUCK"])` gives `"A DUCK"`
- Goals are compared token by token, exactly. There is no fuzzy or semantic matching.

## Quirks

`WhisperQuirks.list` is an array, and `WhisperQuirks.byId[id]` looks one up. Each quirk is:

```js
{
  id: 'bram',
  villager: 'Bram the baker',
  title: 'rhymes the last word',
  card: 'Looks up only the LAST word in his rhyme book and swaps it: ...',
  apply(tokens) { return { tokens, changed, note }; }
}
```

- `card` is the complete rule, including its lookup table, so the card alone explains every change.
- `changed` lists positions in the new sentence that are new or different (for highlighting). A dropped word is reported at the position it used to have.
- `note` is one short line for the comic strip.

| id | Villager | Rule |
| --- | --- | --- |
| `ilse` | Grandma Ilse | Mishears words from a fixed table (DUKE → DUCK, STOLE → STOVE, ...) everywhere |
| `bram` | Bram the baker | Rhymes only the last word from his rhyme book |
| `pip` | Pip | Flips opposites (STOLE ↔ RETURNED, SMALL ↔ HUGE, ...) everywhere |
| `tomas` | Old Tomas | Drops the last word |
| `mo` | Mo | Drops the first word |
| `wren` | Wren | Puts VERY before each listed adjective |
| `juno` | Juno | Swaps the second and last words |
| `hal` | Hal the ferryman | Swaps listed verbs for sea talk (RODE → TOWED, ...) |
| `nell` | Nosy Nell | Adds AGAIN at the end |
| `bea` | Bea the beekeeper | Swaps THE and A |

## Levels

```js
{
  id: 'duck-truck',
  title: 'The Bakery Door',
  intro: 'One line of flavour text.',
  start: 'A DUKE',
  cards: ['ilse', 'bram'],          // villagers available on this street, each usable once
  shared: 0,                        // benches before the fork (0 for a straight lane)
  branches: [                       // one entry for a straight lane, two for a fork
    { crier: 'The town crier', target: 'A TRUCK', benches: 2 }
  ]
}
```

## Plans

A plan says who sits on each bench. `null` is an empty bench, which passes the rumor on unchanged. Every lane must be a real array with exactly one entry per bench; holes, `undefined` and anything other than `null` or a villager id are rejected as `bad-seat`.

```js
{ shared: ['ilse'], branches: [['bram'], ['hal']] }
```

`WhisperEngine.emptyPlan(level)` returns a plan of the right shape filled with `null`.

## API

- `validatePlan(level, plan)` returns `{ ok, errors: [{ code, message }] }`. Codes: `bad-shape`, `bad-seat`, `bench-count`, `branch-count`, `unknown-card`, `card-not-in-level`, `card-used-twice`. Messages are player-facing.
- `run(level, plan)` returns:

```js
{
  ok, errors,
  steps: [{ lane: 'shared' | branchIndex, bench, quirkId, villager, before, after, changed, note }],
  headlines: [tokens per branch],
  solved: [bool per branch],
  won
}
```

Steps come in play order: the shared lane first, then branch 0, then branch 1. Each branch starts from the sentence that left the shared lane. When the plan is invalid, `ok` is false and `steps` is empty.

## The five streets and the solver

`levels/levels.js` holds five streets: a two-villager tutorial, three straight lanes, and the two-headline finale. `node tools/solve.js` tries every seating of every street (each villager at most once, empty benches allowed) and prints how many distinct winning seatings each has. `node tools/solve.js <id>` lists them, and an unknown id exits with code 2 and lists the known ids. Seatings that differ only in where the empty benches sit count as one.

`test/levels.test.js` checks that every street is well formed, solvable, not won by an empty plan, and that each street's lesson holds (for example, in the finale Bram before the fork breaks the south headline).
