/* ============================================================================
 * MESIN EFEK SUARA OFFLINE (WEB AUDIO API)
 * Menghasilkan suara detak roda undian, fanfare pemenang undian, dan efek juara
 * tanpa memerlukan file MP3 eksternal (100% jalan offline saat Technical Meeting!)
 * ============================================================================ */

window.OLIMPIADE_SOUND = (function () {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Suara detak peg roda saat melewati jarum penunjuk
  function playTick(pitchFactor = 1) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680 * pitchFactor, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Fanfare meriah saat tim terpilih di roda undian
  function playWinFanfare(isBye = false) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    // Nada lebih megah jika tim mendapat tiket BYE Semifinal!
    const notes = isBye ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.095;
      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === notes.length - 1 ? 0.65 : 0.25));

      osc.connect(gain);
      gain.connect(audio.destination);

      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  // Suara klik halus UI
  function playClick() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.04);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // Suara pop halus untuk konfirmasi simpan/login
  function playPop() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  function unlock() {
    ensureContext();
  }

  // Alarm peluit wasit realistis berulang kali (3 tiupan: PRIIIT! PRIIIT! PRIIIIIT!) saat timer habis
  function playWhistleAlarm() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + 0.02;
    // 3 tiupan berulang (pendek, pendek, panjang)
    const blasts = [
      { offset: 0.0, dur: 0.34, freq: 2860 },
      { offset: 0.48, dur: 0.34, freq: 2900 },
      { offset: 0.96, dur: 0.78, freq: 2840 },
    ];

    blasts.forEach((b) => {
      const t0 = now + b.offset;
      const t1 = t0 + b.dur;

      // Osilator utama peluit
      const osc = audio.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.freq, t0);

      // Osilator harmonik halus untuk karakter logam peluit wasit
      const oscHarm = audio.createOscillator();
      oscHarm.type = 'triangle';
      oscHarm.frequency.setValueAtTime(b.freq * 1.5, t0);

      // LFO getaran bola peluit (pea trill ~34 Hz)
      const lfo = audio.createOscillator();
      const lfoGain = audio.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, t0);
      lfoGain.gain.setValueAtTime(145, t0);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      // Amplop volume cepat & tegas
      const masterGain = audio.createGain();
      masterGain.gain.setValueAtTime(0.0001, t0);
      masterGain.gain.linearRampToValueAtTime(0.24, t0 + 0.025);
      masterGain.gain.setValueAtTime(0.22, t1 - 0.05);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, t1);

      const harmGain = audio.createGain();
      harmGain.gain.setValueAtTime(0.05, t0);

      osc.connect(masterGain);
      oscHarm.connect(harmGain);
      harmGain.connect(masterGain);
      masterGain.connect(audio.destination);

      osc.start(t0);
      oscHarm.start(t0);
      lfo.start(t0);

      osc.stop(t1 + 0.03);
      oscHarm.stop(t1 + 0.03);
      lfo.stop(t1 + 0.03);
    });
  }

  function playFanfare(isBye = false) {
    playWinFanfare(isBye);
  }

  function toggle() {
    muted = !muted;
    return !muted;
  }

  function setMuted(val) {
    muted = Boolean(val);
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock,
    playTick,
    playWinFanfare,
    playFanfare,
    playClick,
    playPop,
    playWhistleAlarm,
    toggle,
    setMuted,
    isMuted,
  };
})();
