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
    lastLiveStamp: 0,
    lastContentStamp: 0,

    activeCategory: 'all',
    activeRulesSport: DATA.INITIAL_COMPETITIONS[0].id,
    activePublicBracketSport: DATA.INITIAL_COMPETITIONS[0].id,
    activeHubTab: 'daily',
    activeHubFilter: 'all',
    activeStatusFilter: 'all',
    activeScheduleDayId: 'all',
    medalSearch: '',
    activeNewsCat: 'all',
    activeFaqCat: 'all',
    faqSearch: '',
    openFaqId: 'faq-1',
    currentGuidebookSport: DATA.INITIAL_COMPETITIONS[0].id,
  };

  let lastRenderedPhase = null;
  let publicTimerLoop = null;
  let publicCloudPollTimer = null;
  let lastPublicVisibilityCheckAt = 0;
  const publicLastRem = {};
  const publicFiredBuzzers = new Set();
  let matchDetailRegistry = {};

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderMediaImgHTML(rawUrl, altText, width = 1200, extraAttrs = '') {
    const src = DATA.resolveImageUrl ? DATA.resolveImageUrl(rawUrl, width) : rawUrl;
    const fb = DATA.resolveImageFallbackUrl ? DATA.resolveImageFallbackUrl(rawUrl, width) : '';
    const fbAttr = fb ? ` data-fb-src="${escapeHtml(fb)}"` : '';
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText || '')}"${fbAttr}${extraAttrs ? ' ' + extraAttrs : ''} />`;
  }

  function getChildCloudUrl(baseUrl, childPath) {
    const clean = String(baseUrl || '').trim();
    if (!clean || !/\.json(\?.*)?$/i.test(clean)) return '';
    return clean.replace(/\.json(\?.*)?$/i, `/${childPath}.json$1`);
  }

  function normalizeArrayFromCloud(raw) {
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (raw && typeof raw === 'object') return Object.values(raw).filter(Boolean);
    return [];
  }

  function getComp(id) {
    return pubState.competitions.find((c) => c.id === id) || pubState.competitions[0];
  }

  function getTeamProdi(teamName, sportId) {
    const bState = sportId ? pubState.brackets[sportId] : null;
    return DATA.findProdiByTeamName(teamName, bState, pubState.prodis);
  }

  function renderTeamBadgeInline(teamName, sportId, size = 'xs') {
    const prodi = getTeamProdi(teamName, sportId);
    return prodi ? ART.prodiLogoBadge(prodi, size) : '';
  }

  function getLivePeriodSummary(sch) {
    const rule = DATA.getSportLiveRule(sch.sportId);
    const live = DATA.ensureLiveState(sch);
    const cur = live.periods[live.currentPeriodIdx] || live.periods[0] || { label: 'Babak 1', a: 0, b: 0 };
    if (rule.mode === 'best-of') return `${cur.label} (BO${live.periods.length})`;
    if (rule.mode === 'legs' || rule.mode === 'dual-team-game') {
      return live.subStage ? `${cur.label} • ${live.subStage}` : cur.label;
    }
    return cur.label;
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
    const firstHref = getVenueMapsUrl(list[0]);
    return `
      <div class="venue-dropdown-bar">
        <select class="venue-mini-select" data-venue-picker aria-label="Pilih lokasi pertandingan">
          ${list.map((name) => `<option value="${escapeHtml(getVenueMapsUrl(name))}">${escapeHtml(name)}</option>`).join('')}
        </select>
        <a href="${escapeHtml(firstHref)}" target="_blank" rel="noopener" class="venue-map-pill-btn" data-venue-picker-link title="Buka di Google Maps">
          ${ART.icon('pin', 13)} Maps
        </a>
      </div>
    `;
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
            scorers: Array.isArray(raw.matches[k].scorers) ? raw.matches[k].scorers : [],
            penaltyText: raw.matches[k].penaltyText || '',
            setsText: raw.matches[k].setsText || '',
            periods: Array.isArray(raw.matches[k].periods) ? raw.matches[k].periods : [],
            penaltiesActive: Boolean(raw.matches[k].penaltiesActive),
            penA: Number(raw.matches[k].penA || 0),
            penB: Number(raw.matches[k].penB || 0),
            subStage: raw.matches[k].subStage || '',
            mode: raw.matches[k].mode || '',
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
    if (parsed.syncMeta && typeof parsed.syncMeta === 'object') {
      pubState.lastLiveStamp = Math.max(pubState.lastLiveStamp, Number(parsed.syncMeta.live || parsed.updatedAt || 0));
      pubState.lastContentStamp = Math.max(pubState.lastContentStamp, Number(parsed.syncMeta.content || parsed.updatedAt || 0));
    } else if (parsed.updatedAt) {
      pubState.lastLiveStamp = Math.max(pubState.lastLiveStamp, Number(parsed.updatedAt));
      pubState.lastContentStamp = Math.max(pubState.lastContentStamp, Number(parsed.updatedAt));
    }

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
      pubState.prodis = DATA.normalizeProdiList(parsed.prodis);
    } else {
      pubState.prodis = DATA.normalizeProdiList(DATA.INITIAL_PRODIS);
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
    pubState.days = Array.isArray(parsed.days) ? parsed.days.filter(Boolean) : (parsed.days && typeof parsed.days === 'object' ? Object.values(parsed.days).filter(Boolean) : []);
    pubState.schedules = Array.isArray(parsed.schedules) ? parsed.schedules.filter(Boolean) : (parsed.schedules && typeof parsed.schedules === 'object' ? Object.values(parsed.schedules).filter(Boolean) : []);
    pubState.news = Array.isArray(parsed.news) ? parsed.news.filter(Boolean) : (parsed.news && typeof parsed.news === 'object' ? Object.values(parsed.news).filter(Boolean) : []);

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
      // Ultra-hemat bandwidth Firebase: cek syncMeta (~65 byte) untuk tahu bagian mana yang berubah
      if (pubState.lastSyncStamp > 0 && /\.json(\?.*)?$/i.test(url)) {
        const metaUrl = getChildCloudUrl(url, 'syncMeta');
        const metaRes = metaUrl ? await fetch(metaUrl + (metaUrl.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' }) : null;
        if (metaRes && metaRes.ok) {
          const meta = await metaRes.json();
          if (meta && typeof meta === 'object') {
            const remoteUpdated = Number(meta.updatedAt || 0);
            const remoteLive = Number(meta.live || 0);
            const remoteContent = Number(meta.content || 0);
            if (remoteUpdated > 0 && remoteUpdated <= pubState.lastSyncStamp) {
              return;
            }
            // Jika HANYA live skor/jadwal/bagan yang berubah -> unduh HANYA schedules + brackets + days (~5 KB, bukan full payload!)
            if (pubState.lastContentStamp > 0 && remoteContent <= pubState.lastContentStamp && remoteLive > pubState.lastLiveStamp) {
              const t = Date.now();
              const schUrl = getChildCloudUrl(url, 'schedules');
              const brUrl = getChildCloudUrl(url, 'brackets');
              const dayUrl = getChildCloudUrl(url, 'days');
              const [schRes, brRes, dayRes] = await Promise.all([
                fetch(schUrl + (schUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
                fetch(brUrl + (brUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
                fetch(dayUrl + (dayUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
              ]);
              if (schRes.ok && brRes.ok) {
                const [schData, brData, dayData] = await Promise.all([
                  schRes.json(),
                  brRes.json(),
                  dayRes.ok ? dayRes.json() : Promise.resolve(null),
                ]);
                pubState.schedules = normalizeArrayFromCloud(schData);
                if (brData && typeof brData === 'object') {
                  pubState.competitions.forEach((c) => {
                    pubState.brackets[c.id] = normalizeBracket(brData[c.id]);
                  });
                }
                if (dayRes.ok) {
                  pubState.days = normalizeArrayFromCloud(dayData);
                }
                pubState.lastSyncStamp = Math.max(pubState.lastSyncStamp, remoteUpdated || remoteLive);
                pubState.lastLiveStamp = Math.max(pubState.lastLiveStamp, remoteLive);
                renderLiveSlices();
                if (notify) showToast('Skor diperbarui.');
                return;
              }
            }
          } else {
            // Fallback bila database belum memiliki syncMeta: cek updatedAt (13 byte)
            const stampUrl = getChildCloudUrl(url, 'updatedAt');
            const stampRes = stampUrl ? await fetch(stampUrl + (stampUrl.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' }) : null;
            if (stampRes && stampRes.ok) {
              const remoteStamp = await stampRes.json();
              if (typeof remoteStamp === 'number' && remoteStamp <= pubState.lastSyncStamp) {
                return;
              }
            }
          }
        }
      }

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
        if (m.winner && copy.status !== 'Berlangsung') {
          copy.status = 'Selesai';
          copy.scoreA = m.scoreA !== '' ? m.scoreA : copy.scoreA;
          copy.scoreB = m.scoreB !== '' ? m.scoreB : copy.scoreB;
          copy.winner = m.winner;
          if (m.mvp && !copy.mvp) copy.mvp = m.mvp;
          if (m.penaltyText && !copy.penaltyText) copy.penaltyText = m.penaltyText;
          if (m.setsText && !copy.setsText) copy.setsText = m.setsText;
          if (Array.isArray(m.scorers) && m.scorers.length > 0) {
            copy.scorers = m.scorers;
          }
          if (Array.isArray(m.periods) && m.periods.length > 0) {
            copy.periods = m.periods;
          }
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
    if (target === 'beranda') {
      renderHeroPhaseCard(false);
      if (heroRicco3D && heroRicco3D.resize) setTimeout(() => heroRicco3D.resize(), 40);
    } else if (target === 'tentang') {
      if (aboutRicco3D && aboutRicco3D.resize) setTimeout(() => aboutRicco3D.resize(), 40);
    }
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
          <div class="phase-closing-info">
            ${ART.icon('clock', 14)} Closing Ceremony: <strong>${formatDateID(pubState.settings.closingDate, true)}</strong>
          </div>
        </div>
      `;
    } else {
      if (!forceRebuild && lastRenderedPhase === 'finished') return;
      lastRenderedPhase = 'finished';
      const standings = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
      const anyMedal = standings.some((p) => p.total > 0);
      const champ = standings[0];
      const champBgLogo = anyMedal && champ ? DATA.getProdiLogo(champ) : '';

      wrap.innerHTML = `
        <div class="phase-finished-card ${anyMedal && champ ? 'has-champ-logo' : ''}" style="${anyMedal && champ ? '--prodi-accent:' + escapeHtml(champ.color || '#e09d24') : ''}">
          ${champBgLogo ? `<img src="${escapeHtml(champBgLogo)}" alt="" class="phase-champ-bg-logo" aria-hidden="true" />` : ''}
          <div class="phase-finished-inner">
            <span class="phase-done-pill">${ART.icon('trophy', 13)} KOMPETISI SELESAI</span>
            ${
              anyMedal && champ
                ? `<div class="phase-champ-emblem" data-open-prodi-detail="${escapeHtml(champ.id)}" role="button" tabindex="0" title="Lihat detail ${escapeHtml(champ.name)}">
                     ${ART.prodiLogoBadge(champ, 'xl')}
                   </div>`
                : `<div class="phase-trophy-float">${ART.icon('trophy', 52)}</div>`
            }
            <h2 class="phase-champ-headline">
              ${anyMedal && champ ? `JUARA UMUM: PRODI ${escapeHtml(champ.name).toUpperCase()}` : 'KOMPETISI SELESAI'}
            </h2>
            ${
              anyMedal && champ
                ? `<div class="phase-champ-medals">
                     <span class="champ-medal-pill is-gold">${ART.medalBadge('gold', 17)} <b>${champ.gold} Emas</b></span>
                     <span class="champ-medal-pill is-silver">${ART.medalBadge('silver', 17)} <b>${champ.silver} Perak</b></span>
                     <span class="champ-medal-pill is-bronze">${ART.medalBadge('bronze', 17)} <b>${champ.bronze} Perunggu</b></span>
                     <span class="champ-medal-pill champ-pt-pill">${champ.points} Poin</span>
                   </div>`
                : `<p class="phase-live-note">${formatDateID(pubState.settings.openingDate)} – ${formatDateID(pubState.settings.closingDate)}</p>`
            }
          </div>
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
            ${renderMediaImgHTML(sp.imageUrl, sp.name || 'Sponsor', 600, 'loading="lazy"')}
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
      document.getElementById('hero-leader-code').innerHTML = `<span class="hero-leader-inline">${ART.prodiLogoBadge(standings[0], 'xs')} ${escapeHtml(standings[0].code)}</span>`;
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
      const rule = DATA.getSportLiveRule(nextMatch.sportId);
      const liveSt = live ? DATA.ensureLiveState(live) : null;
      const timerPill = live && rule.hasTimer && liveSt
        ? `<span class="hero-live-timer" data-live-timer-id="${escapeHtml(live.id)}">${DATA.formatTimerClock(DATA.computeTimerRemaining(liveSt.timer))}</span>`
        : '';
      const scoreMid = live
        ? `<span class="sch-score-inline">${escapeHtml(live.scoreA || 0)} – ${escapeHtml(live.scoreB || 0)}</span>`
        : '<span class="sch-vs-pill">VS</span>';
      nextBox.innerHTML = `
        <div class="next-match-info">
          <span class="next-match-tag ${live ? 'is-live-tag' : ''}">${live ? '<span class="live-pulse-dot small"></span> LIVE • ' + escapeHtml(getLivePeriodSummary(live)).toUpperCase() : 'PERTANDINGAN TERDEKAT'} • ${escapeHtml(comp.name).toUpperCase()} ${timerPill}</span>
          <strong class="hero-match-teams">
            <span class="team-with-logo">${renderTeamBadgeInline(nextMatch.teamA, nextMatch.sportId, 'xs')} ${escapeHtml(nextMatch.teamA)}</span>
            ${scoreMid}
            <span class="team-with-logo">${renderTeamBadgeInline(nextMatch.teamB, nextMatch.sportId, 'xs')} ${escapeHtml(nextMatch.teamB)}</span>
          </strong>
          <small>${escapeHtml(nextMatch.dayLabel || formatDayShort(nextMatch.dateIso))} • ${escapeHtml(nextMatch.time)} • ${escapeHtml(nextMatch.venue)}</small>
        </div>
        <button type="button" class="btn-emerald-sm" data-go-view="jadwal">${live ? 'Pantau Live →' : 'Lihat Jadwal →'}</button>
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
      live ? `LIVE (${getLivePeriodSummary(live)}): ${getComp(live.sportId).name} — ${live.teamA} ${live.scoreA || 0} - ${live.scoreB || 0} ${live.teamB}` : '',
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
    } else if (window.OLIMPIADE_RICCO_3D && window.THREE) {
      if (!aboutRicco3D) {
        aboutRicco3D = window.OLIMPIADE_RICCO_3D.mount('mascot-visual-slot', { withBall: false, allowDragRotate: true, height: 320 });
        if (aboutRicco3D) {
          mSlot.addEventListener('click', () => {
            if (SOUND.unlock) SOUND.unlock();
            if (SOUND.playFaqChime) SOUND.playFaqChime(4, true);
            aboutRicco3D.celebrateJump();
          });
        }
      }
      if (!aboutRicco3D) {
        mSlot.innerHTML = ART.getMascotRiccoSVG ? ART.getMascotRiccoSVG({ withBall: false, withHalo: true, uid: 'about' }) : ART.getMascotArunaSVG();
      }
    } else {
      mSlot.innerHTML = ART.getMascotRiccoSVG ? ART.getMascotRiccoSVG({ withBall: false, withHalo: true, uid: 'about' }) : ART.getMascotArunaSVG();
    }
    document.getElementById('mascot-name').textContent = st.mascot.name;
    document.getElementById('mascot-epithet').textContent = st.mascot.epithet;
    document.getElementById('mascot-origin-title').textContent = st.mascot.originTitle;
    const storyParts = String(st.mascot.originStory || '').split(/\n+/).filter(Boolean);
    document.getElementById('mascot-origin-story').innerHTML = storyParts.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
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
      const accentHex = c.cardTheme === 'crimson' ? '#D83B74' : '#5B37B7';
      const suitLg = ART.suitIcon(c.suit, 16);
      const suitSm = ART.suitIcon(c.suit, 10);
      const regBtnHtml = regOpen
        ? `<button type="button" class="btn-coral btn-card-register" data-open-register="${c.id}">Daftar</button>`
        : now < openMs
        ? `<span class="card-reg-closed-pill is-upcoming">${ART.icon('clock', 14)} Pendaftaran Belum Dibuka</span>`
        : `<span class="card-reg-closed-pill is-closed">${ART.icon('lock', 14)} Pendaftaran Ditutup</span>`;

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

  // ==================== PAGE 4: JADWAL, LIVE SCOREBOARD & HASIL ====================
  function renderFutsalScorersHTML(scorers, teamA, teamB) {
    if (!Array.isArray(scorers) || scorers.length === 0) return '';
    return `
      <div class="futsal-scorers-strip">
        <span class="fs-label">${ART.icon('star', 12)} Pencetak Gol:</span>
        <div class="fs-chips">
          ${scorers.map((sc) => `
            <span class="fs-chip side-${sc.team}">
              <b>${escapeHtml(sc.team === 'A' ? teamA : teamB)}</b> — ${escapeHtml(sc.player)}${sc.minute ? ' (' + escapeHtml(sc.minute) + ')' : ''}
            </span>
          `).join('')}
        </div>
      </div>
    `;
  }

  function buildMatchDetailRecordFromSchedule(s) {
    const comp = getComp(s.sportId);
    const rule = DATA.getSportLiveRule(s.sportId);
    const schLive = s.live || {};
    const nA = Number(s.scoreA);
    const nB = Number(s.scoreB);
    const winner = s.winner || (!Number.isNaN(nA) && !Number.isNaN(nB) && nA !== nB ? (nB > nA ? 'B' : 'A') : null);
    const scorers = rule.hasScorers ? (Array.isArray(s.scorers) && s.scorers.length ? s.scorers : (schLive.scorers || [])) : [];
    const penaltiesActive = Boolean(schLive.penaltiesActive || s.penaltyText);
    const penaltyText = s.penaltyText || (rule.hasPenalties && schLive.penaltiesActive ? `Pen ${schLive.penA} – ${schLive.penB}` : '');
    const periods = Array.isArray(schLive.periods) && schLive.periods.length ? schLive.periods : (Array.isArray(s.periods) ? s.periods : []);
    const winName = winner === 'A' ? s.teamA : winner === 'B' ? s.teamB : '';
    const loseName = winner === 'A' ? s.teamB : winner === 'B' ? s.teamA : '';
    let note = winName ? `Pemenang: ${winName}` : '';
    if (s.linkedMatchId === 'final' && winName) note = `Juara 1 (Emas): ${winName} • Juara 2 (Perak): ${loseName}`;
    else if (s.linkedMatchId === 'thirdPlace' && winName) note = `Juara 3 (Perunggu): ${winName}`;
    else if ((s.linkedMatchId === 'sf1' || s.linkedMatchId === 'sf2') && winName) note = `${winName} ke Grand Final • ${loseName} ke Perebutan Juara 3`;

    return {
      key: `sch_${s.id}`,
      sportId: s.sportId,
      sportName: comp.name,
      round: s.round || 'Pertandingan',
      mid: s.linkedMatchId || 'manual',
      stageTier: DATA.getMatchStageTier(s.linkedMatchId, s.round),
      status: s.status || 'Akan Datang',
      venue: s.venue || '',
      mapsUrl: getVenueMapsUrl(s.venue, s.mapsUrl),
      timeText: [s.dayLabel || formatDateID(s.dateIso), s.time].filter(Boolean).join(' • '),
      teamA: s.teamA,
      teamB: s.teamB,
      scoreA: s.scoreA !== '' && s.scoreA !== undefined ? String(s.scoreA) : '0',
      scoreB: s.scoreB !== '' && s.scoreB !== undefined ? String(s.scoreB) : '0',
      winner,
      mvp: rule.hasMvp ? (s.mvp || '') : '',
      scorers,
      penaltiesActive,
      penA: Number(schLive.penA || 0),
      penB: Number(schLive.penB || 0),
      penaltyText,
      periods,
      subStage: schLive.subStage || '',
      mode: rule.mode,
      note,
    };
  }

  function renderScheduleCardHTML(s) {
    const comp = getComp(s.sportId);
    const rule = DATA.getSportLiveRule(s.sportId);
    const mapsHref = getVenueMapsUrl(s.venue, s.mapsUrl);
    const stageTier = DATA.getMatchStageTier(s.linkedMatchId, s.round);

    // ===== TAMPILAN KHUSUS SEDANG BERLANGSUNG (LIVE REAL-TIME + TEMA FINAL / JUARA 3) =====
    if (s.status === 'Berlangsung') {
      const live = DATA.ensureLiveState(s);
      const cur = live.periods[live.currentPeriodIdx] || live.periods[0] || { label: 'Babak 1', a: 0, b: 0 };
      const rem = DATA.computeTimerRemaining(live.timer);
      const soundOn = !SOUND.isMuted();

      const timerBlock = rule.hasTimer
        ? `
          <div class="pub-live-timer ${rem === 0 && live.timer.durationSec > 0 ? 'is-ended' : live.timer.running ? 'is-ticking' : ''}">
            ${ART.icon('clock', 14)}
            <span data-live-timer-id="${escapeHtml(s.id)}">${DATA.formatTimerClock(rem)}</span>
          </div>
        `
        : '';

      let sportLiveExtra = '';
      if (rule.mode === 'points-quarters') {
        sportLiveExtra = `
          <div class="pub-live-breakdown">
            ${live.periods.map((p, idx) => `<span class="plb-chip ${idx === live.currentPeriodIdx ? 'active' : ''}">${escapeHtml(p.label)}: <b>${p.a}–${p.b}</b></span>`).join('')}
          </div>
        `;
      } else if (rule.mode === 'futsal') {
        const penHtml = live.penaltiesActive
          ? `<div class="pub-live-sub-score"><span>Adu Penalti</span><strong>${live.penA} – ${live.penB}</strong></div>`
          : '';
        sportLiveExtra = penHtml + renderFutsalScorersHTML(live.scorers, s.teamA, s.teamB);
      } else if (rule.mode === 'sets') {
        const prevSets = live.periods.map((p, idx) => `<span class="plb-chip ${idx === live.currentPeriodIdx ? 'active' : ''}">${escapeHtml(p.label)}: <b>${p.a}–${p.b}</b></span>`).join('');
        sportLiveExtra = `
          <div class="pub-live-sub-score">
            <span>Poin ${escapeHtml(cur.label)} Sedang Berjalan</span>
            <strong>${cur.a} – ${cur.b}</strong>
          </div>
          <div class="pub-live-breakdown">${prevSets}</div>
        `;
      } else if (rule.mode === 'dual-team-game') {
        sportLiveExtra = `
          <div class="pub-live-sub-score">
            <span>Poin Sedang Main (${escapeHtml(getLivePeriodSummary(s))})</span>
            <strong>${live.gameScoreA} – ${live.gameScoreB}</strong>
          </div>
        `;
      } else if (rule.mode === 'legs' && live.periods.length > 1) {
        sportLiveExtra = `
          <div class="pub-live-breakdown">
            ${live.periods.map((p, idx) => `<span class="plb-chip ${idx === live.currentPeriodIdx ? 'active' : ''}">${escapeHtml(p.label)}: <b>${p.a}–${p.b}</b></span>`).join('')}
          </div>
        `;
      }

      const mainScoreLabel = rule.mode === 'sets' ? 'SKOR SET' : rule.mode === 'dual-team-game' ? 'POIN TIM' : rule.mode === 'best-of' ? `BEST OF ${live.periods.length}` : 'SKOR LIVE';
      const stageRibbonHtml = stageTier === 'grand-final'
        ? `<div class="live-stage-banner is-gold">${ART.icon('crown', 15)} GRAND FINAL • PEREBUTAN MEDALI EMAS</div>`
        : stageTier === 'third-place'
        ? `<div class="live-stage-banner is-bronze">${ART.icon('medal', 15)} PEREBUTAN JUARA 3 • MEDALI PERUNGGU</div>`
        : '';

      return `
        <article class="schedule-card pub-live-card stage-${stageTier}">
          <div class="live-sheen-layer" aria-hidden="true"></div>
          ${stageRibbonHtml}
          <div class="pub-live-top">
            <div class="sch-badges">
              <span class="pub-live-badge"><span class="live-pulse-dot small"></span> LIVE</span>
              <span class="sport-chip">${escapeHtml(comp.name)}</span>
              <span class="round-chip">${escapeHtml(s.round)}</span>
              <span class="pub-period-chip">${escapeHtml(getLivePeriodSummary(s))}</span>
            </div>
            <div class="pub-live-right-meta">
              ${timerBlock}
              ${
                rule.hasTimer
                  ? `<button type="button" class="pub-sound-btn" data-toggle-whistle-sound title="Aktifkan/Matikan Suara Peluit">
                       ${ART.icon(soundOn ? 'volume' : 'volumeOff', 14)}
                       <span>${soundOn ? 'Peluit ON' : 'Peluit OFF'}</span>
                     </button>`
                  : ''
              }
            </div>
          </div>

          <div class="pub-live-board">
            <div class="pub-live-team">
              ${renderTeamBadgeInline(s.teamA, s.sportId, 'md')}
              <strong>${escapeHtml(s.teamA)}</strong>
            </div>
            <div class="pub-live-center">
              <small>${mainScoreLabel}</small>
              <div class="pub-live-score">${escapeHtml(s.scoreA !== '' && s.scoreA !== undefined ? s.scoreA : 0)} – ${escapeHtml(s.scoreB !== '' && s.scoreB !== undefined ? s.scoreB : 0)}</div>
            </div>
            <div class="pub-live-team right">
              <strong>${escapeHtml(s.teamB)}</strong>
              ${renderTeamBadgeInline(s.teamB, s.sportId, 'md')}
            </div>
          </div>

          ${sportLiveExtra}

          <div class="pub-live-foot">
            <small>${escapeHtml(s.dayLabel || formatDayShort(s.dateIso))} &bull; ${escapeHtml(s.time || '')}</small>
            ${
              s.venue
                ? `<a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener" class="sch-maps-link">
                     ${ART.icon('pin', 12)} ${escapeHtml(s.venue)}
                   </a>`
                : ''
            }
          </div>
        </article>
      `;
    }

    // ===== TAMPILAN FULL JADWAL / AKAN DATANG MINIMALIS (TANPA KETERANGAN TAMBAHAN) =====
    const statusCls = s.status === 'Selesai' ? 'finished' : 'upcoming';
    const hasScore = s.scoreA !== '' && s.scoreB !== '' && s.scoreA !== null && s.scoreA !== undefined;
    const scoreTag = hasScore
      ? `<span class="sch-score-inline">${escapeHtml(s.scoreA)} – ${escapeHtml(s.scoreB)}</span>`
      : `<span class="sch-vs-pill">VS</span>`;
    const isDone = s.status === 'Selesai';
    let detailAttr = '';
    if (isDone) {
      const rec = buildMatchDetailRecordFromSchedule(s);
      matchDetailRegistry[rec.key] = rec;
      detailAttr = `data-open-match-detail="${escapeHtml(rec.key)}" tabindex="0" role="button" title="Klik untuk melihat detail pertandingan"`;
    }

    return `
      <article class="schedule-card stage-card-${stageTier} ${isDone ? 'is-clickable-card' : ''}" ${detailAttr}>
        <div class="sch-time-col">
          <strong>${escapeHtml(s.time || '—')}</strong>
          <small>${escapeHtml(s.dayLabel || formatDayShort(s.dateIso))}</small>
        </div>
        <div class="sch-match-col">
          <div class="sch-badges">
            <span class="sport-chip">${escapeHtml(comp.name)}</span>
            <span class="round-chip">${escapeHtml(s.round)}</span>
          </div>
          <div class="sch-versus">
            <span class="team-with-logo ${isDone && s.winner === 'A' ? 'is-win-txt' : ''}">${renderTeamBadgeInline(s.teamA, s.sportId, 'xs')} ${escapeHtml(s.teamA)}</span>
            ${scoreTag}
            <span class="team-with-logo ${isDone && s.winner === 'B' ? 'is-win-txt' : ''}">${renderTeamBadgeInline(s.teamB, s.sportId, 'xs')} ${escapeHtml(s.teamB)}</span>
          </div>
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
          <span class="status-pill ${statusCls}">${escapeHtml(s.status || 'Akan Datang')}</span>
          <span class="sch-venue">${ART.icon('pin', 13)} ${escapeHtml(s.venue)}</span>
        </div>
      </article>
    `;
  }

  function renderScheduleAndResults() {
    matchDetailRegistry = {};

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
      pubState.activeScheduleDayId = 'all';
    }

    // Dropdown Hari Turnamen (Minimalis)
    const dayWrap = document.getElementById('schedule-day-wrap');
    const daySel = document.getElementById('schedule-day-select');
    if (dayWrap && daySel) {
      if (dayMap.length > 0) {
        dayWrap.classList.remove('hidden');
        daySel.innerHTML =
          `<option value="all">Semua Hari (${dayMap.length})</option>` +
          dayMap.map((d) => `<option value="${escapeHtml(d.id)}" ${pubState.activeScheduleDayId === d.id ? 'selected' : ''}>${escapeHtml(d.label)}</option>`).join('');
        daySel.value = pubState.activeScheduleDayId;
      } else {
        dayWrap.classList.add('hidden');
        daySel.innerHTML = '';
      }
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

    // ===== HASIL LAGA (MINIMALIS — KLIK KARTU UNTUK DETAIL LENGKAP OPERATOR) =====
    const results = [];
    const consumedSchIds = new Set();
    pubState.competitions.forEach((comp) => {
      const b = pubState.brackets[comp.id];
      if (!b) return;
      const rule = DATA.getSportLiveRule(comp.id);
      const view = BRACKET.computeBracketView(b);
      ['final', 'thirdPlace', 'sf1', 'sf2', 'p1', 'p2'].forEach((mid) => {
        const m = view[mid];
        if (m && m.winner && m.teamA && m.teamB) {
          const winName = m.winner === 'A' ? m.teamA : m.teamB;
          const loseName = m.winner === 'A' ? m.teamB : m.teamA;
          let note = `Pemenang: ${winName} (lolos ke babak berikutnya)`;
          if (mid === 'final') note = `Juara 1 (Emas): ${winName} • Juara 2 (Perak): ${loseName}`;
          else if (mid === 'thirdPlace') note = `Juara 3 (Perunggu): ${winName}`;
          else if (mid === 'sf1' || mid === 'sf2') note = `${winName} ke Grand Final • ${loseName} ke Perebutan Juara 3`;
          const linkedSch = allSch.find((s) => s.sportId === comp.id && s.linkedMatchId === mid)
            || allSch.find((s) => s.sportId === comp.id && s.round && m.label && s.round.trim().toLowerCase() === m.label.trim().toLowerCase())
            || allSch.find((s) => s.sportId === comp.id && s.teamA && s.teamB && (
              (s.teamA.trim().toLowerCase() === m.teamA.trim().toLowerCase() && s.teamB.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
              (s.teamA.trim().toLowerCase() === m.teamB.trim().toLowerCase() && s.teamB.trim().toLowerCase() === m.teamA.trim().toLowerCase())
            ));
          if (linkedSch) consumedSchIds.add(linkedSch.id);
          const singleVenue = (linkedSch && linkedSch.venue) || getSportVenueList(comp)[0] || '';
          const matchMapsUrl = getVenueMapsUrl(singleVenue, linkedSch ? linkedSch.mapsUrl : '');
          const matchTimeText = linkedSch ? [linkedSch.dayLabel || formatDateID(linkedSch.dateIso), linkedSch.time].filter(Boolean).join(' • ') : '';
          const schLive = (linkedSch && linkedSch.live) || {};
          const scorers = rule.hasScorers
            ? (Array.isArray(m.scorers) && m.scorers.length ? m.scorers : (Array.isArray(schLive.scorers) ? schLive.scorers : []))
            : [];
          const penaltiesActive = Boolean(m.penaltiesActive || schLive.penaltiesActive || m.penaltyText);
          const penaltyText = m.penaltyText || (linkedSch && linkedSch.penaltyText) || (rule.hasPenalties && schLive.penaltiesActive ? `Pen ${schLive.penA} – ${schLive.penB}` : '');
          const periods = Array.isArray(m.periods) && m.periods.length ? m.periods : (Array.isArray(schLive.periods) ? schLive.periods : []);
          const mvpName = rule.hasMvp ? (m.mvp || (linkedSch && linkedSch.mvp) || '') : '';
          const rec = {
            key: `bk_${comp.id}_${mid}`,
            sportId: comp.id, sportName: comp.name, round: m.label, venue: singleVenue, mapsUrl: matchMapsUrl, timeText: matchTimeText,
            teamA: m.teamA, teamB: m.teamB, scoreA: String(m.scoreA || '0'), scoreB: String(m.scoreB || '0'),
            winner: m.winner, mvp: mvpName, scorers, penaltiesActive,
            penA: Number(m.penA || schLive.penA || 0), penB: Number(m.penB || schLive.penB || 0),
            penaltyText, periods, subStage: m.subStage || schLive.subStage || '', mode: rule.mode,
            note, mid, stageTier: DATA.getMatchStageTier(mid, m.label), status: 'Selesai',
          };
          matchDetailRegistry[rec.key] = rec;
          results.push(rec);
        }
      });
    });

    allSch.forEach((s) => {
      if (!consumedSchIds.has(s.id) && s.status === 'Selesai' && s.scoreA !== '' && s.scoreB !== '') {
        const rec = buildMatchDetailRecordFromSchedule(s);
        matchDetailRegistry[rec.key] = rec;
        results.push(rec);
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
        const winBadge = r.mid === 'final' ? 'EMAS' : r.mid === 'thirdPlace' ? 'PERUNGGU' : r.mid === 'manual' ? 'MENANG' : 'LOLOS';
        const loseBadge = r.mid === 'final' ? 'PERAK' : (r.mid === 'sf1' || r.mid === 'sf2') ? 'JUARA 3' : 'KALAH';
        return `
          <article class="result-card stage-card-${r.stageTier} is-clickable-card" data-open-match-detail="${escapeHtml(r.key)}" tabindex="0" role="button" title="Klik untuk detail pertandingan">
            <div class="result-head">
              <div class="sch-badges">
                <span class="sport-chip">${escapeHtml(comp.name)}</span>
                <span class="round-chip">${escapeHtml(r.round)}</span>
                ${r.penaltyText ? `<span class="round-chip media-chip">${escapeHtml(r.penaltyText)}</span>` : ''}
              </div>
              ${r.timeText ? `<small class="result-date-tag">${escapeHtml(r.timeText)}</small>` : ''}
            </div>
            <div class="result-scoreboard stage-sb-${r.stageTier}">
              <div class="res-team ${aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}">
                ${renderTeamBadgeInline(r.teamA, r.sportId, 'sm')}
                <strong>${escapeHtml(r.teamA)}</strong>
                <span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? winBadge : loseBadge}</span>
              </div>
              <div class="res-score-center">${escapeHtml(r.scoreA)} – ${escapeHtml(r.scoreB)}</div>
              <div class="res-team ${!aWin ? 'is-winner' : (r.mid === 'final' ? '' : 'is-loser')}">
                ${renderTeamBadgeInline(r.teamB, r.sportId, 'sm')}
                <strong>${escapeHtml(r.teamB)}</strong>
                <span class="res-tag ${!aWin ? 'win' : 'lose'}">${!aWin ? winBadge : loseBadge}</span>
              </div>
            </div>
            <div class="result-card-foot-bar">
              ${
                r.venue
                  ? `<a href="${escapeHtml(r.mapsUrl)}" target="_blank" rel="noopener" class="sch-maps-link">
                       ${ART.icon('pin', 12)} <span>${escapeHtml(r.venue)}</span>
                     </a>`
                  : '<span></span>'
              }
              <span class="result-detail-hint">Detail &rarr;</span>
            </div>
          </article>
        `;
      }).join('');
    }
  }

  // ==================== BAGAN 6 TIM (MENAMPILKAN WAKTU, LIVE & LOGO PRODI) ====================
  function renderPublicBracket() {
    document.getElementById('public-bracket-tabs').innerHTML = pubState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pubState.activePublicBracketSport ? 'active' : ''}" data-public-bracket-sport="${c.id}">${escapeHtml(c.name)}</button>`)
      .join('');
    const sid = pubState.activePublicBracketSport;
    const sportSchedules = pubState.schedules.filter((s) => s.sportId === sid).map(resolveScheduleItem);
    document.getElementById('public-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      sid, pubState.brackets[sid], { readOnly: true, schedules: sportSchedules, prodis: pubState.prodis }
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
        const bgLogo = DATA.getProdiLogo(prodi);
        return `
          <div class="podium-card podium-rank-${rank} has-logo-watermark is-clickable-card" data-open-prodi-detail="${escapeHtml(prodi.id)}" tabindex="0" role="button" title="Klik untuk melihat riwayat & detail ${escapeHtml(prodi.name)}" style="--prodi-accent:${escapeHtml(prodi.color || '#184A38')}">
            ${bgLogo ? `<img src="${escapeHtml(bgLogo)}" alt="" class="podium-bg-logo" aria-hidden="true" loading="lazy" />` : ''}
            <div class="podium-inner">
              <div class="podium-crown">${crownIco}</div>
              ${ART.prodiLogoBadge(prodi, 'lg')}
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
            <button type="button" class="fac-cell fac-cell-clickable" data-open-prodi-detail="${escapeHtml(prodi.id)}" title="Klik untuk melihat riwayat & prestasi ${escapeHtml(prodi.name)}">
              ${ART.prodiLogoBadge(prodi, 'sm')}
              <div class="fac-cell-info">
                <strong>${escapeHtml(prodi.name)}</strong>
                <div class="fac-bar-track"><span class="fac-bar-fill" style="width:${pct}%;background:${prodi.color}"></span></div>
              </div>
            </button>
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
      const imgSrc = n.imageUrl || n.imageDataUrl;
      return `
        <article class="news-card" data-read-news="${escapeHtml(n.id)}" tabindex="0" role="button">
          ${
            imgSrc
              ? `<div class="news-card-img">${renderMediaImgHTML(imgSrc, n.title, 900, 'loading="lazy"')}</div>`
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

    const imgSrc = item.imageUrl || item.imageDataUrl || '';
    const videoHtml = buildVideoEmbedHTML(item.videoUrl, item.videoDataUrl);
    const pdfSrc = item.pdfUrl || item.pdfDataUrl || '';
    const pdfPreviewSrc = DATA.resolvePdfPreviewUrl ? DATA.resolvePdfPreviewUrl(pdfSrc) : (pdfSrc.startsWith('data:application/pdf') ? pdfSrc : '');
    const pdfHtml = pdfSrc
      ? `
        <div class="news-pdf-box">
          <div class="news-pdf-head">
            <span>${ART.icon('pdf', 16)} Lampiran Dokumen: <strong>${escapeHtml(item.pdfName || 'Dokumen PDF')}</strong></span>
            <a href="${escapeHtml(pdfSrc)}" target="_blank" rel="noopener" class="btn-emerald-sm">Buka / Unduh PDF</a>
          </div>
          ${pdfPreviewSrc ? `<iframe src="${escapeHtml(pdfPreviewSrc)}" class="news-pdf-frame" title="Pratinjau PDF" loading="lazy"></iframe>` : ''}
        </div>
      `
      : '';

    const paragraphs = String(item.content || item.summary || '').split(/\n+/).filter(Boolean);
    document.getElementById('news-modal-body').innerHTML = `
      ${imgSrc ? renderMediaImgHTML(imgSrc, item.title, 1200, 'class="news-modal-cover"') : ''}
      ${videoHtml}
      <div class="news-modal-meta">${escapeHtml(item.author || 'Panitia Pelaksana')} &bull; ${formatDateID(item.date)}</div>
      <div class="news-article-body">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
      ${pdfHtml}
    `;
    openModal('modal-news');
  }

  // ==================== MODAL 4: DETAIL PERTANDINGAN LENGKAP ====================
  function openMatchDetailModal(key) {
    const r = matchDetailRegistry[key];
    if (!r) return;
    const comp = getComp(r.sportId);
    const rule = DATA.getSportLiveRule(r.sportId);
    const head = document.getElementById('md-modal-head');
    if (head) {
      head.classList.remove('stage-head-regular', 'stage-head-third-place', 'stage-head-grand-final');
      head.classList.add('stage-head-' + (r.stageTier || 'regular'));
    }
    const stageKicker = r.stageTier === 'grand-final' ? 'GRAND FINAL • MEDALI EMAS' : r.stageTier === 'third-place' ? 'PEREBUTAN JUARA 3 • PERUNGGU' : r.round.toUpperCase();
    document.getElementById('md-modal-kicker').textContent = `${comp.name.toUpperCase()} • ${stageKicker}`;
    document.getElementById('md-modal-title').textContent = `${r.teamA} vs ${r.teamB}`;

    const aWin = r.winner === 'A';
    const bWin = r.winner === 'B';
    const prodiA = getTeamProdi(r.teamA, r.sportId);
    const prodiB = getTeamProdi(r.teamB, r.sportId);
    const winBadge = r.mid === 'final' ? 'JUARA 1 • EMAS' : r.mid === 'thirdPlace' ? 'JUARA 3 • PERUNGGU' : 'MENANG';
    const loseBadge = r.mid === 'final' ? 'JUARA 2 • PERAK' : (r.mid === 'sf1' || r.mid === 'sf2') ? 'KE JUARA 3' : 'KALAH';

    const periods = Array.isArray(r.periods) ? r.periods : [];
    const hasPeriods = periods.length > 0 && periods.some((p) => Number(p.a || 0) > 0 || Number(p.b || 0) > 0);
    const periodsHtml = hasPeriods
      ? `
        <div class="md-section">
          <h4>Rincian Skor per ${escapeHtml(rule.periodWord || 'Babak')}</h4>
          <div class="md-periods-grid">
            ${periods.map((p) => `
              <div class="md-period-box">
                <small>${escapeHtml(p.label)}</small>
                <strong>${Number(p.a || 0)} – ${Number(p.b || 0)}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    const penHtml = r.penaltyText
      ? `<div class="md-highlight-pill is-bronze">${ART.icon('trophy', 14)} Hasil Adu Penalti: <strong>${escapeHtml(r.penaltyText)}</strong></div>`
      : '';

    const mvpHtml = r.mvp
      ? `<div class="md-highlight-pill is-gold">${ART.icon('star', 15)} MVP Pertandingan: <strong>${escapeHtml(r.mvp)}</strong></div>`
      : '';

    const scorersHtml = Array.isArray(r.scorers) && r.scorers.length > 0
      ? `
        <div class="md-section">
          <h4>Daftar Pencetak Gol</h4>
          <div class="md-scorers-list">
            ${r.scorers.map((sc) => `
              <div class="md-scorer-row">
                <span class="sport-chip">${escapeHtml(sc.team === 'A' ? r.teamA : r.teamB)}</span>
                <strong>${escapeHtml(sc.player)}</strong>
                ${sc.minute ? `<small>${escapeHtml(sc.minute)}</small>` : ''}
                ${sc.periodLabel ? `<small style="opacity:0.75">${escapeHtml(sc.periodLabel)}</small>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    document.getElementById('md-modal-body').innerHTML = `
      <div class="md-hero-board stage-sb-${r.stageTier || 'regular'}">
        <div class="md-team-col ${aWin ? 'is-win' : 'is-lose'}" ${prodiA ? `data-open-prodi-detail="${escapeHtml(prodiA.id)}" style="cursor:pointer" title="Lihat profil ${escapeHtml(prodiA.name)}"` : ''}>
          ${renderTeamBadgeInline(r.teamA, r.sportId, 'md')}
          <strong>${escapeHtml(r.teamA)}</strong>
          ${r.winner ? `<span class="res-tag ${aWin ? 'win' : 'lose'}">${aWin ? winBadge : loseBadge}</span>` : ''}
        </div>
        <div class="md-score-col">
          <span class="md-score-big">${escapeHtml(r.scoreA)} – ${escapeHtml(r.scoreB)}</span>
          <small>${escapeHtml(r.status || 'Selesai')}</small>
        </div>
        <div class="md-team-col ${bWin ? 'is-win' : 'is-lose'}" ${prodiB ? `data-open-prodi-detail="${escapeHtml(prodiB.id)}" style="cursor:pointer" title="Lihat profil ${escapeHtml(prodiB.name)}"` : ''}>
          ${renderTeamBadgeInline(r.teamB, r.sportId, 'md')}
          <strong>${escapeHtml(r.teamB)}</strong>
          ${r.winner ? `<span class="res-tag ${bWin ? 'win' : 'lose'}">${bWin ? winBadge : loseBadge}</span>` : ''}
        </div>
      </div>

      ${r.note ? `<div class="md-note-banner">${escapeHtml(r.note)}</div>` : ''}
      <div class="md-pills-stack">${mvpHtml}${penHtml}</div>

      <div class="gb-grid-info">
        <div class="gb-info-item"><small>Cabang Lomba</small><strong>${escapeHtml(comp.name)}</strong></div>
        <div class="gb-info-item"><small>Babak</small><strong>${escapeHtml(r.round)}</strong></div>
        <div class="gb-info-item"><small>Waktu</small><strong>${escapeHtml(r.timeText || '—')}</strong></div>
        <div class="gb-info-item">
          <small>Lokasi Pertandingan</small>
          ${r.venue ? `<a href="${escapeHtml(r.mapsUrl)}" target="_blank" rel="noopener" class="inline-map-link">${ART.icon('pin', 13)} ${escapeHtml(r.venue)}</a>` : '<strong>—</strong>'}
        </div>
      </div>

      ${periodsHtml}
      ${scorersHtml}
    `;
    closeModal('modal-prodi-detail');
    openModal('modal-match-detail');
  }

  // ==================== MODAL 5: PROFIL, PRESTASI & RIWAYAT TIM PRODI ====================
  function collectProdiMatchHistory(prodi) {
    const allSch = getSortedSchedules();
    const history = [];
    const seenSchIds = new Set();

    pubState.competitions.forEach((comp) => {
      const b = pubState.brackets[comp.id];
      if (!b) return;
      const rule = DATA.getSportLiveRule(comp.id);
      const view = BRACKET.computeBracketView(b);
      ['final', 'thirdPlace', 'sf1', 'sf2', 'p1', 'p2'].forEach((mid) => {
        const m = view[mid];
        if (!m || (!m.teamA && !m.teamB)) return;
        const pidA = DATA.resolveTeamProdiId(m.teamA, b, pubState.prodis);
        const pidB = DATA.resolveTeamProdiId(m.teamB, b, pubState.prodis);
        if (pidA !== prodi.id && pidB !== prodi.id) return;

        const side = pidA === prodi.id ? 'A' : 'B';
        const opponent = side === 'A' ? (m.teamB || m.placeholderB || 'Menunggu Lawan') : (m.teamA || m.placeholderA || 'Menunggu Lawan');
        const linkedSch = allSch.find((s) => s.sportId === comp.id && s.linkedMatchId === mid);
        if (linkedSch) seenSchIds.add(linkedSch.id);

        const isLive = Boolean(linkedSch && linkedSch.status === 'Berlangsung');
        const isDone = Boolean(m.winner);
        const outcome = isDone ? (m.winner === side ? 'win' : 'loss') : isLive ? 'live' : 'upcoming';
        const myScore = isDone ? (side === 'A' ? m.scoreA : m.scoreB) : isLive ? (side === 'A' ? linkedSch.scoreA : linkedSch.scoreB) : '';
        const oppScore = isDone ? (side === 'A' ? m.scoreB : m.scoreA) : isLive ? (side === 'A' ? linkedSch.scoreB : linkedSch.scoreA) : '';
        const venue = (linkedSch && linkedSch.venue) || getSportVenueList(comp)[0] || '';
        const timeText = linkedSch ? [linkedSch.dayLabel || formatDateID(linkedSch.dateIso), linkedSch.time].filter(Boolean).join(' • ') : '';
        const detailKey = `bk_${comp.id}_${mid}`;

        // Pastikan tersedia di registry untuk klik detail
        if (isDone && !matchDetailRegistry[detailKey]) {
          const schLive = (linkedSch && linkedSch.live) || {};
          matchDetailRegistry[detailKey] = {
            key: detailKey, sportId: comp.id, sportName: comp.name, round: m.label, mid,
            stageTier: DATA.getMatchStageTier(mid, m.label), status: 'Selesai',
            venue, mapsUrl: getVenueMapsUrl(venue, linkedSch ? linkedSch.mapsUrl : ''), timeText,
            teamA: m.teamA, teamB: m.teamB, scoreA: String(m.scoreA || '0'), scoreB: String(m.scoreB || '0'),
            winner: m.winner, mvp: rule.hasMvp ? (m.mvp || (linkedSch && linkedSch.mvp) || '') : '',
            scorers: rule.hasScorers ? (Array.isArray(m.scorers) && m.scorers.length ? m.scorers : (schLive.scorers || [])) : [],
            penaltyText: m.penaltyText || (linkedSch && linkedSch.penaltyText) || '',
            periods: Array.isArray(m.periods) && m.periods.length ? m.periods : (schLive.periods || []),
            mode: rule.mode, note: '',
          };
        }

        history.push({
          sportId: comp.id, sportName: comp.name, round: m.label, mid,
          opponent, myScore: myScore !== '' && myScore !== undefined ? String(myScore) : '–',
          oppScore: oppScore !== '' && oppScore !== undefined ? String(oppScore) : '–',
          outcome, venue, timeText,
          mvp: rule.hasMvp ? (m.mvp || (linkedSch && linkedSch.mvp) || '') : '',
          penaltyText: m.penaltyText || (linkedSch && linkedSch.penaltyText) || '',
          detailKey: isDone ? detailKey : '',
        });
      });
    });

    // Sertakan jadwal manual (non-bagan) yang melibatkan Prodi ini
    allSch.forEach((s) => {
      if (seenSchIds.has(s.id)) return;
      const b = pubState.brackets[s.sportId];
      const pidA = DATA.resolveTeamProdiId(s.teamA, b, pubState.prodis);
      const pidB = DATA.resolveTeamProdiId(s.teamB, b, pubState.prodis);
      if (pidA !== prodi.id && pidB !== prodi.id) return;
      const side = pidA === prodi.id ? 'A' : 'B';
      const opponent = side === 'A' ? s.teamB : s.teamA;
      const isDone = s.status === 'Selesai';
      const isLive = s.status === 'Berlangsung';
      const nA = Number(s.scoreA);
      const nB = Number(s.scoreB);
      const winSide = s.winner || (!Number.isNaN(nA) && !Number.isNaN(nB) && nA !== nB ? (nB > nA ? 'B' : 'A') : null);
      const outcome = isDone && winSide ? (winSide === side ? 'win' : 'loss') : isLive ? 'live' : 'upcoming';
      const rec = buildMatchDetailRecordFromSchedule(s);
      if (isDone) matchDetailRegistry[rec.key] = rec;

      history.push({
        sportId: s.sportId, sportName: getComp(s.sportId).name, round: s.round || 'Pertandingan', mid: 'manual',
        opponent,
        myScore: s.scoreA !== '' && s.scoreB !== '' ? String(side === 'A' ? s.scoreA : s.scoreB) : '–',
        oppScore: s.scoreA !== '' && s.scoreB !== '' ? String(side === 'A' ? s.scoreB : s.scoreA) : '–',
        outcome, venue: s.venue || '',
        timeText: [s.dayLabel || formatDateID(s.dateIso), s.time].filter(Boolean).join(' • '),
        mvp: rec.mvp, penaltyText: rec.penaltyText,
        detailKey: isDone ? rec.key : '',
      });
    });

    const orderWeight = { win: 1, loss: 2, live: 0, upcoming: 3 };
    return history.sort((a, b) => (orderWeight[a.outcome] ?? 9) - (orderWeight[b.outcome] ?? 9));
  }

  function openProdiDetailModal(prodiId) {
    const sorted = DATA.computeProdiStandings(pubState.brackets, pubState.prodis, pubState.competitions);
    const prodi = sorted.find((p) => p.id === prodiId);
    if (!prodi) return;
    const rank = sorted.indexOf(prodi) + 1;
    const hasMedals = sorted.some((p) => p.total > 0);
    const history = collectProdiMatchHistory(prodi);
    const wins = history.filter((h) => h.outcome === 'win').length;
    const losses = history.filter((h) => h.outcome === 'loss').length;
    const played = wins + losses;
    const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;
    const bgLogo = DATA.getProdiLogo(prodi);

    document.getElementById('pd-modal-kicker').textContent = `KONTINGEN FMIPA • ${prodi.code}`;
    document.getElementById('pd-modal-title').textContent = `Program Studi ${prodi.name}`;

    // Prestasi per cabang
    const achievements = [];
    pubState.competitions.forEach((comp) => {
      const b = pubState.brackets[comp.id];
      if (!b) return;
      const view = BRACKET.computeBracketView(b);
      if (view.champion && DATA.resolveTeamProdiId(view.champion, b, pubState.prodis) === prodi.id) {
        achievements.push({ tier: 'gold', label: `Juara 1 (Emas) — ${comp.name}`, pts: '+5 Poin' });
      }
      if (view.runnerUp && DATA.resolveTeamProdiId(view.runnerUp, b, pubState.prodis) === prodi.id) {
        achievements.push({ tier: 'silver', label: `Juara 2 (Perak) — ${comp.name}`, pts: '+3 Poin' });
      }
      if (view.thirdWinner && DATA.resolveTeamProdiId(view.thirdWinner, b, pubState.prodis) === prodi.id) {
        achievements.push({ tier: 'bronze', label: `Juara 3 (Perunggu) — ${comp.name}`, pts: '+2 Poin' });
      }
    });
    if (prodi.manualGold > 0) achievements.push({ tier: 'gold', label: `Penyesuaian Emas (${prodi.manualGold}x)`, pts: `+${prodi.manualGold * 5} Poin` });
    if (prodi.manualSilver > 0) achievements.push({ tier: 'silver', label: `Penyesuaian Perak (${prodi.manualSilver}x)`, pts: `+${prodi.manualSilver * 3} Poin` });
    if (prodi.manualBronze > 0) achievements.push({ tier: 'bronze', label: `Penyesuaian Perunggu (${prodi.manualBronze}x)`, pts: `+${prodi.manualBronze * 2} Poin` });

    // Status pada 7 cabang lomba
    const sportStatusHtml = pubState.competitions.map((comp) => {
      const b = pubState.brackets[comp.id];
      const view = b ? BRACKET.computeBracketView(b) : null;
      let stText = 'Belum Diundi';
      let stCls = 'is-idle';
      if (view) {
        const inSlots = (b.slots || []).some((s) => DATA.resolveTeamProdiId(s, b, pubState.prodis) === prodi.id);
        if (view.champion && DATA.resolveTeamProdiId(view.champion, b, pubState.prodis) === prodi.id) { stText = 'Juara 1 (Emas)'; stCls = 'is-gold'; }
        else if (view.runnerUp && DATA.resolveTeamProdiId(view.runnerUp, b, pubState.prodis) === prodi.id) { stText = 'Juara 2 (Perak)'; stCls = 'is-silver'; }
        else if (view.thirdWinner && DATA.resolveTeamProdiId(view.thirdWinner, b, pubState.prodis) === prodi.id) { stText = 'Juara 3 (Perunggu)'; stCls = 'is-bronze'; }
        else if (view.fourthPlace && DATA.resolveTeamProdiId(view.fourthPlace, b, pubState.prodis) === prodi.id) { stText = 'Peringkat 4'; stCls = 'is-out'; }
        else if (inSlots) {
          const teamMatches = history.filter((h) => h.sportId === comp.id);
          const knockedOut = teamMatches.some((h) => h.outcome === 'loss' && (h.mid === 'p1' || h.mid === 'p2'));
          stText = knockedOut ? 'Gugur di Penyisihan' : 'Aktif Bertanding';
          stCls = knockedOut ? 'is-out' : 'is-active';
        }
      }
      return `<div class="pd-sport-chip ${stCls}"><strong>${escapeHtml(comp.name)}</strong><span>${escapeHtml(stText)}</span></div>`;
    }).join('');

    const historyHtml = history.length === 0
      ? `<p style="color:var(--ink-500);font-size:0.88rem;margin:6px 0 0">Belum ada riwayat pertandingan tercatat untuk prodi ini.</p>`
      : history.map((h) => {
          const badgeTxt = h.outcome === 'win' ? 'MENANG' : h.outcome === 'loss' ? 'KALAH' : h.outcome === 'live' ? 'LIVE' : 'AKAN DATANG';
          const clickAttr = h.detailKey ? `data-open-match-detail="${escapeHtml(h.detailKey)}" tabindex="0" role="button" title="Klik untuk rincian pertandingan"` : '';
          return `
            <div class="pd-match-row is-${h.outcome} ${h.detailKey ? 'is-clickable-card' : ''}" ${clickAttr}>
              <div class="pd-match-top">
                <div class="sch-badges">
                  <span class="sport-chip">${escapeHtml(h.sportName)}</span>
                  <span class="round-chip">${escapeHtml(h.round)}</span>
                  ${h.penaltyText ? `<span class="round-chip media-chip">${escapeHtml(h.penaltyText)}</span>` : ''}
                </div>
                <span class="pd-outcome-pill is-${h.outcome}">${badgeTxt}</span>
              </div>
              <div class="pd-match-main">
                <span class="team-with-logo"><strong>${escapeHtml(prodi.name)}</strong></span>
                <span class="pd-match-score is-${h.outcome}">${escapeHtml(h.myScore)} – ${escapeHtml(h.oppScore)}</span>
                <span class="team-with-logo">${renderTeamBadgeInline(h.opponent, h.sportId, 'xs')} <strong>${escapeHtml(h.opponent)}</strong></span>
              </div>
              <div class="pd-match-meta">
                <span>${escapeHtml(h.timeText || 'Jadwal menyusul')}${h.venue ? ' • ' + escapeHtml(h.venue) : ''}</span>
                ${h.mvp ? `<span class="result-mvp-inline">${ART.icon('star', 12)} MVP: ${escapeHtml(h.mvp)}</span>` : ''}
              </div>
            </div>
          `;
        }).join('');

    document.getElementById('pd-modal-body').innerHTML = `
      <div class="pd-hero-banner" style="--prodi-accent:${escapeHtml(prodi.color || '#184A38')}">
        ${bgLogo ? `<img src="${escapeHtml(bgLogo)}" alt="" class="pd-hero-bg-logo" aria-hidden="true" />` : ''}
        <div class="pd-hero-content">
          ${ART.prodiLogoBadge(prodi, 'lg')}
          <div class="pd-hero-text">
            <span class="pd-rank-pill">${hasMedals ? `Peringkat #${rank} Klasemen` : 'Kontingen FMIPA'} &bull; ${prodi.points} Poin</span>
            <h4>${escapeHtml(prodi.name)}</h4>
            <p>"${escapeHtml(prodi.motto || 'FMIPA')}"</p>
            <div class="podium-medals-row" style="justify-content:flex-start;margin-top:8px">
              <span class="pm-pill gold">${ART.medalBadge('gold', 14)} ${prodi.gold} Emas</span>
              <span class="pm-pill silver">${ART.medalBadge('silver', 14)} ${prodi.silver} Perak</span>
              <span class="pm-pill bronze">${ART.medalBadge('bronze', 14)} ${prodi.bronze} Perunggu</span>
            </div>
          </div>
        </div>
      </div>

      <div class="pd-kpi-grid">
        <div class="pd-kpi-box"><strong>${played}</strong><span>Laga Selesai</span></div>
        <div class="pd-kpi-box is-win"><strong>${wins}</strong><span>Menang</span></div>
        <div class="pd-kpi-box is-loss"><strong>${losses}</strong><span>Kalah</span></div>
        <div class="pd-kpi-box"><strong>${winRate}%</strong><span>Rasio Menang</span></div>
      </div>

      <div class="md-section">
        <h4>Prestasi &amp; Raihan Juara</h4>
        ${
          achievements.length === 0
            ? `<p style="color:var(--ink-500);font-size:0.86rem;margin:4px 0 0">Belum meraih medali podium.</p>`
            : `<div class="pd-ach-list">${achievements.map((a) => `
                <div class="pd-ach-item tier-${a.tier}">
                  <span>${ART.medalBadge(a.tier, 15)} <strong>${escapeHtml(a.label)}</strong></span>
                  <small>${escapeHtml(a.pts)}</small>
                </div>
              `).join('')}</div>`
        }
      </div>

      <div class="md-section">
        <h4>Status di 7 Cabang Lomba</h4>
        <div class="pd-sports-grid">${sportStatusHtml}</div>
      </div>

      <div class="md-section">
        <h4>Riwayat Pertandingan (${history.length})</h4>
        <div class="pd-history-list">${historyHtml}</div>
      </div>
    `;
    closeModal('modal-match-detail');
    openModal('modal-prodi-detail');
  }

  // ==================== INTRO TIRAI KARNAVAL BUNGA ====================
  let curtainOpened = false;
  function openCurtainIntro(playSound = false) {
    if (curtainOpened) return;
    curtainOpened = true;
    const el = document.getElementById('curtain-intro');
    if (!el) return;
    if (playSound && SOUND.playCurtainOpen) {
      SOUND.unlock();
      SOUND.playCurtainOpen();
    }
    el.classList.add('is-opening');
    setTimeout(() => {
      el.classList.add('is-gone');
      el.setAttribute('aria-hidden', 'true');
    }, 1150);
  }

  function initCurtainIntro() {
    const fl = document.getElementById('curtain-flower-left');
    const fr = document.getElementById('curtain-flower-right');
    if (fl && ART.getCurtainFlowerSVG) fl.innerHTML = ART.getCurtainFlowerSVG('left');
    if (fr && ART.getCurtainFlowerSVG) fr.innerHTML = ART.getCurtainFlowerSVG('right');

    const intro = document.getElementById('curtain-intro');
    const btn = document.getElementById('btn-open-curtain');
    if (!intro) return;

    const handleTrigger = (e) => {
      e.preventDefault();
      openCurtainIntro(true);
    };
    if (btn) btn.addEventListener('click', handleTrigger);
    intro.addEventListener('click', handleTrigger);

    // Otomatis terbuka halus setelah 2.1 detik jika pengguna tidak mengeklik lebih dulu
    setTimeout(() => {
      openCurtainIntro(false);
    }, 2150);
  }

  // ==================== MASKOT RICCO 3D INTERAKTIF (DRIBBLE 5 DETIK + TENDANG KE DEPAN + SORAK SUPPORTER) ====================
  let riccoBusy = false;
  let riccoTimers = [];
  let heroRicco3D = null;
  let aboutRicco3D = null;

  function clearRiccoTimers() {
    riccoTimers.forEach((t) => clearTimeout(t));
    riccoTimers = [];
  }

  function launchForwardKickEffect(originRect) {
    const overlay = document.getElementById('ricco-kick-overlay');
    if (!overlay) return;

    const startX = originRect ? originRect.left + originRect.width * 0.65 : window.innerWidth * 0.72;
    const startY = originRect ? originRect.top + originRect.height * 0.82 : window.innerHeight * 0.56;
    const dx = Math.round(window.innerWidth * 0.5 - startX);
    const dy = Math.round(window.innerHeight * 0.46 - startY);

    const confettiColors = ['#E54B86', '#FFB74D', '#FFE066', '#26C6DA', '#7E57C2', '#FF6F61', '#69F0AE'];
    const petalsHtml = Array.from({ length: 22 }, (_, i) => {
      const ang = (i / 22) * Math.PI * 2 + (Math.random() * 0.25);
      const dist = 160 + Math.random() * 260;
      const tx = Math.round(Math.cos(ang) * dist);
      const ty = Math.round(Math.sin(ang) * dist);
      const rot = Math.round(Math.random() * 480 - 240);
      const col = confettiColors[i % confettiColors.length];
      return `<span class="kick-confetti-petal" style="--tx:${tx}px;--ty:${ty}px;--rot:${rot}deg;background:${col};animation-delay:${(i % 5) * 28}ms"></span>`;
    }).join('');

    overlay.innerHTML = `
      <div class="kick-speed-flash"></div>
      <div class="kick-ball-projectile" style="left:${Math.round(startX)}px;top:${Math.round(startY)}px;--kick-dx:${dx}px;--kick-dy:${dy}px">
        ${ART.getSoccerBallSVG ? ART.getSoccerBallSVG(116) : ''}
      </div>
      <div class="kick-confetti-burst">${petalsHtml}</div>
      <div class="kick-cheer-banner">
        <span class="kick-cheer-kicker">RICCO SUPER KICK!</span>
        <strong>GOOOAL!! SEMANGAT OLIMIPADE 2027!</strong>
      </div>
    `;
    overlay.classList.add('is-active');
    overlay.setAttribute('aria-hidden', 'false');

    // Efek getar singkat saat bola seakan mendekati layar pengguna
    const shakeTimer = setTimeout(() => {
      document.body.classList.add('ricco-impact-shake');
      const unshake = setTimeout(() => document.body.classList.remove('ricco-impact-shake'), 380);
      riccoTimers.push(unshake);
    }, 340);
    riccoTimers.push(shakeTimer);

    // Bersihkan overlay setelah animasi selesai
    const cleanTimer = setTimeout(() => {
      overlay.classList.remove('is-active');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = '';
    }, 2350);
    riccoTimers.push(cleanTimer);
  }

  function triggerRiccoDribbleAndKick() {
    if (riccoBusy) return;
    const card = document.getElementById('hero-ricco-card');
    const bubble = document.getElementById('ricco-speech-bubble');
    const statusEl = document.getElementById('ricco-status-label');
    const fill = document.getElementById('ricco-dribble-fill');
    if (!card) return;

    riccoBusy = true;
    clearRiccoTimers();
    if (SOUND.unlock) SOUND.unlock();

    // FASE 1: DRIBBLE BOLA 3D NATURAL SELAMA TEPAT 5 DETIK (5000ms)
    card.classList.remove('is-kicking');
    card.classList.add('is-dribbling');
    if (heroRicco3D && heroRicco3D.startDribble) heroRicco3D.startDribble();
    if (fill) {
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(0)';
      void fill.offsetWidth;
      fill.style.transition = 'transform 5s linear';
      fill.style.transform = 'scaleX(1)';
    }

    const countdownLabels = [
      'Ricco mulai mendribel bola... (5)',
      'Lincah melewati lawan! (4)',
      'Juggling 3D penuh keseimbangan... (3)',
      'Mengincar target gawang! (2)',
      'Ancang-ancang tendangan keras! (1)',
    ];

    countdownLabels.forEach((txt, secIdx) => {
      const t = setTimeout(() => {
        if (bubble) bubble.textContent = txt;
        if (statusEl) statusEl.textContent = `Mendribel bola (${5 - secIdx} dtk)...`;
      }, secIdx * 1000);
      riccoTimers.push(t);
    });

    // Bunyi pantulan dribble berirama selama 5 detik (9 pantulan + jeda ancang-ancang)
    for (let step = 0; step < 9; step++) {
      const bt = setTimeout(() => {
        if (SOUND.playBallDribble) SOUND.playBallDribble(step);
      }, step * 490 + 90);
      riccoTimers.push(bt);
    }

    // FASE 2: TEPAT DI DETIK KE-5 -> TENDANG BOLA 3D KE DEPAN + TERIAKAN SUPPORTER!
    const kickTimer = setTimeout(() => {
      card.classList.remove('is-dribbling');
      card.classList.add('is-kicking');
      if (bubble) bubble.textContent = 'WOOOAAAH!! GOOOAL!!';
      if (statusEl) statusEl.textContent = 'Tendangan Super 3D Ricco!';

      const rect = heroRicco3D && heroRicco3D.getBallScreenRect
        ? heroRicco3D.getBallScreenRect()
        : (document.getElementById('ricco-hero-ball-wrap') || card).getBoundingClientRect();

      if (heroRicco3D && heroRicco3D.triggerKick) heroRicco3D.triggerKick();
      if (window.OLIMPIADE_FLORAL_3D && window.OLIMPIADE_FLORAL_3D.triggerCelebrationBurst) {
        window.OLIMPIADE_FLORAL_3D.triggerCelebrationBurst();
      }
      if (SOUND.playCrowdCheerAndKick) SOUND.playCrowdCheerAndKick();
      launchForwardKickEffect(rect);
    }, 5000);
    riccoTimers.push(kickTimer);

    // FASE 3: KEMBALI KE ANIMASI SAYAP 3D ATAS-BAWAH NATURAL
    const resetTimer = setTimeout(() => {
      card.classList.remove('is-kicking', 'is-dribbling');
      if (heroRicco3D && heroRicco3D.resetIdle) heroRicco3D.resetIdle();
      if (fill) {
        fill.style.transition = 'none';
        fill.style.transform = 'scaleX(0)';
      }
      if (bubble) bubble.textContent = 'Klik Ricco lagi untuk aksi dribble 3D & tendangan!';
      if (statusEl) statusEl.textContent = 'Maskot 3D Resmi OLIMIPADE • Klik untuk Aksi';
      riccoBusy = false;
    }, 7450);
    riccoTimers.push(resetTimer);
  }

  function initHeroRiccoInteractive() {
    const slot = document.getElementById('hero-ricco-svg-slot');
    if (slot) {
      if (window.OLIMPIADE_RICCO_3D && window.THREE) {
        heroRicco3D = window.OLIMPIADE_RICCO_3D.mount('hero-ricco-svg-slot', { withBall: true, allowDragRotate: false, height: 345 });
      }
      if (!heroRicco3D && ART.getMascotRiccoSVG) {
        slot.innerHTML = ART.getMascotRiccoSVG({ withBall: true, withHalo: false, uid: 'hero' });
      }
    }
    const miniSlot = document.getElementById('faq-ricco-mini-slot');
    if (miniSlot && ART.getMascotRiccoSVG) {
      miniSlot.innerHTML = ART.getMascotRiccoSVG({ withBall: false, withHalo: true, uid: 'faq' });
    }
    const btn = document.getElementById('hero-ricco-btn');
    if (btn) {
      btn.addEventListener('click', triggerRiccoDribbleAndKick);
    }
  }

  // ==================== INTERAKSI TILT 3D HALUS DI SELURUH KARTU TEMA ====================
  function init3DCardTiltEffects() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    const selector = '.hero-welcome-box, .playing-card, .podium-card, .sponsor-logo-card, .pillar-card, .faq-helper-card';

    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest(selector);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const maxDeg = card.classList.contains('hero-welcome-box') ? 3.5 : 7.5;
      card.style.transform = `perspective(1050px) rotateX(${(-ny * maxDeg).toFixed(2)}deg) rotateY(${(nx * maxDeg).toFixed(2)}deg) translate3d(0, -4px, 12px)`;
      card.classList.add('is-tilting-3d');
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest(selector);
      if (!card || card.contains(e.relatedTarget)) return;
      card.style.transform = '';
      card.classList.remove('is-tilting-3d');
    }, { passive: true });
  }

  // ==================== FAQ INTERAKTIF TEMA BUNGA + BACKSOUND KLIK ====================
  const FAQ_COLOR_MAP = {
    violet: '#6A44C8',
    rose: '#E54B86',
    gold: '#F59E0B',
    teal: '#1DB8A8',
    coral: '#EF6C57',
    lavender: '#8B65DA',
  };

  function updateFaqSoundButton() {
    const btn = document.getElementById('btn-faq-sound-toggle');
    const ico = document.getElementById('faq-sound-icon');
    const lbl = document.getElementById('faq-sound-label');
    const muted = SOUND.isMuted ? SOUND.isMuted() : false;
    if (btn) {
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', String(!muted));
    }
    if (ico) ico.innerHTML = ART.icon(muted ? 'volumeOff' : 'volume', 15);
    if (lbl) lbl.textContent = muted ? 'Backsound Klik: Hening' : 'Backsound Klik: Aktif';
  }

  function renderFaqSection() {
    const allFaqs = (DATA.EVENT_STATIC && Array.isArray(DATA.EVENT_STATIC.faqs)) ? DATA.EVENT_STATIC.faqs : [];
    const cats = ['all', ...Array.from(new Set(allFaqs.map((f) => f.category).filter(Boolean)))];

    const pillsEl = document.getElementById('faq-category-pills');
    if (pillsEl) {
      pillsEl.innerHTML = cats.map((cat) => `
        <button type="button" class="faq-cat-chip ${pubState.activeFaqCat === cat ? 'active' : ''}" data-faq-cat="${escapeHtml(cat)}">
          ${cat === 'all' ? 'Semua' : escapeHtml(cat)}
        </button>
      `).join('');
    }

    const q = (pubState.faqSearch || '').trim().toLowerCase();
    const filtered = allFaqs.filter((item) => {
      const catOk = pubState.activeFaqCat === 'all' || item.category === pubState.activeFaqCat;
      if (!catOk) return false;
      if (!q) return true;
      return `${item.question} ${item.answer} ${item.category}`.toLowerCase().includes(q);
    });

    const listEl = document.getElementById('faq-accordion-list');
    if (listEl) {
      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div class="faq-empty-box">
            ${ART.icon('help', 24)}
            <strong>Pertanyaan tidak ditemukan</strong>
            <small>Coba kata kunci lain atau pilih kategori "Semua".</small>
          </div>
        `;
      } else {
        listEl.innerHTML = filtered.map((item, idx) => {
          const isOpen = pubState.openFaqId === item.id;
          const colorKey = item.color || 'violet';
          const hex = FAQ_COLOR_MAP[colorKey] || '#6A44C8';
          const num = String(idx + 1).padStart(2, '0');
          return `
            <article class="faq-floral-card tone-${escapeHtml(colorKey)} ${isOpen ? 'is-open' : ''}" data-faq-card="${escapeHtml(item.id)}">
              <button type="button" class="faq-floral-trigger" data-toggle-faq="${escapeHtml(item.id)}" data-faq-idx="${idx}" aria-expanded="${isOpen ? 'true' : 'false'}">
                <span class="faq-flower-wrap">${ART.getFaqFlowerSVG ? ART.getFaqFlowerSVG(hex) : ART.icon('star', 18)}</span>
                <span class="faq-q-main">
                  <span class="faq-q-meta">
                    <span class="faq-num-pill">${num}</span>
                    <span class="faq-cat-tag">${escapeHtml(item.category || 'Umum')}</span>
                  </span>
                  <strong class="faq-q-text">${escapeHtml(item.question)}</strong>
                </span>
                <span class="faq-plus-orb" aria-hidden="true">${ART.icon(isOpen ? 'close' : 'plus', 15)}</span>
              </button>
              <div class="faq-floral-body">
                <div class="faq-floral-body-inner">
                  <div class="faq-answer-panel">
                    <p>${escapeHtml(item.answer)}</p>
                    ${
                      item.ctaLabel && item.ctaView
                        ? `<button type="button" class="faq-inline-cta" data-go-view="${escapeHtml(item.ctaView)}">${escapeHtml(item.ctaLabel)} &rarr;</button>`
                        : ''
                    }
                  </div>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }
    }

    // Banner Kontak Panitia Dinamis di Bawah FAQ
    const contactEl = document.getElementById('faq-contact-banner');
    if (contactEl) {
      const s = pubState.settings;
      const waRaw = (s.socials && s.socials.whatsapp) || (s.contactWhatsapp ? `https://wa.me/${s.contactWhatsapp}` : '');
      const cpFirst = Array.isArray(s.contacts) && s.contacts.length > 0 ? s.contacts[0] : null;
      contactEl.innerHTML = `
        <div class="faq-contact-text">
          <span class="faq-contact-kicker">BUTUH BANTUAN LANGSUNG?</span>
          <h4>Masih Ada Pertanyaan untuk Panitia OLIMIPADE 2027?</h4>
          <p>${cpFirst ? `Hubungi ${escapeHtml(cpFirst.name)}${cpFirst.role ? ' (' + escapeHtml(cpFirst.role) + ')' : ''} di ${escapeHtml(cpFirst.phone)}` : 'Tim panitia siap membantu seputar pendaftaran, jadwal, maupun teknis lomba.'}</p>
        </div>
        <div class="faq-contact-actions">
          ${waRaw ? `<a href="${escapeHtml(waRaw)}" target="_blank" rel="noopener" class="btn-coral btn-sm">${ART.icon('whatsapp', 15)} Hubungi Panitia</a>` : ''}
          <button type="button" class="btn-emerald-sm" data-go-view="lomba">Lihat CP Cabang</button>
        </div>
      `;
    }

    updateFaqSoundButton();
  }

  function initScrollProgressBar() {
    const bar = document.getElementById('scroll-progress-bar');
    if (!bar) return;
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${pct})`;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function renderLiveSlices() {
    renderHeroPhaseCard(true);
    renderHeroAndTicker();
    renderScheduleAndResults();
    renderPublicBracket();
    renderMedalsPage();
  }

  function renderAll() {
    renderHeroPhaseCard(true);
    renderHeroAndTicker();
    renderSponsorsAndHomeFooter();
    renderFaqSection();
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
    const faqSearchEl = document.getElementById('faq-search-input');
    if (faqSearchEl) {
      faqSearchEl.addEventListener('input', (e) => {
        pubState.faqSearch = e.target.value;
        renderFaqSection();
      });
    }
    const faqSoundBtn = document.getElementById('btn-faq-sound-toggle');
    if (faqSoundBtn) {
      faqSoundBtn.addEventListener('click', () => {
        const enabled = SOUND.toggle();
        if (enabled && SOUND.unlock) {
          SOUND.unlock();
          if (SOUND.playFaqChime) SOUND.playFaqChime(2, true);
        }
        updateFaqSoundButton();
        showToast(enabled ? 'Backsound interaktif diaktifkan.' : 'Backsound dimatikan.');
      });
    }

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
    const daySelectEl = document.getElementById('schedule-day-select');
    if (daySelectEl) {
      daySelectEl.addEventListener('change', (e) => {
        pubState.activeScheduleDayId = e.target.value;
        renderScheduleAndResults();
      });
    }

    document.addEventListener('click', (e) => {
      const goFaq = e.target.closest('[data-go-faq]');
      if (goFaq) {
        e.preventDefault();
        SOUND.playClick();
        if (pubState.currentView !== 'beranda') switchView('beranda', false);
        document.getElementById('nav-links').classList.remove('open');
        setTimeout(() => {
          const faqBand = document.getElementById('home-faq-band');
          if (faqBand) faqBand.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return;
      }

      const faqCatBtn = e.target.closest('[data-faq-cat]');
      if (faqCatBtn) {
        pubState.activeFaqCat = faqCatBtn.getAttribute('data-faq-cat');
        if (SOUND.playFaqChime) SOUND.playFaqChime(1, true);
        else SOUND.playClick();
        renderFaqSection();
        return;
      }

      const faqToggle = e.target.closest('[data-toggle-faq]');
      if (faqToggle) {
        const targetId = faqToggle.getAttribute('data-toggle-faq');
        const idx = Number(faqToggle.getAttribute('data-faq-idx') || 0);
        const willOpen = pubState.openFaqId !== targetId;
        pubState.openFaqId = willOpen ? targetId : null;
        if (SOUND.unlock) SOUND.unlock();
        if (SOUND.playFaqChime) SOUND.playFaqChime(idx, willOpen);
        renderFaqSection();
        return;
      }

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

      const prodiTrigger = e.target.closest('[data-open-prodi-detail]');
      if (prodiTrigger) {
        SOUND.playClick();
        openProdiDetailModal(prodiTrigger.getAttribute('data-open-prodi-detail'));
        return;
      }

      const matchDetailTrigger = e.target.closest('[data-open-match-detail]');
      if (matchDetailTrigger && !e.target.closest('a, button')) {
        SOUND.playClick();
        openMatchDetailModal(matchDetailTrigger.getAttribute('data-open-match-detail'));
        return;
      }

      const newsCatBtn = e.target.closest('[data-news-cat]');
      if (newsCatBtn) {
        SOUND.playClick();
        pubState.activeNewsCat = newsCatBtn.getAttribute('data-news-cat');
        renderNewsPage();
        return;
      }

      const newsCard = e.target.closest('[data-read-news]');
      if (newsCard) { SOUND.playClick(); openNewsModal(newsCard.getAttribute('data-read-news')); return; }

      const toggleWhistle = e.target.closest('[data-toggle-whistle-sound]');
      if (toggleWhistle) {
        const enabled = SOUND.toggle();
        if (enabled && SOUND.unlock) SOUND.unlock();
        renderScheduleAndResults();
        showToast(enabled ? 'Suara peluit aktif.' : 'Suara peluit dimatikan.');
        return;
      }

      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) { closeModal(closeBtn.getAttribute('data-close-modal')); return; }
      if (e.target.classList.contains('modal-backdrop')) closeModal(e.target.id);
    });

    // Dropdown Lokasi Minimalis -> Perbarui link Google Maps di sampingnya
    document.addEventListener('change', (e) => {
      if (e.target && e.target.matches('[data-venue-picker]')) {
        const wrap = e.target.closest('.venue-dropdown-bar');
        const link = wrap && wrap.querySelector('[data-venue-picker-link]');
        if (link && e.target.value) link.href = e.target.value;
      }
    });

    document.addEventListener('pointerdown', () => { if (SOUND.unlock) SOUND.unlock(); }, { once: true });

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
        try { applyIncomingState(JSON.parse(e.newValue), false); } catch {}
      }
    });

    // Fallback otomatis gambar Google Drive jika thumbnail gagal muat
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && img.dataset && img.dataset.fbSrc) {
        const nextSrc = img.dataset.fbSrc;
        delete img.dataset.fbSrc;
        img.src = nextSrc;
      }
    }, true);

    // Sinkron langsung saat pengunjung kembali membuka tab browser (hemat polling)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && getCloudUrl() && (Date.now() - lastPublicVisibilityCheckAt) > 3500) {
        lastPublicVisibilityCheckAt = Date.now();
        syncFromCloud(false);
      }
    });
  }

  // Mesin Timer Live Publik (250ms) + Alarm Peluit Berulang Saat Waktu Habis
  function startPublicLiveTimerLoop() {
    if (publicTimerLoop) return;
    publicTimerLoop = setInterval(() => {
      if (document.hidden) return;
      pubState.schedules.forEach((s) => {
        if (!s.live || !s.live.timer) return;
        const t = s.live.timer;

        // Tangkap sinyal peluit dari Cloud bahkan jika laga baru saja berganti status menjadi Selesai
        if (s.status === 'Selesai' && t.endedSignalAt && (Date.now() - t.endedSignalAt) < 10000) {
          const endKey = `${s.id}_end_${t.endedSignalAt}`;
          if (!publicFiredBuzzers.has(endKey)) {
            publicFiredBuzzers.add(endKey);
            if (SOUND && SOUND.playWhistleAlarm) SOUND.playWhistleAlarm();
          }
          return;
        }

        if (s.status !== 'Berlangsung') return;
        const rem = DATA.computeTimerRemaining(t);

        document.querySelectorAll(`[data-live-timer-id="${s.id}"]`).forEach((el) => {
          el.textContent = DATA.formatTimerClock(rem);
          const parentBox = el.closest('.pub-live-timer');
          if (parentBox) {
            parentBox.classList.toggle('is-ended', rem === 0 && t.durationSec > 0);
            parentBox.classList.toggle('is-ticking', Boolean(t.running && rem > 0));
          }
        });

        const prevRem = publicLastRem[s.id];
        publicLastRem[s.id] = rem;

        // Picu peluit wasit berulang kali jika timer baru saja menyentuh 00:00
        const crossedZero = typeof prevRem === 'number' && prevRem > 0 && rem === 0 && t.durationSec > 0;
        const freshSignal = t.endedSignalAt && (Date.now() - t.endedSignalAt) < 12000 && rem === 0;
        const buzzKey = `${s.id}_${s.live.currentPeriodIdx || 0}_${t.endedSignalAt || t.startedAt || 'z'}`;
        if ((crossedZero || freshSignal) && !publicFiredBuzzers.has(buzzKey)) {
          publicFiredBuzzers.add(buzzKey);
          if (SOUND && SOUND.playWhistleAlarm) SOUND.playWhistleAlarm();
          showToast(`PRIIIT! Waktu babak ${getComp(s.sportId).name} (${s.teamA} vs ${s.teamB}) habis!`);
        }
      });
    }, 250);
  }

  function scheduleAdaptiveCloudPoll() {
    clearTimeout(publicCloudPollTimer);
    const hasLive = pubState.schedules.some((s) => s.status === 'Berlangsung');
    const isLiveView = ['jadwal', 'bagan', 'medali', 'beranda'].includes(pubState.currentView);
    const delay = hasLive ? (isLiveView ? 4000 : 15000) : 20000;
    publicCloudPollTimer = setTimeout(async () => {
      if (!document.hidden && getCloudUrl()) {
        await syncFromCloud(false);
      }
      scheduleAdaptiveCloudPoll();
    }, delay);
  }

  function init() {
    pubState.prodis = DATA.normalizeProdiList(pubState.prodis);
    document.getElementById('nav-logo-slot').innerHTML = ART.getLogoSVG(40);
    document.getElementById('hf-logo-slot').innerHTML = ART.getLogoSVG(42);
    document.getElementById('footer-stadium-slot').innerHTML = ART.getFooterStadiumSVG();
    document.getElementById('hero-scenic-slot').innerHTML = ART.getScenicBackdropSVG();
    document.getElementById('lomba-scenic-slot').innerHTML = ART.getScenicBackdropSVG();

    const ambientSlot = document.getElementById('floral-ambient-canvas');
    if (ambientSlot) {
      const floral3dOk = window.OLIMPIADE_FLORAL_3D && window.THREE
        ? window.OLIMPIADE_FLORAL_3D.init('floral-ambient-canvas')
        : null;
      if (!floral3dOk && ART.getFloralAmbientSVG) {
        ambientSlot.innerHTML = ART.getFloralAmbientSVG();
      }
    }

    initCurtainIntro();
    initHeroRiccoInteractive();
    init3DCardTiltEffects();
    initScrollProgressBar();
    renderAboutAndMascot();
    syncFromLocal(false);
    renderAll();
    bindEvents();
    startPublicLiveTimerLoop();

    setInterval(() => {
      if (!document.hidden && pubState.currentView === 'beranda') renderHeroPhaseCard(false);
    }, 1000);

    syncFromCloud(false);
    scheduleAdaptiveCloudPoll();

    const initHash = (window.location.hash || '#beranda').replace('#', '');
    switchView(VALID_VIEWS.includes(initHash) ? initHash : 'beranda', false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
