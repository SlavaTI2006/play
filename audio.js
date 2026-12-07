// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - audio.js
// Background music playlist. Drop new tracks into the music/
// folder and add their file names to TRACKS below - the game
// plays them in order and loops back to the first one.
//
// Browsers only allow sound after the first user gesture (a
// click or key press), so the game keeps asking on every
// interaction until the music finally starts.
// ============================================================

const Music = {
  // Add one entry per track, e.g. 'music/Iron Kingdom March.mp3'.
  // Missing files are skipped automatically, so half-finished
  // playlists are fine.
  TRACKS: [
    'music/Blue Dawn Charge.mp3',
  ],

  _audio: null,
  _index: 0,
  _playing: false,
  _on: true,   // the player's music switch (toggled with P / the button)
  _dead: false, // set when every track failed - stop trying

  init() {
    this._makeAudio();
  },

  _makeAudio() {
    if (this._audio) {
      this._audio.src = '';
    }
    const a = new Audio(encodeURI(this.TRACKS[this._index]));
    a.loop = false; // the playlist advances itself
    a.volume = 0.35;
    a.addEventListener('ended', () => this.next());
    a.addEventListener('error', () => this.next());
    a.addEventListener('playing', () => { this._playing = true; });
    a.addEventListener('pause', () => { this._playing = false; });
    this._audio = a;
  },

  next() {
    this._index = (this._index + 1) % this.TRACKS.length;
    this._makeAudio();
    this.play();
  },

  // safe to call any time - does nothing while the music is off
  // or already running
  play() {
    if (this._dead || !this._on || !this._audio || this._playing) return;
    this._audio.play().catch(() => { this._playing = false; });
  },

  // Flip the music on/off. Clicking the button before the music
  // ever started simply starts it.
  toggle() {
    if (this._on && this._playing) {
      this._on = false;
      this._audio.pause();
    } else {
      this._on = true;
      this.play();
    }
  },

  isOn() { return this._on; },
  isPlaying() { return this._playing; },
  currentTrack() {
    return this._dead ? null : decodeURIComponent(this.TRACKS[this._index]);
  },
};
