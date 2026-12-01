// Emberwild — every sound is synthesised with WebAudio: no audio files,
// no network, nothing to load. The context is created on the first user
// gesture (browsers block audio before that) and every effect is a short
// envelope over an oscillator or filtered noise.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    /** Create (or resume) the context. Call from a user gesture. */
    unlock() {
      if (!audio.ctx) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          audio.ctx = new Ctx();
          audio.master = audio.ctx.createGain();
          audio.master.gain.value = 0.4;
          audio.master.connect(audio.ctx.destination);
        } catch {
          audio.ctx = null;
        }
      }
      if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    },
    /** A short tone: frequency slides from `from` to `to` over `seconds`. */
    tone(from, to, seconds, type, volume, when = 0) {
      if (!audio.ctx || audio.muted) return;
      const t0 = audio.ctx.currentTime + when;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    },
    /** A burst of filtered noise, for chops, thuds and crackles. */
    noise(seconds, filterFreq, volume, when = 0) {
      if (!audio.ctx || audio.muted) return;
      const t0 = audio.ctx.currentTime + when;
      const length = Math.max(1, Math.floor(audio.ctx.sampleRate * seconds));
      const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = audio.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = audio.ctx.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.master);
      src.start(t0);
    },
    chop() {
      audio.noise(0.09, 900, 0.5);
      audio.tone(170, 70, 0.08, 'triangle', 0.35);
    },
    pickup() {
      audio.tone(620, 940, 0.09, 'sine', 0.3);
    },
    eat() {
      audio.tone(300, 180, 0.08, 'square', 0.16);
      audio.tone(340, 200, 0.08, 'square', 0.16, 0.09);
    },
    craft() {
      audio.tone(523, 523, 0.1, 'sine', 0.28);
      audio.tone(659, 659, 0.1, 'sine', 0.28, 0.09);
      audio.tone(784, 784, 0.16, 'sine', 0.3, 0.18);
    },
    hurt() {
      audio.tone(140, 60, 0.22, 'sawtooth', 0.4);
      audio.noise(0.15, 400, 0.3);
    },
    wolfDie() {
      audio.tone(320, 50, 0.35, 'sawtooth', 0.3);
    },
    /** A long rising-then-falling howl: the night's warning. */
    howl() {
      audio.tone(420, 760, 0.7, 'sine', 0.22);
      audio.tone(760, 380, 0.9, 'sine', 0.2, 0.7);
      audio.tone(760, 740, 0.7, 'triangle', 0.07, 0.05);
    },
    fire() {
      audio.noise(0.25, 1200, 0.1);
    },
    dawn() {
      audio.tone(392, 392, 0.12, 'sine', 0.22);
      audio.tone(523, 523, 0.12, 'sine', 0.22, 0.12);
      audio.tone(659, 659, 0.2, 'sine', 0.24, 0.24);
    },
    gameOver() {
      audio.tone(330, 330, 0.25, 'triangle', 0.3);
      audio.tone(262, 262, 0.25, 'triangle', 0.3, 0.25);
      audio.tone(196, 130, 0.6, 'triangle', 0.3, 0.5);
    },
  };
  return audio;
}
