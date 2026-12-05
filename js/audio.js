/* Sound effects made with the WebAudio API (no audio files). Starts after the first click or key. */
(function () {
  let ctx = null;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    const c = ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime + start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + start + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, c.currentTime + start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g); g.connect(master);
    o.start(c.currentTime + start);
    o.stop(c.currentTime + start + dur + 0.05);
  }

  const SOUNDS = {
    click() { tone(900, 0, 0.05, "square", 0.15); },
    hit() { tone(660, 0, 0.12, "triangle", 0.5, 990); },
    perfect() { tone(784, 0, 0.1, "triangle", 0.5); tone(1175, 0.07, 0.16, "triangle", 0.5); },
    miss() { tone(140, 0, 0.22, "sawtooth", 0.3, 90); },
    win() { tone(523, 0, 0.14, "triangle", 0.5); tone(659, 0.12, 0.14, "triangle", 0.5); tone(784, 0.24, 0.3, "triangle", 0.5); },
    lose() { tone(392, 0, 0.18, "triangle", 0.4); tone(330, 0.16, 0.18, "triangle", 0.4); tone(262, 0.32, 0.35, "triangle", 0.4); },
    flag() { tone(330, 0, 1.1, "sine", 0.4, 880); tone(495, 0.15, 1.0, "triangle", 0.2, 1320); },
    count() { tone(520, 0, 0.09, "square", 0.2); },
    go() { tone(880, 0, 0.18, "square", 0.25); },
    star() { tone(1046, 0, 0.12, "triangle", 0.4); },
    dash() { tone(300, 0, 0.18, "sawtooth", 0.15, 900); }
  };

  const Audio = {
    unlock() { ensure(); },
    play(name) {
      if (Game.Storage.data && Game.Storage.data.settings.muted) return;
      if (!ensure() || !SOUNDS[name]) return;
      try { SOUNDS[name](); } catch (e) { /* ignore audio errors */ }
    },
    toggleMute() {
      const s = Game.Storage.data.settings;
      s.muted = !s.muted;
      Game.Storage.save();
      return s.muted;
    }
  };

  Game.Audio = Audio;
})();
