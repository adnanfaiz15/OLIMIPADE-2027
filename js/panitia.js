/* ============================================================================
 * CONTROLLER PORTAL KHUSUS PANITIA OLIMPIADE 2027 (V3: INSTANT + CLOUD LIVE SYNC)
 * - Setiap edit langsung tersimpan ke SHARED_STORAGE_KEY -> Web Publik (index.html)
 *   di browser yang sama OTOMATIS LANGSUNG TERGANTI tanpa refresh!
 * - Jika cloudSyncUrl (Firebase RTDB) diisi -> OTOMATIS PUT ke Cloud sehingga
 *   HP semua penonton ikut ter-update real-time!
 * - Input skor Final & Juara 3 otomatis menambahkan Emas (5pt), Perak (3pt),
 *   dan Perunggu (2pt) ke Klasemen Fakultas tanpa double-counting!
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const WHEEL = window.OLIMPIADE_WHEEL;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const SESSION_AUTH_KEY = 'olimpiade_2027_panitia_unlocked';
  const CLOUD_URL_OVERRIDE_KEY = 'olimpiade_2027_cloud_url';

  const pState = {
    activeView: 'tm',
    brackets: DATA.createInitialBrackets(),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    results: JSON.parse(JSON.stringify(DATA.INITIAL_RESULTS)),
    faculties: JSON.parse(JSON.stringify(DATA.INITIAL_FACULTIES)),
    cloudUrl: (localStorage.getItem(CLOUD_URL_OVERRIDE_KEY) || DATA.ADMIN_CONFIG.cloudSyncUrl || '').trim(),
    tmSport: DATA.COMPETITIONS[1].id,
    tmMode: 'auto',
    tmTargetSlot: 0,
    tmLastPlacedSlot: -1,
    tmAutoDrawing: false,
    scoreTabSport: DATA.COMPETITIONS[2].id, // Default Futsal (siap tes input Final & Juara 3!)
    scheduleFilter: 'all',
    editingScoreContext: null,
  };

  let drawingWheel = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(DATA.SHARED_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.brackets) {
        DATA.COMPETITIONS.forEach((c) => {
          if (parsed.brackets[c.id]) pState.brackets[c.id] = parsed.brackets[c.id];
        });
      }
      if (Array.isArray(parsed.schedules)) pState.schedules = parsed.schedules;
      if (Array.isArray(parsed.results)) pState.results = parsed.results;
      if (Array.isArray(parsed.faculties)) pState.faculties = parsed.faculties;
    } catch (err) {
      console.warn('Gagal muat state panitia:', err);
    }
  }

  function buildSharedPayload() {
    return {
      updatedAt: Date.now(),
      brackets: pState.brackets,
      schedules: pState.schedules,
      results: pState.results,
      faculties: pState.faculties,
    };
  }

  async function pushToCloud(payload, silent = true) {
    if (!pState.cloudUrl) return;
    const badge = document.getElementById('p-sync-badge');
    const fb = document.getElementById('cloud-sync-feedback');
    try {
      if (badge) badge.textContent = '☁️ MENYINKRONKAN...';
      const res = await fetch(pState.cloudUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (badge) badge.textContent = '☁️ CLOUD LIVE SYNC AKTIF';
      if (fb) fb.innerHTML = `<span class="ok">✅ Tersinkron ke Cloud pada ${new Date().toLocaleTimeString('id-ID')} WIB — seluruh HP penonton otomatis ter-update!</span>`;
      if (!silent) showToast('☁️ Berhasil dikirim ke Cloud! Semua HP penonton langsung ter-update.');
    } catch (err) {
      if (badge) badge.textContent = '⚠️ CLOUD GAGAL (LOKAL AKTIF)';
      if (fb) fb.innerHTML = `<span class="err">⚠️ Gagal konek ke Cloud (${err.message}). Pastikan Rules Firebase RTDB mengizinkan write & URL diakhiri <code>/liveState.json</code>.</span>`;
      if (!silent) showToast('Gagal konek ke URL Cloud. Cek Rules Firebase RTDB.');
    }
  }

  function saveState() {
    const payload = buildSharedPayload();
    try {
      localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn('Gagal simpan localStorage:', err);
    }
    if (pState.cloudUrl) {
      pushToCloud(payload, true);
    }
  }

  function getCompetition(id) {
    return DATA.COMPETITIONS.find((c) => c.id === id) || DATA.COMPETITIONS[0];
  }

  function showToast(msg) {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function normalizeBracket(raw, comp) {
    const base = DATA.createEmptyBracket(comp.defaultTeams, comp.defaultFaculties);
    if (!raw || typeof raw !== 'object') return base;
    const slots = Array.isArray(raw.slots) ? raw.slots.slice(0, 6) : base.slots;
    while (slots.length < 6) slots.push('');
    const poolTeams = Array.isArray(raw.poolTeams) ? raw.poolTeams.slice(0, 6) : base.poolTeams;
    while (poolTeams.length < 6) poolTeams.push('');
    const poolFaculties = Array.isArray(raw.poolFaculties) ? raw.poolFaculties.slice(0, 6) : base.poolFaculties;
    while (poolFaculties.length < 6) poolFaculties.push('');
    const matches = { ...base.matches };
    if (raw.matches && typeof raw.matches === 'object') {
      ['p1', 'p2', 'sf1', 'sf2', 'final', 'thirdPlace'].forEach((k) => {
        if (raw.matches[k]) {
          matches[k] = {
            scoreA: raw.matches[k].scoreA ?? '',
            scoreB: raw.matches[k].scoreB ?? '',
            winner: raw.matches[k].winner || null,
            mvp: raw.matches[k].mvp || '',
          };
        }
      });
    }
    return { poolTeams, poolFaculties, slots, matches };
  }

  async function pullFromCloudOnStart() {
    if (!pState.cloudUrl) return;
    try {
      const res = await fetch(pState.cloudUrl + '?_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.brackets) {
        DATA.COMPETITIONS.forEach((c) => {
          if (json.brackets[c.id]) pState.brackets[c.id] = normalizeBracket(json.brackets[c.id], c);
        });
        pState.schedules = Array.isArray(json.schedules) ? json.schedules : [];
        pState.results = Array.isArray(json.results) ? json.results : [];
        if (Array.isArray(json.faculties)) pState.faculties = json.faculties;
        localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(buildSharedPayload()));
        renderAll();
        document.getElementById('p-sync-badge').textContent = '☁️ CLOUD LIVE SYNC AKTIF';
      } else {
        // Database masih kosong -> kirim data awal otomatis ke Firebase!
        pushToCloud(buildSharedPayload(), true);
      }
    } catch (err) {
      console.warn('Cloud pull awal gagal:', err);
    }
  }

  function unlockPanitiaApp() {
    document.getElementById('pin-gate-screen').classList.add('hidden');
    document.getElementById('panitia-app').classList.remove('hidden');
    if (!drawingWheel) {
      drawingWheel = new WHEEL.DrawingWheel(
        document.getElementById('drawing-wheel-canvas'),
        document.getElementById('wheel-pointer')
      );
    }
    document.getElementById('cloud-url-input').value = pState.cloudUrl;
    document.getElementById('p-sync-badge').textContent = pState.cloudUrl
      ? '☁️ CLOUD LIVE SYNC AKTIF'
      : '🟢 LIVE SYNC LOKAL AKTIF';
    renderAll();
    pullFromCloudOnStart();
    setTimeout(() => drawingWheel && drawingWheel.resize(), 60);
  }

  function switchPanitiaView(viewId) {
    pState.activeView = viewId;
    document.querySelectorAll('#panitia-app .app-view').forEach((sec) => {
      sec.classList.toggle('active', sec.getAttribute('data-pview-id') === viewId);
    });
    document.querySelectorAll('#p-nav-links [data-pview]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-pview') === viewId);
    });
    document.getElementById('p-nav-links').classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (viewId === 'tm' && drawingWheel) setTimeout(() => drawingWheel.resize(), 60);
    if (viewId === 'medali') renderMedalsEditor();
    if (viewId === 'publish') renderPublishSummary();
  }

  function getCurrentTMBracket() {
    const b = pState.brackets[pState.tmSport];
    if (!Array.isArray(b.poolFaculties) || b.poolFaculties.length !== 6) {
      b.poolFaculties = pState.faculties.slice(0, 6).map((f) => f.id);
    }
    return b;
  }

  function findNextEmptySlot(slots) {
    for (let i = 0; i < 6; i++) if (!slots[i] || !slots[i].trim()) return i;
    return -1;
  }

  function getRemainingWheelItems(bState) {
    const placedSet = new Set((bState.slots || []).map((s) => (s || '').trim().toLowerCase()).filter(Boolean));
    const items = [];
    (bState.poolTeams || []).forEach((team, idx) => {
      const clean = (team || '').trim();
      if (clean && !placedSet.has(clean.toLowerCase())) items.push({ name: clean, colorIndex: idx });
    });
    return items;
  }

  function renderTMWorkspace() {
    const comp = getCompetition(pState.tmSport);
    const bState = getCurrentTMBracket();

    if (pState.tmTargetSlot < 0 || pState.tmTargetSlot > 5 || (bState.slots[pState.tmTargetSlot] && bState.slots[pState.tmTargetSlot].trim())) {
      pState.tmTargetSlot = findNextEmptySlot(bState.slots);
    }

    document.getElementById('tm-sport-select').value = pState.tmSport;
    document.getElementById('tm-sport-meta-label').textContent = `${comp.name} • ${comp.format}`;
    document.getElementById('tm-bracket-heading').textContent = `3. Bagan 6 Tim + Juara 3 — ${comp.name}`;
    document.getElementById('btn-tm-mode-auto').classList.toggle('active', pState.tmMode === 'auto');
    document.getElementById('btn-tm-mode-manual').classList.toggle('active', pState.tmMode === 'manual');
    document.getElementById('tm-bracket-mode-hint').textContent = pState.tmMode === 'auto'
      ? 'Mode Otomatis aktif — klik slot kosong untuk memilih target undian, atau putar roda langsung.'
      : 'Mode Manual aktif — pilih tim dari dropdown atau ketik langsung pada setiap slot bagan.';

    const placedSet = new Set((bState.slots || []).map((s) => (s || '').trim().toLowerCase()).filter(Boolean));
    document.getElementById('tm-team-inputs').innerHTML = bState.poolTeams.map((team, idx) => {
      const isDrawn = team.trim() && placedSet.has(team.trim().toLowerCase());
      const segColor = WHEEL.SEGMENT_COLORS[idx % WHEEL.SEGMENT_COLORS.length].bg;
      const curFac = bState.poolFaculties[idx] || '';
      const facOpts = pState.faculties
        .map((f) => `<option value="${f.id}" ${f.id === curFac ? 'selected' : ''}>${f.code}</option>`)
        .join('');
      return `
        <div class="tm-team-field ${isDrawn ? 'is-drawn' : ''}">
          <span class="tm-color-dot" style="background:${segColor}"></span>
          <input type="text" class="tm-pool-input" data-pool-idx="${idx}" value="${(team || '').replace(/"/g, '&quot;')}" placeholder="Nama Tim ${idx + 1}" maxlength="28" />
          <select class="tm-fac-select" data-pool-fac-idx="${idx}" title="Asal Fakultas untuk Auto-Medali">
            <option value="">Fak</option>
            ${facOpts}
          </select>
          ${isDrawn ? '<span class="tm-drawn-check">✓</span>' : ''}
        </div>
      `;
    }).join('');

    const remaining = getRemainingWheelItems(bState);
    if (drawingWheel) drawingWheel.setItems(remaining);
    document.getElementById('tm-remaining-badge').textContent = `Sisa ${remaining.length} Tim`;
    const slotInfoEl = document.getElementById('tm-next-slot-info');
    if (pState.tmTargetSlot >= 0 && remaining.length > 0) {
      slotInfoEl.textContent = `Target Undian Berikutnya: ${BRACKET.SLOT_LABELS[pState.tmTargetSlot].title}`;
    } else if (remaining.length === 0) {
      slotInfoEl.textContent = 'Seluruh 6 tim telah masuk ke bagan! Siap bertanding 🏆';
    } else {
      slotInfoEl.textContent = 'Lengkapi nama 6 tim di atas terlebih dahulu.';
    }

    const canSpin = remaining.length > 0 && pState.tmTargetSlot >= 0 && !pState.tmAutoDrawing;
    document.getElementById('btn-spin-wheel').disabled = !canSpin;
    document.getElementById('btn-auto-draw-all').disabled = !canSpin;

    document.getElementById('tm-bracket-container').innerHTML = BRACKET.renderBracketHTML(pState.tmSport, bState, {
      readOnly: false, manualMode: pState.tmMode === 'manual',
      activeTargetSlot: pState.tmMode === 'auto' ? pState.tmTargetSlot : -1,
      lastPlacedSlot: pState.tmLastPlacedSlot, compact: true,
    });
  }

  function spinOneTeam(onAfterDone) {
    const bState = getCurrentTMBracket();
    if (getRemainingWheelItems(bState).length === 0) return;

    let targetSlot = pState.tmTargetSlot;
    if (targetSlot < 0 || (bState.slots[targetSlot] && bState.slots[targetSlot].trim())) {
      targetSlot = findNextEmptySlot(bState.slots);
    }
    if (targetSlot < 0) return;

    document.getElementById('btn-spin-wheel').disabled = true;
    document.getElementById('btn-auto-draw-all').disabled = true;
    const annEl = document.getElementById('tm-draw-announcement');
    annEl.classList.remove('celebrate');
    annEl.innerHTML = `🎡 Memutar roda undian untuk <strong>${BRACKET.SLOT_LABELS[targetSlot].title}</strong>...`;

    drawingWheel.spin((winner) => {
      if (!winner) return;
      bState.slots[targetSlot] = winner.name;
      BRACKET.sanitizeDownstream(bState);
      pState.tmLastPlacedSlot = targetSlot;
      pState.tmTargetSlot = findNextEmptySlot(bState.slots);

      const slotMeta = BRACKET.SLOT_LABELS[targetSlot];
      SOUND.playWinFanfare(slotMeta.isBye);
      WHEEL.launchConfetti(slotMeta.isBye || pState.tmTargetSlot === -1);

      annEl.classList.add('celebrate');
      annEl.innerHTML = slotMeta.isBye
        ? `🌟 SELAMAT! <strong>${winner.name}</strong> meraih <strong>${slotMeta.title}</strong> (Langsung Semifinal!)`
        : `🎉 TERPILIH! <strong>${winner.name}</strong> resmi menempati <strong>${slotMeta.title}</strong>`;

      saveState();
      renderTMWorkspace();
      renderAdminBracket();
      if (typeof onAfterDone === 'function') onAfterDone();
    });
  }

  function autoDrawAllRemaining() {
    if (getRemainingWheelItems(getCurrentTMBracket()).length === 0) return;
    pState.tmAutoDrawing = true;
    function step() {
      const curr = getCurrentTMBracket();
      if (getRemainingWheelItems(curr).length === 0 || findNextEmptySlot(curr.slots) === -1) {
        pState.tmAutoDrawing = false;
        renderTMWorkspace();
        showToast('Seluruh 6 tim berhasil diundi otomatis ke bagan!');
        return;
      }
      spinOneTeam(() => setTimeout(step, 950));
    }
    step();
  }

  function renderAdminBracket() {
    document.getElementById('admin-bracket-tabs').innerHTML = DATA.COMPETITIONS
      .map((c) => `<button type="button" class="sport-tab ${c.id === pState.scoreTabSport ? 'active' : ''}" data-admin-sport="${c.id}">${c.suit} ${c.name}</button>`)
      .join('');
    document.getElementById('admin-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      pState.scoreTabSport, pState.brackets[pState.scoreTabSport], { readOnly: false }
    );
  }

  function renderMedalsEditor() {
    const standings = DATA.computeFacultyStandings(pState.brackets, pState.faculties);
    const rankById = {};
    const computedById = {};
    standings.forEach((s, i) => { rankById[s.id] = i + 1; computedById[s.id] = s; });

    document.getElementById('admin-medals-grid').innerHTML = pState.faculties.map((fac, idx) => {
      const c = computedById[fac.id] || { gold: 0, silver: 0, bronze: 0, autoGold: 0, autoSilver: 0, autoBronze: 0, points: 0, autoHighlights: [] };
      return `
        <div class="admin-faculty-card" data-fac-idx="${idx}">
          <div class="af-head">
            <div class="af-title-row">
              <span class="fac-mini-shield" style="background:${fac.color}">${fac.code}</span>
              <div>
                <span class="af-rank-tag">Peringkat #${rankById[fac.id]} • Total: <b>${c.points} Poin</b> (🥇${c.gold} 🥈${c.silver} 🥉${c.bronze})</span>
                <input type="text" class="af-name-input" data-fac-field="name" value="${fac.name.replace(/"/g, '&quot;')}" aria-label="Nama Fakultas" />
              </div>
            </div>
            <button type="button" class="btn-tiny danger" data-del-fac="${idx}" title="Hapus Fakultas">✕</button>
          </div>

          <div class="af-auto-box">
            <strong>⚡ Otomatis dari Bagan 7 Cabor:</strong>
            <span>🥇 ${c.autoGold} Emas • 🥈 ${c.autoSilver} Perak • 🥉 ${c.autoBronze} Perunggu</span>
            ${c.autoHighlights.length ? `<div class="fac-highlights">${c.autoHighlights.map((h) => `<span>${h}</span>`).join('')}</div>` : '<small>Belum ada Final/Juara 3 selesai untuk fakultas ini.</small>'}
          </div>

          <div class="af-meta-inputs">
            <label>Kode <input type="text" maxlength="8" data-fac-field="code" value="${fac.code.replace(/"/g, '&quot;')}" /></label>
            <label>Warna <input type="color" data-fac-field="color" value="${fac.color}" /></label>
          </div>

          <div>
            <small style="font-weight:700;color:var(--ink-500);display:block;margin-bottom:6px">Penyesuaian / Bonus Manual Opsional:</small>
            <div class="af-counters">
              <div class="af-counter gold"><span>🥇 +Emas</span><div class="counter-ctrl"><button type="button" data-medal-delta="-1" data-medal-type="manualGold">−</button><strong>${fac.manualGold || 0}</strong><button type="button" data-medal-delta="1" data-medal-type="manualGold">+</button></div></div>
              <div class="af-counter silver"><span>🥈 +Perak</span><div class="counter-ctrl"><button type="button" data-medal-delta="-1" data-medal-type="manualSilver">−</button><strong>${fac.manualSilver || 0}</strong><button type="button" data-medal-delta="1" data-medal-type="manualSilver">+</button></div></div>
              <div class="af-counter bronze"><span>🥉 +Perunggu</span><div class="counter-ctrl"><button type="button" data-medal-delta="-1" data-medal-type="manualBronze">−</button><strong>${fac.manualBronze || 0}</strong><button type="button" data-medal-delta="1" data-medal-type="manualBronze">+</button></div></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderScheduleEditor() {
    const list = pState.scheduleFilter === 'all' ? pState.schedules : pState.schedules.filter((s) => s.sportId === pState.scheduleFilter);
    const container = document.getElementById('p-schedule-list');
    if (list.length === 0) {
      container.innerHTML = `<div class="parchment-card">Belum ada jadwal untuk cabang ini. Klik "+ Tambah Jadwal Baru".</div>`;
      return;
    }
    container.innerHTML = list.map((s) => {
      const comp = getCompetition(s.sportId);
      return `
        <article class="schedule-card admin-sch-card" data-sch-id="${s.id}">
          <div class="sch-time-col"><strong>${s.time}</strong><small>${s.day}</small><span class="sch-venue">📍 ${s.venue}</span></div>
          <div class="sch-match-col">
            <div class="sch-badges"><span class="sport-chip">${comp.name}</span><span class="round-chip">${s.round}</span></div>
            <div class="sch-versus"><span>${s.teamA}</span><span class="sch-vs-pill">VS</span><span>${s.teamB}</span></div>
          </div>
          <div class="admin-sch-actions">
            <select class="p-sch-status-select" data-sch-id="${s.id}" aria-label="Status Pertandingan">
              <option ${s.status === 'Akan Datang' ? 'selected' : ''}>Akan Datang</option>
              <option ${s.status === 'Berlangsung' ? 'selected' : ''}>Berlangsung</option>
              <option ${s.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
            </select>
            <div class="admin-sch-score-pair">
              <input type="text" class="p-sch-score-a" data-sch-id="${s.id}" value="${s.scoreA || ''}" placeholder="Skor A" />
              <span>–</span>
              <input type="text" class="p-sch-score-b" data-sch-id="${s.id}" value="${s.scoreB || ''}" placeholder="Skor B" />
            </div>
            <button type="button" class="btn-tiny danger" data-del-sch="${s.id}">🗑️ Hapus</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderPublishSummary() {
    let drawnSports = 0, scoredMatches = 0;
    DATA.COMPETITIONS.forEach((c) => {
      const b = pState.brackets[c.id];
      if ((b.slots || []).filter((s) => s && s.trim()).length === 6) drawnSports++;
      ['p1', 'p2', 'sf1', 'sf2', 'final', 'thirdPlace'].forEach((m) => { if (b.matches && b.matches[m] && b.matches[m].winner) scoredMatches++; });
    });
    const standings = DATA.computeFacultyStandings(pState.brackets, pState.faculties);
    const totalGold = standings.reduce((acc, f) => acc + f.gold, 0);
    document.getElementById('publish-stats').innerHTML = `
      <div class="pstat"><strong>${drawnSports} / 7</strong><span>Cabor Selesai Undian</span></div>
      <div class="pstat"><strong>${scoredMatches}</strong><span>Laga Bagan Terinput</span></div>
      <div class="pstat"><strong>🥇 ${totalGold}</strong><span>Total Medali Emas</span></div>
      <div class="pstat"><strong>${pState.schedules.length}</strong><span>Total Jadwal Laga</span></div>
    `;
  }

  function generatePublishableDataJS() {
    const adminCfg = { ...DATA.ADMIN_CONFIG, cloudSyncUrl: pState.cloudUrl || DATA.ADMIN_CONFIG.cloudSyncUrl || '' };
    return `/* ============================================================================
 * KONFIGURASI PUSAT PORTAL OLIMPIADE 2027 (DIHASILKAN OLEH PANEL PANITIA)
 * Waktu Ekspor: ${new Date().toLocaleString('id-ID')}
 * Timpa file js/data.js di repository GitHub Anda lalu Commit & Push!
 * ============================================================================ */

