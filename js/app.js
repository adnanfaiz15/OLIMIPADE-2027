/* ============================================================================
 * CONTROLLER WEB PUBLISH OLIMIPADE 2027 FMIPA (READ-ONLY)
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
    sponsors: JSON.parse(JSON.stringify(DATA.INITIAL_SPONSORS || [])),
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
    activeHubTab: 'daily',
    activeHubFilter: 'all',
    activeStatusFilter: 'all',
    activeScheduleDayId: 'all',
    medalSearch: '',
    activeNewsCat: 'all',
    currentGuidebookSport: DATA.INITIAL_COMPETITIONS[0].id,
  };

  let lastRenderedPhase = null;

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getComp(id) {
    return pubState.competitions.find((c) => c.id === id) || pubState.competitions[0];
  }

  function normalizeVenues(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item, idx) => {
        if (typeof item === 'string') return { id: 'v-' + idx, name: item.trim(), mapsUrl: '' };
        if (item && typeof item === 'object') return { id: item.id || ('v-' + idx), name: String(item.name || '').trim(), mapsUrl: String(item.mapsUrl || '').trim() };
        return null;
      })
      .filter((v) => v && v.name);
  }

  function getVenueMapsUrl(venueName, overrideUrl = '') {
    if (overrideUrl && overrideUrl.trim()) return overrideUrl.trim();
    const clean = String(venueName || '').trim();
    if (!clean) return '';
    const venues = normalizeVenues(pubState.settings.venues);
    const hit = venues.find((v) => v.name.toLowerCase() === clean.toLowerCase());
    if (hit && hit.mapsUrl) return hit.mapsUrl;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
  }

  function getSportVenueList(comp) {
    if (Array.isArray(comp.venues) && comp.venues.length > 0) {
      return comp.venues.map((v) => (typeof v === 'string' ? v.trim() : (v && v.name) || '')).filter(Boolean);
    }
    const raw = String(comp.venue || '').trim();
    return raw ? raw.split(/\s*•\s*/).filter(Boolean) : [];
  }

  function formatSportVenuesText(comp) {
    const list = getSportVenueList(comp);
    return list.length > 0 ? list.join(' • ') : '—';
  }

  function renderSportVenuesLinksHTML(comp) {
    const list = getSportVenueList(comp);
    if (list.length === 0) return '—';
    return `<ul class="venue-clean-list">${list.map((name) => {
      const href = getVenueMapsUrl(name);
      return `<li><a href="${escapeHtml(href)}" target="_blank" rel="noopener" class="inline-map-link" title="Buka di Google Maps">${ART.icon('pin', 13)} <span>${escapeHtml(name)}</span></a></li>`;
    }).join('')}</ul>`;
  }

  function renderSportContactsListHTML(comp) {
    const list = Array.isArray(comp.contacts) && comp.contacts.length > 0
      ? comp.contacts.filter((cp) => (cp.name || '').trim() || (cp.phone || '').trim())
      : [{ name: comp.cpName, phone: comp.cpPhone }].filter((cp) => cp.name || cp.phone);
    if (list.length === 0) return '—';
    return `<ul class="venue-clean-list">${list.map((cp) =>
      `<li>${ART.icon('phone', 13)} <span>${escapeHtml(cp.name || 'CP')}${cp.phone ? ' (' + escapeHtml(cp.phone) + ')' : ''}</span></li>`
    ).join('')}</ul>`;
  }

  function formatSportContactsText(comp) {
    if (Array.isArray(comp.contacts) && comp.contacts.length > 0) {
      return comp.contacts
        .filter((cp) => (cp.name || '').trim() || (cp.phone || '').trim())
        .map((cp) => `${cp.name || 'CP'}${cp.phone ? ' (' + cp.phone + ')' : ''}`)
        .join(' • ');
    }
    return [comp.cpName, comp.cpPhone ? `(${comp.cpPhone})` : ''].filter(Boolean).join(' ') || '—';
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
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? `${iso}T12:00:00+07:00` : iso;
    const d = new Date(normalized);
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

  // ==================== EMBED VIDEO (YOUTUBE / DRIVE / MP4) ====================
  function buildVideoEmbedHTML(videoUrl, videoDataUrl) {
    if (videoDataUrl && videoDataUrl.startsWith('data:video/')) {
      return `<div class="news-video-frame"><video controls playsinline preload="metadata" src="${videoDataUrl}"></video></div>`;
    }
    const raw = (videoUrl || '').trim();
    if (!raw) return '';

    // 1. YouTube (watch, youtu.be, shorts, embed)
    const ytMatch = raw.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      return `<div class="news-video-frame"><iframe src="https://www.youtube.com/embed/${escapeHtml(ytMatch[1])}" title="Video Berita" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
    }

    // 2. Google Drive Video
    const gdMatch = raw.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);
    if (gdMatch) {
      return `<div class="news-video-frame"><iframe src="https://drive.google.com/file/d/${escapeHtml(gdMatch[1])}/preview" title="Video Google Drive" allow="autoplay" allowfullscreen loading="lazy"></iframe></div>`;
    }

    // 3. Direct MP4 / WebM / Ogg
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(raw)) {
      return `<div class="news-video-frame"><video controls playsinline preload="metadata" src="${escapeHtml(raw)}"></video></div>`;
    }

    // 4. Link video lain (TikTok / Instagram / dll.)
    return `<div class="gb-external-banner">${ART.icon('video', 15)} Tautan Video: <a href="${escapeHtml(raw)}" target="_blank" rel="noopener"><b>Tonton Video &rarr;</b></a></div>`;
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
      pubState.settings = {
        ...DATA.INITIAL_SETTINGS,
        ...parsed.settings,
        socials: { ...(DATA.INITIAL_SETTINGS.socials || {}), ...(parsed.settings.socials || {}) },
        venues: normalizeVenues(Array.isArray(parsed.settings.venues) ? parsed.settings.venues : DATA.INITIAL_SETTINGS.venues),
        contacts: Array.isArray(parsed.settings.contacts) ? parsed.settings.contacts : DATA.INITIAL_SETTINGS.contacts,
        newsCategories: Array.isArray(parsed.settings.newsCategories) && parsed.settings.newsCategories.length > 0
          ? parsed.settings.newsCategories
          : DATA.INITIAL_SETTINGS.newsCategories,
      };
    }
    pubState.sponsors = Array.isArray(parsed.sponsors) ? parsed.sponsors : [];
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
    if (notify) showToast('Data diperbarui.');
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
    if (!url) return;
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.schemaVersion === 4) {
        applyIncomingState(json, notify);
      }
    } catch {}
  }

  // ==================== RESOLVE JADWAL TERHUBUNG BAGAN ====================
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
    copy.mapsUrl = getVenueMapsUrl(copy.venue, copy.mapsUrl);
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

  // ==================== NAVIGASI PER HALAMAN ====================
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
    if (target === 'beranda') renderHeroPhaseCard(false);
    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
  }

  // ==================== PAGE 1: 3-FASE DINAMIS (60 FPS NO DOM THRASHING) ====================
  function renderRegistrationButtonState() {
    const open = isRegistrationOpen();
    const navBtn = document.getElementById('btn-open-register-nav');
    if (navBtn) navBtn.classList.toggle('hidden', !open);
  }

  function renderHeroPhaseCard(forceRebuild = false) {
    renderRegistrationButtonState();
    const wrap = document.getElementById('hero-phase-wrapper');
    if (!wrap) return;

    const now = Date.now();
    const openMs = new Date(pubState.settings.openingDate).getTime();
    const closeMs = new Date(pubState.settings.closingDate).getTime();

    if (now < openMs) {
      const diff = Math.max(0, openMs - now);
      const days = String(Math.floor(diff / 86400000)).padStart(2, '0');
      const hours = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
      const minutes = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
      const seconds = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');

      if (!forceRebuild && lastRenderedPhase === 'countdown' && document.getElementById('cd-secs')) {
        document.getElementById('cd-days').textContent = days;
        document.getElementById('cd-hours').textContent = hours;
        document.getElementById('cd-mins').textContent = minutes;
        document.getElementById('cd-secs').textContent = seconds;
        return;
      }

      lastRenderedPhase = 'countdown';
      wrap.innerHTML = `
        <div class="countdown-panel phase-countdown">
          <div class="countdown-header">
            <span class="cd-label">${ART.icon('clock', 14)} HITUNG MUNDUR OPENING CEREMONY</span>
            <span class="cd-date-badge">${formatDateID(pubState.settings.openingDate, true)}</span>
          </div>
          <div class="countdown-grid">
            <div class="cd-box"><span class="cd-num" id="cd-days">${days}</span><small>Hari</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box"><span class="cd-num" id="cd-hours">${hours}</span><small>Jam</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box"><span class="cd-num" id="cd-mins">${minutes}</span><small>Menit</small></div>
            <div class="cd-sep">:</div>
            <div class="cd-box cd-box-sec"><span class="cd-num" id="cd-secs">${seconds}</span><small>Detik</small></div>
          </div>
          <div class="phase-sub-dates">
            <span>${ART.icon('calendar', 14)} ${formatDateID(pubState.settings.openingDate)} – ${formatDateID(pubState.settings.closingDate)}</span>
          </div>
        </div>
      `;
    } else if (now >= openMs && now <= closeMs) {
      if (!forceRebuild && lastRenderedPhase === 'live') return;
      lastRenderedPhase = 'live';
      wrap.innerHTML = `
        <div class="phase-live-card">
          <div class="phase-live-pill"><span class="live-pulse-dot"></span> SEDANG BERLANGSUNG</div>
          <h2 class="phase-live-title">Turnamen Sedang Berlangsung</h2>
          <div class="phase-date-range">
            ${formatDateID(pubState.settings.openingDate)} &mdash; ${formatDateID(pubState.settings.closingDate)}
          </div>
        </div>
      `;
    } else {
      if (!forceRebuild && lastRenderedPhase === 'finished') return;
      lastRenderedPhase = 'finished';
      const standings = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
      const anyMedal = standings.some((p) => p.total > 0);
      const champ = standings[0];

      wrap.innerHTML = `
        <div class="phase-finished-card">
          <div class="phase-trophy-float">${ART.icon('trophy', 44)}</div>
          <span class="phase-done-pill">KOMPETISI SELESAI</span>
          <h2 class="phase-champ-headline">
            ${anyMedal && champ ? `JUARA UMUM: PRODI ${escapeHtml(champ.name).toUpperCase()}` : 'KOMPETISI SELESAI'}
          </h2>
          ${
            anyMedal && champ
              ? `<div class="phase-champ-medals">
                   <span>${ART.medalBadge('gold', 15)} ${champ.gold} Emas</span>
                   <span>${ART.medalBadge('silver', 15)} ${champ.silver} Perak</span>
                   <span>${ART.medalBadge('bronze', 15)} ${champ.bronze} Perunggu</span>
                   <span class="champ-pt-pill">${champ.points} Poin</span>
                 </div>`
              : `<p class="phase-live-note">${formatDateID(pubState.settings.openingDate)} – ${formatDateID(pubState.settings.closingDate)}</p>`
          }
        </div>
      `;
    }
  }

  // ==================== PAGE 1 BOTTOM: SPONSOR & FOOTER STADION ====================
  function renderSponsorsAndHomeFooter() {
    const s = pubState.settings;
    const sponsorGrid = document.getElementById('home-sponsor-grid');
    if (sponsorGrid) {
      if (pubState.sponsors.length === 0) {
        sponsorGrid.innerHTML = `
          <div class="sponsor-empty-card">
            <span>Open Sponsorship</span>
            <small>OLIMIPADE 2027 FMIPA</small>
          </div>
        `;
      } else {
        sponsorGrid.innerHTML = pubState.sponsors.map((sp) => {
          const inner = `
            <div class="sponsor-sheen" aria-hidden="true"></div>
            <img src="${escapeHtml(sp.imageUrl)}" alt="${escapeHtml(sp.name || 'Sponsor')}" loading="lazy" />
          `;
          if (sp.linkUrl && sp.linkUrl.trim()) {
            return `<a href="${escapeHtml(sp.linkUrl)}" target="_blank" rel="noopener" class="sponsor-logo-card" title="${escapeHtml(sp.name || 'Sponsor')}">${inner}</a>`;
          }
          return `<div class="sponsor-logo-card" title="${escapeHtml(sp.name || 'Sponsor')}">${inner}</div>`;
        }).join('');
      }
    }

    const orgEl = document.getElementById('hf-org-name');
    if (orgEl) orgEl.textContent = s.footerOrgName || s.eventName || 'OLIMIPADE FMIPA';

    const addrEl = document.getElementById('hf-address');
    if (addrEl) {
      const addrLines = String(s.footerAddress || s.location || '').split(/\n+/).filter(Boolean);
      addrEl.innerHTML = addrLines.map(escapeHtml).join('<br/>');
    }

    const copyEl = document.getElementById('hf-copyright');
    if (copyEl) copyEl.textContent = s.footerCopyright || '© 2027 OLIMIPADE FMIPA. All rights reserved.';

    const cpEl = document.getElementById('hf-contacts-list');
    if (cpEl) {
      const cpList = Array.isArray(s.contacts) ? s.contacts : [];
      const rows = [
        s.contactEmail ? `<li>${ART.icon('mail', 13)} ${escapeHtml(s.contactEmail)}</li>` : '',
        ...cpList.map((cp) => `<li>${ART.icon('phone', 13)} ${escapeHtml(cp.name)}${cp.role ? ' (' + escapeHtml(cp.role) + ')' : ''}: ${escapeHtml(cp.phone)}</li>`),
      ].filter(Boolean);
      cpEl.innerHTML = rows.join('');
    }

    const socRow = document.getElementById('hf-social-row');
    if (socRow) {
      const soc = s.socials || {};
      const entries = [
        { key: 'instagram', label: 'Instagram', icon: 'instagram', url: soc.instagram },
        { key: 'youtube', label: 'YouTube', icon: 'youtube', url: soc.youtube },
        { key: 'twitter', label: 'X / Twitter', icon: 'twitter', url: soc.twitter },
        { key: 'tiktok', label: 'TikTok', icon: 'tiktok', url: soc.tiktok },
        { key: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp', url: soc.whatsapp },
      ].filter((item) => item.url && item.url.trim());

      socRow.innerHTML = entries.length > 0
        ? entries.map((item) => `
            <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener" class="hf-social-btn" aria-label="${item.label}" title="${item.label}">
              ${ART.icon(item.icon, 18)}
            </a>
          `).join('')
        : `<small style="opacity:0.75">Belum ada tautan media sosial.</small>`;
    }
  }

  function renderHeroAndTicker() {
    const s = pubState.settings;
    document.getElementById('nav-event-short').textContent = s.shortName || 'OLIMIPADE';
    document.getElementById('nav-event-sub').textContent = `${(s.eventName || '').replace(s.shortName || '', '').trim() || '2027'} • FMIPA`;
    document.getElementById('hero-welcome-heading').textContent = s.welcomeHeading || 'WELCOME OLIMIPADE 2027';
    document.getElementById('hero-faculty-subtitle').textContent = s.facultySubtitle || 'Kompetisi Olahraga Fakultas Matematika dan Ilmu Pengetahuan Alam';
    document.getElementById('hero-news-count').textContent = `${pubState.news.length} Berita`;

    const standings = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
    const hasMedals = standings.some((p) => p.total > 0);
    if (hasMedals && standings[0]) {
      document.getElementById('hero-leader-code').textContent = standings[0].code;
      document.getElementById('hero-leader-label').textContent = `${standings[0].name} • ${standings[0].points} Poin`;
    } else {
      document.getElementById('hero-leader-code').textContent = `${pubState.prodis.length} Prodi`;
      document.getElementById('hero-leader-label').textContent = 'FMIPA';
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
          <span class="next-match-tag">${live ? 'SEDANG BERLANGSUNG' : 'PERTANDINGAN TERDEKAT'} • ${escapeHtml(comp.name).toUpperCase()}</span>
          <strong>${escapeHtml(nextMatch.teamA)} vs ${escapeHtml(nextMatch.teamB)}</strong>
          <small>${escapeHtml(nextMatch.dayLabel || formatDayShort(nextMatch.dateIso))} • ${escapeHtml(nextMatch.time)} • ${escapeHtml(nextMatch.venue)}</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="jadwal">Lihat Jadwal &rarr;</button>
      `;
    } else {
      nextBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag prelaunch-tag">JADWAL PERTANDINGAN</span>
          <strong>Jadwal belum tersedia</strong>
          <small>Informasi pertandingan terdekat akan tampil di sini.</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="lomba">Lihat Lomba &rarr;</button>
      `;
    }

    const standingsTickerText = hasMedals
      ? 'Klasemen Medali: ' + standings.map((p, i) => `#${i + 1} ${p.name} (${p.points} pt)`).join('  •  ')
      : 'Kontingen FMIPA: ' + standings.map((p) => `${p.name} (${p.points} pt)`).join('  •  ');

    const items = [
      `${s.welcomeHeading} — ${s.facultySubtitle}`,
      isRegistrationOpen()
        ? `Pendaftaran dibuka sampai ${formatDateID(s.regCloseDate, true)}`
        : `Opening Ceremony: ${formatDateID(s.openingDate, true)}`,
      standingsTickerText,
      live ? `Berlangsung: ${getComp(live.sportId).name} — ${live.teamA} (${live.scoreA || 0}) vs (${live.scoreB || 0}) ${live.teamB}` : '',
    ].filter(Boolean);

    const html = items.map((t) => `<span class="ticker-item">${escapeHtml(t)}</span><span class="ticker-sep">&bull;</span>`).join('');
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

    const pillarIcon = { flame: 'flame', shield: 'shield', sparkles: 'trophy' };
    document.getElementById('about-pillars').innerHTML = st.about.pillars
      .map((pl) => `<div class="pillar-card"><div class="pillar-icon">${ART.icon(pillarIcon[pl.icon] || 'star', 22)}</div><div><h4>${pl.title}</h4><span class="pillar-sub">${pl.subtitle}</span><p>${pl.desc}</p></div></div>`)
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

  // ==================== PAGE 3: 7 KARTU LOMBA & PERATURAN ====================
  function renderCompetitionsAndRules() {
    const regOpen = isRegistrationOpen();
    const now = Date.now();
    const openMs = new Date(pubState.settings.regOpenDate).getTime();

    const descEl = document.getElementById('lomba-reg-status-desc');
    if (regOpen) {
      descEl.innerHTML = `Pendaftaran dibuka sampai <strong>${formatDateID(pubState.settings.regCloseDate, true)}</strong>.`;
    } else if (now < openMs) {
      descEl.innerHTML = `Pendaftaran dibuka pada <strong>${formatDateID(pubState.settings.regOpenDate, true)}</strong>.`;
    } else {
      descEl.innerHTML = `Periode pendaftaran telah berakhir.`;
    }

    const list = pubState.activeCategory === 'all'
      ? pubState.competitions
      : pubState.competitions.filter((c) => c.category === pubState.activeCategory);

    document.getElementById('competitions-grid').innerHTML = list.map((c, i) => {
      const accentHex = c.cardTheme === 'crimson' ? '#B83B3B' : '#1D5B3A';
      const suitLg = ART.suitIcon(c.suit, 16);
      const suitSm = ART.suitIcon(c.suit, 10);
      const regBtnHtml = regOpen
        ? `<button type="button" class="btn-coral btn-card-register" data-open-register="${c.id}">Daftar</button>`
        : `<span class="card-reg-closed-pill">${now < openMs ? 'Pendaftaran Belum Dibuka' : 'Pendaftaran Ditutup'}</span>`;

      return `
        <div class="playing-card-wrap card-stagger" style="animation-delay:${i * 55}ms">
          <div class="playing-card-stack">
            <div class="playing-card theme-${c.cardTheme}" data-open-guidebook="${c.id}" tabindex="0" role="button">
              <div class="card-sheen"></div>
              <div class="card-inner-frame">
                <div class="card-corner-tl"><span class="suit-big">${suitLg}</span><span class="suit-dots">${suitSm}${suitSm}</span></div>
                <div class="card-corner-tr">${escapeHtml(c.shortCode)}</div>
                <div class="card-emblem-box">${ART.getSportIconSVG(c.iconType, accentHex)}</div>
                <div class="card-ribbon"><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.format)}</span></div>
                <div class="card-footer-script"><small>${escapeHtml(pubState.settings.eventName)}</small><span>${escapeHtml(c.rosterSize)}</span></div>
                <div class="card-corner-br">${suitLg}</div>
              </div>
            </div>
          </div>
          <div class="card-action-stack">
            <button type="button" class="btn-card-guidebook" data-open-guidebook="${c.id}">${ART.icon('book', 15)} Buku Panduan</button>
            ${regBtnHtml}
            <button type="button" class="btn-card-bracket-link" data-jump-bracket="${c.id}">Lihat Bagan &rarr;</button>
          </div>
        </div>
      `;
    }).join('');

    document.getElementById('rules-sport-tabs').innerHTML = pubState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activeRulesSport ? 'active' : ''}" data-rules-sport="${c.id}">${escapeHtml(c.name)}</button>`)
      .join('');

    const comp = getComp(pubState.activeRulesSport);
    document.getElementById('specific-rules-body').innerHTML = `
      <div class="specific-rules-meta rules-meta-2col">
        <div class="meta-pill-box"><small>Format</small><strong>${escapeHtml(comp.format)}</strong></div>
        <div class="meta-pill-box"><small>Skuad</small><strong>${escapeHtml(comp.rosterSize)}</strong></div>
        <div class="meta-pill-box"><small>Lokasi Pertandingan</small>${renderSportVenuesLinksHTML(comp)}</div>
        <div class="meta-pill-box"><small>Contact Person</small>${renderSportContactsListHTML(comp)}</div>
      </div>
      <ol class="rules-ol">${(comp.rules || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ol>
    `;

    document.getElementById('general-rules-grid').innerHTML = pubState.generalRules
      .map((r) => `<article class="rule-card"><span class="rule-num">${escapeHtml(r.num)}</span><h4>${escapeHtml(r.title)}</h4><p>${escapeHtml(r.desc)}</p></article>`)
      .join('');
  }

  // ==================== PAGE 4: JADWAL & HASIL ====================
  function renderScheduleCardHTML(s) {
    const comp = getComp(s.sportId);
    const statusCls = s.status === 'Berlangsung' ? 'live' : s.status === 'Selesai' ? 'finished' : 'upcoming';
    const scoreTag = s.scoreA !== '' && s.scoreB !== '' && s.scoreA !== null && s.scoreA !== undefined
      ? `<span class="sch-score-inline">${escapeHtml(s.scoreA)} – ${escapeHtml(s.scoreB)}</span>`
      : `<span class="sch-vs-pill">VS</span>`;
    const mapsHref = getVenueMapsUrl(s.venue, s.mapsUrl);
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
          </div>
          <div class="sch-versus"><span>${escapeHtml(s.teamA)}</span>${scoreTag}<span>${escapeHtml(s.teamB)}</span></div>
          ${
            s.venue
              ? `<div class="sch-maps-row">
                   <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener" class="sch-maps-link">
                     ${ART.icon('pin', 13)} Lihat Lokasi di Google Maps (${escapeHtml(s.venue)})
                   </a>
                 </div>`
              : ''
          }
        </div>
        <div class="sch-meta-col">
          <span class="status-pill ${statusCls}">${s.status === 'Berlangsung' ? '<span class="live-pulse-dot small"></span> ' : ''}${escapeHtml(s.status)}</span>
          <span class="sch-venue">${ART.icon('pin', 13)} ${escapeHtml(s.venue)}</span>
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
        `<button type="button" class="day-pill ${pubState.activeScheduleDayId === 'all' ? 'active' : ''}" data-day-id="all">Semua Hari</button>`,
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
          <div class="notice-icon-circle">${ART.icon('calendar', 26)}</div>
          <h3>${hasFinished ? 'Pertandingan Hari Ini Selesai' : 'Jadwal belum tersedia'}</h3>
          <p>${hasFinished ? 'Buka Full Jadwal untuk melihat seluruh pertandingan yang telah berlangsung.' : 'Jadwal pertandingan akan ditampilkan di sini.'}</p>
        </div>
      `;
    } else {
      dailyListEl.innerHTML = upcomingOnly.map(renderScheduleCardHTML).join('');
    }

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
          <div class="notice-icon-circle">${ART.icon('list', 26)}</div>
          <h3>Jadwal belum tersedia</h3>
          <p>Belum ada jadwal pertandingan untuk filter yang dipilih.</p>
        </div>
      `;
    } else {
      fullListEl.innerHTML = fullFiltered.map(renderScheduleCardHTML).join('');
    }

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
          let note = `${winName} melaju ke babak berikutnya.`;
          if (mid === 'final') note = `Juara 1: ${winName} • Juara 2: ${loseName}`;
          else if (mid === 'thirdPlace') note = `Juara 3: ${winName}`;
          else if (mid === 'sf1' || mid === 'sf2') note = `${winName} ke Grand Final • ${loseName} ke Perebutan Juara 3`;
          const linkedSch = allSch.find((s) => s.sportId === comp.id && s.linkedMatchId === mid)
            || allSch.find((s) => s.sportId === comp.id && s.round && m.label && s.round.trim().toLowerCase() === m.label.trim().toLowerCase())
            || allSch.find((s) => s.sportId === comp.id && s.teamA && s.teamB && (
              (s.teamA.trim().toLowerCase() === m.teamA.trim().toLowerCase() && s.teamB.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
              (s.teamA.trim().toLowerCase() === m.teamB.trim().toLowerCase() && s.teamB.trim().toLowerCase() === m.teamA.trim().toLowerCase())
            ));
          const singleVenue = (linkedSch && linkedSch.venue) || getSportVenueList(comp)[0] || '';
          const matchMapsUrl = getVenueMapsUrl(singleVenue, linkedSch ? linkedSch.mapsUrl : '');
          const matchTimeText = linkedSch ? [linkedSch.dayLabel || formatDateID(linkedSch.dateIso), linkedSch.time].filter(Boolean).join(' • ') : '';
          results.push({
            sportId: comp.id, round: m.label, venue: singleVenue, mapsUrl: matchMapsUrl, timeText: matchTimeText,
            teamA: m.teamA, teamB: m.teamB, scoreA: m.scoreA || '0', scoreB: m.scoreB || '0',
            winner: m.winner, mvp: m.mvp || '', note, mid,
          });
        }
      });
    });

    allSch.forEach((s) => {
      if (!s.linkedMatchId && s.status === 'Selesai' && s.scoreA !== '' && s.scoreB !== '') {
        const nA = Number(s.scoreA);
        const nB = Number(s.scoreB);
        const winner = !Number.isNaN(nA) && !Number.isNaN(nB) && nB > nA ? 'B' : 'A';
        results.push({
          sportId: s.sportId, round: s.round || 'Pertandingan', venue: s.venue || '',
          mapsUrl: getVenueMapsUrl(s.venue, s.mapsUrl),
          timeText: [s.dayLabel || formatDateID(s.dateIso), s.time].filter(Boolean).join(' • '),
          teamA: s.teamA, teamB: s.teamB, scoreA: s.scoreA, scoreB: s.scoreB,
          winner, mvp: '', note: '', mid: 'manual',
        });
      }
    });

    const resFiltered = sportFilter === 'all' ? results : results.filter((r) => r.sportId === sportFilter);
    const resGrid = document.getElementById('results-grid');
    if (resFiltered.length === 0) {
      resGrid.innerHTML = `
        <div class="empty-notice-card" style="grid-column:1 / -1">
          <div class="notice-icon-circle">${ART.icon('trophy', 26)}</div>
          <h3>Belum Ada Hasil Pertandingan</h3>
          <p>Hasil pertandingan akan tampil setelah laga selesai dilaksanakan.</p>
        </div>
      `;
    } else {
      resGrid.innerHTML = resFiltered.map((r) => {
        const comp = getComp(r.sportId);
        const aWin = r.winner === 'A';
        const winBadge = r.mid === 'final' ? 'EMAS' : r.mid === 'thirdPlace' ? 'PERUNGGU' : 'LOLOS';
        const loseBadge = r.mid === 'final' ? 'PERAK' : (r.mid === 'sf1' || r.mid === 'sf2') ? 'JUARA 3' : 'GUGUR';
        return `
          <article class="result-card">
            <div class="result-head">
              <div class="sch-badges"><span class="sport-chip">${escapeHtml(comp.name)}</span><span class="round-chip">${escapeHtml(r.round)}</span></div>
              ${r.timeText ? `<small class="result-date-tag">${escapeHtml(r.timeText)}</small>` : ''}
            </div>
            <div class="result-scoreboard">
              <div class="res-team ${aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${escapeHtml(r.teamA)}</strong><span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? winBadge : loseBadge}</span></div>
              <div class="res-score-center">${escapeHtml(r.scoreA)} – ${escapeHtml(r.scoreB)}</div>
              <div class="res-team right ${!aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}"><strong>${escapeHtml(r.teamB)}</strong><span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? winBadge : loseBadge}</span></div>
            </div>
            <div class="result-footer">
              ${r.mvp ? `<div class="result-mvp">${ART.icon('star', 13)} MVP: ${escapeHtml(r.mvp)}</div>` : ''}
              ${r.note ? `<div>${escapeHtml(r.note)}</div>` : ''}
              ${
                r.venue
                  ? `<div class="result-venue-row">
                       <a href="${escapeHtml(r.mapsUrl)}" target="_blank" rel="noopener" class="sch-maps-link">
                         ${ART.icon('pin', 12)} ${escapeHtml(r.venue)}
                       </a>
                     </div>`
                  : ''
              }
            </div>
          </article>
        `;
      }).join('');
    }
  }

  // ==================== BAGAN 6 TIM (MENAMPILKAN WAKTU & LOKASI LAGA) ====================
  function renderPublicBracket() {
    document.getElementById('public-bracket-tabs').innerHTML = pubState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activePublicBracketSport ? 'active' : ''}" data-public-bracket-sport="${c.id}">${escapeHtml(c.name)}</button>`)
      .join('');
    const sid = pubState.activePublicBracketSport;
    const sportSchedules = pubState.schedules.filter((s) => s.sportId === sid).map(resolveScheduleItem);
    document.getElementById('public-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      sid, pubState.brackets[sid], { readOnly: true, schedules: sportSchedules }
    );
  }

  // ==================== PAGE 5: PEROLEHAN MEDALI ====================
  function renderMedalsPage() {
    const sorted = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
    const sumGold = sorted.reduce((acc, p) => acc + p.gold, 0);
    const sumSilver = sorted.reduce((acc, p) => acc + p.silver, 0);
    const sumBronze = sorted.reduce((acc, p) => acc + p.bronze, 0);
    const hasMedals = sumGold + sumSilver + sumBronze > 0;

    document.getElementById('medal-sort-note').textContent = hasMedals
      ? 'Peringkat berdasarkan total poin medali'
      : 'Urutan abjad (A–Z)';

    if (!hasMedals) {
      document.getElementById('medal-podium').innerHTML = '';
    } else {
      const top3 = [sorted[1], sorted[0], sorted[2]].filter(Boolean);
      document.getElementById('medal-podium').innerHTML = top3.map((prodi) => {
        const rank = sorted.indexOf(prodi) + 1;
        const crownIco = rank === 1 ? ART.icon('crown', 28) : ART.icon('medal', 24);
        const rankLabel = rank === 1 ? 'PERINGKAT 1 • EMAS' : rank === 2 ? 'PERINGKAT 2 • PERAK' : 'PERINGKAT 3 • PERUNGGU';
        return `
          <div class="podium-card podium-rank-${rank}">
            <div class="podium-crown">${crownIco}</div>
            <div class="faculty-shield" style="background:${prodi.color}">${escapeHtml(prodi.code)}</div>
            <span class="podium-rank-label">${rankLabel}</span>
            <h4>${escapeHtml(prodi.name)}</h4>
            <p class="podium-motto">"${escapeHtml(prodi.motto || 'FMIPA')}"</p>
            <div class="podium-medals-row">
              <span class="pm-pill gold">${ART.medalBadge('gold', 14)} ${prodi.gold}</span>
              <span class="pm-pill silver">${ART.medalBadge('silver', 14)} ${prodi.silver}</span>
              <span class="pm-pill bronze">${ART.medalBadge('bronze', 14)} ${prodi.bronze}</span>
            </div>
            <div class="podium-points">${prodi.points} Poin &bull; ${prodi.total} Medali</div>
          </div>
        `;
      }).join('');
    }

    document.getElementById('medal-summary-strip').innerHTML = `
      <div class="ms-box"><strong>${sorted.length}</strong><span>Program Studi</span></div>
      <div class="ms-box gold"><strong>${ART.medalBadge('gold', 18)} ${sumGold}</strong><span>Emas (5 Poin)</span></div>
      <div class="ms-box silver"><strong>${ART.medalBadge('silver', 18)} ${sumSilver}</strong><span>Perak (3 Poin)</span></div>
      <div class="ms-box bronze"><strong>${ART.medalBadge('bronze', 18)} ${sumBronze}</strong><span>Perunggu (2 Poin)</span></div>
    `;

    const q = pubState.medalSearch.trim().toLowerCase();
    const maxPts = Math.max(1, ...sorted.map((p) => p.points));
    const filtered = sorted.filter((p) => !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q));

    const tbody = document.getElementById('medal-table-body');
    tbody.innerHTML = filtered.map((prodi) => {
      const rank = sorted.indexOf(prodi) + 1;
      const rowTierClass = hasMedals && prodi.points > 0
        ? (rank === 1 ? 'tier-gold-row' : rank === 2 ? 'tier-silver-row' : rank === 3 ? 'tier-bronze-row' : 'tier-other-row')
        : 'tier-other-row';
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
                ${prodi.highlights.length ? `<div class="fac-highlights">${prodi.highlights.map((h) => `<span>${escapeHtml(h)}</span>`).join('')}</div>` : ''}
              </div>
            </div>
          </td>
          <td class="num-col"><span class="medal-count gold ${prodi.gold === 0 ? 'is-zero' : ''}">${prodi.gold}</span></td>
          <td class="num-col"><span class="medal-count silver ${prodi.silver === 0 ? 'is-zero' : ''}">${prodi.silver}</span></td>
          <td class="num-col"><span class="medal-count bronze ${prodi.bronze === 0 ? 'is-zero' : ''}">${prodi.bronze}</span></td>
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
      if (view.champion) { statusLabel = view.champion; extraClass = 'done'; }
      else if (b && (b.matches.p1.winner || b.matches.p2.winner || b.matches.sf1.winner || b.matches.sf2.winner)) statusLabel = 'Berlangsung';
      return `<div class="standing-chip" data-jump-bracket="${c.id}"><strong>${escapeHtml(c.name)}</strong><span class="standing-status ${extraClass}">${view.champion ? ART.medalBadge('gold', 13) + ' ' : ''}${escapeHtml(statusLabel)}</span></div>`;
    }).join('');
  }

  // ==================== PAGE 6: BERITA (FOTO / VIDEO / PDF) ====================
  function renderNewsMediaBadges(item) {
    const badges = [];
    if (item.videoUrl || item.videoDataUrl) badges.push(`<span class="round-chip media-chip">${ART.icon('video', 12)} Video</span>`);
    if (item.pdfDataUrl || item.pdfUrl) badges.push(`<span class="round-chip media-chip">${ART.icon('pdf', 12)} PDF</span>`);
    return badges.join('');
  }

  function renderNewsPage() {
    // Render kategori filter berita secara dinamis dari pengaturan Web Panitia
    const cats = Array.isArray(pubState.settings.newsCategories) && pubState.settings.newsCategories.length > 0
      ? pubState.settings.newsCategories
      : DATA.INITIAL_SETTINGS.newsCategories;

    if (pubState.activeNewsCat !== 'all' && !cats.includes(pubState.activeNewsCat)) {
      pubState.activeNewsCat = 'all';
    }

    const pillsEl = document.getElementById('news-filter-pills');
    if (pillsEl) {
      pillsEl.innerHTML = [
        `<button type="button" class="day-pill ${pubState.activeNewsCat === 'all' ? 'active' : ''}" data-news-cat="all">Semua</button>`,
        ...cats.map((cat) => `<button type="button" class="day-pill ${pubState.activeNewsCat === cat ? 'active' : ''}" data-news-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`),
      ].join('');
    }

    const sortedNews = [...pubState.news].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const filtered = pubState.activeNewsCat === 'all'
      ? sortedNews
      : sortedNews.filter((n) => n.category === pubState.activeNewsCat);

    const gridEl = document.getElementById('news-grid');

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="empty-notice-card" style="grid-column:1 / -1">
          <div class="notice-icon-circle">${ART.icon('news', 26)}</div>
          <h3>Belum Ada Berita</h3>
          <p>Belum ada artikel di kategori ini.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered.map((n) => {
      const imgSrc = n.imageDataUrl || n.imageUrl;
      return `
        <article class="news-card" data-read-news="${escapeHtml(n.id)}" tabindex="0" role="button">
          ${
            imgSrc
              ? `<div class="news-card-img"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(n.title)}" loading="lazy" /></div>`
              : `<div class="news-card-img news-placeholder-art small">${ART.icon(n.videoUrl || n.videoDataUrl ? 'video' : 'news', 34)}</div>`
          }
          <div class="news-card-body">
            <div class="sch-badges">
              <span class="sport-chip">${escapeHtml(n.category || 'Berita')}</span>
              <span class="round-chip">${formatDateID(n.date)}</span>
              ${renderNewsMediaBadges(n)}
            </div>
            <h4>${escapeHtml(n.title)}</h4>
            <p>${escapeHtml(n.summary || (n.content || '').slice(0, 140))}</p>
            <div class="news-card-foot">
              <small>${escapeHtml(n.author || 'Panitia OLIMIPADE')}</small>
              <span class="news-read-more">Baca &rarr;</span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // ==================== MODALS ====================
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (id === 'modal-news') {
        const body = document.getElementById('news-modal-body');
        if (body) body.innerHTML = '';
      }
    }
  }

  function openGuidebookModal(sportId) {
    const comp = getComp(sportId);
    pubState.currentGuidebookSport = comp.id;
    const extUrl = (comp.guidebookUrl || pubState.settings.globalGuidebookUrl || '').trim();

    document.getElementById('gb-kicker').textContent = `BUKU PANDUAN • ${comp.category.toUpperCase()}`;
    document.getElementById('gb-title').textContent = `Guidebook ${comp.name}`;

    const extBtn = document.getElementById('btn-gb-external-link');
    if (extUrl) { extBtn.href = extUrl; extBtn.classList.remove('hidden'); }
    else extBtn.classList.add('hidden');

    const regBtn = document.getElementById('btn-gb-go-register');
    regBtn.classList.toggle('hidden', !isRegistrationOpen());

    document.getElementById('gb-body').innerHTML = `
      ${extUrl ? `<div class="gb-external-banner">${ART.icon('link', 15)} Dokumen Buku Panduan: <a href="${escapeHtml(extUrl)}" target="_blank" rel="noopener"><b>Buka File Guidebook &rarr;</b></a></div>` : ''}
      <p style="margin-top:0;font-weight:600;color:var(--crimson-600)">${escapeHtml(comp.tagline)}</p>
      <div class="gb-grid-info">
        <div class="gb-info-item"><small>Format</small><strong>${escapeHtml(comp.format)}</strong></div>
        <div class="gb-info-item"><small>Skuad</small><strong>${escapeHtml(comp.rosterSize)}</strong></div>
        <div class="gb-info-item"><small>Hadiah</small><strong>${escapeHtml(comp.prizePool)}</strong></div>
        <div class="gb-info-item" style="grid-column:1 / -1"><small>Lokasi Pertandingan</small>${renderSportVenuesLinksHTML(comp)}</div>
        <div class="gb-info-item" style="grid-column:1 / -1"><small>Contact Person</small>${renderSportContactsListHTML(comp)}</div>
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
      showToast('Pendaftaran sedang tidak dibuka.');
      return;
    }

    if (sportId) {
      const comp = getComp(sportId);
      const targetUrl = (comp.registerUrl || pubState.settings.globalRegisterUrl || '').trim();
      if (targetUrl) {
        window.open(targetUrl, '_blank', 'noopener');
        return;
      }
    }

    const globalUrl = (pubState.settings.globalRegisterUrl || '').trim();
    const body = document.getElementById('reg-modal-body');
    body.innerHTML = `
      <div class="reg-countdown-banner">
        <div class="reg-cd-text">
          <strong>Pendaftaran Dibuka</strong>
          <span>Batas akhir: <b>${formatDateID(pubState.settings.regCloseDate, true)}</b></span>
        </div>
        ${globalUrl ? `<a href="${escapeHtml(globalUrl)}" target="_blank" rel="noopener" class="btn-coral btn-sm">Buka Formulir Utama &rarr;</a>` : ''}
      </div>
      <div class="reg-links-grid">
        ${pubState.competitions.map((c) => {
          const url = (c.registerUrl || globalUrl || '').trim();
          return `
            <div class="reg-link-item">
              <div>
                <strong>${escapeHtml(c.name)}</strong>
                <small>${escapeHtml(formatSportVenuesText(c))} &bull; CP: ${escapeHtml(formatSportContactsText(c))}</small>
              </div>
              ${
                url
                  ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn-coral btn-sm">Daftar &rarr;</a>`
                  : `<a href="https://wa.me/${escapeHtml(pubState.settings.contactWhatsapp)}?text=${encodeURIComponent('Halo Panitia OLIMIPADE 2027, saya ingin mendaftar cabang ' + c.name)}" target="_blank" rel="noopener" class="btn-emerald-sm">Daftar via WA</a>`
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

    const imgSrc = item.imageDataUrl || item.imageUrl || '';
    const videoHtml = buildVideoEmbedHTML(item.videoUrl, item.videoDataUrl);
    const pdfSrc = item.pdfDataUrl || item.pdfUrl || '';
    const pdfHtml = pdfSrc
      ? `
        <div class="news-pdf-box">
          <div class="news-pdf-head">
            <span>${ART.icon('pdf', 16)} Lampiran Dokumen: <strong>${escapeHtml(item.pdfName || 'Dokumen PDF')}</strong></span>
            <a href="${escapeHtml(pdfSrc)}" download="${escapeHtml(item.pdfName || 'dokumen-olimipade.pdf')}" target="_blank" rel="noopener" class="btn-emerald-sm">Buka / Unduh PDF</a>
          </div>
          ${pdfSrc.startsWith('data:application/pdf') ? `<iframe src="${pdfSrc}" class="news-pdf-frame" title="Pratinjau PDF"></iframe>` : ''}
        </div>
      `
      : '';

    const paragraphs = String(item.content || item.summary || '').split(/\n+/).filter(Boolean);
    document.getElementById('news-modal-body').innerHTML = `
      ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}" class="news-modal-cover" />` : ''}
      ${videoHtml}
      <div class="news-modal-meta">${escapeHtml(item.author || 'Panitia Pelaksana')} &bull; ${formatDateID(item.date)}</div>
      <div class="news-article-body">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
      ${pdfHtml}
    `;
    openModal('modal-news');
  }

  function renderAll() {
    renderHeroPhaseCard(true);
    renderHeroAndTicker();
    renderSponsorsAndHomeFooter();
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

      const newsCatBtn = e.target.closest('[data-news-cat]');
      if (newsCatBtn) {
        SOUND.playClick();
        pubState.activeNewsCat = newsCatBtn.getAttribute('data-news-cat');
        renderNewsPage();
        return;
      }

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
    document.getElementById('hf-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('footer-stadium-slot').innerHTML = ART.getFooterStadiumSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();

    renderAboutAndMascot();
    syncFromLocal(false);
    renderAll();
    bindEvents();

    setInterval(() => {
      if (!document.hidden && pubState.currentView === 'beranda') renderHeroPhaseCard(false);
    }, 1000);

    syncFromCloud(false);
    setInterval(() => {
      if (!document.hidden && getCloudUrl()) syncFromCloud(true);
    }, 4500);

    const initHash = (window.location.hash || '#beranda').replace('#', '');
    switchView(VALID_VIEWS.includes(initHash) ? initHash : 'beranda', false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
