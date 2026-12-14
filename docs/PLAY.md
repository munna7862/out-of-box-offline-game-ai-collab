# Play Whisper Lane

Download or clone the repository and keep its folders together. Open `index.html` directly from your disk in a modern browser. The game uses no account, install, server, audio, or network connection.

1. Pick a street. **The Bakery Door** starts with a two-villager puzzle.
2. Read the first whisper and each crier's wanted headline. Select a villager (mouse, touch, or Tab and Enter/Space), then select an empty bench to seat them. Select a seated villager to move them or swap with another villager; the **Return selected villager to square** button clears their seat. An empty bench passes the words on unchanged.
3. **Send whisper** prints all the comic frames and the actual headlines. **Step** starts with one frame, and the comic's previous/next controls let you inspect its changes at your own pace. A wrong headline is still a comic; edit the seating and try again.
4. **Undo seating** restores the previous seating. **Clear benches** starts a blank plan. On the fifth street, the shared bench changes what both lanes hear; each branch then gets its own headline.

Cleared badges last for the current page session only. All five streets can be tried in any order. No data is saved or sent.

For development, use Node.js 22 or 24 and run `node --test`. See the [engine contract](ENGINE.md) for the deterministic rules and level format.
