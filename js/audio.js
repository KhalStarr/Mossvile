/* audio — gentle zero-dependency Web Audio synthesizer for Mossvile */
const SND = (() => {
  let ctx = null, master = null, rainGain = null, rainSrc = null, noiseBuf = null;
  let muted = false, vol = 0.78;
  const last = {};
  try {
    muted = localStorage.getItem('mossvile_mute') === '1';
    const sv = parseFloat(localStorage.getItem('mossvile_vol'));
    if (!Number.isNaN(sv)) vol = Math.max(0, Math.min(1, sv));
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
    rainGain.connect(master);
    rainSrc.start();
    return ctx;
  }

  function ok(key, gap) {
    if (muted) return false;
    const c = ensure();
    if (!c || c.state === 'closed') return false;
    const t = c.currentTime;
    if (last[key] && t - last[key] < gap) return false;
    last[key] = t;
    return true;
  }

  function noiseBurst(freq, q, dur, vol, type = 'bandpass', delay = 0) {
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
    g.connect(master);
    src.start(t, Math.random() * 1.2, dur + 0.02);
  }

  function tone(f0, f1, dur, vol, wave = 'sine', delay = 0) {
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
    g.connect(master);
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
      noiseBurst(680 * p, 1.4, 0.06, 0.08, 'bandpass');
    },
    water() {
      if (!ok('water', 0.09)) return;
      const p = 0.9 + Math.random() * 0.22;
      tone(340 * p, 610 * p, 0.11, 0.1, 'sine');
      noiseBurst(1600 * p, 1.1, 0.12, 0.09, 'bandpass');
    },
    rustle(soft) {
      if (!ok(soft ? 'brush' : 'rustle', soft ? 0.2 : 0.22)) return;
      const p = 0.88 + Math.random() * 0.24;
      if (soft) {
        noiseBurst(1200 * p, 1.0, 0.12, 0.11, 'bandpass');
        noiseBurst(2600 * p, 0.8, 0.09, 0.07, 'highpass');
      } else {
        // Audible cozy double bush-shake (shk-shk)
        noiseBurst(950 * p, 0.9, 0.13, 0.22, 'bandpass', 0);
        noiseBurst(2200 * p, 0.7, 0.11, 0.14, 'highpass', 0);
        noiseBurst(1300 * p, 1.0, 0.12, 0.18, 'bandpass', 0.095);
        noiseBurst(2600 * p, 0.7, 0.10, 0.11, 'highpass', 0.095);
      }
    },
    harvest() {
      if (!ok('harvest', 0.085)) return;
      const p = 0.92 + Math.random() * 0.16;
      noiseBurst(2200 * p, 0.9, 0.13, 0.14, 'highpass');
      tone(440 * p, 660 * p, 0.14, 0.09, 'triangle', 0.015);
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
      noiseBurst(520 * p, 1.2, 0.07, 0.08, 'bandpass');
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
