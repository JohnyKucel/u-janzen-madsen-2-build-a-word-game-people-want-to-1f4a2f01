// Screenshot presets: deterministic states for the three dossier shots,
// driven through the real game rules (no faked DOM). ?shot=start shows the
// how-to panel, ?shot=play a round in progress, ?shot=end the final tally.
// A seed can be forced with ?seed=N; otherwise the first seed that yields
// a playable chain is used, so the renders are stable.
import { WORDS } from './words.js';
import { Game } from './game.js';

// Can `word` be spelled from the ring, one tile per letter, skipping the
// slots in `used`? Returns the slots, or null.
function slotsForWord(ring, word, used = new Set()) {
  const slots = [];
  const taken = new Set(used);
  for (const ch of word) {
    const found = ring.slotsFor(ch, taken);
    if (found.length === 0) return null;
    taken.add(found[0]);
    slots.push(found[0]);
  }
  return slots;
}

// First dictionary word (longest first) spellable from the ring, optionally
// starting with `first`. Prefers 4-6 letters so the shot reads well.
function findWord(ring, first = null) {
  const byLength = [...WORDS].filter((w) => w.length >= 4 && w.length <= 6);
  byLength.sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const word of byLength) {
    if (first && word[0] !== first) continue;
    const slots = slotsForWord(ring, word);
    if (slots) return { word, slots };
  }
  return null;
}

// Simulate a fresh game at `seed` and see whether a two-word chain is
// playable. Returns the game after the first word, or null.
function tryChain(seed) {
  const game = new Game(seed);
  game.startRound();
  game.stopTimer();
  const first = findWord(game.ring);
  if (!first) return null;
  for (const slot of first.slots) game.tap(slot);
  const played = game.submit();
  if (!played.ok) return null;
  const second = findWord(game.ring, game.requiredLetter);
  if (!second) return null;
  return { game, second };
}

export function applyShot(game, ui, shot) {
  if (shot === 'start') return; // the how-to panel is already showing
  if (shot !== 'play' && shot !== 'end') return;

  // Find a seed with a playable chain (deterministic search from seed 1).
  let found = null;
  for (let seed = 1; seed <= 200 && !found; seed++) found = tryChain(seed);
  if (!found) return;
  const { game: staged, second } = found;

  // Swap the live game into the staged state, then render through the UI.
  game.seed = staged.seed;
  game.rng = staged.rng;
  game.ring = staged.ring;
  game.screen = 'playing';
  game.score = staged.score;
  game.chain = staged.chain;
  game.bestChain = staged.bestChain;
  game.wordsPlayed = staged.wordsPlayed;
  game.requiredLetter = staged.requiredLetter;
  game.secondsLeft = 71;
  game.stopTimer();
  game.emit();
  ui.hideOverlay(); // the boot how-to panel must not cover the live round

  if (shot === 'play') {
    // Spell the first three letters of the chained word, mid-attempt.
    for (const slot of second.slots.slice(0, 3)) game.tap(slot);
    ui.flash(`“${staged.wordsPlayed[0].word.toUpperCase()}” +${staged.wordsPlayed[0].points} points. Chain ×1!`, 'good');
    return;
  }

  // end: finish the chain, then run the clock out.
  for (const slot of second.slots) game.tap(slot);
  game.submit();
  const third = findWord(game.ring, game.requiredLetter);
  if (third) {
    for (const slot of third.slots) game.tap(slot);
    game.submit();
  }
  game.secondsLeft = 0;
  game.endRound();
}
