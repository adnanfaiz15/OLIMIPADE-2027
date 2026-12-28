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

  // Suara halus saat tirai pembuka terkuak (shimmer harp + velvet whoosh)
  function playCurtainOpen() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + 0.02;

    // 1. Soft fabric whoosh (filtered noise sweep)
    const bufLen = Math.floor(audio.sampleRate * 0.9);
    const noiseBuf = audio.createBuffer(1, bufLen, audio.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    const noiseSrc = audio.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const bp = audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(1150, now + 0.45);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.85);
    bp.Q.value = 1.6;
    const nGain = audio.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.12, now + 0.22);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    noiseSrc.connect(bp);
    bp.connect(nGain);
    nGain.connect(audio.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.9);

    // 2. Warm luminous harp chord sweep
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.075;
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);
      osc.connect(g);
      g.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  // Suara pantulan dribble bola lembut saat Ricco menggiring bola (5 detik)
  function playBallDribble(step = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    const pitch = step % 2 === 0 ? 155 : 172;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.095);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Suara TENDANGAN BOLA + TERIAKAN SUPPORTER STADION ("WOOOAAAH / GOOOAL!!")
  function playCrowdCheerAndKick() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + 0.01;

    // 1. Power Kick Impact (THUMP kulit bola + punch)
    const kickOsc = audio.createOscillator();
    const kickGain = audio.createGain();
    kickOsc.type = 'sine';
    kickOsc.frequency.setValueAtTime(175, now);
    kickOsc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    kickGain.gain.setValueAtTime(0.45, now);
    kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    kickOsc.connect(kickGain);
    kickGain.connect(audio.destination);
    kickOsc.start(now);
    kickOsc.stop(now + 0.2);

    // 2. Whoosh bola melesat cepat ke arah pengguna!
    const whooshLen = Math.floor(audio.sampleRate * 0.42);
    const whooshBuf = audio.createBuffer(1, whooshLen, audio.sampleRate);
    const wData = whooshBuf.getChannelData(0);
    for (let i = 0; i < whooshLen; i++) wData[i] = (Math.random() * 2 - 1);
    const wSrc = audio.createBufferSource();
    wSrc.buffer = whooshBuf;
    const wFilter = audio.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(280, now + 0.02);
    wFilter.frequency.exponentialRampToValueAtTime(1650, now + 0.34);
    wFilter.Q.value = 1.8;
    const wGain = audio.createGain();
    wGain.gain.setValueAtTime(0.001, now + 0.02);
    wGain.gain.linearRampToValueAtTime(0.22, now + 0.16);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    wSrc.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(audio.destination);
    wSrc.start(now + 0.02);
    wSrc.stop(now + 0.44);

    // 3. Teriakan Supporter Stadion Berlapis (Pink Noise melalui 3 Formant Vokal "AAAAH / WOOOAAH!")
    const cheerDur = 2.65;
    const cheerStart = now + 0.1;
    const cheerLen = Math.floor(audio.sampleRate * cheerDur);
    const pinkBuf = audio.createBuffer(2, cheerLen, audio.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = pinkBuf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < cheerLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
        b6 = white * 0.115926;
      }
    }

    // 3 Formant vokal manusia ("OOO -> AAA -> YEEEAAAH!") + modulasi bergelombang ala ribuan penonton
    const formants = [
      { fStart: 460, fPeak: 720, fEnd: 540, q: 3.2, amp: 0.44 },
      { fStart: 1050, fPeak: 1480, fEnd: 1120, q: 3.6, amp: 0.36 },
      { fStart: 2200, fPeak: 2750, fEnd: 2100, q: 4.0, amp: 0.22 },
    ];

    formants.forEach((fm, idx) => {
      const src = audio.createBufferSource();
      src.buffer = pinkBuf;
      const flt = audio.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(fm.fStart, cheerStart);
      flt.frequency.exponentialRampToValueAtTime(fm.fPeak, cheerStart + 0.45);
      flt.frequency.exponentialRampToValueAtTime(fm.fEnd, cheerStart + cheerDur - 0.1);
      flt.Q.value = fm.q;

      // Vibrasi halus teriakan massa
      const mod = audio.createOscillator();
      const modG = audio.createGain();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(4.2 + idx * 1.3, cheerStart);
      modG.gain.setValueAtTime(45 + idx * 25, cheerStart);
      mod.connect(modG);
      modG.connect(flt.frequency);

      const g = audio.createGain();
      g.gain.setValueAtTime(0.001, cheerStart);
      g.gain.linearRampToValueAtTime(fm.amp, cheerStart + 0.26);
      g.gain.setValueAtTime(fm.amp * 0.92, cheerStart + 1.35);
      g.gain.exponentialRampToValueAtTime(0.001, cheerStart + cheerDur);

      src.connect(flt);
      flt.connect(g);
      g.connect(audio.destination);

      src.start(cheerStart);
      mod.start(cheerStart);
      src.stop(cheerStart + cheerDur + 0.05);
      mod.stop(cheerStart + cheerDur + 0.05);
    });

    // 4. Tepuk tangan beruntun supporter stadion (rapid clap bursts)
    for (let c = 0; c < 14; c++) {
      const ct = cheerStart + 0.25 + c * 0.135 + (Math.random() * 0.04);
      const clLen = Math.floor(audio.sampleRate * 0.055);
      const clBuf = audio.createBuffer(1, clLen, audio.sampleRate);
      const clData = clBuf.getChannelData(0);
      for (let i = 0; i < clLen; i++) clData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clLen * 0.28));
      const clSrc = audio.createBufferSource();
      clSrc.buffer = clBuf;
      const clFlt = audio.createBiquadFilter();
      clFlt.type = 'bandpass';
      clFlt.frequency.value = 1100 + Math.random() * 700;
      clFlt.Q.value = 1.4;
      const clG = audio.createGain();
      clG.gain.value = 0.11 * (1 - c / 18);
      clSrc.connect(clFlt);
      clFlt.connect(clG);
      clG.connect(audio.destination);
      clSrc.start(ct);
      clSrc.stop(ct + 0.06);
    }

    // 5. Fanfare terompet sorak stadion (C5 - E5 - G5 - C6)
    const hornNotes = [523.25, 659.25, 783.99, 1046.5];
    hornNotes.forEach((freq, i) => {
      const t = cheerStart + 0.06 + i * 0.085;
      const osc = audio.createOscillator();
      const lpf = audio.createBiquadFilter();
      const g = audio.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1900, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (i === 3 ? 0.95 : 0.32));
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  // Backsound musikal lembut saat FAQ diklik (nada pentatonik marimba-harp menenangkan)
  function playFaqChime(index = 0, isOpening = true) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseFreq = scale[Math.abs(Number(index || 0)) % scale.length];
    const chord = isOpening ? [baseFreq, baseFreq * 1.25, baseFreq * 1.5] : [baseFreq * 1.25, baseFreq * 0.85];

    chord.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = audio.createOscillator();
      const oscSub = audio.createOscillator();
      const g = audio.createGain();
      const gSub = audio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(f * 2, t);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(isOpening ? 0.13 : 0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (isOpening ? 0.48 : 0.24));

      gSub.gain.setValueAtTime(0.001, t);
      gSub.gain.linearRampToValueAtTime(0.025, t + 0.012);
      gSub.gain.exponentialRampToValueAtTime(0.0008, t + 0.2);

      osc.connect(g);
      oscSub.connect(gSub);
      gSub.connect(g);
      g.connect(audio.destination);

      osc.start(t);
      oscSub.start(t);
      osc.stop(t + 0.52);
      oscSub.stop(t + 0.25);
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
    playCurtainOpen,
    playBallDribble,
    playCrowdCheerAndKick,
    playFaqChime,
    toggle,
    setMuted,
    isMuted,
  };
})();
