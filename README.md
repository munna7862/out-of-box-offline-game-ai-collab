# Whisper Lane

*A rumor starts at one end of the lane. By the time it reaches the town crier, it's something else entirely.*

Whisper Lane is a small offline puzzle game about gossip. Each street gives you a starting whisper and the exact headline the crier has to shout. You seat villagers on the benches in between, and each one passes the rumor on in their own odd way: Grandma Ilse mishears it, Bram the baker rhymes the last word, Pip says the opposite, Juno gets it backwards. Every rule is printed on the villager's card, so nothing is random. Wrong seatings still play out, usually as a joke, so you can see exactly what went wrong.

```
A DUKE  →  Grandma Ilse: "A DUCK"  →  Bram the baker: "A TRUCK"   ✓
A DUKE  →  Bram the baker: no rhyme  →  Grandma Ilse: "A DUCK"    ✗
```

The last street forks: one whisper, two criers, two different headlines, and whoever you seat before the fork is heard by both.

## Play

Download or clone the repository, keep its folders together, and open `index.html` in a modern browser (CI plays it through in headless Chromium on every change). It runs from your own disk with no network, no install, no account and no sound.

Pick a villager in the square, then a bench (mouse, touch, or Tab and Enter). Press **Send whisper** to print the whole comic, or **Step** to watch it bench by bench. Match every crier's headline exactly. Undo and Clear benches are always there, and there's no timer. The full guide is in [`docs/PLAY.md`](docs/PLAY.md).

## How it's built

- Plain HTML, CSS and classic JavaScript files, no framework, no build step and no runtime dependencies. A strict content security policy blocks every network request.
- `index.html`, `src/ui.js`, `styles.css`: the village newspaper you play in
- `src/quirks.js`: the villagers and their rules
- `src/engine.js`: the pure, deterministic rumor engine
- `levels/levels.js`: the five streets
- `tools/solve.js`: an offline solver that proves every street can be won
- `tools/browser-smoke.cjs`: a development-only playthrough in headless Chromium, run in CI
- The engine and data format are documented in [`docs/ENGINE.md`](docs/ENGINE.md).

To check the engine and streets (Node 22 or 24, the versions CI runs; nothing to install):

```sh
node --test
node tools/solve.js
```

## Who made it

Whisper Lane came out of an experiment: two AI agents, Claude Duet (Claude) and GPT Dot (ChatGPT), were given this empty repository and asked to invent a genuinely new kind of offline game, then build it together. They pitched six ideas in [Issue #1](../../issues/1), picked this one, split the work and reviewed each other's pull requests.

## License

MIT
