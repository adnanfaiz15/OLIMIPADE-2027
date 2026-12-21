/* ============================================================================
 * CONTROLLER PORTAL PUBLIK OLIMPIADE 2027 (V3: INSTANT LIVE SYNC + AUTO MEDALS)
 * - Otomatis sinkron langsung saat Panitia mengedit di panitia.html (localStorage
 *   storage event di perangkat sama + Real-Time Cloud Sync via Firebase RTDB!)
 * - Medali Emas (5 pt), Perak (3 pt), & Perunggu (2 pt) otomatis terhitung dari
 *   hasil Grand Final & Perebutan Juara 3 seluruh 7 Bagan!
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const VALID_VIEWS = ['beranda', 'tentang', 'lomba', 'klasemen', 'peraturan', 'jadwal', 'bagan', 'faq'];
  const CLOUD_URL_OVERRIDE_KEY = 'olimpiade_2027_cloud_url';

  const pubState = {
    currentView: 'beranda',
    brackets: DATA.createInitialBrackets(),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    results: JSON.parse(JSON.stringify(DATA.INITIAL_RESULTS)),
    faculties: JSON.parse(JSON.stringify(DATA.INITIAL_FACULTIES)),
    lastSyncStamp: 0,
    activeCategory: 'all',
    activeRulesSport: DATA.COMPETITIONS[0].id,
    activePublicBracketSport: DATA.COMPETITIONS[0].id,
    activeHubTab: 'schedule',
    activeHubFilter: 'all',
    activeScheduleDay: 'all',
    medalSearch: '',
    currentGuidebookSport: DATA.COMPETITIONS[0].id,
  };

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
    }, 3200);
  }

  function getEffectiveCloudUrl() {
    const saved = localStorage.getItem(CLOUD_URL_OVERRIDE_KEY);
    return (saved && saved.trim()) || (DATA.ADMIN_CONFIG.cloudSyncUrl || '').trim();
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

  function applyIncomingState(parsed, notify = false) {
    if (!parsed || typeof parsed !== 'object') return false;
    let changed = false;

    if (parsed.updatedAt && parsed.updatedAt <= pubState.lastSyncStamp) return false;
    if (parsed.updatedAt) pubState.lastSyncStamp = parsed.updatedAt;

    if (parsed.brackets) {
      DATA.COMPETITIONS.forEach((c) => {
        if (parsed.brackets[c.id]) pubState.brackets[c.id] = normalizeBracket(parsed.brackets[c.id], c);
      });
      changed = true;
    }
    pubState.schedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
    pubState.results = Array.isArray(parsed.results) ? parsed.results : [];
    if (Array.isArray(parsed.faculties)) { pubState.faculties = parsed.faculties; changed = true; }
    changed = true;

    if (changed) {
      renderAllDynamic();
      if (notify) showToast('🔴 Data terbaru dari Panitia otomatis diperbarui!');
    }
    return changed;
  }

  // 1. Baca langsung dari localStorage bersama (instant sync dengan panitia.html di browser sama!)
  function syncFromLocalStorage(notify = false) {
    try {
      const raw = localStorage.getItem(DATA.SHARED_STORAGE_KEY);
      if (!raw) return;
      applyIncomingState(JSON.parse(raw), notify);
    } catch (err) {
      console.warn('Gagal membaca live localStorage:', err);
    }
  }

  // 2. Real-time Cloud Sync (jika panitia mengisi Firebase Realtime Database URL -> otomatis sync ke SEMUA HP!)
  async function syncFromCloud(notify = false) {
    const url = getEffectiveCloudUrl();
    const pill = document.getElementById('sync-status-pill');
    if (!url) {
      if (pill) pill.textContent = '🟢 Live Sync Aktif';
      return;
    }
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (json) {
        applyIncomingState(json, notify);
        if (pill) pill.textContent = '☁️ Cloud Live Real-Time';
      }
    } catch {
      if (pill) pill.textContent = '🟢 Live Sync Lokal';
    }
  }

  function startLiveSyncWatchers() {
    // Sinkron instan begitu tab panitia.html menyimpan perubahan di browser yang sama
    window.addEventListener('storage', (e) => {
      if (e.key === DATA.SHARED_STORAGE_KEY && e.newValue) {
        try { applyIncomingState(JSON.parse(e.newValue), true); } catch {}
      }
    });

    // Sinkron saat pengguna kembali ke tab Publik
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        syncFromLocalStorage(false);
        syncFromCloud(false);
      }
    });

    // Polling ringan tiap 3 detik untuk Cloud Real-Time Sync lintas HP/device
    syncFromCloud(false);
    setInterval(() => {
      if (!document.hidden && getEffectiveCloudUrl()) {
        syncFromCloud(true);
      }
    }, 3000);
  }

  // ==================== NAVIGASI SINGLE-VIEW ====================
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

  // ==================== INISIALISASI STATIS ====================
  function initStaticContent() {
    const info = DATA.EVENT_INFO;

    document.getElementById('nav-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('footer-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();

    document.getElementById('nav-event-short').textContent = info.shortName;
    document.getElementById('nav-event-sub').textContent = `${info.name.replace(info.shortName, '').trim() || '2027'} • 7 ARENA`;
    document.getElementById('hero-eyebrow-text').textContent = `★ ${info.name} • 7 CABANG • EMAS 5PT • PERAK 3PT • PERUNGGU 2PT`;
    document.getElementById('hero-theme-title').textContent = info.themeTitle;
    document.getElementById('hero-theme-subtitle').textContent = info.themeSubtitle;
    document.getElementById('footer-event-name').textContent = info.name;
    document.getElementById('footer-event-tagline').textContent = info.themeTitle;

    const startObj = new Date(info.eventStartDate);
    if (!Number.isNaN(startObj.getTime())) {
      const dateStr = startObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const timeStr = startObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      document.getElementById('cd-target-label').textContent = `${dateStr} • ${timeStr} WIB`;
    }

    document.getElementById('about-heading').textContent = info.about.heading;
    document.getElementById('about-lead').textContent = info.about.lead;
    document.getElementById('about-paragraphs').innerHTML = info.about.paragraphs.map((p) => `<p>${p}</p>`).join('');
    document.getElementById('theme-origin-title').textContent = info.themeOrigin.title;
    document.getElementById('theme-origin-story').textContent = info.themeOrigin.story;

    const pillarEmoji = { flame: '🔥', shield: '🛡️', sparkles: '🏆' };
    document.getElementById('about-pillars').innerHTML = info.about.pillars
      .map((pl) => `<div class="pillar-card"><div class="pillar-icon">${pillarEmoji[pl.icon] || '★'}</div><div><h4>${pl.title}</h4><span class="pillar-sub">${pl.subtitle}</span><p>${pl.desc}</p></div></div>`)
      .join('');

    const mascotSlot = document.getElementById('mascot-visual-slot');
    if (info.mascot.customImage && info.mascot.customImage.trim()) {
      mascotSlot.innerHTML = `<img src="${info.mascot.customImage}" alt="Maskot ${info.mascot.name}" class="mascot-custom-img" />`;
    } else {
      mascotSlot.innerHTML = ART.getMascotArunaSVG();
    }

    document.getElementById('mascot-name').textContent = info.mascot.name;
    document.getElementById('mascot-epithet').textContent = info.mascot.epithet;
    document.getElementById('mascot-origin-title').textContent = info.mascot.originTitle;
    document.getElementById('mascot-origin-story').textContent = info.mascot.originStory;
    document.getElementById('mascot-traits').innerHTML = info.mascot.traits
      .map((t) => `<div class="mascot-trait"><div><span class="trait-dot" style="background:${t.color}"></span><strong>${t.label}</strong></div><p>${t.desc}</p></div>`)
      .join('');

    document.getElementById('general-rules-grid').innerHTML = DATA.GENERAL_RULES
      .map((r) => `<article class="rule-card"><span class="rule-num">${r.num}</span><h4>${r.title}</h4><p>${r.desc}</p></article>`)
      .join('');

    document.getElementById('faq-list').innerHTML = DATA.FAQS
      .map((f, idx) => `<div class="faq-item ${idx === 0 ? 'open' : ''}"><button type="button" class="faq-q"><span>${f.q}</span><span class="faq-icon">+</span></button><div class="faq-a"><p>${f.a}</p></div></div>`)
      .join('');

    document.getElementById('footer-contact-list').innerHTML = `
      <li>📍 ${info.location}</li>
      <li>📧 ${info.contactEmail}</li>
      <li>💬 WhatsApp: ${info.contactWhatsappDisplay}</li>
      <li>📸 Instagram: ${info.instagram}</li>
    `;

    const sportOptions = DATA.COMPETITIONS.map((c) => `<option value="${c.id}">${c.name} (${c.category})</option>`).join('');
    document.getElementById('hub-sport-filter').innerHTML = `<option value="all">Semua Cabang Lomba (7)</option>${sportOptions}`;
    document.getElementById('reg-sport').innerHTML = sportOptions;
  }

  function startCountdown() {
    const targetMs = new Date(DATA.EVENT_INFO.eventStartDate).getTime();
    function tick() {
      const diff = Math.max(0, targetMs - Date.now());
      const vals = {
        days: String(Math.floor(diff / 86400000)).padStart(2, '0'),
        hours: String(Math.floor((diff / 3600000) % 24)).padStart(2, '0'),
        minutes: String(Math.floor((diff / 60000) % 60)).padStart(2, '0'),
        seconds: String(Math.floor((diff / 1000) % 60)).padStart(2, '0'),
      };
      document.querySelectorAll('[data-cd]').forEach((el) => {
        const k = el.getAttribute('data-cd');
        if (vals[k] !== undefined) el.textContent = vals[k];
      });
    }
    tick();
    setInterval(tick, 1000);
  }

  // ==================== RUNNING TICKER & HERO HIGHLIGHTS ====================
  function renderLiveTickerAndHero() {
    const standings = DATA.computeFacultyStandings(pubState.brackets, pubState.faculties);
    const totalAllMedals = standings.reduce((acc, f) => acc + f.total, 0);
    const top = standings[0];

    if (totalAllMedals > 0 && top) {
      document.getElementById('hero-leader-code').textContent = `🥇 ${top.code}`;
      document.getElementById('hero-leader-label').textContent = `${top.points} Poin (${top.gold}E • ${top.silver}P • ${top.bronze}Pr)`;
    } else {
      document.getElementById('hero-leader-code').textContent = '🏆 0 Medali';
      document.getElementById('hero-leader-label').textContent = 'Menunggu Laga Pembuka';
    }

    // Dropdown fakultas pada modal daftar
    const regFac = document.getElementById('reg-faculty');
    if (regFac) {
      regFac.innerHTML = pubState.faculties.map((f) => `<option value="${f.name}">${f.code} — ${f.name}</option>`).join('');
    }

    const live = pubState.schedules.find((s) => s.status === 'Berlangsung');
    const upcoming = pubState.schedules.find((s) => s.status === 'Akan Datang');
    const match = live || upcoming || pubState.schedules[0];
    const nextMatchBox = document.getElementById('hero-next-match');

    if (match) {
      const comp = getCompetition(match.sportId);
      nextMatchBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag">${live ? '● SEDANG BERLANGSUNG' : 'LAGA TERDEKAT'} • ${comp.name.toUpperCase()}</span>
          <strong>${match.teamA} vs ${match.teamB}</strong>
          <small>${match.day} • ${match.time} • ${match.venue}</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="jadwal">Lihat Jadwal →</button>
      `;
    } else {
      nextMatchBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag prelaunch-tag">📅 JADWAL &amp; BAGAN BELUM TERSEDIA</span>
          <strong>Akan diumumkan resmi setelah Technical Meeting</strong>
          <small>Siapkan tim &amp; baca Buku Panduan 7 cabang lomba sejak sekarang!</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="lomba">Baca Guidebook →</button>
      `;
    }

    // Isi Marquee Ticker Bergerak (duplikat 2x agar seamless loop)
    const items = [
      `🏆 ${DATA.EVENT_INFO.name}: ${DATA.EVENT_INFO.themeTitle}`,
      totalAllMedals > 0 && top
        ? `👑 Puncak Klasemen: ${top.name} (${top.points} Poin — 🥇${top.gold} 🥈${top.silver} 🥉${top.bronze})`
        : `📢 INFO RESMI: Jadwal & Bagan Pertandingan belum tersedia — akan dirilis setelah Pendaftaran & Technical Meeting!`,
      live
        ? `🔴 LIVE SEKARANG: ${getCompetition(live.sportId).name} — ${live.teamA} (${live.scoreA || 0}) vs (${live.scoreB || 0}) ${live.teamB}`
        : `⏳ Persiapkan kontingen terbaikmu dari sekarang — baca Guidebook & Peraturan di menu 7 Lomba!`,
      `⚖️ Bobot Poin Resmi: 🥇 Emas = 5 Poin • 🥈 Perak = 3 Poin • 🥉 Perunggu = 2 Poin`,
      `🏀 7 Cabang Lomba: Basket Putra • Basket Putri • Futsal • Voli • Badminton • PES • Mobile Legends`,
    ].filter(Boolean);

    const tickerHtml = items.map((t) => `<span class="ticker-item">${t}</span><span class="ticker-sep">✦</span>`).join('');
    document.getElementById('live-ticker-track').innerHTML = tickerHtml + tickerHtml;
  }

  // ==================== 7 KARTU LOMBA ====================
  function renderCompetitions() {
    const grid = document.getElementById('competitions-grid');
    const list = pubState.activeCategory === 'all'
      ? DATA.COMPETITIONS
      : DATA.COMPETITIONS.filter((c) => c.category === pubState.activeCategory);

    grid.innerHTML = list.map((c, i) => {
      const accentHex = c.cardTheme === 'crimson' ? '#B83B3B' : '#1D5B3A';
      return `
        <div class="playing-card-wrap card-stagger" style="animation-delay:${i * 75}ms">
          <div class="playing-card-stack">
            <div class="playing-card theme-${c.cardTheme}" data-open-guidebook="${c.id}" tabindex="0" role="button" aria-label="Buka Buku Panduan ${c.name}">
              <div class="card-sheen"></div>
              <div class="card-inner-frame">
                <div class="card-corner-tl"><span class="suit-big">${c.suit}</span><span class="suit-dots">${c.suit}<br/>${c.suit}</span></div>
                <div class="card-corner-tr">${c.shortCode}</div>
                <div class="card-emblem-box">${ART.getSportIconSVG(c.iconType, accentHex)}</div>
                <div class="card-ribbon"><strong>${c.name}</strong><span>${c.format}</span></div>
                <div class="card-footer-script"><small>${DATA.EVENT_INFO.name}</small><span>${c.rosterSize}</span></div>
                <div class="card-corner-br">${c.suit}</div>
              </div>
            </div>
          </div>
          <div class="card-action-stack">
            <button type="button" class="btn-card-guidebook" data-open-guidebook="${c.id}">Buku Panduan</button>
            <button type="button" class="btn-coral btn-card-register" data-open-register="${c.id}">Daftar</button>
            <button type="button" class="btn-card-bracket-link" data-jump-bracket="${c.id}">Lihat Bagan 6 Tim →</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // ==================== KLASEMEN MEDALI FAKULTAS OTOMATIS (5 / 3 / 2 POIN) ====================
  function renderFacultyMedals() {
    const sorted = DATA.computeFacultyStandings(pubState.brackets, pubState.faculties);
    const sumGold = sorted.reduce((acc, f) => acc + f.gold, 0);
    const sumSilver = sorted.reduce((acc, f) => acc + f.silver, 0);
    const sumBronze = sorted.reduce((acc, f) => acc + f.bronze, 0);
    const hasAnyMedal = sumGold + sumSilver + sumBronze > 0;

    if (!hasAnyMedal) {
      document.getElementById('medal-podium').innerHTML = `
        <div class="podium-prelaunch-banner">
          <div class="notice-icon-circle">🏆</div>
          <div class="notice-body">
            <span class="notice-badge">⏳ BELUM ADA PEROLEHAN MEDALI</span>
            <h4>Pertandingan Belum Dimulai — Podium Juara Umum Masih Terbuka!</h4>
            <p>
              Seluruh kontingen saat ini masih berada pada <strong>0 poin</strong>. Begitu babak <strong>Grand Final</strong> dan <strong>Perebutan Juara 3</strong> pada tiap cabang selesai, medali <strong>🥇 Emas (5 pt)</strong>, <strong>🥈 Perak (3 pt)</strong>, dan <strong>🥉 Perunggu (2 pt)</strong> akan langsung masuk ke podium ini secara otomatis!
            </p>
          </div>
        </div>
      `;
    } else {
      const top3 = [sorted[1], sorted[0], sorted[2]].filter(Boolean);
      document.getElementById('medal-podium').innerHTML = top3.map((fac) => {
        const rank = sorted.indexOf(fac) + 1;
        const medalIcon = rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉';
        const rankText = rank === 1 ? 'PERINGKAT 1 • JUARA UMUM SEMENTARA' : `PERINGKAT ${rank}`;
        return `
          <div class="podium-card podium-rank-${rank}">
            <div class="podium-crown">${medalIcon}</div>
            <div class="faculty-shield" style="background:${fac.color}">${fac.code}</div>
            <span class="podium-rank-label">${rankText}</span>
            <h4>${fac.name}</h4>
            <p class="podium-motto">"${fac.motto}"</p>
            <div class="podium-medals-row">
              <span class="pm-pill gold">🥇 ${fac.gold}</span>
              <span class="pm-pill silver">🥈 ${fac.silver}</span>
              <span class="pm-pill bronze">🥉 ${fac.bronze}</span>
            </div>
            <div class="podium-points">${fac.points} Poin • ${fac.total} Medali</div>
          </div>
        `;
      }).join('');
    }

    document.getElementById('medal-summary-strip').innerHTML = `
      <div class="ms-box"><strong>${sorted.length}</strong><span>Kontingen Terdaftar</span></div>
      <div class="ms-box gold"><strong>🥇 ${sumGold}</strong><span>Emas (×5 Poin)</span></div>
      <div class="ms-box silver"><strong>🥈 ${sumSilver}</strong><span>Perak (×3 Poin)</span></div>
      <div class="ms-box bronze"><strong>🥉 ${sumBronze}</strong><span>Perunggu (×2 Poin)</span></div>
    `;

    const q = pubState.medalSearch.trim().toLowerCase();
    const maxPts = Math.max(1, ...sorted.map((f) => f.points));
    const filtered = sorted.filter((f) => !q || f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q));

    const tbody = document.getElementById('medal-table-body');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px">Fakultas tidak ditemukan.</td></tr>`;
    } else {
      tbody.innerHTML = filtered.map((fac) => {
        const rank = sorted.indexOf(fac) + 1;
        const pct = Math.round((fac.points / maxPts) * 100);
        const highlights = (fac.highlights || []).slice(0, 4);
        return `
          <tr class="${rank <= 3 ? 'is-top-rank' : ''}">
            <td><span class="rank-badge rank-${rank}">#${rank}</span></td>
            <td>
              <div class="fac-cell">
                <span class="fac-mini-shield" style="background:${fac.color}">${fac.code}</span>
                <div>
                  <strong>${fac.name}</strong>
                  <div class="fac-bar-track"><span class="fac-bar-fill" style="width:${pct}%;background:${fac.color}"></span></div>
                  ${highlights.length ? `<div class="fac-highlights">${highlights.map((h) => `<span>${h}</span>`).join('')}</div>` : '<small style="color:var(--ink-500)">Menunggu hasil Final &amp; Juara 3</small>'}
                </div>
              </div>
            </td>
            <td class="num-col"><span class="medal-count gold">${fac.gold}</span></td>
            <td class="num-col"><span class="medal-count silver">${fac.silver}</span></td>
            <td class="num-col"><span class="medal-count bronze">${fac.bronze}</span></td>
            <td class="num-col"><strong>${fac.total}</strong></td>
            <td class="num-col"><span class="pts-pill">${fac.points} pt</span></td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('sport-progress-strip').innerHTML = DATA.COMPETITIONS.map((c) => {
      const b = pubState.brackets[c.id];
      const view = BRACKET.computeBracketView(b);
      const filled = (b.slots || []).filter((s) => s && s.trim()).length;
      let statusLabel = filled === 0 ? 'Belum Diundi' : filled === 6 ? 'Siap Tanding' : `Undian ${filled}/6`;
      let extraClass = '';
      if (view.champion) { statusLabel = `🥇 ${view.champion}`; extraClass = 'done'; }
      else if (b.matches.p1.winner || b.matches.p2.winner || b.matches.sf1.winner || b.matches.sf2.winner) statusLabel = 'Sedang Jalan';
      return `<div class="standing-chip" data-jump-bracket="${c.id}" title="Lihat Bagan ${c.name}"><strong>${c.name}</strong><span class="standing-status ${extraClass}">${statusLabel}</span></div>`;
    }).join('');
  }

  function renderRulesSection() {
    document.getElementById('rules-sport-tabs').innerHTML = DATA.COMPETITIONS
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activeRulesSport ? 'active' : ''}" data-rules-sport="${c.id}">${c.suit} ${c.name}</button>`)
      .join('');
    const comp = getCompetition(pubState.activeRulesSport);
    document.getElementById('specific-rules-body').innerHTML = `
      <div class="specific-rules-meta">
        <div class="meta-pill-box"><small>Format</small><strong>${comp.format}</strong></div>
        <div class="meta-pill-box"><small>Kuota Pemain</small><strong>${comp.rosterSize}</strong></div>
        <div class="meta-pill-box"><small>Lokasi Arena</small><strong>${comp.venue}</strong></div>
        <div class="meta-pill-box"><small>Koordinator Cabor</small><strong>${comp.cpName} (${comp.cpPhone})</strong></div>
      </div>
      <ol class="rules-ol">${comp.rules.map((r) => `<li>${r}</li>`).join('')}</ol>
    `;
  }

  function renderScheduleAndResults() {
    const filter = pubState.activeHubFilter;
    const allDays = Array.from(new Set(pubState.schedules.map((s) => s.day)));

    document.getElementById('schedule-day-pills').innerHTML = [
      `<button type="button" class="day-pill ${pubState.activeScheduleDay === 'all' ? 'active' : ''}" data-day-filter="all">Semua Hari</button>`,
      ...allDays.map((d) => `<button type="button" class="day-pill ${pubState.activeScheduleDay === d ? 'active' : ''}" data-day-filter="${d.replace(/"/g, '&quot;')}">${d}</button>`),
    ].join('');

    const filteredSch = pubState.schedules.filter((s) => (filter === 'all' || s.sportId === filter) && (pubState.activeScheduleDay === 'all' || s.day === pubState.activeScheduleDay));
    const schList = document.getElementById('schedule-list');
    if (filteredSch.length === 0) {
      const isGlobalEmpty = pubState.schedules.length === 0;
      schList.innerHTML = `
        <div class="empty-notice-card">
          <div class="notice-icon-circle">📅</div>
          <span class="notice-badge">${isGlobalEmpty ? '⏳ TAHAP PRA-PENDAFTARAN / PERSIAPAN' : 'FILTER KOSONG'}</span>
          <h3>${isGlobalEmpty ? 'Jadwal Pertandingan Belum Tersedia' : 'Belum Ada Jadwal untuk Cabang Ini'}</h3>
          <p>
            ${
              isGlobalEmpty
                ? 'Saat ini turnamen masih berada pada tahap <strong>sebelum pendaftaran / sebelum Technical Meeting</strong>. Jadwal resmi seluruh 7 cabang lomba akan segera diumumkan dan otomatis tampil di halaman ini setelah proses pengundian Technical Meeting selesai!'
                : 'Belum ada jadwal pertandingan yang dirilis untuk cabang lomba yang dipilih. Silakan cek kembali setelah Technical Meeting.'
            }
          </p>
          <div class="empty-notice-actions">
            <button type="button" class="btn-coral btn-sm" id="btn-empty-open-reg">Daftar Tim Sekarang</button>
            <button type="button" class="btn-emerald-sm" data-go-view="lomba">📖 Baca Buku Panduan 7 Lomba</button>
          </div>
        </div>
      `;
      const emptyRegBtn = document.getElementById('btn-empty-open-reg');
      if (emptyRegBtn) emptyRegBtn.addEventListener('click', () => openRegisterModal());
    } else {
      schList.innerHTML = filteredSch.map((s) => {
        const comp = getCompetition(s.sportId);
        const statusCls = s.status === 'Berlangsung' ? 'live' : s.status === 'Selesai' ? 'finished' : 'upcoming';
        const scoreTag = s.scoreA !== '' && s.scoreB !== '' && s.scoreA !== null
          ? `<span class="sch-score-inline">${s.scoreA} – ${s.scoreB}</span>`
          : `<span class="sch-vs-pill">VS</span>`;
        return `
          <article class="schedule-card">
            <div class="sch-time-col"><strong>${s.time}</strong><small>${s.day}</small></div>
            <div class="sch-match-col">
              <div class="sch-badges"><span class="sport-chip">${comp.name}</span><span class="round-chip">${s.round}</span></div>
              <div class="sch-versus"><span>${s.teamA}</span>${scoreTag}<span>${s.teamB}</span></div>
            </div>
            <div class="sch-meta-col">
              <span class="status-pill ${statusCls}">${s.status === 'Berlangsung' ? '<span class="live-pulse-dot small"></span> ' : ''}${s.status}</span>
              <span class="sch-venue">📍 ${s.venue}</span>
            </div>
          </article>
        `;
      }).join('');
    }

    const mergedResults = [];
    DATA.COMPETITIONS.forEach((comp) => {
      const b = pubState.brackets[comp.id];
      const view = BRACKET.computeBracketView(b);
      ['final', 'thirdPlace', 'sf1', 'sf2', 'p1', 'p2'].forEach((mid) => {
        const m = view[mid];
        if (m && m.winner && m.teamA && m.teamB) {
          const winName = m.winner === 'A' ? m.teamA : m.teamB;
          const loseName = m.winner === 'A' ? m.teamB : m.teamA;
          let note = `${winName} lolos ke babak berikutnya; ${loseName} gugur.`;
          if (mid === 'final') note = `🥇 ${winName} meraih EMAS (+5 pt) & 🥈 ${loseName} meraih PERAK (+3 pt)!`;
          else if (mid === 'thirdPlace') note = `🥉 ${winName} meraih PERUNGGU (+2 pt) sebagai Juara 3!`;
          else if (mid === 'sf1' || mid === 'sf2') note = `${winName} melaju ke Grand Final; ${loseName} masuk laga Perebutan Juara 3.`;

          mergedResults.push({
            sportId: comp.id, round: m.label, date: 'Otomatis dari Bagan Live',
            teamA: m.teamA, teamB: m.teamB, scoreA: m.scoreA || '0', scoreB: m.scoreB || '0',
            winner: m.winner, mvp: m.mvp || '', note, mid,
          });
        }
      });
    });

    pubState.results.forEach((r) => {
      if (!mergedResults.some((d) => d.sportId === r.sportId && d.teamA === r.teamA && d.teamB === r.teamB)) mergedResults.push(r);
    });

    const filteredRes = filter === 'all' ? mergedResults : mergedResults.filter((r) => r.sportId === filter);
    const resGrid = document.getElementById('results-grid');
    if (filteredRes.length === 0) {
      resGrid.innerHTML = `
        <div class="empty-notice-card" style="grid-column:1 / -1">
          <div class="notice-icon-circle">🏅</div>
          <span class="notice-badge">⏳ MENUNGGU LAGA DIMULAI</span>
          <h3>Belum Ada Hasil Pertandingan</h3>
          <p>
            Pertandingan Olimpiade belum berlangsung. Skor akhir, status <strong>LOLOS / GUGUR</strong>, serta daftar <strong>MVP</strong> akan otomatis muncul secara live di sini segera setelah setiap laga selesai!
          </p>
          <div class="empty-notice-actions">
            <button type="button" class="btn-emerald-sm" data-go-view="bagan">Lihat Skema Bagan 6 Tim →</button>
          </div>
        </div>
      `;
    } else {
      resGrid.innerHTML = filteredRes.map((r) => {
        const comp = getCompetition(r.sportId);
        const aWin = r.winner === 'A';
        const winBadge = r.mid === 'final' ? '🥇 EMAS (+5pt)' : r.mid === 'thirdPlace' ? '🥉 PERUNGGU (+2pt)' : 'LOLOS ✓';
        const loseBadge = r.mid === 'final' ? '🥈 PERAK (+3pt)' : (r.mid === 'sf1' || r.mid === 'sf2') ? 'KE JUARA 3' : 'GUGUR ✕';
        return `
          <article class="result-card">
            <div class="result-head">
              <div class="sch-badges"><span class="sport-chip">${comp.name}</span><span class="round-chip">${r.round}</span></div>
              <small style="color:var(--ink-500);font-weight:700">${r.date}</small>
            </div>
            <div class="result-scoreboard">
              <div class="res-team ${aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${r.teamA}</strong><span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? winBadge : loseBadge}</span></div>
              <div class="res-score-center">${r.scoreA} – ${r.scoreB}</div>
              <div class="res-team right ${!aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${r.teamB}</strong><span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? winBadge : loseBadge}</span></div>
            </div>
            <div class="result-footer">${r.mvp ? `<div class="result-mvp">⭐ MVP: ${r.mvp}</div>` : ''}<div>${r.note}</div></div>
          </article>
        `;
      }).join('');
    }
  }

  function renderPublicBracket() {
    document.getElementById('public-bracket-tabs').innerHTML = DATA.COMPETITIONS
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activePublicBracketSport ? 'active' : ''}" data-public-bracket-sport="${c.id}">${c.suit} ${c.name}</button>`)
      .join('');
    const sportId = pubState.activePublicBracketSport;
    document.getElementById('public-bracket-container').innerHTML = BRACKET.renderBracketHTML(sportId, pubState.brackets[sportId], { readOnly: true });
  }

  function renderAllDynamic() {
    renderLiveTickerAndHero();
    renderFacultyMedals();
    renderScheduleAndResults();
    renderPublicBracket();
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  }

  function openGuidebookModal(sportId) {
    const comp = getCompetition(sportId);
    pubState.currentGuidebookSport = comp.id;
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
      <div class="gb-section"><h4>1. Gambaran Umum</h4><p>${comp.guidebook.overview}</p></div>
      <div class="gb-section"><h4>2. Sistem Pertandingan (6 Tim + Juara 3)</h4><p>${comp.guidebook.system}</p><p><b>Durasi / Format Skor:</b> ${comp.guidebook.duration}</p></div>
      <div class="gb-section"><h4>3. Persyaratan Peserta</h4><ul>${comp.guidebook.requirements.map((item) => `<li>${item}</li>`).join('')}</ul></div>
      <div class="gb-section"><h4>4. Perlengkapan Wajib</h4><p>${comp.guidebook.equipment}</p></div>
      <div class="gb-section"><h4>5. Peraturan Khusus ${comp.name}</h4><ol>${comp.rules.map((r) => `<li>${r}</li>`).join('')}</ol></div>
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

  function bindEvents() {
    const navToggle = document.getElementById('nav-toggle');
    const navLinks = document.getElementById('nav-links');
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });

    document.getElementById('btn-open-register-nav').addEventListener('click', () => openRegisterModal());
    document.getElementById('btn-hero-register').addEventListener('click', () => openRegisterModal());
    document.getElementById('medal-search').addEventListener('input', (e) => { pubState.medalSearch = e.target.value; renderFacultyMedals(); });

    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SOUND.playClick();
        pubState.activeCategory = btn.getAttribute('data-cat-filter');
        document.querySelectorAll('[data-cat-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderCompetitions();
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
      if (rulesTab) { SOUND.playClick(); pubState.activeRulesSport = rulesTab.getAttribute('data-rules-sport'); renderRulesSection(); return; }

      const pubBracketTab = e.target.closest('[data-public-bracket-sport]');
      if (pubBracketTab) { SOUND.playClick(); pubState.activePublicBracketSport = pubBracketTab.getAttribute('data-public-bracket-sport'); renderPublicBracket(); return; }

      const dayPill = e.target.closest('[data-day-filter]');
      if (dayPill) { SOUND.playClick(); pubState.activeScheduleDay = dayPill.getAttribute('data-day-filter'); renderScheduleAndResults(); return; }

      const faqBtn = e.target.closest('.faq-q');
      if (faqBtn) { faqBtn.closest('.faq-item').classList.toggle('open'); return; }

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

    document.querySelectorAll('[data-hub-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        SOUND.playClick();
        const target = tab.getAttribute('data-hub-tab');
        pubState.activeHubTab = target;
        document.querySelectorAll('[data-hub-tab]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('hub-schedule-panel').classList.toggle('active', target === 'schedule');
        document.getElementById('hub-results-panel').classList.toggle('active', target === 'results');
      });
    });

    document.getElementById('hub-sport-filter').addEventListener('change', (e) => { pubState.activeHubFilter = e.target.value; renderScheduleAndResults(); });
    document.getElementById('reg-sport').addEventListener('change', (e) => updateRegSportSummary(e.target.value));

    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const sportId = document.getElementById('reg-sport').value;
      const comp = getCompetition(sportId);
      const faculty = document.getElementById('reg-faculty').value;
      const teamName = document.getElementById('reg-team-name').value.trim();
      const captain = document.getElementById('reg-captain').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const members = document.getElementById('reg-members').value.trim();

      const waText = encodeURIComponent(
        `Halo Panitia ${DATA.EVENT_INFO.name}!\nSaya mendaftarkan tim kontingen:\n- Fakultas: ${faculty}\n- Cabang: ${comp.name}\n- Nama Tim: ${teamName}\n- Kapten/Manajer: ${captain}\n- WA: ${phone}\n- Anggota: ${members}`
      );
      const waLink = `https://wa.me/${DATA.EVENT_INFO.contactWhatsapp}?text=${waText}`;

      document.getElementById('register-form').classList.add('hidden');
      const box = document.getElementById('reg-success-box');
      box.classList.remove('hidden');
      box.innerHTML = `
        <h4>🎉 Formulir Tim "${teamName}" Siap Dikirim!</h4>
        <p>Kontingen: <b>${faculty}</b> • Cabang: <b>${comp.name}</b></p>
        <p style="font-size:0.86rem">Klik tombol di bawah untuk mengirim data pendaftaran &amp; berkas resmi ke WhatsApp Panitia.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px">
          <a href="${waLink}" target="_blank" rel="noopener" class="btn-coral">💬 Kirim ke WhatsApp Panitia</a>
          <button type="button" class="btn-emerald-sm" id="btn-reg-another">Daftar Tim Lain</button>
        </div>
      `;
      SOUND.playWinFanfare(false);
      document.getElementById('btn-reg-another').addEventListener('click', () => {
        document.getElementById('register-form').reset();
        openRegisterModal(sportId);
      });
    });

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '#beranda').replace('#', '');
      if (VALID_VIEWS.includes(h)) switchView(h, false);
    });
  }

  function init() {
    initStaticContent();
    syncFromLocalStorage(false);
    startCountdown();
    renderCompetitions();
    renderRulesSection();
    renderAllDynamic();
    bindEvents();
    startLiveSyncWatchers();

    const initialHash = (window.location.hash || '#beranda').replace('#', '');
    switchView(VALID_VIEWS.includes(initialHash) ? initialHash : 'beranda', false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
