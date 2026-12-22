/* audio — gentle zero-dependency Web Audio synthesizer for Mossville */
const SND = (() => {
  let ctx = null, master = null, ambBus = null, sfxBus = null, rainGain = null, rainSrc = null, noiseBuf = null;
  let muted = false, vol = 0.78, ambVol = 0.7, sfxVol = 0.85;
  const last = {};
  try {
    muted = localStorage.getItem('mossvile_mute') === '1';
    const sv = parseFloat(localStorage.getItem('mossvile_vol'));
    if (!Number.isNaN(sv)) vol = Math.max(0, Math.min(1, sv));
    const sa = parseFloat(localStorage.getItem('mossvile_amb'));
    if (!Number.isNaN(sa)) ambVol = Math.max(0, Math.min(1, sa));
    const ss = parseFloat(localStorage.getItem('mossvile_sfx'));
    if (!Number.isNaN(ss)) sfxVol = Math.max(0, Math.min(1, ss));
  } catch (_) {}

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : vol;
    master.connect(ctx.destination);

    ambBus = ctx.createGain();
    ambBus.gain.value = ambVol;
    ambBus.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxVol;
    sfxBus.connect(master);

    // Reusable 2-second soft pink-ish noise buffer for cozy warmth
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4));
    }

    // Looping soft rain bed (silent until RAIN.amt rises)
    rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 680;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 260;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(hp);
    hp.connect(lp);
    lp.connect(rainGain);
    rainGain.connect(ambBus);
    rainSrc.start();

    // Gentle woodland breeze bed (always softly breathing when unmuted)
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = noiseBuf;
    breezeSrc.loop = true;
    const bFilter = ctx.createBiquadFilter();
    bFilter.type = 'bandpass';
    bFilter.frequency.value = 340;
    bFilter.Q.value = 0.65;
    const bGain = ctx.createGain();
    bGain.gain.value = 0.022;
    const bLfo = ctx.createOscillator();
    bLfo.type = 'sine';
    bLfo.frequency.value = 0.085;
    const bLfoG = ctx.createGain();
    bLfoG.gain.value = 0.014;
    bLfo.connect(bLfoG);
    bLfoG.connect(bGain.gain);
    const fLfo = ctx.createOscillator();
    fLfo.type = 'sine';
    fLfo.frequency.value = 0.055;
    const fLfoG = ctx.createGain();
    fLfoG.gain.value = 110;
    fLfo.connect(fLfoG);
    fLfoG.connect(bFilter.frequency);
    breezeSrc.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(ambBus);
    breezeSrc.start();
    bLfo.start();
    fLfo.start();

    // Occasional distant songbird chirps + soft ambient meadow chord shimmer
    const schedBird = () => {
      const wait = 5500 + Math.random() * 8500;
      setTimeout(() => {
        if (ctx && ctx.state === 'running' && !muted && vol > 0.01 && ambVol > 0.01 && !document.hidden) {
          const base = 1750 + Math.random() * 680;
          const n = Math.random() < 0.45 ? 3 : 2;
          for (let i = 0; i < n; i++) {
            const d = i * (0.12 + Math.random() * 0.07);
            const f0 = base * (i === 1 ? 1.16 : i === 2 ? 0.96 : 1);
            const f1 = f0 * (i % 2 === 0 ? 1.18 : 0.88);
            tone(f0, f1, 0.11 + Math.random() * 0.05, 0.016, 'sine', d, ambBus);
          }
        }
        schedBird();
      }, wait);
    };
    const chords = [
      [261.63, 392.00], // C4 / G4
      [220.00, 329.63], // A3 / E4
      [293.66, 440.00], // D4 / A4
      [349.23, 523.25], // F4 / C5
    ];
    let cIdx = 0;
    const schedPad = () => {
      const wait = 11000 + Math.random() * 7000;
      setTimeout(() => {
        if (ctx && ctx.state === 'running' && !muted && vol > 0.01 && ambVol > 0.01 && !document.hidden) {
          const notes = chords[cIdx++ % chords.length];
          notes.forEach((f, i) => {
            const t = ctx.currentTime + i * 0.35;
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.setValueAtTime(f, t);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.016, t + 1.1);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
            o.connect(g);
            g.connect(ambBus);
            o.start(t);
            o.stop(t + 5.4);
          });
        }
        schedPad();
      }, wait);
    };
    schedBird();
    schedPad();
    return ctx;
  }

  function ok(key, gap) {
    if (muted || sfxVol <= 0.001) return false;
    const c = ensure();
    if (!c || c.state === 'closed') return false;
    const t = c.currentTime;
    if (last[key] && t - last[key] < gap) return false;
    last[key] = t;
    return true;
  }

  function noiseBurst(freq, q, dur, vol, type = 'bandpass', delay = 0, dest = null) {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest || sfxBus || master);
    src.start(t, Math.random() * 1.2, dur + 0.02);
  }

  function tone(f0, f1, dur, vol, wave = 'sine', delay = 0, dest = null) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || sfxBus || master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Unlock automatically on first user gesture
  ['pointerdown', 'keydown'].forEach(ev =>
    addEventListener(ev, () => ensure(), { capture: true, passive: true })
  );

  return {
    init: ensure,
    isMuted: () => muted || vol <= 0.001,
    getVol: () => vol,
    getAmb: () => ambVol,
    getSfx: () => sfxVol,
    setVol(v) {
      vol = Math.max(0, Math.min(1, v));
      muted = vol <= 0.001;
      try {
        localStorage.setItem('mossvile_vol', String(vol));
        localStorage.setItem('mossvile_mute', muted ? '1' : '0');
      } catch (_) {}
      const c = ensure();
      if (c && master) master.gain.setTargetAtTime(muted ? 0 : vol, c.currentTime, 0.03);
      return vol;
    },
    setAmb(v) {
      ambVol = Math.max(0, Math.min(1, v));
      try { localStorage.setItem('mossvile_amb', String(ambVol)); } catch (_) {}
      const c = ensure();
      if (c && ambBus) ambBus.gain.setTargetAtTime(ambVol, c.currentTime, 0.03);
      return ambVol;
    },
    setSfx(v) {
      sfxVol = Math.max(0, Math.min(1, v));
      try { localStorage.setItem('mossvile_sfx', String(sfxVol)); } catch (_) {}
      const c = ensure();
      if (c && sfxBus) sfxBus.gain.setTargetAtTime(sfxVol, c.currentTime, 0.03);
      return sfxVol;
    },
    toggle() {
      if (muted || vol <= 0.001) {
        muted = false;
        if (vol <= 0.001) { vol = 0.5; try { localStorage.setItem('mossvile_vol', '0.5'); } catch (_) {} }
      } else {
        muted = true;
      }
      try { localStorage.setItem('mossvile_mute', muted ? '1' : '0'); } catch (_) {}
      const c = ensure();
      if (c && master) {
        master.gain.setTargetAtTime(muted ? 0 : vol, c.currentTime, 0.03);
      }
      if (!muted) {
        tone(523, 523, 0.14, 0.12, 'triangle', 0);
        tone(659, 659, 0.18, 0.1, 'triangle', 0.05);
      }
      return muted;
    },
    plant() {
      if (!ok('plant', 0.075)) return;
      const p = 0.92 + Math.random() * 0.18;
      tone(210 * p, 340 * p, 0.08, 0.16, 'triangle');
    },
    water() {
      if (!ok('water', 0.09)) return;
      const p = 0.9 + Math.random() * 0.22;
      tone(340 * p, 610 * p, 0.11, 0.1, 'sine');
    },
    harvest() {
      if (!ok('harvest', 0.085)) return;
      const p = 0.92 + Math.random() * 0.16;
      tone(440 * p, 660 * p, 0.14, 0.11, 'triangle', 0);
    },
    coin(amt) {
      if (!ok('coin', 0.09)) return;
      const big = (amt || 0) >= 50;
      const base = big ? 988 : 880;
      tone(base, base, 0.16, 0.11, 'sine', 0);
      tone(base * 1.498, base * 1.498, 0.22, 0.1, 'sine', 0.055);
    },
    build() {
      if (!ok('build', 0.07)) return;
      const p = 0.92 + Math.random() * 0.16;
      tone(160 * p, 95 * p, 0.09, 0.18, 'triangle');
    },
    whistle() {
      if (!ok('whistle', 0.25)) return;
      tone(660, 740, 0.14, 0.1, 'sine', 0);
      tone(660, 740, 0.19, 0.1, 'sine', 0.16);
    },
    unlock() {
      if (!ok('unlock', 0.2)) return;
      [523, 659, 784, 1046].forEach((f, i) =>
        tone(f, f, 0.28, 0.1, 'triangle', i * 0.075)
      );
    },
    rain(amt, isPaused) {
      if (!ctx || !rainGain) return;
      const target = muted || isPaused ? 0 : Math.max(0, Math.min(1, amt)) * 0.06;
      rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.18);
    }
  };
})();
