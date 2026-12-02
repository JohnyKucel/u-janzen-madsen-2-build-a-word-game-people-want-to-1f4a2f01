// The letter ring: 12 tiles on a circle. The ring is the board, and the
// twist is that it rewrites itself — after every accepted word it rotates
// by the word's length and the spent tiles are replaced with fresh letters.
import { drawLetter, drawRing } from './rng.js';

export const RING_SIZE = 12;

// Positions around the circle, as fractions of the stage (0..1), starting
// at the top and going clockwise.
export function tilePosition(slot, size = RING_SIZE) {
  const angle = (slot / size) * Math.PI * 2 - Math.PI / 2;
  const radius = 0.5;
  return {
    x: 0.5 + radius * Math.cos(angle),
    y: 0.5 + radius * Math.sin(angle),
  };
}

export class Ring {
  constructor(rng) {
    this.rng = rng;
    this.letters = drawRing(rng, RING_SIZE);
    this.offset = 0; // rotation, in slots
    this.fresh = new Set(); // slots whose letter just arrived (pop animation)
  }

  // The letter currently showing at a display slot, after rotation.
  letterAt(slot) {
    const idx = (((slot - this.offset) % RING_SIZE) + RING_SIZE) % RING_SIZE;
    return this.letters[idx];
  }

  // Rotate the ring by `steps` slots and replace the letters that were
  // spent (given as display slots) with fresh draws. `keepLetter`, when
  // given, is guaranteed to appear on the new ring: the chain rule makes
  // the next word start with it, so a ring without it would be unplayable.
  advance(spentSlots, steps, keepLetter = null) {
    const spentIdx = new Set(
      spentSlots.map((s) => (((s - this.offset) % RING_SIZE) + RING_SIZE) % RING_SIZE),
    );
    this.offset = (this.offset + steps) % RING_SIZE;
    this.fresh = new Set();
    for (const idx of spentIdx) {
      this.letters[idx] = drawLetter(this.rng);
      // The fresh letter lands at the display slot that now shows this index.
      this.fresh.add((idx + this.offset) % RING_SIZE);
    }
    if (keepLetter !== null && !this.letters.includes(keepLetter)) {
      const firstSpent = [...spentIdx][0];
      this.letters[firstSpent] = keepLetter;
    }
  }

  // Every display slot whose letter equals `letter` and is not in `used`.
  slotsFor(letter, used) {
    const out = [];
    for (let slot = 0; slot < RING_SIZE; slot++) {
      if (!used.has(slot) && this.letterAt(slot) === letter) out.push(slot);
    }
    return out;
  }
}
