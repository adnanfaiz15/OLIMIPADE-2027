/* ============================================================================
 * CONTROLLER WEB PUBLISH OLIMIPADE 2027 FMIPA (V4: FULL READ-ONLY + CLOUD LIVE)
 * - Page 1: WELCOME OLIMIPADE 2027 + 3-Fase Otomatis (Countdown / Sedang Berlangsung / Juara Umum)
 * - Page 2: Tentang & Maskot ARUNA
 * - Page 3: 7 Kartu Lomba (Guidebook + Daftar dinamis sesuai interval) + Peraturan per Lomba
 * - Page 4: Jadwal Per Hari (Terdekat) + Full Jadwal (Filter Cabor & Status) + Hasil
 * - Bagan 6 Tim + Juara 3 (Read-Only)
 * - Page 5: Perolehan Medali Prodi (A-Z saat 0; 5/3/2 poin + Efek Visual Emas/Perak/Perunggu)
 * - Page 6: Berita OLIMIPADE dari Web Panitia
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const VALID_VIEWS = ['beranda', 'tentang', 'lomba', 'jadwal', 'bagan', 'medali', 'berita'];
  const CLOUD_URL_OVERRIDE_KEY = 'olimpiade_2027_cloud_url';

  const pubState = {
    currentView: 'beranda',
    settings: JSON.parse(JSON.stringify(DATA.INITIAL_SETTINGS)),
    prodis: JSON.parse(JSON.stringify(DATA.INITIAL_PRODIS)),
    competitions: JSON.parse(JSON.stringify(DATA.INITIAL_COMPETITIONS)),
    generalRules: JSON.parse(JSON.stringify(DATA.INITIAL_GENERAL_RULES)),
    brackets: DATA.createInitialBrackets(DATA.INITIAL_COMPETITIONS, DATA.INITIAL_PRODIS),
    days: JSON.parse(JSON.stringify(DATA.INITIAL_DAYS)),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    news: JSON.parse(JSON.stringify(DATA.INITIAL_NEWS)),
    lastSyncStamp: 0,

    activeCategory: 'all',
    activeRulesSport: DATA.INITIAL_COMPETITIONS[0].id,
    activePublicBracketSport: DATA.INITIAL_COMPETITIONS[0].id,
    activeHubTab: 'daily', // 'daily' | 'full' | 'results'
    activeHubFilter: 'all',
    activeStatusFilter: 'all',
    activeScheduleDayId: 'all',
    medalSearch: '',
    activeNewsCat: 'all',
    currentGuidebookSport: DATA.INITIAL_COMPETITIONS[0].id,
  };

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getComp(id) {
    return pubState.competitions.find((c) => c.id === id) || pubState.competitions[0];
  }

  function formatDateID(iso, withTime = false) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? `${iso}T12:00:00+07:00` : iso;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return iso || '—';
    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    return d.toLocaleDateString('id-ID', opts) + (withTime ? ' WIB' : '');
  }

  function formatDayShort(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso || '';
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  }

  function isRegistrationOpen() {
    const now = Date.now();
    const openMs = new Date(pubState.settings.regOpenDate).getTime();
    const closeMs = new Date(pubState.settings.regCloseDate).getTime();
    if (Number.isNaN(openMs) || Number.isNaN(closeMs)) return false;
    return now >= openMs && now <= closeMs;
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
    }, 3200);
  }

  // ==================== CLOUD & LOCAL LIVE SYNC ====================
  function normalizeBracket(raw) {
    const base = DATA.createEmptyBracket(pubState.prodis);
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

  function applyIncomingState(parsed, notify = false) {
    if (!parsed || typeof parsed !== 'object') return false;
    if (parsed.updatedAt && parsed.updatedAt <= pubState.lastSyncStamp) return false;
    if (parsed.updatedAt) pubState.lastSyncStamp = parsed.updatedAt;

    if (parsed.settings && typeof parsed.settings === 'object') {
      pubState.settings = { ...pubState.settings, ...parsed.settings };
    }
    if (Array.isArray(parsed.prodis) && parsed.prodis.length > 0) {
      pubState.prodis = parsed.prodis;
    }
    if (Array.isArray(parsed.competitions) && parsed.competitions.length > 0) {
      pubState.competitions = parsed.competitions.map((c) => {
        const def = DATA.INITIAL_COMPETITIONS.find((d) => d.id === c.id) || {};
        return { ...def, ...c, rules: Array.isArray(c.rules) ? c.rules : (def.rules || []) };
      });
    }
    if (Array.isArray(parsed.generalRules) && parsed.generalRules.length > 0) {
      pubState.generalRules = parsed.generalRules;
    }
    if (parsed.brackets && typeof parsed.brackets === 'object') {
      pubState.competitions.forEach((c) => {
        pubState.brackets[c.id] = normalizeBracket(parsed.brackets[c.id]);
      });
    }
    pubState.days = Array.isArray(parsed.days) ? parsed.days : [];
    pubState.schedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
    pubState.news = Array.isArray(parsed.news) ? parsed.news : [];

    renderAll();
    if (notify) showToast('🔴 Update terbaru dari Panitia otomatis diterapkan!');
    return true;
  }

  function getCloudUrl() {
    const saved = localStorage.getItem(CLOUD_URL_OVERRIDE_KEY);
    return (saved && saved.trim()) || (DATA.ADMIN_CONFIG.cloudSyncUrl || '').trim();
  }

  function syncFromLocal(notify = false) {
    try {
      const raw = localStorage.getItem(DATA.SHARED_STORAGE_KEY);
      if (raw) applyIncomingState(JSON.parse(raw), notify);
    } catch {}
  }

  async function syncFromCloud(notify = false) {
    const url = getCloudUrl();
    const pill = document.getElementById('sync-status-pill');
    if (!url) return;
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.schemaVersion === 4) {
        applyIncomingState(json, notify);
        if (pill) pill.textContent = '☁️ Cloud Live Real-Time';
      }
    } catch {
      if (pill) pill.textContent = '🟢 Live Sync';
    }
  }

  // ==================== RESOLVE JADWAL OTOMATIS TERHUBUNG BAGAN ====================
  function resolveScheduleItem(s) {
    const copy = { ...s };
    if (s.linkedMatchId && pubState.brackets[s.sportId]) {
      const view = BRACKET.computeBracketView(pubState.brackets[s.sportId]);
      const m = view[s.linkedMatchId];
      if (m) {
        copy.teamA = m.teamA || copy.teamA || m.placeholderA || 'Menunggu Tim';
        copy.teamB = m.teamB || copy.teamB || m.placeholderB || 'Menunggu Tim';
        copy.round = m.label || copy.round;
        if (m.winner) {
          copy.status = 'Selesai';
          copy.scoreA = m.scoreA !== '' ? m.scoreA : copy.scoreA;
          copy.scoreB = m.scoreB !== '' ? m.scoreB : copy.scoreB;
        }
      }
    }
    return copy;
  }

  function getSortedSchedules() {
    return pubState.schedules
      .map(resolveScheduleItem)
      .sort((a, b) => {
        const dtA = new Date(`${a.dateIso || '2099-12-31'}T${(a.time || '23:59').slice(0, 5)}:00+07:00`).getTime();
        const dtB = new Date(`${b.dateIso || '2099-12-31'}T${(b.time || '23:59').slice(0, 5)}:00+07:00`).getTime();
        return dtA - dtB;
      });
  }

  // ==================== ROUTING PER TAMPILAN ====================
  function switchView(viewId, updateHash = true) {
    const target = VALID_VIEWS.includes(viewId) ? viewId : 'beranda';
    pubState.currentView = target;
    document.querySelectorAll('.app-view').forEach((sec) => {
      sec.classList.toggle('active', sec.getAttribute('data-view-id') === target);
    });
    document.querySelectorAll('.nav-link[data-go-view]').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-go-view') === target);
    });
    document.getElementById('nav-links').classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
  }

  // ==================== PAGE 1: 3-FASE DINAMIS + TOMBOL DAFTAR INTERVAL ====================
  function renderRegistrationButtonState() {
    const open = isRegistrationOpen();
    const navBtn = document.getElementById('btn-open-register-nav');
    if (navBtn) navBtn.classList.toggle('hidden', !open);
  }

  function renderHeroPhaseCard() {
    renderRegistrationButtonState();
    const wrap = document.getElementById('hero-phase-wrapper');
    if (!wrap) return;

    const now = Date.now();
    const openMs = new Date(pubState.settings.openingDate).getTime();
    const closeMs = new Date(pubState.settings.closingDate).getTime();

    if (now < openMs) {
      // FASE 1: SEBELUM OPENING CEREMONY -> COUNTDOWN H-
      const diff = Math.max(0, openMs - now);
      const days = String(Math.floor(diff / 86400000)).padStart(2, '0');
      const hours = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
      const minutes = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
      const seconds = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');

      wrap.innerHTML = `
        <div class="countdown-panel phase-countdown">
          <div class="countdown-header">
            <span class="cd-label">⏳ HITUNG MUNDUR H- OPENING CEREMONY</span>
            <span class="cd-date-badge">${formatDateID(pubState.settings.openingDate, true)}</span>
          </div>
          <div class="countdown-grid">
            <div class="cd-box"><span class="cd-num">${days}</span><small>Hari</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box"><span class="cd-num">${hours}</span><small>Jam</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box"><span class="cd-num">${minutes}</span><small>Menit</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box cd-box-sec"><span class="cd-num">${seconds}</span><small>Detik</small></div>
          </div>
          <div class="phase-sub-dates">
            <span>📅 Pelaksanaan: <b>${formatDateID(pubState.settings.openingDate)} – ${formatDateID(pubState.settings.closingDate)}</b></span>
          </div>
        </div>
      `;
    } else if (now >= openMs && now <= closeMs) {
      // FASE 2: TURNAMEN SEDANG BERLANGSUNG
      wrap.innerHTML = `
        <div class="phase-live-card">
          <div class="phase-live-pill"><span class="live-pulse-dot"></span> TURNAMEN AKTIF</div>
          <h2 class="phase-live-title">🔥 SEDANG BERLANGSUNG</h2>
          <div class="phase-date-range">
            ${formatDateID(pubState.settings.openingDate)} — ${formatDateID(pubState.settings.closingDate)}
          </div>
          <p class="phase-live-note">Dukung kontingen prodimu &amp; pantau perolehan medali serta skor secara real-time!</p>
        </div>
      `;
    } else {
      // FASE 3: SETELAH CLOSING CEREMONY -> KOMPETISI SELESAI + JUARA UMUM PRODI
      const standings = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
      const anyMedal = standings.some((p) => p.total > 0);
      const champ = standings[0];

      wrap.innerHTML = `
        <div class="phase-finished-card">
          <div class="phase-trophy-float">🏆</div>
          <span class="phase-done-pill">✨ KOMPETISI SELESAI ✨</span>
          <h2 class="phase-champ-headline">
            ${anyMedal && champ ? `JUARA UMUM: PRODI ${escapeHtml(champ.name).toUpperCase()}` : 'KOMPETISI SELESAI'}
          </h2>
          ${
            anyMedal && champ
              ? `<div class="phase-champ-medals">
                   <span>🥇 ${champ.gold} Emas</span>
                   <span>🥈 ${champ.silver} Perak</span>
                   <span>🥉 ${champ.bronze} Perunggu</span>
                   <span class="champ-pt-pill">${champ.points} Poin</span>
                 </div>`
              : `<p class="phase-live-note">Terima kasih atas partisipasi seluruh Prodi FMIPA pada ${formatDateID(pubState.settings.openingDate)} – ${formatDateID(pubState.settings.closingDate)}!</p>`
          }
        </div>
      `;
    }
  }

  function renderHeroAndTicker() {
    const s = pubState.settings;
    document.getElementById('nav-event-short').textContent = s.shortName || 'OLIMIPADE';
    document.getElementById('nav-event-sub').textContent = `${(s.eventName || '').replace(s.shortName || '', '').trim() || '2027'} • FMIPA`;
    document.getElementById('hero-welcome-heading').textContent = s.welcomeHeading || 'WELCOME OLIMIPADE 2027';
    document.getElementById('hero-faculty-subtitle').textContent = s.facultySubtitle || 'Kompetisi Olahraga Fakultas Matematika dan Ilmu Pengetahuan Alam';
    document.getElementById('footer-event-name').textContent = s.eventName || 'OLIMIPADE 2027';
    document.getElementById('footer-event-tagline').textContent = s.facultySubtitle || '';
    document.getElementById('hero-news-count').textContent = `${pubState.news.length} Berita`;

    document.getElementById('footer-contact-list').innerHTML = `
      <li>📍 ${escapeHtml(s.location)}</li>
      <li>📧 ${escapeHtml(s.contactEmail)}</li>
      <li>💬 WhatsApp: ${escapeHtml(s.contactWhatsappDisplay)}</li>
      <li>📸 Instagram: ${escapeHtml(s.instagram)}</li>
    `;

    const standings = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
    const hasMedals = standings.some((p) => p.total > 0);
    if (hasMedals && standings[0]) {
      document.getElementById('hero-leader-code').textContent = `🥇 ${standings[0].code}`;
      document.getElementById('hero-leader-label').textContent = `${standings[0].name} • ${standings[0].points} Poin`;
    } else {
      document.getElementById('hero-leader-code').textContent = `${pubState.prodis.length} Prodi`;
      document.getElementById('hero-leader-label').textContent = 'FMIPA Siap Bertanding';
    }

    const sortedSch = getSortedSchedules();
    const live = sortedSch.find((x) => x.status === 'Berlangsung');
    const upcoming = sortedSch.find((x) => x.status === 'Akan Datang');
    const nextMatch = live || upcoming;
    const nextBox = document.getElementById('hero-next-match');

    if (nextMatch) {
      const comp = getComp(nextMatch.sportId);
      nextBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag">${live ? '● SEDANG BERLANGSUNG' : 'PERTANDINGAN TERDEKAT'} • ${escapeHtml(comp.name).toUpperCase()}</span>
          <strong>${escapeHtml(nextMatch.teamA)} vs ${escapeHtml(nextMatch.teamB)}</strong>
          <small>${escapeHtml(nextMatch.dayLabel || formatDayShort(nextMatch.dateIso))} • ${escapeHtml(nextMatch.time)} • ${escapeHtml(nextMatch.venue)}</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="jadwal">Lihat Jadwal →</button>
      `;
    } else {
      nextBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag prelaunch-tag">📅 JADWAL BELUM TERSEDIA</span>
          <strong>Pertandingan terdekat akan muncul setelah Technical Meeting</strong>
          <small>Cek Buku Panduan &amp; Peraturan 7 cabang lomba terlebih dahulu!</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="lomba">Buka Guidebook →</button>
      `;
    }

    const items = [
      `🏆 ${s.welcomeHeading} — ${s.facultySubtitle}`,
      isRegistrationOpen()
        ? `✨ PENDAFTARAN SEDANG DIBUKA sampai ${formatDateID(s.regCloseDate, true)}!`
        : `📅 Opening Ceremony: ${formatDateID(s.openingDate, true)}`,
      hasMedals && standings[0]
        ? `👑 Puncak Klasemen: Prodi ${standings[0].name} (${standings[0].points} Poin • 🥇${standings[0].gold} 🥈${standings[0].silver} 🥉${standings[0].bronze})`
        : `⚖️ Poin Medali Resmi: 🥇 Juara 1 = 5 Pt • 🥈 Juara 2 = 3 Pt • 🥉 Juara 3 = 2 Pt`,
      live ? `🔴 LIVE: ${getComp(live.sportId).name} — ${live.teamA} (${live.scoreA || 0}) vs (${live.scoreB || 0}) ${live.teamB}` : '',
    ].filter(Boolean);

    const html = items.map((t) => `<span class="ticker-item">${escapeHtml(t)}</span><span class="ticker-sep">✦</span>`).join('');
    document.getElementById('live-ticker-track').innerHTML = html + html;
  }

  // ==================== PAGE 2: TENTANG & MASKOT ====================
  function renderAboutAndMascot() {
    const st = DATA.EVENT_STATIC;
    document.getElementById('about-heading').textContent = st.about.heading;
    document.getElementById('about-lead').textContent = st.about.lead;
    document.getElementById('about-paragraphs').innerHTML = st.about.paragraphs.map((p) => `<p>${p}</p>`).join('');
    document.getElementById('theme-origin-title').textContent = st.themeOrigin.title;
    document.getElementById('theme-origin-story').textContent = st.themeOrigin.story;

    const pillarEmoji = { flame: '🔥', shield: '🛡️', sparkles: '🏆' };
    document.getElementById('about-pillars').innerHTML = st.about.pillars
      .map((pl) => `<div class="pillar-card"><div class="pillar-icon">${pillarEmoji[pl.icon] || '★'}</div><div><h4>${pl.title}</h4><span class="pillar-sub">${pl.subtitle}</span><p>${pl.desc}</p></div></div>`)
      .join('');

    const mSlot = document.getElementById('mascot-visual-slot');
    if (st.mascot.customImage && st.mascot.customImage.trim()) {
      mSlot.innerHTML = `<img src="${st.mascot.customImage}" alt="Maskot ${st.mascot.name}" class="mascot-custom-img" />`;
    } else {
      mSlot.innerHTML = ART.getMascotArunaSVG();
    }
    document.getElementById('mascot-name').textContent = st.mascot.name;
    document.getElementById('mascot-epithet').textContent = st.mascot.epithet;
    document.getElementById('mascot-origin-title').textContent = st.mascot.originTitle;
    document.getElementById('mascot-origin-story').textContent = st.mascot.originStory;
    document.getElementById('mascot-traits').innerHTML = st.mascot.traits
      .map((t) => `<div class="mascot-trait"><div><span class="trait-dot" style="background:${t.color}"></span><strong>${t.label}</strong></div><p>${t.desc}</p></div>`)
      .join('');
  }

  // ==================== PAGE 3: 7 KARTU LOMBA + PERATURAN ====================
  function renderCompetitionsAndRules() {
    const regOpen = isRegistrationOpen();
    const now = Date.now();
    const openMs = new Date(pubState.settings.regOpenDate).getTime();

    const descEl = document.getElementById('lomba-reg-status-desc');
    if (regOpen) {
      descEl.innerHTML = `✨ <strong>Pendaftaran SEDANG DIBUKA</strong> sampai <b>${formatDateID(pubState.settings.regCloseDate, true)}</b>! Klik <b>Buku Panduan</b> atau <b>Daftar</b> pada kartu lomba di bawah ini.`;
    } else if (now < openMs) {
      descEl.innerHTML = `⏳ Pendaftaran akan dibuka pada <b>${formatDateID(pubState.settings.regOpenDate, true)}</b>. Pelajari <b>Buku Panduan</b> dan <b>Peraturan Lomba</b> terlebih dahulu!`;
    } else {
      descEl.innerHTML = `🔒 Periode pendaftaran telah ditutup. Klik <b>Buku Panduan</b>, <b>Lihat Bagan</b>, atau baca <b>Peraturan Lomba</b> di bawah ini.`;
    }

    const list = pubState.activeCategory === 'all'
      ? pubState.competitions
      : pubState.competitions.filter((c) => c.category === pubState.activeCategory);

    document.getElementById('competitions-grid').innerHTML = list.map((c, i) => {
      const accentHex = c.cardTheme === 'crimson' ? '#B83B3B' : '#1D5B3A';
      const regBtnHtml = regOpen
        ? `<button type="button" class="btn-coral btn-card-register" data-open-register="${c.id}">Daftar</button>`
        : `<span class="card-reg-closed-pill">${now < openMs ? '⏳ Belum Dibuka' : '🔒 Pendaftaran Tutup'}</span>`;

      return `
        <div class="playing-card-wrap card-stagger" style="animation-delay:${i * 70}ms">
          <div class="playing-card-stack">
            <div class="playing-card theme-${c.cardTheme}" data-open-guidebook="${c.id}" tabindex="0" role="button">
              <div class="card-sheen"></div>
              <div class="card-inner-frame">
                <div class="card-corner-tl"><span class="suit-big">${c.suit}</span><span class="suit-dots">${c.suit}<br/>${c.suit}</span></div>
                <div class="card-corner-tr">${escapeHtml(c.shortCode)}</div>
                <div class="card-emblem-box">${ART.getSportIconSVG(c.iconType, accentHex)}</div>
                <div class="card-ribbon"><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.format)}</span></div>
                <div class="card-footer-script"><small>${escapeHtml(pubState.settings.eventName)}</small><span>${escapeHtml(c.rosterSize)}</span></div>
                <div class="card-corner-br">${c.suit}</div>
              </div>
            </div>
          </div>
          <div class="card-action-stack">
            <button type="button" class="btn-card-guidebook" data-open-guidebook="${c.id}">📖 Buku Panduan</button>
            ${regBtnHtml}
            <button type="button" class="btn-card-bracket-link" data-jump-bracket="${c.id}">Lihat Bagan 6 Tim →</button>
          </div>
        </div>
      `;
    }).join('');

    // Peraturan Khusus per 7 Lomba (terintegrasi tepat di bawah 7 kartu di Page 3!)
    document.getElementById('rules-sport-tabs').innerHTML = pubState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activeRulesSport ? 'active' : ''}" data-rules-sport="${c.id}">${c.suit} ${escapeHtml(c.name)}</button>`)
      .join('');

    const comp = getComp(pubState.activeRulesSport);
    document.getElementById('specific-rules-body').innerHTML = `
      <div class="specific-rules-meta">
        <div class="meta-pill-box"><small>Format</small><strong>${escapeHtml(comp.format)}</strong></div>
        <div class="meta-pill-box"><small>Skuad</small><strong>${escapeHtml(comp.rosterSize)}</strong></div>
        <div class="meta-pill-box"><small>Arena</small><strong>${escapeHtml(comp.venue)}</strong></div>
        <div class="meta-pill-box"><small>CP Cabor</small><strong>${escapeHtml(comp.cpName)} (${escapeHtml(comp.cpPhone)})</strong></div>
      </div>
      <ol class="rules-ol">${(comp.rules || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ol>
    `;

    document.getElementById('general-rules-grid').innerHTML = pubState.generalRules
      .map((r) => `<article class="rule-card"><span class="rule-num">${escapeHtml(r.num)}</span><h4>${escapeHtml(r.title)}</h4><p>${escapeHtml(r.desc)}</p></article>`)
      .join('');
  }

  // ==================== PAGE 4: JADWAL PER HARI + FULL JADWAL + HASIL ====================
  function renderScheduleCardHTML(s) {
    const comp = getComp(s.sportId);
    const statusCls = s.status === 'Berlangsung' ? 'live' : s.status === 'Selesai' ? 'finished' : 'upcoming';
    const scoreTag = s.scoreA !== '' && s.scoreB !== '' && s.scoreA !== null && s.scoreA !== undefined
      ? `<span class="sch-score-inline">${escapeHtml(s.scoreA)} – ${escapeHtml(s.scoreB)}</span>`
      : `<span class="sch-vs-pill">VS</span>`;
    return `
      <article class="schedule-card">
        <div class="sch-time-col">
          <strong>${escapeHtml(s.time || '—')}</strong>
          <small>${escapeHtml(s.dayLabel || formatDayShort(s.dateIso))}</small>
        </div>
        <div class="sch-match-col">
          <div class="sch-badges">
            <span class="sport-chip">${escapeHtml(comp.name)}</span>
            <span class="round-chip">${escapeHtml(s.round)}</span>
            ${s.linkedMatchId ? '<span class="round-chip auto-link-chip">🔗 Sinkron Bagan</span>' : ''}
          </div>
          <div class="sch-versus"><span>${escapeHtml(s.teamA)}</span>${scoreTag}<span>${escapeHtml(s.teamB)}</span></div>
        </div>
        <div class="sch-meta-col">
          <span class="status-pill ${statusCls}">${s.status === 'Berlangsung' ? '<span class="live-pulse-dot small"></span> ' : ''}${escapeHtml(s.status)}</span>
          <span class="sch-venue">📍 ${escapeHtml(s.venue)}</span>
        </div>
      </article>
    `;
  }

  function renderScheduleAndResults() {
    const sportSel = document.getElementById('hub-sport-filter');
    const prevSport = pubState.activeHubFilter;
    sportSel.innerHTML = `<option value="all">Semua Cabang Lomba (${pubState.competitions.length})</option>` +
      pubState.competitions.map((c) => `<option value="${c.id}" ${c.id === prevSport ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');

    document.getElementById('hub-status-filter').classList.toggle('hidden', pubState.activeHubTab !== 'full');

    const allSch = getSortedSchedules();
    const sportFilter = pubState.activeHubFilter;

    // 1. SUB-TAB DAILY: Jadwal Terdekat & Akan Datang Dipisah Per Hari (termasuk Hari Turnamen yang diinput di Panitia!)
    const dayMap = [];
    const seenDays = new Set();
    pubState.days.forEach((d) => {
      const key = d.id || d.label;
      if (!seenDays.has(key)) { seenDays.add(key); dayMap.push({ id: key, label: d.label, dateIso: d.dateIso || '' }); }
    });
    allSch.forEach((s) => {
      const key = s.dayId || s.dayLabel || s.dateIso || 'umum';
      if (!seenDays.has(key)) { seenDays.add(key); dayMap.push({ id: key, label: s.dayLabel || formatDayShort(s.dateIso) || 'Jadwal', dateIso: s.dateIso || '' }); }
    });

    if (pubState.activeScheduleDayId !== 'all' && !dayMap.some((d) => d.id === pubState.activeScheduleDayId)) {
      pubState.activeScheduleDayId = dayMap[0] ? dayMap[0].id : 'all';
    }

    const dayPillsEl = document.getElementById('schedule-day-pills');
    if (dayMap.length > 0) {
      dayPillsEl.innerHTML = [
        `<button type="button" class="day-pill ${pubState.activeScheduleDayId === 'all' ? 'active' : ''}" data-day-id="all">Semua Hari (Akan Datang)</button>`,
        ...dayMap.map((d) => `<button type="button" class="day-pill ${pubState.activeScheduleDayId === d.id ? 'active' : ''}" data-day-id="${escapeHtml(d.id)}">${escapeHtml(d.label)}</button>`),
      ].join('');
    } else {
      dayPillsEl.innerHTML = '';
    }

    const upcomingOnly = allSch.filter((s) => {
      const matchSport = sportFilter === 'all' || s.sportId === sportFilter;
      const isUpcomingOrLive = s.status !== 'Selesai';
      const sKey = s.dayId || s.dayLabel || s.dateIso || 'umum';
      const matchDay = pubState.activeScheduleDayId === 'all' || sKey === pubState.activeScheduleDayId;
      return matchSport && isUpcomingOrLive && matchDay;
    });

    const dailyListEl = document.getElementById('daily-schedule-list');
    if (upcomingOnly.length === 0) {
      const hasFinished = allSch.some((s) => s.status === 'Selesai');
      dailyListEl.innerHTML = `
        <div class="empty-notice-card">
          <div class="notice-icon-circle">📅</div>
          <span class="notice-badge">${hasFinished ? '✅ SEMUA LAGA HARI INI SELESAI' : '⏳ MENUNGGU RILIS PANITIA'}</span>
          <h3>Jadwal belum tersedia</h3>
          <p>
            ${
              hasFinished
                ? 'Seluruh pertandingan yang terjadwal pada hari/filter ini telah selesai. Klik <strong>Lihat Full Jadwal</strong> untuk melihat riwayat lengkap pertandingan.'
                : 'Jadwal pertandingan untuk hari yang dipilih belum tersedia. Jadwal resmi akan segera diperbarui secara otomatis oleh panitia.'
            }
          </p>
        </div>
      `;
    } else {
      dailyListEl.innerHTML = upcomingOnly.map(renderScheduleCardHTML).join('');
    }

    // 2. SUB-TAB FULL JADWAL: Gabungan semua hari (Sudah Selesai + Berlangsung + Akan Datang), filter Cabor & Status
    const statusFilter = pubState.activeStatusFilter;
    const fullFiltered = allSch.filter((s) => {
      const matchSport = sportFilter === 'all' || s.sportId === sportFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchSport && matchStatus;
    });

    const fullListEl = document.getElementById('full-schedule-list');
    if (fullFiltered.length === 0) {
      fullListEl.innerHTML = `
        <div class="empty-notice-card">
          <div class="notice-icon-circle">📋</div>
          <span class="notice-badge">⏳ FULL JADWAL</span>
          <h3>Jadwal belum tersedia</h3>
          <p>Belum ada jadwal pertandingan yang diinput panitia untuk filter cabang/status ini.</p>
        </div>
      `;
    } else {
      fullListEl.innerHTML = fullFiltered.map(renderScheduleCardHTML).join('');
    }

    // 3. SUB-TAB HASIL PERTANDINGAN (OTOMATIS DARI BAGAN + JADWAL SELESAI)
    const results = [];
    pubState.competitions.forEach((comp) => {
      const b = pubState.brackets[comp.id];
      if (!b) return;
      const view = BRACKET.computeBracketView(b);
      ['final', 'thirdPlace', 'sf1', 'sf2', 'p1', 'p2'].forEach((mid) => {
        const m = view[mid];
        if (m && m.winner && m.teamA && m.teamB) {
          const winName = m.winner === 'A' ? m.teamA : m.teamB;
          const loseName = m.winner === 'A' ? m.teamB : m.teamA;
          let note = `${winName} lolos ke babak berikutnya; ${loseName} gugur.`;
          if (mid === 'final') note = `🥇 ${winName} Juara 1 (+5 pt) & 🥈 ${loseName} Juara 2 (+3 pt)!`;
          else if (mid === 'thirdPlace') note = `🥉 ${winName} Juara 3 (+2 pt)!`;
          else if (mid === 'sf1' || mid === 'sf2') note = `${winName} ke Grand Final; ${loseName} ke Perebutan Juara 3.`;
          results.push({
            sportId: comp.id, round: m.label, date: 'Otomatis dari Bagan Live',
            teamA: m.teamA, teamB: m.teamB, scoreA: m.scoreA || '0', scoreB: m.scoreB || '0',
            winner: m.winner, mvp: m.mvp || '', note, mid,
          });
        }
      });
    });

    // Sertakan juga jadwal manual (tidak terhubung bagan) yang sudah berstatus Selesai
    allSch.forEach((s) => {
      if (!s.linkedMatchId && s.status === 'Selesai' && s.scoreA !== '' && s.scoreB !== '') {
        const nA = Number(s.scoreA);
        const nB = Number(s.scoreB);
        const winner = !Number.isNaN(nA) && !Number.isNaN(nB) && nB > nA ? 'B' : 'A';
        results.push({
          sportId: s.sportId, round: s.round || 'Pertandingan', date: s.dayLabel || formatDateID(s.dateIso),
          teamA: s.teamA, teamB: s.teamB, scoreA: s.scoreA, scoreB: s.scoreB,
          winner, mvp: '', note: `Pertandingan selesai di ${s.venue || 'Arena FMIPA'}.`, mid: 'manual',
        });
      }
    });

    const resFiltered = sportFilter === 'all' ? results : results.filter((r) => r.sportId === sportFilter);
    const resGrid = document.getElementById('results-grid');
    if (resFiltered.length === 0) {
      resGrid.innerHTML = `
        <div class="empty-notice-card" style="grid-column:1 / -1">
          <div class="notice-icon-circle">🏅</div>
          <span class="notice-badge">⏳ MENUNGGU PERTANDINGAN</span>
          <h3>Belum Ada Hasil Pertandingan</h3>
          <p>Hasil pertandingan akan terisi otomatis secara live setiap kali panitia menginput skor pada bagan!</p>
        </div>
      `;
    } else {
      resGrid.innerHTML = resFiltered.map((r) => {
        const comp = getComp(r.sportId);
        const aWin = r.winner === 'A';
        const winBadge = r.mid === 'final' ? '🥇 EMAS (+5pt)' : r.mid === 'thirdPlace' ? '🥉 PERUNGGU (+2pt)' : 'LOLOS ✓';
        const loseBadge = r.mid === 'final' ? '🥈 PERAK (+3pt)' : (r.mid === 'sf1' || r.mid === 'sf2') ? 'KE JUARA 3' : 'GUGUR ✕';
        return `
          <article class="result-card">
            <div class="result-head">
              <div class="sch-badges"><span class="sport-chip">${escapeHtml(comp.name)}</span><span class="round-chip">${escapeHtml(r.round)}</span></div>
              <small style="color:var(--ink-500);font-weight:700">${escapeHtml(r.date)}</small>
            </div>
            <div class="result-scoreboard">
              <div class="res-team ${aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${escapeHtml(r.teamA)}</strong><span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? winBadge : loseBadge}</span></div>
              <div class="res-score-center">${escapeHtml(r.scoreA)} – ${escapeHtml(r.scoreB)}</div>
              <div class="res-team right ${!aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${escapeHtml(r.teamB)}</strong><span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? winBadge : loseBadge}</span></div>
            </div>
            <div class="result-footer">${r.mvp ? `<div class="result-mvp">⭐ MVP: ${escapeHtml(r.mvp)}</div>` : ''}<div>${escapeHtml(r.note)}</div></div>
          </article>
        `;
      }).join('');
    }
  }

  // ==================== BAGAN 6 TIM (READ-ONLY) ====================
  function renderPublicBracket() {
    document.getElementById('public-bracket-tabs').innerHTML = pubState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activePublicBracketSport ? 'active' : ''}" data-public-bracket-sport="${c.id}">${c.suit} ${escapeHtml(c.name)}</button>`)
      .join('');
    const sid = pubState.activePublicBracketSport;
    document.getElementById('public-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      sid, pubState.brackets[sid], { readOnly: true }
    );
  }

  // ==================== PAGE 5: PEROLEHAN MEDALI PRODI (A-Z SAAT 0 + EFEK EMAS/PERAK/PERUNGGU) ====================
  function renderMedalsPage() {
    const sorted = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
    const sumGold = sorted.reduce((acc, p) => acc + p.gold, 0);
    const sumSilver = sorted.reduce((acc, p) => acc + p.silver, 0);
    const sumBronze = sorted.reduce((acc, p) => acc + p.bronze, 0);
    const hasMedals = sumGold + sumSilver + sumBronze > 0;

    document.getElementById('medal-sort-note').textContent = hasMedals
      ? 'Diurutkan otomatis dari Poin Tertinggi (Emas 5pt • Perak 3pt • Perunggu 2pt)'
      : 'Belum ada pemenang — seluruh prodi ditampilkan dengan 0 medali diurutkan sesuai abjad (A–Z)';

    if (!hasMedals) {
      document.getElementById('medal-podium').innerHTML = `
        <div class="podium-prelaunch-banner">
          <div class="notice-icon-circle">🏆</div>
          <div class="notice-body">
            <span class="notice-badge">⏳ GARIS START • 0 MEDALI</span>
            <h4>Seluruh Prodi FMIPA Siap Memperebutkan Tahta Juara Umum!</h4>
            <p>Begitu ada tim yang menjuarai Final (🥇 5 pt / 🥈 3 pt) atau Perebutan Juara 3 (🥉 2 pt), Podium <strong>Emas</strong>, <strong>Perak</strong>, dan <strong>Perunggu</strong> di bawah ini langsung terisi otomatis!</p>
          </div>
        </div>
      `;
    } else {
      const top3 = [sorted[1], sorted[0], sorted[2]].filter(Boolean);
      document.getElementById('medal-podium').innerHTML = top3.map((prodi) => {
        const rank = sorted.indexOf(prodi) + 1;
        const crown = rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉';
        const rankLabel = rank === 1 ? 'KLASEMEN 1 • EMAS' : rank === 2 ? 'KLASEMEN 2 • PERAK' : 'KLASEMEN 3 • PERUNGGU';
        return `
          <div class="podium-card podium-rank-${rank}">
            <div class="podium-crown">${crown}</div>
            <div class="faculty-shield" style="background:${prodi.color}">${escapeHtml(prodi.code)}</div>
            <span class="podium-rank-label">${rankLabel}</span>
            <h4>${escapeHtml(prodi.name)}</h4>
            <p class="podium-motto">"${escapeHtml(prodi.motto || 'Semangat Juara FMIPA')}"</p>
            <div class="podium-medals-row">
              <span class="pm-pill gold">🥇 ${prodi.gold}</span>
              <span class="pm-pill silver">🥈 ${prodi.silver}</span>
              <span class="pm-pill bronze">🥉 ${prodi.bronze}</span>
            </div>
            <div class="podium-points">${prodi.points} Poin • ${prodi.total} Medali</div>
          </div>
        `;
      }).join('');
    }

    document.getElementById('medal-summary-strip').innerHTML = `
      <div class="ms-box"><strong>${sorted.length}</strong><span>Program Studi FMIPA</span></div>
      <div class="ms-box gold"><strong>🥇 ${sumGold}</strong><span>Emas (×5 Poin)</span></div>
      <div class="ms-box silver"><strong>🥈 ${sumSilver}</strong><span>Perak (×3 Poin)</span></div>
      <div class="ms-box bronze"><strong>🥉 ${sumBronze}</strong><span>Perunggu (×2 Poin)</span></div>
    `;

    const q = pubState.medalSearch.trim().toLowerCase();
    const maxPts = Math.max(1, ...sorted.map((p) => p.points));
    const filtered = sorted.filter((p) => !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q));

    const tbody = document.getElementById('medal-table-body');
    tbody.innerHTML = filtered.map((prodi) => {
      const rank = sorted.indexOf(prodi) + 1;
      const rowTierClass = hasMedals && prodi.points > 0
        ? (rank === 1 ? 'tier-gold-row' : rank === 2 ? 'tier-silver-row' : rank === 3 ? 'tier-bronze-row' : '')
        : '';
      const badgeClass = hasMedals && prodi.points > 0 ? `rank-${rank}` : '';
      const pct = hasMedals ? Math.round((prodi.points / maxPts) * 100) : 0;

      return `
        <tr class="${rowTierClass}">
          <td><span class="rank-badge ${badgeClass}">${hasMedals ? '#' + rank : '–'}</span></td>
          <td>
            <div class="fac-cell">
              <span class="fac-mini-shield" style="background:${prodi.color}">${escapeHtml(prodi.code)}</span>
              <div>
                <strong>${escapeHtml(prodi.name)}</strong>
                <div class="fac-bar-track"><span class="fac-bar-fill" style="width:${pct}%;background:${prodi.color}"></span></div>
                ${prodi.highlights.length ? `<div class="fac-highlights">${prodi.highlights.map((h) => `<span>${escapeHtml(h)}</span>`).join('')}</div>` : '<small style="color:var(--ink-500)">Belum ada medali</small>'}
              </div>
            </div>
          </td>
          <td class="num-col"><span class="medal-count gold">${prodi.gold}</span></td>
          <td class="num-col"><span class="medal-count silver">${prodi.silver}</span></td>
          <td class="num-col"><span class="medal-count bronze">${prodi.bronze}</span></td>
          <td class="num-col"><strong>${prodi.total}</strong></td>
          <td class="num-col"><span class="pts-pill">${prodi.points} pt</span></td>
        </tr>
      `;
    }).join('');

    document.getElementById('sport-progress-strip').innerHTML = pubState.competitions.map((c) => {
      const b = pubState.brackets[c.id];
      const view = BRACKET.computeBracketView(b);
      const filled = ((b && b.slots) || []).filter((s) => s && s.trim()).length;
      let statusLabel = filled === 0 ? 'Belum Diundi' : filled === 6 ? 'Siap Tanding' : `Undian ${filled}/6`;
      let extraClass = '';
      if (view.champion) { statusLabel = `🥇 ${view.champion}`; extraClass = 'done'; }
      else if (b && (b.matches.p1.winner || b.matches.p2.winner || b.matches.sf1.winner || b.matches.sf2.winner)) statusLabel = 'Sedang Jalan';
      return `<div class="standing-chip" data-jump-bracket="${c.id}"><strong>${escapeHtml(c.name)}</strong><span class="standing-status ${extraClass}">${escapeHtml(statusLabel)}</span></div>`;
    }).join('');
  }

  // ==================== PAGE 6: BERITA OLIMIPADE ====================
  function renderNewsPage() {
    const sortedNews = [...pubState.news].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const filtered = pubState.activeNewsCat === 'all'
      ? sortedNews
      : sortedNews.filter((n) => n.category === pubState.activeNewsCat);

    const featSlot = document.getElementById('news-featured-slot');
    const gridEl = document.getElementById('news-grid');

    if (filtered.length === 0) {
      featSlot.innerHTML = '';
      gridEl.innerHTML = `
        <div class="empty-notice-card" style="grid-column:1 / -1">
          <div class="notice-icon-circle">📰</div>
          <span class="notice-badge">REDAKSI OLIMIPADE</span>
          <h3>Belum Ada Berita di Kategori Ini</h3>
          <p>Berita, pengumuman resmi, dan liputan pertandingan akan diterbitkan oleh panitia di sini.</p>
        </div>
      `;
      return;
    }

    const [first, ...rest] = filtered;
    featSlot.innerHTML = `
      <article class="news-featured-card" data-read-news="${escapeHtml(first.id)}" tabindex="0" role="button">
        ${
          first.imageUrl
            ? `<div class="news-feat-media"><img src="${escapeHtml(first.imageUrl)}" alt="${escapeHtml(first.title)}" /></div>`
            : `<div class="news-feat-media news-placeholder-art"><span>📰</span><small>${escapeHtml(first.category || 'Berita')}</small></div>`
        }
        <div class="news-feat-body">
          <div class="sch-badges">
            <span class="sport-chip">${escapeHtml(first.category || 'Pengumuman')}</span>
            <span class="round-chip">📅 ${formatDateID(first.date)}</span>
          </div>
          <h3>${escapeHtml(first.title)}</h3>
          <p>${escapeHtml(first.summary || (first.content || '').slice(0, 180))}</p>
          <div class="news-meta-row">
            <small>✍️ ${escapeHtml(first.author || 'Panitia OLIMIPADE')}</small>
            <span class="news-read-more">Baca Selengkapnya →</span>
          </div>
        </div>
      </article>
    `;

    gridEl.innerHTML = rest.map((n) => `
      <article class="news-card" data-read-news="${escapeHtml(n.id)}" tabindex="0" role="button">
        ${
          n.imageUrl
            ? `<div class="news-card-img"><img src="${escapeHtml(n.imageUrl)}" alt="${escapeHtml(n.title)}" /></div>`
            : `<div class="news-card-img news-placeholder-art small"><span>🗞️</span></div>`
        }
        <div class="news-card-body">
          <div class="sch-badges">
            <span class="sport-chip">${escapeHtml(n.category || 'Berita')}</span>
            <span class="round-chip">${formatDateID(n.date)}</span>
          </div>
          <h4>${escapeHtml(n.title)}</h4>
          <p>${escapeHtml(n.summary || (n.content || '').slice(0, 120))}</p>
          <span class="news-read-more">Baca Artikel →</span>
        </div>
      </article>
    `).join('');
  }

  // ==================== MODALS: GUIDEBOOK, PENDAFTARAN, BERITA ====================
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  }

  function openGuidebookModal(sportId) {
    const comp = getComp(sportId);
    pubState.currentGuidebookSport = comp.id;
    const extUrl = (comp.guidebookUrl || pubState.settings.globalGuidebookUrl || '').trim();

    document.getElementById('gb-kicker').textContent = `BUKU PANDUAN RESMI • ${comp.category.toUpperCase()}`;
    document.getElementById('gb-title').textContent = `Guidebook ${comp.name}`;

    const extBtn = document.getElementById('btn-gb-external-link');
    if (extUrl) {
      extBtn.href = extUrl;
      extBtn.classList.remove('hidden');
    } else {
      extBtn.classList.add('hidden');
    }

    const regBtn = document.getElementById('btn-gb-go-register');
    regBtn.classList.toggle('hidden', !isRegistrationOpen());

    document.getElementById('gb-body').innerHTML = `
      ${extUrl ? `<div class="gb-external-banner">📂 File Buku Panduan Resmi tersedia: <a href="${escapeHtml(extUrl)}" target="_blank" rel="noopener"><b>Buka Dokumen Guidebook →</b></a></div>` : ''}
      <p style="margin-top:0;font-weight:600;color:var(--crimson-600)">${escapeHtml(comp.tagline)}</p>
      <div class="gb-grid-info">
        <div class="gb-info-item"><small>Format</small><strong>${escapeHtml(comp.format)}</strong></div>
        <div class="gb-info-item"><small>Skuad</small><strong>${escapeHtml(comp.rosterSize)}</strong></div>
        <div class="gb-info-item"><small>Biaya</small><strong>${escapeHtml(comp.registrationFee)}</strong></div>
        <div class="gb-info-item"><small>Hadiah</small><strong>${escapeHtml(comp.prizePool)}</strong></div>
        <div class="gb-info-item"><small>Arena</small><strong>${escapeHtml(comp.venue)}</strong></div>
        <div class="gb-info-item"><small>Narahubung</small><strong>${escapeHtml(comp.cpName)} • ${escapeHtml(comp.cpPhone)}</strong></div>
      </div>
      <div class="gb-section"><h4>1. Gambaran Umum</h4><p>${escapeHtml(comp.guidebook.overview)}</p></div>
      <div class="gb-section"><h4>2. Sistem Pertandingan</h4><p>${escapeHtml(comp.guidebook.system)}</p><p><b>Durasi:</b> ${escapeHtml(comp.guidebook.duration)}</p></div>
      <div class="gb-section"><h4>3. Persyaratan Peserta</h4><ul>${(comp.guidebook.requirements || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul></div>
      <div class="gb-section"><h4>4. Perlengkapan Wajib</h4><p>${escapeHtml(comp.guidebook.equipment)}</p></div>
      <div class="gb-section"><h4>5. Peraturan Khusus ${escapeHtml(comp.name)}</h4><ol>${(comp.rules || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ol></div>
    `;
    openModal('modal-guidebook');
  }

  function openRegisterModal(sportId) {
    if (!isRegistrationOpen()) {
      showToast('Pendaftaran saat ini belum dibuka / sudah ditutup.');
      return;
    }

    // Jika cabang memiliki link pendaftaran Google Form khusus -> buka langsung!
    if (sportId) {
      const comp = getComp(sportId);
      const targetUrl = (comp.registerUrl || pubState.settings.globalRegisterUrl || '').trim();
      if (targetUrl) {
        window.open(targetUrl, '_blank', 'noopener');
        return;
      }
    }

    // Tampilkan daftar link pendaftaran 7 cabang (Google Form -> Spreadsheet Panitia) atau link global
    const globalUrl = (pubState.settings.globalRegisterUrl || '').trim();
    const body = document.getElementById('reg-modal-body');
    body.innerHTML = `
      <div class="reg-countdown-banner">
        <div class="reg-cd-text">
          <strong>✨ Pendaftaran Sedang Dibuka!</strong>
          <span>Ditutup pada: <b>${formatDateID(pubState.settings.regCloseDate, true)}</b></span>
        </div>
        ${globalUrl ? `<a href="${escapeHtml(globalUrl)}" target="_blank" rel="noopener" class="btn-coral btn-sm">🔗 Buka Formulir Utama →</a>` : ''}
      </div>
      <p style="font-size:0.9rem;color:var(--ink-700);margin-top:0">
        Pilih cabang lomba di bawah ini untuk menuju formulir pendaftaran resmi (data otomatis masuk ke rekap Spreadsheet Panitia):
      </p>
      <div class="reg-links-grid">
        ${pubState.competitions.map((c) => {
          const url = (c.registerUrl || globalUrl || '').trim();
          return `
            <div class="reg-link-item">
              <div>
                <strong>${c.suit} ${escapeHtml(c.name)}</strong>
                <small>${escapeHtml(c.registrationFee)} • CP: ${escapeHtml(c.cpName)} (${escapeHtml(c.cpPhone)})</small>
              </div>
              ${
                url
                  ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn-coral btn-sm">Daftar →</a>`
                  : `<a href="https://wa.me/${escapeHtml(pubState.settings.contactWhatsapp)}?text=${encodeURIComponent('Halo Panitia OLIMIPADE 2027, saya ingin mendaftar cabang ' + c.name)}" target="_blank" rel="noopener" class="btn-emerald-sm">💬 Daftar via WA</a>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
    openModal('modal-register');
  }

  function openNewsModal(newsId) {
    const item = pubState.news.find((n) => n.id === newsId);
    if (!item) return;
    document.getElementById('news-modal-kicker').textContent = `${(item.category || 'BERITA').toUpperCase()} • ${formatDateID(item.date)}`;
    document.getElementById('news-modal-title').textContent = item.title;
    const paragraphs = String(item.content || item.summary || '').split(/\n+/).filter(Boolean);
    document.getElementById('news-modal-body').innerHTML = `
      ${item.imageUrl ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" class="news-modal-cover" />` : ''}
      <div class="news-modal-meta">✍️ Ditulis oleh <strong>${escapeHtml(item.author || 'Panitia Pelaksana')}</strong> • 📅 ${formatDateID(item.date)}</div>
      <div class="news-article-body">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
    `;
    openModal('modal-news');
  }

  function renderAll() {
    renderHeroPhaseCard();
    renderHeroAndTicker();
    renderCompetitionsAndRules();
    renderScheduleAndResults();
    renderPublicBracket();
    renderMedalsPage();
    renderNewsPage();
  }

  function bindEvents() {
    document.getElementById('nav-toggle').addEventListener('click', () => {
      const open = document.getElementById('nav-links').classList.toggle('open');
      document.getElementById('nav-toggle').setAttribute('aria-expanded', String(open));
    });

    document.getElementById('btn-open-register-nav').addEventListener('click', () => openRegisterModal());
    document.getElementById('btn-hero-guidebook').addEventListener('click', () => {
      SOUND.playClick();
      if (pubState.settings.globalGuidebookUrl && pubState.settings.globalGuidebookUrl.trim()) {
        window.open(pubState.settings.globalGuidebookUrl.trim(), '_blank', 'noopener');
      } else {
        switchView('lomba');
      }
    });

    document.getElementById('medal-search').addEventListener('input', (e) => { pubState.medalSearch = e.target.value; renderMedalsPage(); });

    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SOUND.playClick();
        pubState.activeCategory = btn.getAttribute('data-cat-filter');
        document.querySelectorAll('[data-cat-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderCompetitionsAndRules();
      });
    });

    document.querySelectorAll('[data-hub-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        SOUND.playClick();
        const t = tab.getAttribute('data-hub-tab');
        pubState.activeHubTab = t;
        document.querySelectorAll('[data-hub-tab]').forEach((x) => x.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('hub-daily-panel').classList.toggle('active', t === 'daily');
        document.getElementById('hub-full-panel').classList.toggle('active', t === 'full');
        document.getElementById('hub-results-panel').classList.toggle('active', t === 'results');
        renderScheduleAndResults();
      });
    });

    document.getElementById('btn-jump-full-schedule').addEventListener('click', () => {
      document.querySelector('[data-hub-tab="full"]').click();
    });

    document.getElementById('hub-sport-filter').addEventListener('change', (e) => { pubState.activeHubFilter = e.target.value; renderScheduleAndResults(); });
    document.getElementById('hub-status-filter').addEventListener('change', (e) => { pubState.activeStatusFilter = e.target.value; renderScheduleAndResults(); });

    document.querySelectorAll('[data-news-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SOUND.playClick();
        pubState.activeNewsCat = btn.getAttribute('data-news-cat');
        document.querySelectorAll('[data-news-cat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderNewsPage();
      });
    });

    document.addEventListener('click', (e) => {
      const goView = e.target.closest('[data-go-view]');
      if (goView) { e.preventDefault(); SOUND.playClick(); switchView(goView.getAttribute('data-go-view')); return; }

      const gbTrigger = e.target.closest('[data-open-guidebook]');
      if (gbTrigger) { SOUND.playClick(); openGuidebookModal(gbTrigger.getAttribute('data-open-guidebook')); return; }

      const regTrigger = e.target.closest('[data-open-register]');
      if (regTrigger) { SOUND.playClick(); openRegisterModal(regTrigger.getAttribute('data-open-register')); return; }

      const jumpBracket = e.target.closest('[data-jump-bracket]');
      if (jumpBracket) { SOUND.playClick(); pubState.activePublicBracketSport = jumpBracket.getAttribute('data-jump-bracket'); renderPublicBracket(); switchView('bagan'); return; }

      const rulesTab = e.target.closest('[data-rules-sport]');
      if (rulesTab) { SOUND.playClick(); pubState.activeRulesSport = rulesTab.getAttribute('data-rules-sport'); renderCompetitionsAndRules(); return; }

      const pubBracketTab = e.target.closest('[data-public-bracket-sport]');
      if (pubBracketTab) { SOUND.playClick(); pubState.activePublicBracketSport = pubBracketTab.getAttribute('data-public-bracket-sport'); renderPublicBracket(); return; }

      const dayPill = e.target.closest('[data-day-id]');
      if (dayPill) { SOUND.playClick(); pubState.activeScheduleDayId = dayPill.getAttribute('data-day-id'); renderScheduleAndResults(); return; }

      const newsCard = e.target.closest('[data-read-news]');
      if (newsCard) { SOUND.playClick(); openNewsModal(newsCard.getAttribute('data-read-news')); return; }

      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) { closeModal(closeBtn.getAttribute('data-close-modal')); return; }
      if (e.target.classList.contains('modal-backdrop')) closeModal(e.target.id);
    });

    document.getElementById('btn-rules-open-guidebook').addEventListener('click', () => openGuidebookModal(pubState.activeRulesSport));
    document.getElementById('btn-gb-go-register').addEventListener('click', () => { closeModal('modal-guidebook'); openRegisterModal(pubState.currentGuidebookSport); });
    document.getElementById('btn-print-guidebook').addEventListener('click', () => {
      document.body.classList.add('printing-guidebook'); window.print();
      setTimeout(() => document.body.classList.remove('printing-guidebook'), 400);
    });

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '#beranda').replace('#', '');
      if (VALID_VIEWS.includes(h)) switchView(h, false);
    });

    window.addEventListener('storage', (e) => {
      if (e.key === DATA.SHARED_STORAGE_KEY && e.newValue) {
        try { applyIncomingState(JSON.parse(e.newValue), true); } catch {}
      }
    });
  }

  function init() {
    document.getElementById('nav-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('footer-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();

    renderAboutAndMascot();
    syncFromLocal(false);
    renderAll();
    bindEvents();

    // Update countdown / fase 3-status tiap detik
    setInterval(renderHeroPhaseCard, 1000);

    // Cloud Real-Time Sync tiap 3 detik
    syncFromCloud(false);
    setInterval(() => {
      if (!document.hidden && getCloudUrl()) syncFromCloud(true);
    }, 3000);

    const initHash = (window.location.hash || '#beranda').replace('#', '');
    switchView(VALID_VIEWS.includes(initHash) ? initHash : 'beranda', false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
