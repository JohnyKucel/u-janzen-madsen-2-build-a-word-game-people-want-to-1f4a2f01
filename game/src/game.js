// Word Ring rules and round state. Pure logic, no DOM: the UI renders
// whatever this holds, and tests drive it directly.
//
// The chain rule: the first word may start with any letter; every word
// after it must start with the last letter of the previous word. An
// accepted word scores by length plus a chain bonus, then the ring spins
// and rewrites itself (see ring.js). A round lasts ROUND_SECONDS.
import { WORDS, MIN_WORD } from './words.js';
import { Ring } from './ring.js';
import { mulberry32, drawRing } from './rng.js';

export const ROUND_SECONDS = 90;

const POINTS = { 3: 30, 4: 50, 5: 80, 6: 120, 7: 170, 8: 250 };
export const CHAIN_BONUS = 10;

export function pointsFor(length) {
  if (length >= 8) return POINTS[8];
  return POINTS[length] ?? 0;
}

export class Game {
  constructor(seed = (Math.random() * 0xffffffff) >>> 0) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.ring = new Ring(this.rng);
    this.screen = 'howto'; // howto | playing | over
    this.score = 0;
    this.chain = 0; // consecutive chained words
    this.bestChain = 0;
    this.wordsPlayed = []; // { word, points } newest last
    this.requiredLetter = null; // first letter the next word must start with
    this.attempt = []; // display slots picked for the word being spelled
    this.secondsLeft = ROUND_SECONDS;
    this.timerId = null;
    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this);
  }

  currentWord() {
    return this.attempt.map((slot) => this.ring.letterAt(slot)).join('');
  }

  startRound() {
    this.screen = 'playing';
    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.wordsPlayed = [];
    this.requiredLetter = null;
    this.attempt = [];
    this.secondsLeft = ROUND_SECONDS;
    this.stopTimer();
    this.timerId = setInterval(() => this.tick(), 1000);
    this.emit();
  }

  stopTimer() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  tick() {
    if (this.screen !== 'playing') return;
    this.secondsLeft -= 1;
    if (this.secondsLeft <= 0) {
      this.secondsLeft = 0;
      this.endRound();
      return;
    }
    this.emit();
  }

  endRound() {
    this.stopTimer();
    this.attempt = [];
    this.screen = 'over';
    this.emit();
  }

  // Tap a ring tile: pick it, or unpick it (and everything after it) when
  // it is already the last pick. Returns false when the tile cannot be used.
  tap(slot) {
    if (this.screen !== 'playing') return false;
    const last = this.attempt[this.attempt.length - 1];
    if (last === slot) {
      this.attempt.pop();
      this.emit();
      return true;
    }
    if (this.attempt.includes(slot)) return false;
    this.attempt.push(slot);
    this.emit();
    return true;
  }

  // Type a letter: pick the first free tile showing it.
  type(letter) {
    if (this.screen !== 'playing') return false;
    const used = new Set(this.attempt);
    const slots = this.ring.slotsFor(letter.toLowerCase(), used);
    if (slots.length === 0) return false;
    this.attempt.push(slots[0]);
    this.emit();
    return true;
  }

  undo() {
    if (this.attempt.length === 0) return false;
    this.attempt.pop();
    this.emit();
    return true;
  }

  clear() {
    if (this.attempt.length === 0) return false;
    this.attempt = [];
    this.emit();
    return true;
  }

  // Can any dictionary word be spelled from the ring right now, honoring
  // the chain rule? Used to tell the player the ring is stuck.
  hasPlayableWord() {
    const letters = [];
    for (let slot = 0; slot < 12; slot++) letters.push(this.ring.letterAt(slot));
    for (const word of WORDS) {
      if (this.requiredLetter && word[0] !== this.requiredLetter) continue;
      const avail = [...letters];
      let ok = true;
      for (const ch of word) {
        const idx = avail.indexOf(ch);
        if (idx < 0) { ok = false; break; }
        avail.splice(idx, 1);
      }
      if (ok) return true;
    }
    return false;
  }

  // Deal a fresh ring when no word fits. The score and the chain survive;
  // the required letter is guaranteed to be on the new ring.
  shuffle() {
    if (this.screen !== 'playing') return false;
    const letters = drawRing(this.rng);
    if (this.requiredLetter && !letters.includes(this.requiredLetter)) {
      letters[Math.floor(this.rng() * letters.length)] = this.requiredLetter;
    }
    this.ring.letters = letters;
    this.ring.offset = 0;
    this.ring.fresh = new Set([...Array(12).keys()]);
    this.attempt = [];
    this.emit();
    return true;
  }

  // Validate the word being spelled. Returns { ok, reason? }.
  validate() {
    const word = this.currentWord();
    if (word.length < MIN_WORD) return { ok: false, reason: `Too short — words need at least ${MIN_WORD} letters.` };
    if (this.requiredLetter && word[0] !== this.requiredLetter) {
      return { ok: false, reason: `Chain broken — this word must start with “${this.requiredLetter.toUpperCase()}”.` };
    }
    if (!WORDS.has(word)) return { ok: false, reason: `“${word.toUpperCase()}” is not in the word list.` };
    return { ok: true, word };
  }

  // Submit the current word. Returns { ok, word?, points?, reason? }.
  submit() {
    if (this.screen !== 'playing') return { ok: false, reason: 'Start a round first.' };
    const check = this.validate();
    if (!check.ok) return check;
    const { word } = check;
    const chained = this.requiredLetter !== null;
    const points = pointsFor(word.length) + (chained ? this.chain * CHAIN_BONUS : 0);
    this.score += points;
    this.chain = chained ? this.chain + 1 : 1;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.wordsPlayed.push({ word, points });
    this.requiredLetter = word[word.length - 1];
    const spent = [...this.attempt];
    this.attempt = [];
    this.ring.advance(spent, word.length, this.requiredLetter);
    this.emit();
    return { ok: true, word, points, chained };
  }
}
