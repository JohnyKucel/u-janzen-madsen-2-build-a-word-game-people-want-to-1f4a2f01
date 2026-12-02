// Word Ring UI: renders the game state into the DOM and wires input
// (tap, keyboard, buttons). The game object owns the rules; this file
// only shows them.
import { RING_SIZE, tilePosition } from './ring.js';
import { ROUND_SECONDS } from './game.js';

const $ = (id) => document.getElementById(id);

export const HOWTO_HTML = `
  <p>Spell words on the <b>ring of letters</b>. Tap tiles in order, or type the letters on your keyboard — each tile can be used once per word.</p>
  <div class="rule"><span class="rule-num">1</span><span><b>Chain your words.</b> The first word can start with any letter. Every word after it must start with the <b>last letter</b> of the word before it.</span></div>
  <div class="rule"><span class="rule-num">2</span><span><b>Longer words score more.</b> 3 letters = 30, 4 = 50, 5 = 80, 6 = 120, 7 = 170, 8+ = 250 — plus +10 for every link in your chain.</span></div>
  <div class="rule"><span class="rule-num">3</span><span><b>Beat the clock.</b> You have 90 seconds. When the timer hits zero the round ends and your score is tallied.</span></div>
  <div class="rule"><span class="rule-num">4</span><span><b>Stuck?</b> Hit <b>Shuffle</b> for a fresh ring — your score and chain survive, and the letter you need is guaranteed to be on it.</span></div>
  <div class="twist"><b>The twist: the ring rewrites itself.</b> Every word you play <b>spins the ring</b> by the word's length and replaces the tiles you spent with fresh letters — the board you chained on is never the board you chained from.</div>
  <p><b>Controls:</b> tap tiles or type letters · <b>Enter</b> plays the word · <b>Backspace</b> undoes a letter · <b>Esc</b> clears the word.</p>
`;

export class UI {
  constructor(game) {
    this.game = game;
    this.els = {
      score: $('score'), chain: $('chain'), time: $('time'), timebar: $('timebar'),
      ring: $('ring'), hubLabel: $('hubLabel'), hubLetter: $('hubLetter'), hubSub: $('hubSub'),
      currentWord: $('currentWord'), feedback: $('feedback'),
      btnClear: $('btnClear'), btnShuffle: $('btnShuffle'), btnSubmit: $('btnSubmit'), btnHowto: $('btnHowto'),
      history: $('history'), overlay: $('overlay'), panelTitle: $('panelTitle'),
      panelBody: $('panelBody'), panelAction: $('panelAction'),
    };
    this.buildTiles();
    this.wire();
    this.game.onChange(() => this.render());
    this.render();
    this.showHowto();
  }

