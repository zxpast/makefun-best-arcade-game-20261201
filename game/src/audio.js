// Every sound in the game, made from WebAudio oscillators — no audio files,
// no network, just a lantern humming, popping and ringing in the dark.
export function makeAudio() {
  const audio = {
    ctx: null, muted: false,
    ensure() {
      if (audio.ctx || audio.muted) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        audio.ctx = new AC();
      } catch (err) { audio.muted = true; }
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!audio.ctx || audio.muted) return;
      try {
        const t0 = audio.ctx.currentTime;
        const osc = audio.ctx.createOscillator();
        const gain = audio.ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
        gain.gain.setValueAtTime(vol || 0.12, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain); gain.connect(audio.ctx.destination);
        osc.start(t0); osc.stop(t0 + dur + 0.02);
      } catch (err) { /* a silent game is still a game */ }
    },
    pulse() { audio.tone(520, 0.22, 'sine', 0.16, 180); },
    kill() { audio.tone(880, 0.1, 'square', 0.07, 440); },
    hurt() { audio.tone(160, 0.35, 'sawtooth', 0.16, 60); },
    pickup() { audio.tone(660, 0.09, 'sine', 0.09, 990); },
    spit() { audio.tone(220, 0.16, 'triangle', 0.07, 140); },
    clear() {
      audio.tone(523, 0.14, 'sine', 0.12);
      setTimeout(() => audio.tone(659, 0.14, 'sine', 0.12), 110);
      setTimeout(() => audio.tone(784, 0.22, 'sine', 0.13), 220);
    },
    over() {
      audio.tone(392, 0.3, 'sine', 0.13, 370);
      setTimeout(() => audio.tone(311, 0.3, 'sine', 0.13, 294), 260);
      setTimeout(() => audio.tone(233, 0.55, 'sine', 0.14, 110), 520);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => audio.tone(f, 0.25, 'sine', 0.13), i * 130));
    },
    click() { audio.tone(700, 0.06, 'sine', 0.08, 900); },
  };
  return audio;
}
