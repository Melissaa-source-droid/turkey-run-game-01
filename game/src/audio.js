// All sound is synthesized with WebAudio — no audio files, no network.
// A gobble is a burst of short descending square blips; everything else is a
// blip, a thud or a bell. Created lazily on the first user gesture.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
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
    jump() {
      tone(280, 0.16, 'sine', 0.16, 620);
    },
    doubleJump() {
      tone(420, 0.14, 'sine', 0.14, 840);
    },
    pickup() {
      tone(880, 0.09, 'triangle', 0.14, 1320);
    },
    dodge() {
      tone(520, 0.06, 'sine', 0.05, 700);
    },
    hit() {
      tone(140, 0.25, 'sawtooth', 0.2, 60);
      tone(70, 0.3, 'square', 0.12, 40);
    },
    bell() {
      tone(1240, 0.5, 'sine', 0.12);
      tone(1860, 0.4, 'sine', 0.07);
    },
    rush() {
      tone(523, 0.12, 'square', 0.1);
      setTimeout(() => tone(659, 0.12, 'square', 0.1), 110);
      setTimeout(() => tone(784, 0.2, 'square', 0.12), 220);
    },
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.14), i * 140));
    },
    gobble() {
      // The turkey's own war cry: four quick descending gobbles.
      const ac = ensure();
      if (!ac || muted) return;
      for (let i = 0; i < 4; i += 1) {
        setTimeout(() => tone(300 - i * 30, 0.09, 'square', 0.09, 170), i * 95);
      }
    },
  };
}
