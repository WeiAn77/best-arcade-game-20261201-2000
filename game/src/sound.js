// NEON VOID — all sound is synthesized with WebAudio: no audio files, no network.
// A tiny synth voice per effect, plus a quiet bass pulse that drives the game.
export function createSound() {
  let context = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.09, 'square', 0.05, 320);
    },
    enemyShoot() {
      tone(220, 0.12, 'sawtooth', 0.04, 110);
    },
    explosion() {
      tone(160, 0.28, 'sawtooth', 0.12, 40);
      tone(90, 0.35, 'triangle', 0.1, 30);
    },
    hit() {
      tone(140, 0.3, 'sawtooth', 0.14, 50);
    },
    powerup() {
      tone(523, 0.1, 'sine', 0.09);
      setTimeout(() => tone(784, 0.14, 'sine', 0.09), 90);
    },
    waveStart() {
      tone(392, 0.12, 'triangle', 0.08);
      setTimeout(() => tone(587, 0.16, 'triangle', 0.08), 120);
    },
    gameOver() {
      [330, 262, 196, 131].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.3, 'triangle', 0.1), index * 180);
      });
    },
    /** A soft bass pulse every beat while playing; call once, it self-schedules. */
    startMusic() {
      if (musicTimer !== null) return;
      const beat = () => {
        if (!muted) tone(55, 0.22, 'sine', 0.06, 48);
        musicTimer = setTimeout(beat, 480);
      };
      beat();
    },
    stopMusic() {
      if (musicTimer !== null) {
        clearTimeout(musicTimer);
        musicTimer = null;
      }
    },
  };
}