window.OLIMPIADE_DATA = (function () {
  const ADMIN_CONFIG = ${JSON.stringify(adminCfg, null, 2)};
  const MEDAL_POINTS = ${JSON.stringify(DATA.MEDAL_POINTS, null, 2)};
  const SHARED_STORAGE_KEY = ${JSON.stringify(DATA.SHARED_STORAGE_KEY)};
  const EVENT_INFO = ${JSON.stringify(DATA.EVENT_INFO, null, 2)};
  const INITIAL_FACULTIES = ${JSON.stringify(pState.faculties, null, 2)};
  const COMPETITIONS = ${JSON.stringify(DATA.COMPETITIONS, null, 2)};
  const GENERAL_RULES = ${JSON.stringify(DATA.GENERAL_RULES, null, 2)};
  const INITIAL_SCHEDULES = ${JSON.stringify(pState.schedules, null, 2)};
  const INITIAL_RESULTS = ${JSON.stringify(pState.results, null, 2)};
  const INITIAL_BRACKETS = ${JSON.stringify(pState.brackets, null, 2)};
  const FAQS = ${JSON.stringify(DATA.FAQS, null, 2)};

  function createEmptyBracket(teams, teamFaculties) {
    const clean = Array.isArray(teams) && teams.length === 6 ? [...teams] : ['', '', '', '', '', ''];
    const facs = Array.isArray(teamFaculties) && teamFaculties.length === 6 ? [...teamFaculties] : ['ft', 'feb', 'fk', 'fmipa', 'fh', 'fisip'];
    return {
      poolTeams: clean, poolFaculties: facs, slots: ['', '', '', '', '', ''],
      matches: {
        p1: { scoreA: '', scoreB: '', winner: null }, p2: { scoreA: '', scoreB: '', winner: null },
        sf1: { scoreA: '', scoreB: '', winner: null }, sf2: { scoreA: '', scoreB: '', winner: null },
        final: { scoreA: '', scoreB: '', winner: null }, thirdPlace: { scoreA: '', scoreB: '', winner: null },
      },
    };
  }
  function createInitialBrackets() { return JSON.parse(JSON.stringify(INITIAL_BRACKETS)); }

  ${DATA.resolveTeamFacultyId.toString()}

  ${DATA.computeFacultyStandings.toString()}

  return {
    ADMIN_CONFIG, MEDAL_POINTS, SHARED_STORAGE_KEY, EVENT_INFO, INITIAL_FACULTIES, COMPETITIONS,
    GENERAL_RULES, INITIAL_SCHEDULES, INITIAL_RESULTS, INITIAL_BRACKETS, FAQS,
    createEmptyBracket, createInitialBrackets, resolveTeamFacultyId, computeFacultyStandings,
  };
})();
`;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function openModal(id) { const el = document.getElementById(id); if (el) { el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); } }
  function closeModal(id) { const el = document.getElementById(id); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } }

  function openScoreModal(sportId, matchId) {
    const view = BRACKET.computeBracketView(pState.brackets[sportId]);
    const m = view[matchId];
    if (!m || !m.teamA || !m.teamB) return;
    const comp = getCompetition(sportId);
    pState.editingScoreContext = { sportId, matchId };

    document.getElementById('score-modal-kicker').textContent = `${comp.name.toUpperCase()} • ${m.label.toUpperCase()}`;
    document.getElementById('score-team-a-name').textContent = m.teamA;
    document.getElementById('score-team-b-name').textContent = m.teamB;
    document.getElementById('winner-label-a').textContent = `${m.teamA} Menang`;
    document.getElementById('winner-label-b').textContent = `${m.teamB} Menang`;

    const noteEl = document.getElementById('score-impact-note');
    if (matchId === 'final') {
      noteEl.innerHTML = '🏆 <strong>Laga Grand Final:</strong> Pemenang otomatis meraih <b>🥇 Emas (+5 pt)</b> &amp; yang kalah otomatis meraih <b>🥈 Perak (+3 pt)</b> di Klasemen Fakultas!';
    } else if (matchId === 'thirdPlace') {
      noteEl.innerHTML = '🥉 <strong>Perebutan Juara 3:</strong> Pemenang otomatis meraih <b>🥉 Perunggu (+2 pt)</b> di Klasemen Fakultas!';
    } else if (matchId === 'sf1' || matchId === 'sf2') {
      noteEl.innerHTML = '⚡ <strong>Semifinal:</strong> Pemenang melaju ke <b>Grand Final</b>; yang kalah masuk ke <b>Perebutan Juara 3</b>!';
    } else {
      noteEl.innerHTML = '🔥 <strong>Babak Penyisihan:</strong> Pemenang melaju ke <b>Semifinal</b>; yang kalah langsung <b>GUGUR ❌</b>.';
    }

    document.getElementById('score-input-a').value = m.scoreA || '';
    document.getElementById('score-input-b').value = m.scoreB || '';
    document.getElementById('score-mvp').value = m.mvp || '';
    document.querySelectorAll('input[name="match-winner"]').forEach((r) => { r.checked = r.value === m.winner; });
    openModal('modal-score');
  }

  function renderAll() {
    renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor(); renderScheduleEditor(); renderPublishSummary();
  }

  function bindEvents() {
    document.getElementById('pin-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (document.getElementById('pin-input').value.trim() === DATA.ADMIN_CONFIG.pin) {
        sessionStorage.setItem(SESSION_AUTH_KEY, '1');
        document.getElementById('pin-error').classList.add('hidden');
        unlockPanitiaApp();
      } else {
        document.getElementById('pin-error').classList.remove('hidden');
      }
    });

    document.getElementById('btn-panitia-logout').addEventListener('click', () => {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      document.getElementById('pin-input').value = '';
      document.getElementById('panitia-app').classList.add('hidden');
      document.getElementById('pin-gate-screen').classList.remove('hidden');
    });

    document.getElementById('p-nav-toggle').addEventListener('click', () => {
      document.getElementById('p-nav-links').classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-pview]');
      if (viewBtn) { SOUND.playClick(); switchPanitiaView(viewBtn.getAttribute('data-pview')); return; }

      const adminSportTab = e.target.closest('[data-admin-sport]');
      if (adminSportTab) { SOUND.playClick(); pState.scoreTabSport = adminSportTab.getAttribute('data-admin-sport'); renderAdminBracket(); return; }

      const scoreTrigger = e.target.closest('[data-open-score]');
      if (scoreTrigger) { SOUND.playClick(); openScoreModal(scoreTrigger.getAttribute('data-sport'), scoreTrigger.getAttribute('data-open-score')); return; }

      const pickSlot = e.target.closest('#tm-bracket-container [data-pick-slot]');
      if (pickSlot && pState.tmMode === 'auto') {
        const idx = Number(pickSlot.getAttribute('data-pick-slot'));
        const bState = getCurrentTMBracket();
        if (!bState.slots[idx] || !bState.slots[idx].trim()) {
          pState.tmTargetSlot = idx; renderTMWorkspace();
          showToast(`Target undian diarahkan ke ${BRACKET.SLOT_LABELS[idx].title}`);
        }
        return;
      }

      const deltaBtn = e.target.closest('[data-medal-delta]');
      if (deltaBtn) {
        const idx = Number(deltaBtn.closest('.admin-faculty-card').getAttribute('data-fac-idx'));
        const type = deltaBtn.getAttribute('data-medal-type');
        const delta = Number(deltaBtn.getAttribute('data-medal-delta'));
        pState.faculties[idx][type] = Math.max(0, Number(pState.faculties[idx][type] || 0) + delta);
        SOUND.playClick(); saveState(); renderMedalsEditor(); renderPublishSummary(); return;
      }

      const delFac = e.target.closest('[data-del-fac]');
      if (delFac) {
        const idx = Number(delFac.getAttribute('data-del-fac'));
        if (pState.faculties.length <= 2) { showToast('Minimal harus ada 2 fakultas.'); return; }
        pState.faculties.splice(idx, 1); saveState(); renderMedalsEditor(); renderPublishSummary(); return;
      }

      const delSch = e.target.closest('[data-del-sch]');
      if (delSch) {
        pState.schedules = pState.schedules.filter((s) => s.id !== delSch.getAttribute('data-del-sch'));
        saveState(); renderScheduleEditor(); renderPublishSummary(); showToast('Jadwal dihapus & langsung sinkron ke Web Publik!'); return;
      }

      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) { closeModal(closeBtn.getAttribute('data-close-modal')); return; }
      if (e.target.classList.contains('modal-backdrop')) closeModal(e.target.id);
    });

    document.getElementById('admin-medals-grid').addEventListener('change', (e) => {
      const inp = e.target.closest('[data-fac-field]');
      if (!inp) return;
      const idx = Number(inp.closest('.admin-faculty-card').getAttribute('data-fac-idx'));
      pState.faculties[idx][inp.getAttribute('data-fac-field')] = inp.value.trim();
      saveState(); renderMedalsEditor();
    });

    document.getElementById('btn-add-faculty').addEventListener('click', () => {
      const num = pState.faculties.length + 1;
      pState.faculties.push({ id: 'fak-' + Date.now(), code: 'F' + num, name: 'Fakultas Baru ' + num, motto: 'Semangat Juara Olimpiade', color: '#2D6A4F', manualGold: 0, manualSilver: 0, manualBronze: 0, manualNotes: [] });
      saveState(); renderMedalsEditor(); showToast('Fakultas baru ditambahkan!');
    });

    document.getElementById('p-schedule-list').addEventListener('change', (e) => {
      const id = e.target.getAttribute('data-sch-id');
      if (!id) return;
      const item = pState.schedules.find((s) => s.id === id);
      if (!item) return;
      if (e.target.classList.contains('p-sch-status-select')) item.status = e.target.value;
      if (e.target.classList.contains('p-sch-score-a')) item.scoreA = e.target.value.trim();
      if (e.target.classList.contains('p-sch-score-b')) item.scoreB = e.target.value.trim();
      saveState(); showToast('Jadwal diperbarui & langsung sinkron ke Web Publik!');
    });

    document.getElementById('p-sch-filter').addEventListener('change', (e) => { pState.scheduleFilter = e.target.value; renderScheduleEditor(); });
    document.getElementById('btn-p-open-add-sch').addEventListener('click', () => openModal('modal-add-schedule'));

    document.getElementById('add-schedule-form').addEventListener('submit', (e) => {
      e.preventDefault();
      pState.schedules.unshift({
        id: 'sch-' + Date.now(), sportId: document.getElementById('sch-sport').value,
        round: document.getElementById('sch-round').value, day: document.getElementById('sch-day').value.trim(),
        time: document.getElementById('sch-time').value.trim(), venue: document.getElementById('sch-venue').value.trim(),
        teamA: document.getElementById('sch-team-a').value.trim(), teamB: document.getElementById('sch-team-b').value.trim(),
        status: document.getElementById('sch-status').value, scoreA: '', scoreB: '',
      });
      saveState(); renderScheduleEditor(); renderPublishSummary(); closeModal('modal-add-schedule'); e.target.reset();
      showToast('Jadwal baru ditambahkan & otomatis tampil di Web Publik!');
    });

    const sA = document.getElementById('score-input-a');
    const sB = document.getElementById('score-input-b');
    function autoPickWinner() {
      const a = Number(sA.value), b = Number(sB.value);
      if (!Number.isNaN(a) && !Number.isNaN(b) && sA.value !== '' && sB.value !== '') {
        if (a > b) document.querySelector('input[name="match-winner"][value="A"]').checked = true;
        else if (b > a) document.querySelector('input[name="match-winner"][value="B"]').checked = true;
      }
    }
    sA.addEventListener('input', autoPickWinner);
    sB.addEventListener('input', autoPickWinner);

    document.getElementById('score-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pState.editingScoreContext) return;
      const { sportId, matchId } = pState.editingScoreContext;
      const checked = document.querySelector('input[name="match-winner"]:checked');
      if (!checked) return;

      const b = pState.brackets[sportId];
      if (!b.matches) b.matches = {};
      b.matches[matchId] = { scoreA: sA.value, scoreB: sB.value, winner: checked.value, mvp: document.getElementById('score-mvp').value.trim() };
      BRACKET.sanitizeDownstream(b);
      saveState();

      if (matchId === 'final' || matchId === 'thirdPlace') {
        SOUND.playWinFanfare(true);
        WHEEL.launchConfetti(matchId === 'final');
        showToast(
          matchId === 'final'
            ? '🏆 Skor Final disimpan! 🥇 Emas (+5pt) & 🥈 Perak (+3pt) OTOMATIS masuk ke Klasemen Fakultas & Web Publik!'
            : '🥉 Skor Juara 3 disimpan! 🥉 Perunggu (+2pt) OTOMATIS masuk ke Klasemen Fakultas & Web Publik!'
        );
      } else {
        SOUND.playWinFanfare(false);
        showToast('Skor tersimpan & langsung sinkron ke Web Publik!');
      }

      renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor(); renderPublishSummary(); closeModal('modal-score');
    });

    document.getElementById('btn-clear-match-score').addEventListener('click', () => {
      if (!pState.editingScoreContext) return;
      const { sportId, matchId } = pState.editingScoreContext;
      pState.brackets[sportId].matches[matchId] = { scoreA: '', scoreB: '', winner: null };
      BRACKET.sanitizeDownstream(pState.brackets[sportId]);
      saveState(); renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor(); renderPublishSummary(); closeModal('modal-score');
      showToast('Skor dihapus & medali dihitung ulang otomatis!');
    });

    document.getElementById('tm-sport-select').addEventListener('change', (e) => {
      pState.tmSport = e.target.value; pState.tmLastPlacedSlot = -1;
      pState.tmTargetSlot = findNextEmptySlot(getCurrentTMBracket().slots); renderTMWorkspace();
    });

    document.querySelectorAll('[data-tm-mode]').forEach((btn) => {
      btn.addEventListener('click', () => { SOUND.playClick(); pState.tmMode = btn.getAttribute('data-tm-mode'); renderTMWorkspace(); });
    });

    document.getElementById('tm-team-inputs').addEventListener('input', (e) => {
      const inp = e.target.closest('.tm-pool-input');
      if (!inp) return;
      const bState = getCurrentTMBracket();
      const idx = Number(inp.getAttribute('data-pool-idx'));
      bState.poolTeams[idx] = inp.value;
      const autoFac = DATA.resolveTeamFacultyId(inp.value, null, pState.faculties);
      if (autoFac) bState.poolFaculties[idx] = autoFac;
      saveState();
      const rem = getRemainingWheelItems(bState);
      if (drawingWheel) drawingWheel.setItems(rem);
      document.getElementById('tm-remaining-badge').textContent = `Sisa ${rem.length} Tim`;
      document.getElementById('btn-spin-wheel').disabled = rem.length === 0 || pState.tmTargetSlot < 0;
      document.getElementById('btn-auto-draw-all').disabled = rem.length === 0 || pState.tmTargetSlot < 0;
    });

    document.getElementById('tm-team-inputs').addEventListener('change', (e) => {
      const sel = e.target.closest('.tm-fac-select');
      if (!sel) return;
      const bState = getCurrentTMBracket();
      bState.poolFaculties[Number(sel.getAttribute('data-pool-fac-idx'))] = sel.value;
      saveState(); renderMedalsEditor();
      showToast('Asal fakultas tim diperbarui untuk perhitungan medali otomatis.');
    });

    document.getElementById('tm-bracket-container').addEventListener('change', (e) => {
      const ctrl = e.target.closest('.bk-slot-select, .bk-slot-input');
      if (!ctrl) return;
      const sid = ctrl.getAttribute('data-sport');
      pState.brackets[sid].slots[Number(ctrl.getAttribute('data-slot'))] = ctrl.value.trim();
      BRACKET.sanitizeDownstream(pState.brackets[sid]); saveState(); renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor();
    });

    document.getElementById('tm-bracket-container').addEventListener('input', (e) => {
      const inp = e.target.closest('.bk-slot-input');
      if (!inp) return;
      const sid = inp.getAttribute('data-sport');
      pState.brackets[sid].slots[Number(inp.getAttribute('data-slot'))] = inp.value;
      BRACKET.sanitizeDownstream(pState.brackets[sid]); saveState(); renderAdminBracket();
    });

    document.getElementById('btn-spin-wheel').addEventListener('click', () => spinOneTeam());
    document.getElementById('drawing-wheel-canvas').addEventListener('click', () => { if (!document.getElementById('btn-spin-wheel').disabled) spinOneTeam(); });
    document.getElementById('btn-auto-draw-all').addEventListener('click', () => autoDrawAllRemaining());

    document.getElementById('btn-reset-slots-only').addEventListener('click', () => {
      const bState = getCurrentTMBracket();
      bState.slots = ['', '', '', '', '', '']; bState.matches = DATA.createEmptyBracket().matches;
      pState.tmTargetSlot = 0; pState.tmLastPlacedSlot = -1;
      saveState(); renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor(); showToast('Slot bagan dikosongkan. Siap undi ulang!');
    });

    document.getElementById('btn-tm-fill-sample').addEventListener('click', () => {
      const comp = getCompetition(pState.tmSport);
      const b = getCurrentTMBracket();
      b.poolTeams = [...comp.defaultTeams];
      b.poolFaculties = [...(comp.defaultFaculties || ['ft', 'feb', 'fk', 'fmipa', 'fh', 'fisip'])];
      saveState(); renderTMWorkspace(); showToast('6 tim contoh diisi.');
    });

    document.getElementById('btn-tm-shuffle-pool').addEventListener('click', () => {
      const b = getCurrentTMBracket();
      for (let i = b.poolTeams.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [b.poolTeams[i], b.poolTeams[j]] = [b.poolTeams[j], b.poolTeams[i]];
        [b.poolFaculties[i], b.poolFaculties[j]] = [b.poolFaculties[j], b.poolFaculties[i]];
      }
      saveState(); renderTMWorkspace(); showToast('Urutan tim pada roda diacak!');
    });

    document.getElementById('btn-tm-clear-all').addEventListener('click', () => {
      pState.brackets[pState.tmSport] = DATA.createEmptyBracket(['', '', '', '', '', '']);
      pState.tmTargetSlot = 0; pState.tmLastPlacedSlot = -1;
      saveState(); renderTMWorkspace(); renderAdminBracket(); renderMedalsEditor(); showToast('Daftar tim & bagan dikosongkan.');
    });

    document.getElementById('btn-tm-sound').addEventListener('click', (e) => {
      const m = !SOUND.isMuted(); SOUND.setMuted(m); e.currentTarget.textContent = m ? '🔇 Suara: OFF' : '🔊 Suara: ON';
    });

    document.getElementById('btn-tm-fullscreen').addEventListener('click', (e) => {
      const isFs = document.getElementById('pview-tm').classList.toggle('is-fullscreen');
      e.currentTarget.textContent = isFs ? '✕ Keluar Layar Penuh' : '🖥️ Layar Penuh TM';
      if (drawingWheel) setTimeout(() => drawingWheel.resize(), 80);
    });

    document.getElementById('btn-tm-print').addEventListener('click', () => {
      document.body.classList.add('printing-tm'); window.print();
      setTimeout(() => document.body.classList.remove('printing-tm'), 400);
    });

    // Cloud Real-Time Sync Form
    document.getElementById('cloud-sync-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const rawUrl = document.getElementById('cloud-url-input').value.trim();
      pState.cloudUrl = rawUrl;
      if (rawUrl) localStorage.setItem(CLOUD_URL_OVERRIDE_KEY, rawUrl);
      else localStorage.removeItem(CLOUD_URL_OVERRIDE_KEY);

      if (rawUrl) {
        pushToCloud(buildSharedPayload(), false);
      } else {
        document.getElementById('p-sync-badge').textContent = '🟢 LIVE SYNC LOKAL AKTIF';
        document.getElementById('cloud-sync-feedback').innerHTML = '<span>URL Cloud dikosongkan. Menggunakan Live Sync lokal browser.</span>';
      }
    });

    document.getElementById('btn-test-cloud-pull').addEventListener('click', async () => {
      const url = document.getElementById('cloud-url-input').value.trim();
      if (!url) { showToast('Masukkan URL Firebase RTDB terlebih dahulu.'); return; }
      try {
        const res = await fetch(url + '?_t=' + Date.now(), { cache: 'no-store' });
        const json = await res.json();
        if (json && json.brackets) {
          pState.brackets = json.brackets;
          if (Array.isArray(json.schedules)) pState.schedules = json.schedules;
          if (Array.isArray(json.faculties)) pState.faculties = json.faculties;
          saveState(); renderAll();
          showToast('☁️ Data terbaru dari Cloud berhasil dimuat!');
        } else {
          showToast('Cloud masih kosong. Klik "Simpan & Push Live ke Cloud" terlebih dahulu.');
        }
      } catch {
        showToast('Gagal mengambil data dari URL Cloud.');
      }
    });

    document.getElementById('btn-export-datajs').addEventListener('click', () => {
      downloadFile('data.js', generatePublishableDataJS(), 'application/javascript;charset=utf-8');
      SOUND.playWinFanfare(false);
      showToast('File data.js berhasil diunduh! Timpa ke folder js/ lalu Push di GitHub Desktop.');
    });

    document.getElementById('btn-p-export-json').addEventListener('click', () => {
      downloadFile(`backup-panitia-olimpiade-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(buildSharedPayload(), null, 2), 'application/json');
      showToast('Backup JSON berhasil diunduh!');
    });

    document.getElementById('input-p-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed.brackets) pState.brackets = parsed.brackets;
          if (Array.isArray(parsed.schedules)) pState.schedules = parsed.schedules;
          if (Array.isArray(parsed.results)) pState.results = parsed.results;
          if (Array.isArray(parsed.faculties)) pState.faculties = parsed.faculties;
          saveState(); renderAll(); showToast('Data JSON berhasil dimuat & sinkron!');
        } catch { showToast('File JSON tidak valid.'); }
      };
      reader.readAsText(file); e.target.value = '';
    });

    document.getElementById('btn-p-reset-default').addEventListener('click', () => {
      if (!confirm('Kembalikan seluruh bagan, medali, dan jadwal ke isi awal js/data.js?')) return;
      localStorage.removeItem(DATA.SHARED_STORAGE_KEY);
      pState.brackets = DATA.createInitialBrackets();
      pState.schedules = JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES));
      pState.results = JSON.parse(JSON.stringify(DATA.INITIAL_RESULTS));
      pState.faculties = JSON.parse(JSON.stringify(DATA.INITIAL_FACULTIES));
      saveState(); renderAll(); showToast('Data dikembalikan ke awal.');
    });
  }

  function init() {
    loadState();
    document.getElementById('pin-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('p-nav-logo').innerHTML = ART.getLogoSVG();

    const sportOptions = DATA.COMPETITIONS.map((c) => `<option value="${c.id}">${c.name} (${c.category})</option>`).join('');
    document.getElementById('tm-sport-select').innerHTML = sportOptions;
    document.getElementById('sch-sport').innerHTML = sportOptions;
    document.getElementById('p-sch-filter').innerHTML = `<option value="all">Semua Cabang Lomba (7)</option>${sportOptions}`;

    bindEvents();
    if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') unlockPanitiaApp();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
