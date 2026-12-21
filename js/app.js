/* ============================================================================
 * CONTROLLER UTAMA PORTAL INTERAKTIF OLIMPIADE 2026
 * Menghubungkan: Countdown, Kartu Lomba & Guidebook, Pendaftaran, Peraturan,
 * Jadwal & Hasil Live, Bagan 6 Tim Knock-Out, dan Studio Drawing TM.
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const WHEEL = window.OLIMPIADE_WHEEL;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const STORAGE_KEY = 'olimpiade_2026_state_v1';

  // ==================== STATE APLIKASI ====================
  const appState = {
    brackets: DATA.createInitialBrackets(),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    results: JSON.parse(JSON.stringify(DATA.INITIAL_RESULTS)),
    registrations: [],
    activeCategory: 'all',
    activeRulesSport: DATA.COMPETITIONS[0].id,
    activePublicBracketSport: DATA.COMPETITIONS[0].id,
    activeHubTab: 'schedule',
    activeHubFilter: 'all',
    activeScheduleDay: 'all',
    // State khusus Technical Meeting (default ke Basket Putri agar Roda 6 Tim langsung penuh & siap diputar!)
    tmSport: DATA.COMPETITIONS[1].id,
    tmMode: 'auto', // 'auto' (Roda Lingkaran) | 'manual' (Isi Bagan Langsung)
    tmTargetSlot: 0,
    tmLastPlacedSlot: -1,
    tmAutoDrawing: false,
    // State Modal aktif
    currentGuidebookSport: DATA.COMPETITIONS[0].id,
    editingScoreContext: null, // { sportId, matchId }
  };

  let drawingWheel = null;

  // ==================== PERSISTENCE (LOCALSTORAGE) ====================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.brackets) {
        DATA.COMPETITIONS.forEach((c) => {
          if (parsed.brackets[c.id]) {
            appState.brackets[c.id] = parsed.brackets[c.id];
          }
        });
      }
      if (Array.isArray(parsed.schedules)) appState.schedules = parsed.schedules;
      if (Array.isArray(parsed.results)) appState.results = parsed.results;
      if (Array.isArray(parsed.registrations)) appState.registrations = parsed.registrations;
    } catch (err) {
      console.warn('Gagal memuat state tersimpan:', err);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          brackets: appState.brackets,
          schedules: appState.schedules,
          results: appState.results,
          registrations: appState.registrations,
        })
      );
    } catch (err) {
      console.warn('Gagal menyimpan ke localStorage:', err);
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
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  // ==================== INISIALISASI KONTEN STATIS & ILUSTRASI ====================
  function initStaticContent() {
    const info = DATA.EVENT_INFO;

    document.getElementById('nav-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('footer-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('mascot-svg-slot').innerHTML = ART.getMascotArunaSVG();

    document.getElementById('hero-theme-title').textContent = info.themeTitle;
    document.getElementById('hero-theme-subtitle').textContent = info.themeSubtitle;

    const startObj = new Date(info.eventStartDate);
    if (!Number.isNaN(startObj.getTime())) {
      const dateStr = startObj.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const timeStr = startObj.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const cdLabel = document.getElementById('cd-target-label');
      if (cdLabel) cdLabel.textContent = `${dateStr} • ${timeStr} WIB`;
    }

    // Tentang Olimpiade
    document.getElementById('about-heading').textContent = info.about.heading;
    document.getElementById('about-lead').textContent = info.about.lead;
    document.getElementById('about-paragraphs').innerHTML = info.about.paragraphs
      .map((p) => `<p>${p}</p>`)
      .join('');

    document.getElementById('theme-origin-title').textContent = info.themeOrigin.title;
    document.getElementById('theme-origin-story').textContent = info.themeOrigin.story;

    const pillarEmoji = { flame: '🔥', shield: '🛡️', sparkles: '🏆' };
    document.getElementById('about-pillars').innerHTML = info.about.pillars
      .map(
        (pl) => `
        <div class="pillar-card">
          <div class="pillar-icon">${pillarEmoji[pl.icon] || '★'}</div>
          <div>
            <h4>${pl.title}</h4>
            <span class="pillar-sub">${pl.subtitle}</span>
            <p>${pl.desc}</p>
          </div>
        </div>
      `
      )
      .join('');

    // Maskot
    document.getElementById('mascot-name').textContent = info.mascot.name;
    document.getElementById('mascot-epithet').textContent = info.mascot.epithet;
    document.getElementById('mascot-origin-title').textContent = info.mascot.originTitle;
    document.getElementById('mascot-origin-story').textContent = info.mascot.originStory;
    document.getElementById('mascot-traits').innerHTML = info.mascot.traits
      .map(
        (t) => `
        <div class="mascot-trait">
          <div><span class="trait-dot" style="background:${t.color}"></span><strong>${t.label}</strong></div>
          <p>${t.desc}</p>
        </div>
      `
      )
      .join('');

    // Peraturan Umum
    document.getElementById('general-rules-grid').innerHTML = DATA.GENERAL_RULES.map(
      (r) => `
      <article class="rule-card">
        <span class="rule-num">${r.num}</span>
        <h4>${r.title}</h4>
        <p>${r.desc}</p>
      </article>
    `
    ).join('');

    // FAQ
    document.getElementById('faq-list').innerHTML = DATA.FAQS.map(
      (f, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button type="button" class="faq-q">
          <span>${f.q}</span>
          <span class="faq-icon">+</span>
        </button>
        <div class="faq-a"><p>${f.a}</p></div>
      </div>
    `
    ).join('');

    // Kontak Footer
    document.getElementById('footer-contact-list').innerHTML = `
      <li>📍 ${info.location}</li>
      <li>📧 ${info.contactEmail}</li>
      <li>💬 WhatsApp: ${info.contactWhatsappDisplay}</li>
      <li>📸 Instagram: ${info.instagram}</li>
    `;

    // Dropdown Cabang Lomba di berbagai tempat
    const sportOptions = DATA.COMPETITIONS.map(
      (c) => `<option value="${c.id}">${c.name} (${c.category})</option>`
    ).join('');
    document.getElementById('hub-sport-filter').innerHTML =
      `<option value="all">Semua Cabang Lomba (7)</option>${sportOptions}`;
    document.getElementById('tm-sport-select').innerHTML = sportOptions;
    document.getElementById('reg-sport').innerHTML = sportOptions;
    document.getElementById('sch-sport').innerHTML = sportOptions;
  }

  // ==================== COUNTDOWN HITUNG MUNDUR ====================
  function startCountdown() {
    const targetMs = new Date(DATA.EVENT_INFO.eventStartDate).getTime();

    function tick() {
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      const vals = {
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
      };

      document.querySelectorAll('[data-cd]').forEach((el) => {
        const key = el.getAttribute('data-cd');
        if (vals[key] !== undefined) el.textContent = vals[key];
      });
    }

    tick();
    setInterval(tick, 1000);
  }

  // ==================== HERO NEXT MATCH HIGHLIGHT ====================
  function renderHeroNextMatch() {
    const container = document.getElementById('hero-next-match');
    const live = appState.schedules.find((s) => s.status === 'Berlangsung');
    const upcoming = appState.schedules.find((s) => s.status === 'Akan Datang');
    const match = live || upcoming || appState.schedules[0];

    if (!match) {
      container.innerHTML = '';
      return;
    }
    const comp = getCompetition(match.sportId);
    container.innerHTML = `
      <div class="next-match-info">
        <span class="next-match-tag">${live ? '● SEDANG BERLANGSUNG' : 'LAGA TERDEKAT'} • ${comp.name.toUpperCase()}</span>
        <strong>${match.teamA} vs ${match.teamB}</strong>
        <small>${match.day} • ${match.time} • ${match.venue}</small>
      </div>
      <a href="#jadwal-hasil" class="btn-emerald-sm">Lihat Jadwal →</a>
    `;
  }

  // ==================== 7 KARTU LOMBA ALA PLAYING CARD ====================
  function renderCompetitions() {
    const grid = document.getElementById('competitions-grid');
    const list =
      appState.activeCategory === 'all'
        ? DATA.COMPETITIONS
        : DATA.COMPETITIONS.filter((c) => c.category === appState.activeCategory);

    grid.innerHTML = list
      .map((c) => {
        const accentHex = c.cardTheme === 'crimson' ? '#B83B3B' : '#1D5B3A';
        return `
        <div class="playing-card-wrap">
          <div class="playing-card-stack">
            <div class="playing-card theme-${c.cardTheme}" data-open-guidebook="${c.id}" tabindex="0" role="button" aria-label="Buka Buku Panduan ${c.name}">
              <div class="card-inner-frame">
                <div class="card-corner-tl">
                  <span class="suit-big">${c.suit}</span>
                  <span class="suit-dots">${c.suit}<br/>${c.suit}</span>
                </div>
                <div class="card-corner-tr">${c.shortCode}</div>

                <div class="card-emblem-box">
                  ${ART.getSportIconSVG(c.iconType, accentHex)}
                </div>

                <div class="card-ribbon">
                  <strong>${c.name}</strong>
                  <span>${c.format}</span>
                </div>

                <div class="card-footer-script">
                  <small>${DATA.EVENT_INFO.name}</small>
                  <span>${c.rosterSize}</span>
                </div>

                <div class="card-corner-br">${c.suit}</div>
              </div>
            </div>
          </div>

          <div class="card-action-stack">
            <button type="button" class="btn-card-guidebook" data-open-guidebook="${c.id}">
              Buku Panduan
            </button>
            <button type="button" class="btn-coral btn-card-register" data-open-register="${c.id}">
              Daftar
            </button>
            <button type="button" class="btn-card-bracket-link" data-jump-bracket="${c.id}">
              Lihat Bagan 6 Tim →
            </button>
          </div>
        </div>
      `;
      })
      .join('');
  }

  // ==================== PERATURAN KHUSUS PER CABOR ====================
  function renderRulesSection() {
    const tabsEl = document.getElementById('rules-sport-tabs');
    tabsEl.innerHTML = DATA.COMPETITIONS.map(
      (c) => `
      <button type="button" class="sport-tab ${c.id === appState.activeRulesSport ? 'active' : ''}" data-rules-sport="${c.id}">
        ${c.suit} ${c.name}
      </button>
    `
    ).join('');

    const comp = getCompetition(appState.activeRulesSport);
    document.getElementById('specific-rules-body').innerHTML = `
      <div class="specific-rules-meta">
        <div class="meta-pill-box"><small>Format</small><strong>${comp.format}</strong></div>
        <div class="meta-pill-box"><small>Kuota Pemain</small><strong>${comp.rosterSize}</strong></div>
        <div class="meta-pill-box"><small>Lokasi Arena</small><strong>${comp.venue}</strong></div>
        <div class="meta-pill-box"><small>Koordinator Cabor</small><strong>${comp.cpName} (${comp.cpPhone})</strong></div>
      </div>
      <ol class="rules-ol">
        ${comp.rules.map((r) => `<li>${r}</li>`).join('')}
      </ol>
    `;
  }

  // ==================== PROGRES 7 CABOR, JADWAL & HASIL ====================
  function renderProgressStrip() {
    const strip = document.getElementById('sport-progress-strip');
    strip.innerHTML = DATA.COMPETITIONS.map((c) => {
      const b = appState.brackets[c.id];
      const view = BRACKET.computeBracketView(b);
      const filled = (b.slots || []).filter((s) => s && s.trim()).length;
      let statusLabel = filled === 6 ? 'Siap Tanding' : `Undian ${filled}/6`;
      let extraClass = '';
      if (view.champion) {
        statusLabel = `🏆 ${view.champion}`;
        extraClass = 'done';
      } else if (b.matches.p1.winner || b.matches.p2.winner || b.matches.sf1.winner || b.matches.sf2.winner) {
        statusLabel = 'Sedang Jalan';
      }

      return `
        <div class="standing-chip" data-jump-bracket="${c.id}" title="Lihat Bagan ${c.name}">
          <strong>${c.name}</strong>
          <span class="standing-status ${extraClass}">${statusLabel}</span>
        </div>
      `;
    }).join('');
  }

  function renderScheduleAndResults() {
    renderProgressStrip();
    renderHeroNextMatch();

    const filter = appState.activeHubFilter;

    // 1. Daftar Jadwal + Filter Hari ala Porsenigama
    const allDays = Array.from(new Set(appState.schedules.map((s) => s.day)));
    const dayPillsEl = document.getElementById('schedule-day-pills');
    if (dayPillsEl) {
      dayPillsEl.innerHTML = [
        `<button type="button" class="day-pill ${appState.activeScheduleDay === 'all' ? 'active' : ''}" data-day-filter="all">Semua Hari</button>`,
        ...allDays.map(
          (d) =>
            `<button type="button" class="day-pill ${
              appState.activeScheduleDay === d ? 'active' : ''
            }" data-day-filter="${d.replace(/"/g, '&quot;')}">${d}</button>`
        ),
      ].join('');
    }

    const filteredSch = appState.schedules.filter((s) => {
      const matchSport = filter === 'all' || s.sportId === filter;
      const matchDay = appState.activeScheduleDay === 'all' || s.day === appState.activeScheduleDay;
      return matchSport && matchDay;
    });

    const schList = document.getElementById('schedule-list');
    if (filteredSch.length === 0) {
      schList.innerHTML = `<div class="parchment-card">Belum ada jadwal pertandingan untuk cabang ini.</div>`;
    } else {
      schList.innerHTML = filteredSch
        .map((s) => {
          const comp = getCompetition(s.sportId);
          const statusCls =
            s.status === 'Berlangsung'
              ? 'live'
              : s.status === 'Selesai'
              ? 'finished'
              : 'upcoming';
          const scoreTag =
            s.scoreA !== '' && s.scoreB !== '' && s.scoreA !== null
              ? `<span class="sch-score-inline">${s.scoreA} – ${s.scoreB}</span>`
              : `<span class="sch-vs-pill">VS</span>`;
          return `
          <article class="schedule-card">
            <div class="sch-time-col">
              <strong>${s.time}</strong>
              <small>${s.day}</small>
            </div>
            <div class="sch-match-col">
              <div class="sch-badges">
                <span class="sport-chip">${comp.name}</span>
                <span class="round-chip">${s.round}</span>
              </div>
              <div class="sch-versus">
                <span>${s.teamA}</span>
                ${scoreTag}
                <span>${s.teamB}</span>
              </div>
            </div>
            <div class="sch-meta-col">
              <span class="status-pill ${statusCls}">
                ${s.status === 'Berlangsung' ? '● ' : ''}${s.status}
              </span>
              <span class="sch-venue">📍 ${s.venue}</span>
            </div>
          </article>
        `;
        })
        .join('');
    }

    // 2. Daftar Hasil (gabungan data awal + hasil live dari semua Bagan!)
    const dynamicResults = [];
    DATA.COMPETITIONS.forEach((comp) => {
      const b = appState.brackets[comp.id];
      const view = BRACKET.computeBracketView(b);
      ['p1', 'p2', 'sf1', 'sf2', 'final'].forEach((mid) => {
        const m = view[mid];
        if (m.winner && m.teamA && m.teamB) {
          dynamicResults.push({
            id: `live-${comp.id}-${mid}`,
            sportId: comp.id,
            round: m.label,
            date: 'Tersinkronisasi dari Bagan Live',
            teamA: m.teamA,
            teamB: m.teamB,
            scoreA: m.scoreA || '0',
            scoreB: m.scoreB || '0',
            winner: m.winner,
            mvp: m.mvp || '',
            note:
              mid === 'final'
                ? `🏆 ${m.winner === 'A' ? m.teamA : m.teamB} resmi menjadi JUARA 1 ${comp.name}!`
                : `${m.winner === 'A' ? m.teamA : m.teamB} lolos ke babak berikutnya; ${
                    m.winner === 'A' ? m.teamB : m.teamA
                  } gugur.`,
          });
        }
      });
    });

    // Hindari duplikasi dengan INITIAL_RESULTS
    const mergedResults = [...dynamicResults];
    appState.results.forEach((r) => {
      const dup = mergedResults.some(
        (d) => d.sportId === r.sportId && d.teamA === r.teamA && d.teamB === r.teamB
      );
      if (!dup) mergedResults.push(r);
    });

    const filteredRes =
      filter === 'all'
        ? mergedResults
        : mergedResults.filter((r) => r.sportId === filter);

    const resGrid = document.getElementById('results-grid');
    if (filteredRes.length === 0) {
      resGrid.innerHTML = `<div class="parchment-card">Belum ada hasil pertandingan tercatat untuk cabang ini. Input skor melalui menu Bagan 6 Tim!</div>`;
    } else {
      resGrid.innerHTML = filteredRes
        .map((r) => {
          const comp = getCompetition(r.sportId);
          const aWin = r.winner === 'A';
          return `
          <article class="result-card">
            <div class="result-head">
              <div class="sch-badges">
                <span class="sport-chip">${comp.name}</span>
                <span class="round-chip">${r.round}</span>
              </div>
              <small style="color:var(--ink-500);font-weight:700">${r.date}</small>
            </div>
            <div class="result-scoreboard">
              <div class="res-team ${aWin ? 'is-winner' : 'is-loser'}">
                <strong>${r.teamA}</strong>
                <span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? 'LOLOS ✓' : 'GUGUR ✕'}</span>
              </div>
              <div class="res-score-center">${r.scoreA} – ${r.scoreB}</div>
              <div class="res-team right ${!aWin ? 'is-winner' : 'is-loser'}">
                <strong>${r.teamB}</strong>
                <span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? 'LOLOS ✓' : 'GUGUR ✕'}</span>
              </div>
            </div>
            <div class="result-footer">
              ${r.mvp ? `<div class="result-mvp">⭐ MVP: ${r.mvp}</div>` : ''}
              <div>${r.note}</div>
            </div>
          </article>
        `;
        })
        .join('');
    }
  }

  // ==================== BAGAN PUBLIK 6 TIM ====================
  function renderPublicBracket() {
    const tabsEl = document.getElementById('public-bracket-tabs');
    tabsEl.innerHTML = DATA.COMPETITIONS.map(
      (c) => `
      <button type="button" class="sport-tab ${
        c.id === appState.activePublicBracketSport ? 'active' : ''
      }" data-public-bracket-sport="${c.id}">
        ${c.suit} ${c.name}
      </button>
    `
    ).join('');

    const sportId = appState.activePublicBracketSport;
    const state = appState.brackets[sportId];
    document.getElementById('public-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      sportId,
      state,
      { manualMode: false }
    );
  }

  // ==================== TECHNICAL MEETING: RODA 6 TIM & BAGAN LIVE ====================
  function getCurrentTMBracket() {
    return appState.brackets[appState.tmSport];
  }

  // Mencari slot kosong berikutnya untuk target otomatis
  function findNextEmptySlot(slots) {
    for (let i = 0; i < 6; i++) {
      if (!slots[i] || !slots[i].trim()) return i;
    }
    return -1;
  }

  // Mendapatkan daftar tim yang belum masuk ke bagan (untuk tampil di Roda Lingkaran)
  function getRemainingWheelItems(bState) {
    const placedSet = new Set(
      (bState.slots || []).map((s) => (s || '').trim().toLowerCase()).filter(Boolean)
    );
    const items = [];
    (bState.poolTeams || []).forEach((team, idx) => {
      const clean = (team || '').trim();
      if (clean && !placedSet.has(clean.toLowerCase())) {
        items.push({ name: clean, colorIndex: idx });
      }
    });
    return items;
  }

  function renderTMWorkspace() {
    const comp = getCompetition(appState.tmSport);
    const bState = getCurrentTMBracket();

    // Pastikan target slot valid
    if (
      appState.tmTargetSlot < 0 ||
      appState.tmTargetSlot > 5 ||
      (bState.slots[appState.tmTargetSlot] && bState.slots[appState.tmTargetSlot].trim())
    ) {
      appState.tmTargetSlot = findNextEmptySlot(bState.slots);
    }

    document.getElementById('tm-sport-select').value = appState.tmSport;
    document.getElementById('tm-sport-meta-label').textContent = `${comp.name} • ${comp.format}`;
    document.getElementById('tm-bracket-heading').textContent = `3. Bagan Sistem Gugur 6 Tim — ${comp.name}`;

    // Toggle UI mode Auto vs Manual
    document.getElementById('btn-tm-mode-auto').classList.toggle('active', appState.tmMode === 'auto');
    document.getElementById('btn-tm-mode-manual').classList.toggle('active', appState.tmMode === 'manual');
    document.getElementById('tm-bracket-mode-hint').textContent =
      appState.tmMode === 'auto'
        ? 'Mode Otomatis aktif — klik salah satu slot kosong di bagan untuk memilih target undian, atau putar roda langsung.'
        : 'Mode Manual aktif — pilih tim dari dropdown atau ketik langsung nama tim di setiap slot bagan.';

    // 1. Render 6 Input Tim
    const placedSet = new Set(
      (bState.slots || []).map((s) => (s || '').trim().toLowerCase()).filter(Boolean)
    );
    const inputsEl = document.getElementById('tm-team-inputs');
    inputsEl.innerHTML = bState.poolTeams
      .map((team, idx) => {
        const isDrawn = team.trim() && placedSet.has(team.trim().toLowerCase());
        const segColor = WHEEL.SEGMENT_COLORS[idx % WHEEL.SEGMENT_COLORS.length].bg;
        return `
        <div class="tm-team-field ${isDrawn ? 'is-drawn' : ''}">
          <span class="tm-color-dot" style="background:${segColor}"></span>
          <input
            type="text"
            class="tm-pool-input"
            data-pool-idx="${idx}"
            value="${(team || '').replace(/"/g, '&quot;')}"
            placeholder="Nama Tim ${idx + 1}"
            maxlength="28"
          />
          ${isDrawn ? '<span class="tm-drawn-check">✓</span>' : ''}
        </div>
      `;
      })
      .join('');

    // 2. Perbarui Roda Lingkaran
    const remaining = getRemainingWheelItems(bState);
    if (drawingWheel) {
      drawingWheel.setItems(remaining);
    }

    document.getElementById('tm-remaining-badge').textContent = `Sisa ${remaining.length} Tim`;
    const slotInfoEl = document.getElementById('tm-next-slot-info');
    if (appState.tmTargetSlot >= 0 && remaining.length > 0) {
      slotInfoEl.textContent = `Target Undian Berikutnya: ${BRACKET.SLOT_LABELS[appState.tmTargetSlot].title}`;
    } else if (remaining.length === 0) {
      slotInfoEl.textContent = 'Seluruh 6 tim telah masuk ke bagan! Siap bertanding 🏆';
    } else {
      slotInfoEl.textContent = 'Lengkapi nama 6 tim di atas terlebih dahulu.';
    }

    const spinBtn = document.getElementById('btn-spin-wheel');
    const autoAllBtn = document.getElementById('btn-auto-draw-all');
    const canSpin = remaining.length > 0 && appState.tmTargetSlot >= 0 && !appState.tmAutoDrawing;
    spinBtn.disabled = !canSpin;
    autoAllBtn.disabled = !canSpin;

    // 3. Render Bagan Live di Kolom Kanan
    document.getElementById('tm-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      appState.tmSport,
      bState,
      {
        manualMode: appState.tmMode === 'manual',
        activeTargetSlot: appState.tmMode === 'auto' ? appState.tmTargetSlot : -1,
        lastPlacedSlot: appState.tmLastPlacedSlot,
        compact: true,
      }
    );
  }

  function spinOneTeam(onAfterDone) {
    const bState = getCurrentTMBracket();
    const remaining = getRemainingWheelItems(bState);
    if (remaining.length === 0) {
      showToast('Semua tim sudah terundi ke dalam bagan!');
      return;
    }

    let targetSlot = appState.tmTargetSlot;
    if (targetSlot < 0 || (bState.slots[targetSlot] && bState.slots[targetSlot].trim())) {
      targetSlot = findNextEmptySlot(bState.slots);
    }
    if (targetSlot < 0) {
      showToast('Semua 6 slot bagan sudah penuh!');
      return;
    }

    const spinBtn = document.getElementById('btn-spin-wheel');
    const autoBtn = document.getElementById('btn-auto-draw-all');
    const annEl = document.getElementById('tm-draw-announcement');
    spinBtn.disabled = true;
    autoBtn.disabled = true;
    annEl.classList.remove('celebrate');
    annEl.innerHTML = `🎡 Memutar roda undian untuk <strong>${BRACKET.SLOT_LABELS[targetSlot].title}</strong>...`;

    drawingWheel.spin((winner) => {
      if (!winner) return;
      bState.slots[targetSlot] = winner.name;
      BRACKET.sanitizeDownstream(bState);
      appState.tmLastPlacedSlot = targetSlot;
      appState.tmTargetSlot = findNextEmptySlot(bState.slots);

      const slotMeta = BRACKET.SLOT_LABELS[targetSlot];
      SOUND.playWinFanfare(slotMeta.isBye);
      WHEEL.launchConfetti(slotMeta.isBye || appState.tmTargetSlot === -1);

      annEl.classList.add('celebrate');
      annEl.innerHTML = slotMeta.isBye
        ? `🌟 SELAMAT! <strong>${winner.name}</strong> meraih <strong>${slotMeta.title}</strong> (Langsung Semifinal!)`
        : `🎉 TERPILIH! <strong>${winner.name}</strong> resmi menempati <strong>${slotMeta.title}</strong>`;

      saveState();
      renderTMWorkspace();
      renderPublicBracket();
      renderScheduleAndResults();

      if (typeof onAfterDone === 'function') onAfterDone();
    });
  }

  function autoDrawAllRemaining() {
    const bState = getCurrentTMBracket();
    if (getRemainingWheelItems(bState).length === 0) return;

    appState.tmAutoDrawing = true;
    function step() {
      const curr = getCurrentTMBracket();
      if (getRemainingWheelItems(curr).length === 0 || findNextEmptySlot(curr.slots) === -1) {
        appState.tmAutoDrawing = false;
        renderTMWorkspace();
        showToast('Seluruh 6 tim berhasil diundi otomatis ke bagan!');
        return;
      }
      spinOneTeam(() => {
        setTimeout(step, 950);
      });
    }
    step();
  }

  // ==================== MODALS: GUIDEBOOK, REGISTER, SCORE, SCHEDULE ====================
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function openGuidebookModal(sportId) {
    const comp = getCompetition(sportId);
    appState.currentGuidebookSport = comp.id;
    document.getElementById('gb-kicker').textContent = `BUKU PANDUAN RESMI • ${comp.category.toUpperCase()}`;
    document.getElementById('gb-title').textContent = `Guidebook ${comp.name}`;

    document.getElementById('gb-body').innerHTML = `
      <p style="margin-top:0;font-weight:600;color:var(--crimson-600)">${comp.tagline}</p>
      <div class="gb-grid-info">
        <div class="gb-info-item"><small>Format Pertandingan</small><strong>${comp.format}</strong></div>
        <div class="gb-info-item"><small>Jumlah Pemain</small><strong>${comp.rosterSize}</strong></div>
        <div class="gb-info-item"><small>Biaya Pendaftaran</small><strong>${comp.registrationFee}</strong></div>
        <div class="gb-info-item"><small>Total Hadiah</small><strong>${comp.prizePool}</strong></div>
        <div class="gb-info-item"><small>Lokasi Arena</small><strong>${comp.venue}</strong></div>
        <div class="gb-info-item"><small>Narahubung (CP)</small><strong>${comp.cpName} • ${comp.cpPhone}</strong></div>
      </div>

      <div class="gb-section">
        <h4>1. Gambaran Umum</h4>
        <p>${comp.guidebook.overview}</p>
      </div>

      <div class="gb-section">
        <h4>2. Sistem Pertandingan (6 Tim Sistem Gugur)</h4>
        <p>${comp.guidebook.system}</p>
        <p><b>Durasi / Format Skor:</b> ${comp.guidebook.duration}</p>
      </div>

      <div class="gb-section">
        <h4>3. Persyaratan Peserta</h4>
        <ul>${comp.guidebook.requirements.map((item) => `<li>${item}</li>`).join('')}</ul>
      </div>

      <div class="gb-section">
        <h4>4. Perlengkapan Wajib</h4>
        <p>${comp.guidebook.equipment}</p>
      </div>

      <div class="gb-section">
        <h4>5. Peraturan Khusus ${comp.name}</h4>
        <ol>${comp.rules.map((r) => `<li>${r}</li>`).join('')}</ol>
      </div>
    `;
    openModal('modal-guidebook');
  }

  function updateRegSportSummary(sportId) {
    const comp = getCompetition(sportId);
    document.getElementById('reg-sport-summary').innerHTML = `
      <span><b>Format:</b> ${comp.format}</span>
      <span><b>Skuad:</b> ${comp.rosterSize}</span>
      <span><b>Biaya:</b> ${comp.registrationFee}</span>
      <span><b>CP:</b> ${comp.cpName} (${comp.cpPhone})</span>
    `;
  }

  function openRegisterModal(sportId) {
    const select = document.getElementById('reg-sport');
    if (sportId) select.value = sportId;
    updateRegSportSummary(select.value);
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('reg-success-box').classList.add('hidden');
    openModal('modal-register');
  }

  function openScoreModal(sportId, matchId) {
    const bState = appState.brackets[sportId];
    const view = BRACKET.computeBracketView(bState);
    const m = view[matchId];
    if (!m || !m.teamA || !m.teamB) return;

    const comp = getCompetition(sportId);
    appState.editingScoreContext = { sportId, matchId };

    document.getElementById('score-modal-kicker').textContent = `${comp.name.toUpperCase()} • ${m.label.toUpperCase()}`;
    document.getElementById('score-team-a-name').textContent = m.teamA;
    document.getElementById('score-team-b-name').textContent = m.teamB;
    document.getElementById('winner-label-a').textContent = `${m.teamA} Menang`;
    document.getElementById('winner-label-b').textContent = `${m.teamB} Menang`;

    const inputA = document.getElementById('score-input-a');
    const inputB = document.getElementById('score-input-b');
    inputA.value = m.scoreA || '';
    inputB.value = m.scoreB || '';
    document.getElementById('score-mvp').value = m.mvp || '';

    const radios = document.querySelectorAll('input[name="match-winner"]');
    radios.forEach((r) => {
      r.checked = r.value === m.winner;
    });

    openModal('modal-score');
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    // Mobile menu toggle
    const navToggle = document.getElementById('nav-toggle');
    const navLinks = document.getElementById('nav-links');
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => navLinks.classList.remove('open'));
    });

    // Tombol Daftar Navbar & Hero
    document.getElementById('btn-open-register-nav').addEventListener('click', () => openRegisterModal());
    document.getElementById('btn-hero-register').addEventListener('click', () => openRegisterModal());

    // Filter Kategori 7 Cabang Lomba
    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SOUND.playClick();
        appState.activeCategory = btn.getAttribute('data-cat-filter');
        document.querySelectorAll('[data-cat-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderCompetitions();
      });
    });

    // Delegasi Klik Global (Kartu Lomba, Guidebook, Daftar, Bagan, Input Skor, FAQ, Modal Close)
    document.addEventListener('click', (e) => {
      const gbTrigger = e.target.closest('[data-open-guidebook]');
      if (gbTrigger) {
        SOUND.playClick();
        openGuidebookModal(gbTrigger.getAttribute('data-open-guidebook'));
        return;
      }

      const regTrigger = e.target.closest('[data-open-register]');
      if (regTrigger) {
        SOUND.playClick();
        openRegisterModal(regTrigger.getAttribute('data-open-register'));
        return;
      }

      const jumpBracket = e.target.closest('[data-jump-bracket]');
      if (jumpBracket) {
        SOUND.playClick();
        const sid = jumpBracket.getAttribute('data-jump-bracket');
        appState.activePublicBracketSport = sid;
        renderPublicBracket();
        document.getElementById('bagan').scrollIntoView({ behavior: 'smooth' });
        return;
      }

      const rulesTab = e.target.closest('[data-rules-sport]');
      if (rulesTab) {
        SOUND.playClick();
        appState.activeRulesSport = rulesTab.getAttribute('data-rules-sport');
        renderRulesSection();
        return;
      }

      const pubBracketTab = e.target.closest('[data-public-bracket-sport]');
      if (pubBracketTab) {
        SOUND.playClick();
        appState.activePublicBracketSport = pubBracketTab.getAttribute('data-public-bracket-sport');
        renderPublicBracket();
        return;
      }

      const dayPill = e.target.closest('[data-day-filter]');
      if (dayPill) {
        SOUND.playClick();
        appState.activeScheduleDay = dayPill.getAttribute('data-day-filter');
        renderScheduleAndResults();
        return;
      }

      const scoreTrigger = e.target.closest('[data-open-score]');
      if (scoreTrigger) {
        SOUND.playClick();
        openScoreModal(
          scoreTrigger.getAttribute('data-sport'),
          scoreTrigger.getAttribute('data-open-score')
        );
        return;
      }

      // Klik slot pada bagan TM untuk memilih target undian tertentu
      const pickSlot = e.target.closest('#tm-bracket-container [data-pick-slot]');
      if (pickSlot && appState.tmMode === 'auto') {
        const idx = Number(pickSlot.getAttribute('data-pick-slot'));
        const bState = getCurrentTMBracket();
        if (!bState.slots[idx] || !bState.slots[idx].trim()) {
          appState.tmTargetSlot = idx;
          renderTMWorkspace();
          showToast(`Target undian diarahkan ke ${BRACKET.SLOT_LABELS[idx].title}`);
        }
        return;
      }

      // FAQ accordion
      const faqBtn = e.target.closest('.faq-q');
      if (faqBtn) {
        faqBtn.closest('.faq-item').classList.toggle('open');
        return;
      }

      // Close modal button or backdrop click
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.getAttribute('data-close-modal'));
        return;
      }
      if (e.target.classList.contains('modal-backdrop')) {
        closeModal(e.target.id);
      }
    });

    // Tombol Buka Guidebook dari Seksi Peraturan
    document.getElementById('btn-rules-open-guidebook').addEventListener('click', () => {
      openGuidebookModal(appState.activeRulesSport);
    });

    // Guidebook Modal actions
    document.getElementById('btn-gb-go-register').addEventListener('click', () => {
      closeModal('modal-guidebook');
      openRegisterModal(appState.currentGuidebookSport);
    });
    document.getElementById('btn-print-guidebook').addEventListener('click', () => {
      document.body.classList.add('printing-guidebook');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-guidebook'), 400);
    });

    // Registration Form
    document.getElementById('reg-sport').addEventListener('change', (e) => {
      updateRegSportSummary(e.target.value);
    });

    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const sportId = document.getElementById('reg-sport').value;
      const comp = getCompetition(sportId);
      const teamName = document.getElementById('reg-team-name').value.trim();
      const captain = document.getElementById('reg-captain').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const members = document.getElementById('reg-members').value.trim();

      appState.registrations.push({
        id: 'reg-' + Date.now(),
        sportId,
        teamName,
        captain,
        phone,
        members,
        createdAt: new Date().toLocaleString('id-ID'),
      });

      // Bonus cerdas: Jika di slot pool TM cabang tersebut ada slot kosong, tawarkan masuk pool!
      const bState = appState.brackets[sportId];
      const emptyPoolIdx = bState.poolTeams.findIndex((t) => !t || !t.trim());
      if (emptyPoolIdx !== -1) {
        bState.poolTeams[emptyPoolIdx] = teamName;
      }
      saveState();
      renderTMWorkspace();

      const waText = encodeURIComponent(
        `Halo Panitia ${DATA.EVENT_INFO.name}!\nSaya mendaftarkan tim:\n- Cabang: ${comp.name}\n- Nama Tim: ${teamName}\n- Kapten/Manajer: ${captain}\n- WA: ${phone}\n- Anggota: ${members}`
      );
      const waLink = `https://wa.me/${DATA.EVENT_INFO.contactWhatsapp}?text=${waText}`;

      document.getElementById('register-form').classList.add('hidden');
      const box = document.getElementById('reg-success-box');
      box.classList.remove('hidden');
      box.innerHTML = `
        <h4>🎉 Pendaftaran Tim "${teamName}" Berhasil Tercatat!</h4>
        <p>Cabang Lomba: <b>${comp.name}</b> • Kapten: <b>${captain}</b></p>
        <p style="font-size:0.86rem">Silakan kirim konfirmasi berkas &amp; bukti pendaftaran ke Koordinator Cabang melalui WhatsApp di bawah ini.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px">
          <a href="${waLink}" target="_blank" rel="noopener" class="btn-coral">💬 Konfirmasi via WhatsApp</a>
          <button type="button" class="btn-emerald-sm" id="btn-reg-another">Daftar Tim Lain</button>
        </div>
      `;
      SOUND.playWinFanfare(false);
      WHEEL.launchConfetti(false);
      document.getElementById('btn-reg-another').addEventListener('click', () => {
        document.getElementById('register-form').reset();
        openRegisterModal(sportId);
      });
    });

    // Tab Jadwal vs Hasil + Filter
    document.querySelectorAll('[data-hub-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        SOUND.playClick();
        const target = tab.getAttribute('data-hub-tab');
        appState.activeHubTab = target;
        document.querySelectorAll('[data-hub-tab]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('hub-schedule-panel').classList.toggle('active', target === 'schedule');
        document.getElementById('hub-results-panel').classList.toggle('active', target === 'results');
      });
    });

    document.getElementById('hub-sport-filter').addEventListener('change', (e) => {
      appState.activeHubFilter = e.target.value;
      renderScheduleAndResults();
    });

    // Tambah Jadwal Panitia
    document.getElementById('btn-open-add-schedule').addEventListener('click', () => {
      openModal('modal-add-schedule');
    });

    document.getElementById('add-schedule-form').addEventListener('submit', (e) => {
      e.preventDefault();
      appState.schedules.unshift({
        id: 'sch-' + Date.now(),
        sportId: document.getElementById('sch-sport').value,
        round: document.getElementById('sch-round').value,
        day: document.getElementById('sch-day').value.trim(),
        time: document.getElementById('sch-time').value.trim(),
        venue: document.getElementById('sch-venue').value.trim(),
        teamA: document.getElementById('sch-team-a').value.trim(),
        teamB: document.getElementById('sch-team-b').value.trim(),
        status: document.getElementById('sch-status').value,
        scoreA: '',
        scoreB: '',
      });
      saveState();
      renderScheduleAndResults();
      closeModal('modal-add-schedule');
      e.target.reset();
      showToast('Jadwal baru berhasil ditambahkan!');
    });

    // Form Input Skor Bagan
    const scoreAInput = document.getElementById('score-input-a');
    const scoreBInput = document.getElementById('score-input-b');
    function autoPickWinnerByScore() {
      const a = Number(scoreAInput.value);
      const b = Number(scoreBInput.value);
      if (!Number.isNaN(a) && !Number.isNaN(b) && scoreAInput.value !== '' && scoreBInput.value !== '') {
        if (a > b) document.querySelector('input[name="match-winner"][value="A"]').checked = true;
        else if (b > a) document.querySelector('input[name="match-winner"][value="B"]').checked = true;
      }
    }
    scoreAInput.addEventListener('input', autoPickWinnerByScore);
    scoreBInput.addEventListener('input', autoPickWinnerByScore);

    document.getElementById('score-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!appState.editingScoreContext) return;
      const { sportId, matchId } = appState.editingScoreContext;
      const bState = appState.brackets[sportId];
      const checked = document.querySelector('input[name="match-winner"]:checked');
      if (!checked) return;

      bState.matches[matchId] = {
        scoreA: scoreAInput.value,
        scoreB: scoreBInput.value,
        winner: checked.value,
        mvp: document.getElementById('score-mvp').value.trim(),
      };
      BRACKET.sanitizeDownstream(bState);
      saveState();

      if (matchId === 'final') {
        SOUND.playWinFanfare(true);
        WHEEL.launchConfetti(true);
      } else {
        SOUND.playWinFanfare(false);
      }

      renderPublicBracket();
      renderTMWorkspace();
      renderScheduleAndResults();
      closeModal('modal-score');
      showToast('Skor tersimpan! Pemenang melaju & tim lawan otomatis GUGUR.');
    });

    document.getElementById('btn-clear-match-score').addEventListener('click', () => {
      if (!appState.editingScoreContext) return;
      const { sportId, matchId } = appState.editingScoreContext;
      const bState = appState.brackets[sportId];
      bState.matches[matchId] = { scoreA: '', scoreB: '', winner: null };
      BRACKET.sanitizeDownstream(bState);
      saveState();
      renderPublicBracket();
      renderTMWorkspace();
      renderScheduleAndResults();
      closeModal('modal-score');
      showToast('Skor pertandingan direset.');
    });

    // ==================== TECHNICAL MEETING EVENTS ====================
    document.getElementById('tm-sport-select').addEventListener('change', (e) => {
      appState.tmSport = e.target.value;
      appState.tmLastPlacedSlot = -1;
      appState.tmTargetSlot = findNextEmptySlot(getCurrentTMBracket().slots);
      document.getElementById('tm-draw-announcement').classList.remove('celebrate');
      document.getElementById('tm-draw-announcement').innerHTML =
        'Siap mengundi <strong>' + getCompetition(appState.tmSport).name + '</strong>!';
      renderTMWorkspace();
    });

    document.querySelectorAll('[data-tm-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SOUND.playClick();
        appState.tmMode = btn.getAttribute('data-tm-mode');
        renderTMWorkspace();
      });
    });

    // Input live 6 nama tim peserta TM
    document.getElementById('tm-team-inputs').addEventListener('input', (e) => {
      const inp = e.target.closest('.tm-pool-input');
      if (!inp) return;
      const idx = Number(inp.getAttribute('data-pool-idx'));
      const bState = getCurrentTMBracket();
      bState.poolTeams[idx] = inp.value;
      saveState();
      const remaining = getRemainingWheelItems(bState);
      if (drawingWheel) drawingWheel.setItems(remaining);
      document.getElementById('tm-remaining-badge').textContent = `Sisa ${remaining.length} Tim`;
      document.getElementById('btn-spin-wheel').disabled = remaining.length === 0 || appState.tmTargetSlot < 0;
      document.getElementById('btn-auto-draw-all').disabled = remaining.length === 0 || appState.tmTargetSlot < 0;
    });

    // Edit manual langsung pada bagan TM (dropdown maupun ketik manual)
    document.getElementById('tm-bracket-container').addEventListener('change', (e) => {
      const ctrl = e.target.closest('.bk-slot-select, .bk-slot-input');
      if (!ctrl) return;
      const sid = ctrl.getAttribute('data-sport');
      const slotIdx = Number(ctrl.getAttribute('data-slot'));
      appState.brackets[sid].slots[slotIdx] = ctrl.value.trim();
      BRACKET.sanitizeDownstream(appState.brackets[sid]);
      saveState();
      renderTMWorkspace();
      renderPublicBracket();
      renderScheduleAndResults();
    });

    document.getElementById('tm-bracket-container').addEventListener('input', (e) => {
      const inp = e.target.closest('.bk-slot-input');
      if (!inp) return;
      const sid = inp.getAttribute('data-sport');
      const slotIdx = Number(inp.getAttribute('data-slot'));
      appState.brackets[sid].slots[slotIdx] = inp.value;
      BRACKET.sanitizeDownstream(appState.brackets[sid]);
      saveState();
      renderPublicBracket();
      renderScheduleAndResults();
    });

    // Tombol Roda & Canvas klik langsung
    document.getElementById('btn-spin-wheel').addEventListener('click', () => spinOneTeam());
    document.getElementById('drawing-wheel-canvas').addEventListener('click', () => {
      if (!document.getElementById('btn-spin-wheel').disabled) spinOneTeam();
    });
    document.getElementById('btn-auto-draw-all').addEventListener('click', () => autoDrawAllRemaining());

    document.getElementById('btn-reset-slots-only').addEventListener('click', () => {
      const bState = getCurrentTMBracket();
      bState.slots = ['', '', '', '', '', ''];
      bState.matches = DATA.createEmptyBracket().matches;
      appState.tmTargetSlot = 0;
      appState.tmLastPlacedSlot = -1;
      saveState();
      renderTMWorkspace();
      renderPublicBracket();
      renderScheduleAndResults();
      showToast('Slot bagan dikosongkan. Siap mengundi ulang 6 tim!');
    });

    document.getElementById('btn-tm-fill-sample').addEventListener('click', () => {
      const comp = getCompetition(appState.tmSport);
      const bState = getCurrentTMBracket();
      bState.poolTeams = [...comp.defaultTeams];
      saveState();
      renderTMWorkspace();
      showToast('6 nama tim contoh diisi.');
    });

    document.getElementById('btn-tm-shuffle-pool').addEventListener('click', () => {
      const bState = getCurrentTMBracket();
      for (let i = bState.poolTeams.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bState.poolTeams[i], bState.poolTeams[j]] = [bState.poolTeams[j], bState.poolTeams[i]];
      }
      saveState();
      renderTMWorkspace();
      showToast('Urutan tim pada roda diacak!');
    });

    document.getElementById('btn-tm-clear-all').addEventListener('click', () => {
      appState.brackets[appState.tmSport] = DATA.createEmptyBracket(['', '', '', '', '', '']);
      appState.tmTargetSlot = 0;
      appState.tmLastPlacedSlot = -1;
      saveState();
      renderTMWorkspace();
      renderPublicBracket();
      renderScheduleAndResults();
      showToast('Daftar tim dan bagan cabor ini dikosongkan.');
    });

    // Suara ON/OFF
    document.getElementById('btn-tm-sound').addEventListener('click', (e) => {
      const nextMuted = !SOUND.isMuted();
      SOUND.setMuted(nextMuted);
      e.currentTarget.textContent = nextMuted ? '🔇 Suara: OFF' : '🔊 Suara: ON';
    });

    // Mode Layar Penuh Proyektor TM
    document.getElementById('btn-tm-fullscreen').addEventListener('click', (e) => {
      const sec = document.getElementById('drawing-tm');
      const isFs = sec.classList.toggle('is-fullscreen');
      e.currentTarget.textContent = isFs ? '✕ Keluar Layar Penuh' : '🖥️ Layar Penuh TM';
      if (drawingWheel) setTimeout(() => drawingWheel.resize(), 80);
    });

    // Cetak Bagan TM
    document.getElementById('btn-tm-print').addEventListener('click', () => {
      document.body.classList.add('printing-tm');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-tm'), 400);
    });

    // Export & Import JSON Backup Technical Meeting
    document.getElementById('btn-tm-export').addEventListener('click', () => {
      const blob = new Blob(
        [
          JSON.stringify(
            {
              event: DATA.EVENT_INFO.name,
              exportedAt: new Date().toISOString(),
              brackets: appState.brackets,
              schedules: appState.schedules,
              results: appState.results,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-bagan-olimpiade-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON bagan & hasil berhasil diunduh!');
    });

    document.getElementById('input-tm-import').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed.brackets) appState.brackets = parsed.brackets;
          if (parsed.schedules) appState.schedules = parsed.schedules;
          if (parsed.results) appState.results = parsed.results;
          saveState();
          renderTMWorkspace();
          renderPublicBracket();
          renderScheduleAndResults();
          showToast('Data bagan JSON berhasil dimuat!');
        } catch {
          showToast('File JSON tidak valid.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Scroll Spy Navbar Active Link
    const sections = ['beranda', 'tentang', 'lomba', 'peraturan', 'jadwal-hasil', 'bagan', 'drawing-tm', 'faq'];
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY + 130;
      let current = 'beranda';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) current = id;
      }
      document.querySelectorAll('.nav-link').forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
      });
    });
  }

  // ==================== BOOTSTRAP APLIKASI ====================
  function init() {
    loadState();
    initStaticContent();
    startCountdown();
    renderCompetitions();
    renderRulesSection();
    renderScheduleAndResults();
    renderPublicBracket();

    const canvas = document.getElementById('drawing-wheel-canvas');
    const pointer = document.getElementById('wheel-pointer');
    drawingWheel = new WHEEL.DrawingWheel(canvas, pointer);
    renderTMWorkspace();

    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
