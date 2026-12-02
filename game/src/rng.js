// Seeded randomness for Word Ring: one small PRNG (mulberry32) plus the
// letter bag. A fixed seed replays the same ring, so screenshots and
// playtests are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// English letter frequencies (percent, rounded) used to draw ring letters.
const BAG = [
  ['e', 12], ['t', 9], ['a', 8], ['o', 8], ['i', 7], ['n', 7], ['s', 6],
  ['h', 6], ['r', 6], ['d', 4], ['l', 4], ['u', 3], ['c', 3], ['m', 3],
  ['w', 2], ['f', 2], ['g', 2], ['y', 2], ['p', 2], ['b', 2], ['v', 1],
  ['k', 1], ['j', 1], ['x', 1], ['q', 1], ['z', 1],
];

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

export function drawLetter(rng) {
  let roll = rng() * 100;
  for (const [letter, weight] of BAG) {
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return 'e';
}

// Draw n letters with at least `minVowels` vowels, so the ring can almost
// always spell something.
export function drawRing(rng, n = 12, minVowels = 3) {
  const letters = [];
  let vowels = 0;
  while (letters.length < n) {
    const letter = drawLetter(rng);
    if (VOWELS.has(letter)) vowels++;
    letters.push(letter);
  }
  while (vowels < minVowels) {
    const idx = letters.findIndex((l) => !VOWELS.has(l));
    if (idx < 0) break;
    const vowel = ['a', 'e', 'i', 'o', 'u'][Math.floor(rng() * 5)];
    letters[idx] = vowel;
    vowels++;
  }
  return letters;
}
