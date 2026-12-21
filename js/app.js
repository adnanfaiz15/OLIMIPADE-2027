/* ============================================================================
 * CONTROLLER PORTAL PUBLIK OLIMPIADE 2027 (SINGLE-VIEW & READ-ONLY)
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const VALID_VIEWS = ['beranda', 'tentang', 'lomba', 'klasemen', 'peraturan', 'jadwal', 'bagan', 'faq'];

  const pubState = {
    currentView: 'beranda',
    brackets: DATA.createInitialBrackets(),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    results: JSON.parse(JSON.stringify(DATA.INITIAL_RESULTS)),
    faculties: JSON.parse(JSON.stringify(DATA.INITIAL_FACULTY_MEDALS)),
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

  function calcPoints(fac) {
    return Number(fac.gold || 0) * 10 + Number(fac.silver || 0) * 5 + Number(fac.bronze || 0) * 3;
  }

  function calcTotalMedals(fac) {
    return Number(fac.gold || 0) + Number(fac.silver || 0) + Number(fac.bronze || 0);
  }

  function getSortedFaculties() {
    return [...pubState.faculties].sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return a.name.localeCompare(b.name);
    });
  }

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

  function initStaticContent() {
    const info = DATA.EVENT_INFO;

    document.getElementById('nav-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('footer-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();

    document.getElementById('nav-event-short').textContent = info.shortName;
    document.getElementById('nav-event-sub').textContent = `${info.name.replace(info.shortName, '').trim() || '2027'} • 7 ARENA`;
    document.getElementById('hero-eyebrow-text').textContent = `★ ${info.name} • 7 CABANG • SISTEM GUGUR 6 TIM`;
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
    document.getElementById('reg-faculty').innerHTML = pubState.faculties
      .map((f) => `<option value="${f.name}">${f.code} — ${f.name}</option>`)
      .join('');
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

  function renderHeroHighlights() {
    const sorted = getSortedFaculties();
    if (sorted[0]) {
      document.getElementById('hero-leader-code').textContent = `🥇 ${sorted[0].code}`;
      document.getElementById('hero-leader-label').textContent = `${sorted[0].gold} Emas • Puncak Klasemen`;
    }

    const container = document.getElementById('hero-next-match');
    const live = pubState.schedules.find((s) => s.status === 'Berlangsung');
    const upcoming = pubState.schedules.find((s) => s.status === 'Akan Datang');
    const match = live || upcoming || pubState.schedules[0];
    if (!match) return;

    const comp = getCompetition(match.sportId);
    container.innerHTML = `
      <div class="next-match-info">
        <span class="next-match-tag">${live ? '● SEDANG BERLANGSUNG' : 'LAGA TERDEKAT'} • ${comp.name.toUpperCase()}</span>
        <strong>${match.teamA} vs ${match.teamB}</strong>
        <small>${match.day} • ${match.time} • ${match.venue}</small>
      </div>
      <button type="button" class="btn-emerald-sm" data-go-view="jadwal">Lihat Jadwal →</button>
    `;
  }

  function renderCompetitions() {
    const grid = document.getElementById('competitions-grid');
    const list = pubState.activeCategory === 'all'
      ? DATA.COMPETITIONS
      : DATA.COMPETITIONS.filter((c) => c.category === pubState.activeCategory);

    grid.innerHTML = list.map((c) => {
      const accentHex = c.cardTheme === 'crimson' ? '#B83B3B' : '#1D5B3A';
      return `
        <div class="playing-card-wrap">
          <div class="playing-card-stack">
            <div class="playing-card theme-${c.cardTheme}" data-open-guidebook="${c.id}" tabindex="0" role="button" aria-label="Buka Buku Panduan ${c.name}">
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

  function renderFacultyMedals() {
    const sorted = getSortedFaculties();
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
          <div class="podium-points">${calcPoints(fac)} Poin • ${calcTotalMedals(fac)} Medali</div>
        </div>
      `;
    }).join('');

    const sumGold = sorted.reduce((acc, f) => acc + Number(f.gold || 0), 0);
    const sumSilver = sorted.reduce((acc, f) => acc + Number(f.silver || 0), 0);
    const sumBronze = sorted.reduce((acc, f) => acc + Number(f.bronze || 0), 0);
    document.getElementById('medal-summary-strip').innerHTML = `
      <div class="ms-box"><strong>${sorted.length}</strong><span>Kontingen Fakultas</span></div>
      <div class="ms-box gold"><strong>🥇 ${sumGold}</strong><span>Total Medali Emas</span></div>
      <div class="ms-box silver"><strong>🥈 ${sumSilver}</strong><span>Total Medali Perak</span></div>
      <div class="ms-box bronze"><strong>🥉 ${sumBronze}</strong><span>Total Medali Perunggu</span></div>
    `;

    const q = pubState.medalSearch.trim().toLowerCase();
    const maxPts = Math.max(1, ...sorted.map((f) => calcPoints(f)));
    const filtered = sorted.filter((f) => !q || f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q));

    const tbody = document.getElementById('medal-table-body');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px">Fakultas tidak ditemukan.</td></tr>`;
    } else {
      tbody.innerHTML = filtered.map((fac) => {
        const rank = sorted.indexOf(fac) + 1;
        const pts = calcPoints(fac);
        const pct = Math.round((pts / maxPts) * 100);
        const highlights = (fac.highlights || []).slice(0, 3);
        return `
          <tr class="${rank <= 3 ? 'is-top-rank' : ''}">
            <td><span class="rank-badge rank-${rank}">#${rank}</span></td>
            <td>
              <div class="fac-cell">
                <span class="fac-mini-shield" style="background:${fac.color}">${fac.code}</span>
                <div>
                  <strong>${fac.name}</strong>
                  <div class="fac-bar-track"><span class="fac-bar-fill" style="width:${pct}%;background:${fac.color}"></span></div>
                  ${highlights.length ? `<div class="fac-highlights">${highlights.map((h) => `<span>${h}</span>`).join('')}</div>` : ''}
                </div>
              </div>
            </td>
            <td class="num-col"><span class="medal-count gold">${fac.gold}</span></td>
            <td class="num-col"><span class="medal-count silver">${fac.silver}</span></td>
            <td class="num-col"><span class="medal-count bronze">${fac.bronze}</span></td>
            <td class="num-col"><strong>${calcTotalMedals(fac)}</strong></td>
            <td class="num-col"><span class="pts-pill">${pts} pt</span></td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('sport-progress-strip').innerHTML = DATA.COMPETITIONS.map((c) => {
      const b = pubState.brackets[c.id];
      const view = BRACKET.computeBracketView(b);
      const filled = (b.slots || []).filter((s) => s && s.trim()).length;
      let statusLabel = filled === 6 ? 'Siap Tanding' : `Undian ${filled}/6`;
      let extraClass = '';
      if (view.champion) { statusLabel = `🏆 ${view.champion}`; extraClass = 'done'; }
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
      schList.innerHTML = `<div class="parchment-card">Belum ada jadwal pertandingan untuk filter ini.</div>`;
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
              <span class="status-pill ${statusCls}">${s.status === 'Berlangsung' ? '● ' : ''}${s.status}</span>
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
      ['p1', 'p2', 'sf1', 'sf2', 'final'].forEach((mid) => {
        const m = view[mid];
        if (m.winner && m.teamA && m.teamB) {
          mergedResults.push({
            sportId: comp.id, round: m.label, date: 'Hasil Resmi Bagan',
            teamA: m.teamA, teamB: m.teamB, scoreA: m.scoreA || '0', scoreB: m.scoreB || '0',
            winner: m.winner, mvp: m.mvp || '',
            note: mid === 'final'
              ? `🏆 ${m.winner === 'A' ? m.teamA : m.teamB} resmi meraih JUARA 1 ${comp.name}!`
              : `${m.winner === 'A' ? m.teamA : m.teamB} lolos ke babak berikutnya; ${m.winner === 'A' ? m.teamB : m.teamA} gugur.`,
          });
        }
      });
    });

    pubState.results.forEach((r) => {
      if (!mergedResults.some((d) => d.sportId === r.sportId && d.teamA === r.teamA && d.teamB === r.teamB)) {
        mergedResults.push(r);
      }
    });

    const filteredRes = filter === 'all' ? mergedResults : mergedResults.filter((r) => r.sportId === filter);
    const resGrid = document.getElementById('results-grid');
    if (filteredRes.length === 0) {
      resGrid.innerHTML = `<div class="parchment-card">Belum ada hasil pertandingan tercatat untuk cabang ini.</div>`;
    } else {
      resGrid.innerHTML = filteredRes.map((r) => {
        const comp = getCompetition(r.sportId);
        const aWin = r.winner === 'A';
        return `
          <article class="result-card">
            <div class="result-head">
              <div class="sch-badges"><span class="sport-chip">${comp.name}</span><span class="round-chip">${r.round}</span></div>
              <small style="color:var(--ink-500);font-weight:700">${r.date}</small>
            </div>
            <div class="result-scoreboard">
              <div class="res-team ${aWin ? 'is-winner' : 'is-loser'}"><strong>${r.teamA}</strong><span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? 'LOLOS ✓' : 'GUGUR ✕'}</span></div>
              <div class="res-score-center">${r.scoreA} – ${r.scoreB}</div>
              <div class="res-team right ${!aWin ? 'is-winner' : 'is-loser'}"><strong>${r.teamB}</strong><span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? 'LOLOS ✓' : 'GUGUR ✕'}</span></div>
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

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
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
      <div class="gb-section"><h4>2. Sistem Pertandingan (6 Tim Sistem Gugur)</h4><p>${comp.guidebook.system}</p><p><b>Durasi / Format Skor:</b> ${comp.guidebook.duration}</p></div>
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
    startCountdown();
    renderHeroHighlights();
    renderCompetitions();
    renderFacultyMedals();
    renderRulesSection();
    renderScheduleAndResults();
    renderPublicBracket();
    bindEvents();

    const initialHash = (window.location.hash || '#beranda').replace('#', '');
    switchView(VALID_VIEWS.includes(initialHash) ? initialHash : 'beranda', false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