  buildTiles() {
    this.tiles = [];
    for (let slot = 0; slot < RING_SIZE; slot++) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.slot = String(slot);
      tile.setAttribute('aria-label', `Ring letter ${slot + 1}`);
      tile.addEventListener('click', () => this.game.tap(slot));
      this.els.ring.appendChild(tile);
      this.tiles.push(tile);
    }
  }

  wire() {
    this.els.btnClear.addEventListener('click', () => this.game.clear());
    this.els.btnShuffle.addEventListener('click', () => {
      if (this.game.shuffle()) this.flash('Ring shuffled — fresh letters, chain kept.', 'good');
    });
    this.els.btnSubmit.addEventListener('click', () => this.playWord());
    this.els.btnHowto.addEventListener('click', () => this.showHowto());
    this.els.panelAction.addEventListener('click', () => this.onPanelAction());
    document.addEventListener('keydown', (event) => {
      if (this.game.screen !== 'playing') {
        if (event.key === 'Enter' && !this.els.overlay.hidden) this.onPanelAction();
        return;
      }
      if (event.key === 'Enter') this.playWord();
      else if (event.key === 'Backspace') { event.preventDefault(); this.game.undo(); }
      else if (event.key === 'Escape') this.game.clear();
      else if (/^[a-zA-Z]$/.test(event.key)) this.game.type(event.key);
    });
  }

  onPanelAction() {
    if (this.game.screen === 'over') {
      this.hideOverlay();
      this.game.startRound();
    } else {
      this.hideOverlay();
      if (this.game.screen === 'howto') this.game.startRound();
    }
  }

  playWord() {
    const result = this.game.submit();
    if (result.ok) {
      const chainNote = result.chained ? ` Chain ×${this.game.chain}!` : '';
      this.flash(`“${result.word.toUpperCase()}” +${result.points} points.${chainNote}`, 'good');
    } else {
      this.flash(result.reason, 'bad');
    }
  }

  flash(message, kind) {
    const el = this.els.feedback;
    el.textContent = message;
    el.className = `feedback ${kind}`;
    if (kind === 'bad') {
      el.classList.remove('shake');
      void el.offsetWidth; // restart the shake animation
      el.classList.add('shake');
    }
  }

  showHowto() {
    this.els.panelTitle.textContent = 'How to play';
    this.els.panelBody.innerHTML = HOWTO_HTML;
    this.els.panelAction.textContent = this.game.screen === 'playing' ? 'Back to the ring' : 'Start round';
    this.els.overlay.hidden = false;
  }

  showEnd() {
    const g = this.game;
    const longest = g.wordsPlayed.reduce((best, w) => (w.word.length > best.length ? w.word : best), '');
    const words = g.wordsPlayed.length === 0
      ? '<p>No words played this round — the ring is patient. Try again.</p>'
      : `<p>Words: ${g.wordsPlayed.map((w) => `<b>${w.word.toUpperCase()}</b> (+${w.points})`).join(', ')}</p>`;
    this.els.panelTitle.textContent = 'Round over';
    this.els.panelBody.innerHTML = `
      <div class="panel-score">${g.score}</div>
      <div class="panel-stats">
        <div class="stat"><b>${g.wordsPlayed.length}</b><span>words</span></div>
        <div class="stat"><b>×${g.bestChain}</b><span>best chain</span></div>
        <div class="stat"><b>${longest ? longest.toUpperCase() : '—'}</b><span>longest word</span></div>
      </div>
      ${words}`;
    this.els.panelAction.textContent = 'Play again';
    this.els.overlay.hidden = false;
  }

  hideOverlay() {
    this.els.overlay.hidden = true;
  }

  render() {
    const g = this.game;
    this.els.score.textContent = String(g.score);
    this.els.score.classList.toggle('gold', g.score > 0);
    this.els.chain.textContent = `×${g.chain}`;
    const mins = Math.floor(g.secondsLeft / 60);
    const secs = String(g.secondsLeft % 60).padStart(2, '0');
    this.els.time.textContent = `${mins}:${secs}`;
    this.els.time.classList.toggle('low', g.secondsLeft <= 10 && g.screen === 'playing');
    this.els.timebar.style.width = `${(g.secondsLeft / ROUND_SECONDS) * 100}%`;

    const used = new Set(g.attempt);
    this.els.ring.classList.toggle('spinning', g.wordsPlayed.length > 0);
    for (let slot = 0; slot < RING_SIZE; slot++) {
      const tile = this.tiles[slot];
      const pos = tilePosition(slot);
      tile.style.left = `${pos.x * 100}%`;
      tile.style.top = `${pos.y * 100}%`;
      tile.textContent = g.ring.letterAt(slot).toUpperCase();
      tile.classList.toggle('used', used.has(slot));
      tile.classList.toggle('fresh', g.ring.fresh.has(slot));
      tile.classList.toggle('locked', g.screen !== 'playing');
      tile.setAttribute('aria-label', `Letter ${g.ring.letterAt(slot).toUpperCase()}`);
    }

    if (g.requiredLetter) {
      this.els.hubLabel.textContent = 'NEXT WORD STARTS WITH';
      this.els.hubLetter.textContent = g.requiredLetter.toUpperCase();
      this.els.hubSub.textContent = `chain ×${g.chain}`;
    } else {
      this.els.hubLabel.textContent = 'START ANY WORD';
      this.els.hubLetter.textContent = '?';
      this.els.hubSub.textContent = 'tap ring letters';
    }

    const word = g.currentWord();
    if (word === '') {
      this.els.currentWord.innerHTML = '<span class="word-empty">tap letters on the ring…</span>';
    } else {
      this.els.currentWord.innerHTML = [...word].map((ch, i) =>
        `<span class="word-letter${i === 0 && g.requiredLetter ? ' link' : ''}">${ch.toUpperCase()}</span>`,
      ).join('');
    }

    this.els.btnSubmit.disabled = g.screen !== 'playing' || word.length < 3;
    this.els.btnClear.disabled = g.screen !== 'playing' || word.length === 0;
    this.els.btnShuffle.disabled = g.screen !== 'playing';

    // Nudge the player when the ring holds no playable word.
    if (g.screen === 'playing' && word === '' && !g.hasPlayableWord()) {
      this.els.feedback.textContent = 'No word fits this ring — shuffle for fresh letters.';
      this.els.feedback.className = 'feedback';
    }

    const list = this.els.history;
    if (g.wordsPlayed.length === 0) {
      list.innerHTML = '<li class="history-empty">No words yet — play your first word to start the chain.</li>';
    } else {
      list.innerHTML = g.wordsPlayed.slice(-8).map((w) =>
        `<li>${w.word.toUpperCase()} <span class="pts">+${w.points}</span></li>`,
      ).join('');
    }

    if (g.screen === 'over' && this.els.panelTitle.textContent !== 'Round over') this.showEnd();
    if (g.screen === 'howto' && this.els.overlay.hidden) this.showHowto();
  }
}
