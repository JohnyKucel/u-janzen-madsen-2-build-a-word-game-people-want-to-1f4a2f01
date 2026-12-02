// Word Ring bootstrap: build the game, the UI, and (for screenshots) the
// deterministic shot preset from the URL (?shot=start|play|end&seed=N).
import { Game } from './game.js';
import { UI } from './ui.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isSafeInteger(seedParam) ? seedParam >>> 0 : undefined;
const shot = params.get('shot');

const game = new Game(seed);
const ui = new UI(game);
if (shot) applyShot(game, ui, shot);

// Handle for local playtests (clicks/keys driven from outside the page).
window.__wordRing = { game, ui };
