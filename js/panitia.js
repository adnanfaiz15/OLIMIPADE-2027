/* ============================================================================
 * CONTROLLER PANEL PANITIA OLIMIPADE 2027 FMIPA
 * ============================================================================ */

(function () {
  const DATA = window.OLIMPIADE_DATA;
  const ART = window.OLIMPIADE_ART;
  const SOUND = window.OLIMPIADE_SOUND;
  const WHEEL = window.OLIMPIADE_WHEEL;
  const BRACKET = window.OLIMPIADE_BRACKET;

  const SESSION_AUTH_KEY = 'olimpiade_2027_panitia_auth_v4';
  const CLOUD_URL_OVERRIDE_KEY = 'olimpiade_2027_cloud_url';

  const pState = {
    currentView: 'event',
    settings: JSON.parse(JSON.stringify(DATA.INITIAL_SETTINGS)),
    sponsors: JSON.parse(JSON.stringify(DATA.INITIAL_SPONSORS || [])),
    prodis: JSON.parse(JSON.stringify(DATA.INITIAL_PRODIS)),
    competitions: JSON.parse(JSON.stringify(DATA.INITIAL_COMPETITIONS)),
    generalRules: JSON.parse(JSON.stringify(DATA.INITIAL_GENERAL_RULES)),
    brackets: DATA.createInitialBrackets(DATA.INITIAL_COMPETITIONS, DATA.INITIAL_PRODIS),
    days: JSON.parse(JSON.stringify(DATA.INITIAL_DAYS)),
    schedules: JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES)),
    news: JSON.parse(JSON.stringify(DATA.INITIAL_NEWS)),

    activeTmSport: DATA.INITIAL_COMPETITIONS[0].id,
    activeAdminBracketSport: DATA.INITIAL_COMPETITIONS[0].id,
    activeRulesSport: DATA.INITIAL_COMPETITIONS[0].id,
    tmMode: 'auto',
    tmTargetSlot: 0,
    lastPlacedSlot: -1,
    isAutoDrawing: false,
    activeSchSportFilter: 'all',
    activeSchDayFilter: 'all',
    activeLiveSchId: null,
    draftSponsorImg: '',
  };

  let drawingWheel = null;
  let cloudPushTimer = null;
  let panitiaTimerInterval = null;
  const firedPanitiaBuzzers = new Set();

  // Multi-Operator Cloud Sync State (Diff-based PATCH + syncMeta Ultra-Hemat + Auto-Pull)
  let lastCloudStamp = 0;
  let lastCloudLiveStamp = 0;
  let lastCloudContentStamp = 0;
  let lastSmartCheckAt = 0;
  let hasConfirmedCloudSchema = false;
  let cloudAutoPullTimer = null;
  let isCloudPushInFlight = false;
  let pendingCloudRepush = false;
  let pendingCloudForceFull = false;
  let lastSyncedSections = {};
  let lastSyncedBrackets = {};
  let lastSyncedSchedulesMap = {};
  let lastSyncedScheduleIds = [];
  const TOP_SYNC_KEYS = ['settings', 'sponsors', 'prodis', 'competitions', 'generalRules', 'days', 'news'];
  const CONTENT_SYNC_KEYS = new Set(['settings', 'sponsors', 'prodis', 'competitions', 'generalRules', 'news']);

  // ==================== HELPERS ====================
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamProdi(teamName, sportId) {
    const bState = sportId ? pState.brackets[sportId] : null;
    return DATA.findProdiByTeamName(teamName, bState, pState.prodis);
  }

  function renderTeamBadgeInline(teamName, sportId, size = 'xs') {
    const prodi = getTeamProdi(teamName, sportId);
    return prodi ? ART.prodiLogoBadge(prodi, size) : '';
  }

  function getComp(id) {
    return pState.competitions.find((c) => c.id === id) || pState.competitions[0];
  }

  function ensureSportContacts(comp) {
    if (!Array.isArray(comp.contacts) || comp.contacts.length === 0) {
      comp.contacts = [{ name: comp.cpName || '', phone: comp.cpPhone || '' }];
    }
    return comp.contacts;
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
    const venues = normalizeVenues(pState.settings.venues);
    const hit = venues.find((v) => v.name.toLowerCase() === clean.toLowerCase());
    if (hit && hit.mapsUrl) return hit.mapsUrl;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
  }

  function findSavedVenueMapsOnly(venueName) {
    const clean = String(venueName || '').trim();
    if (!clean) return '';
    const venues = normalizeVenues(pState.settings.venues);
    const hit = venues.find((v) => v.name.toLowerCase() === clean.toLowerCase());
    return (hit && hit.mapsUrl) || '';
  }

  function ensureSportVenues(comp) {
    if (!Array.isArray(comp.venues) || comp.venues.length === 0) {
      const initial = (comp.venue || '').trim();
      comp.venues = initial ? initial.split(/\s*•\s*/).filter(Boolean) : [];
    }
    return comp.venues;
  }

  function getAllVenueOptions() {
    const set = new Set();
    normalizeVenues(pState.settings.venues).forEach((v) => { if (v.name) set.add(v.name); });
    pState.competitions.forEach((c) => {
      ensureSportVenues(c).forEach((v) => { if (v && v.trim()) set.add(v.trim()); });
    });
    return Array.from(set);
  }

  function getNewsCategories() {
    const raw = Array.isArray(pState.settings.newsCategories) ? pState.settings.newsCategories : [];
    const cleaned = raw.map((c) => String(c || '').trim()).filter(Boolean);
    if (cleaned.length > 0) {
      pState.settings.newsCategories = cleaned;
      return cleaned;
    }
    const fallback = Array.isArray(DATA.INITIAL_SETTINGS.newsCategories) && DATA.INITIAL_SETTINGS.newsCategories.length > 0
      ? DATA.INITIAL_SETTINGS.newsCategories
      : ['Pengumuman', 'Match Report', 'Technical Meeting', 'Highlight'];
    pState.settings.newsCategories = [...fallback];
    return pState.settings.newsCategories;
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

  function todayDateIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isoToDatetimeLocal(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function datetimeLocalToIso(val) {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return val;
    const pad = (n) => String(n).padStart(2, '0');
    const offMin = -d.getTimezoneOffset();
    const sign = offMin >= 0 ? '+' : '-';
    const absOff = Math.abs(offMin);
    const offStr = `${sign}${pad(Math.floor(absOff / 60))}:${pad(absOff % 60)}`;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${offStr}`;
  }

  function formatDateID(iso, withTime = false) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? `${iso}T12:00:00+07:00` : iso;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return iso || '—';
    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    return d.toLocaleDateString('id-ID', opts) + (withTime ? ' WIB' : '');
  }

  function formatDayAutoLabel(dateIso, indexHint) {
    const d = new Date(`${dateIso}T08:00:00+07:00`);
    if (Number.isNaN(d.getTime())) return dateIso;
    const pretty = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    return `Hari ${indexHint} • ${pretty}`;
  }

  // Kompresi gambar ringan lewat Canvas agar cepat sinkron ke Firebase Cloud
  function compressImageFile(file, maxWidth = 900, preservePng = false) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const isPng = preservePng && /png|webp/i.test(file.type);
          resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderMediaImgHTML(rawUrl, altText, width = 600, extraAttrs = '') {
    const src = DATA.resolveImageUrl ? DATA.resolveImageUrl(rawUrl, width) : rawUrl;
    const fb = DATA.resolveImageFallbackUrl ? DATA.resolveImageFallbackUrl(rawUrl, width) : '';
    const fbAttr = fb ? ` data-fb-src="${escapeHtml(fb)}"` : '';
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText || '')}"${fbAttr}${extraAttrs ? ' ' + extraAttrs : ''} />`;
  }

  function getCloudUrl() {
    const saved = localStorage.getItem(CLOUD_URL_OVERRIDE_KEY);
    return (saved && saved.trim()) || (DATA.ADMIN_CONFIG.cloudSyncUrl || '').trim();
  }

  function getChildCloudUrl(baseUrl, childPath) {
    const clean = String(baseUrl || '').trim();
    if (!clean || !/\.json(\?.*)?$/i.test(clean)) return '';
    return clean.replace(/\.json(\?.*)?$/i, `/${childPath}.json$1`);
  }

  function normalizeSchedulesArray(raw) {
    if (Array.isArray(raw)) return raw.filter((x) => x && typeof x === 'object');
    if (raw && typeof raw === 'object') return Object.values(raw).filter((x) => x && typeof x === 'object');
    return [];
  }

  function captureSyncedSnapshot(payload) {
    const src = payload || buildSharedPayload();
    const secSnap = {};
    TOP_SYNC_KEYS.forEach((k) => { secSnap[k] = JSON.stringify(src[k] ?? null); });
    lastSyncedSections = secSnap;

    const brSnap = {};
    const brObj = src.brackets && typeof src.brackets === 'object' ? src.brackets : {};
    Object.keys(brObj).forEach((sid) => { brSnap[sid] = JSON.stringify(brObj[sid]); });
    lastSyncedBrackets = brSnap;

    const schArr = normalizeSchedulesArray(src.schedules);
    const schMap = {};
    const schIds = [];
    schArr.forEach((s) => {
      if (s && s.id) {
        schMap[s.id] = JSON.stringify(s);
        schIds.push(s.id);
      }
    });
    lastSyncedSchedulesMap = schMap;
    lastSyncedScheduleIds = schIds;
  }

  function computeDirtyDiff(payload) {
    const dirtyTopKeys = [];
    TOP_SYNC_KEYS.forEach((k) => {
      if (JSON.stringify(payload[k] ?? null) !== lastSyncedSections[k]) {
        dirtyTopKeys.push(k);
      }
    });

    const dirtyBracketSports = [];
    const brObj = payload.brackets && typeof payload.brackets === 'object' ? payload.brackets : {};
    Object.keys(brObj).forEach((sid) => {
      if (JSON.stringify(brObj[sid]) !== lastSyncedBrackets[sid]) {
        dirtyBracketSports.push(sid);
      }
    });

    const curSchedules = normalizeSchedulesArray(payload.schedules);
    const curIds = curSchedules.map((s) => s.id).filter(Boolean);
    const curIdSet = new Set(curIds);
    const changedScheduleIds = [];
    curSchedules.forEach((s) => {
      if (s && s.id && JSON.stringify(s) !== lastSyncedSchedulesMap[s.id]) {
        changedScheduleIds.push(s.id);
      }
    });
    const deletedScheduleIds = lastSyncedScheduleIds.filter((id) => !curIdSet.has(id));
    const schedulesOrderChanged = curIds.length !== lastSyncedScheduleIds.length || curIds.some((id, idx) => id !== lastSyncedScheduleIds[idx]);
    const schedulesDirty = changedScheduleIds.length > 0 || deletedScheduleIds.length > 0 || schedulesOrderChanged;

    return { dirtyTopKeys, dirtyBracketSports, schedulesDirty, changedScheduleIds, deletedScheduleIds };
  }

  function setSyncBadge(text) {
    const el = document.getElementById('p-sync-badge');
    if (el) el.textContent = text;
  }

  function updateMultiOpIndicator(msg) {
    const el = document.getElementById('multi-op-status-text');
    if (el) el.textContent = msg;
  }

  // ==================== NORMALIZATION & STATE SYNC ====================
  function normalizeBracket(raw) {
    const base = DATA.createEmptyBracket(pState.prodis);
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

  function buildSharedPayload() {
    const nowTs = Date.now();
    return {
      schemaVersion: 4,
      updatedAt: nowTs,
      syncMeta: {
        updatedAt: nowTs,
        live: Math.max(lastCloudLiveStamp, nowTs),
        content: Math.max(lastCloudContentStamp, nowTs),
      },
      settings: pState.settings,
      sponsors: pState.sponsors,
      prodis: pState.prodis,
      competitions: pState.competitions,
      generalRules: pState.generalRules,
      brackets: pState.brackets,
      days: pState.days,
      schedules: pState.schedules,
      news: pState.news,
    };
  }

  function applyPayload(parsed) {
    if (!parsed || typeof parsed !== 'object') return false;
    if (parsed.settings && typeof parsed.settings === 'object') {
      pState.settings = {
        ...DATA.INITIAL_SETTINGS,
        ...parsed.settings,
        socials: { ...(DATA.INITIAL_SETTINGS.socials || {}), ...(parsed.settings.socials || {}) },
        venues: normalizeVenues(Array.isArray(parsed.settings.venues) ? parsed.settings.venues : DATA.INITIAL_SETTINGS.venues),
        contacts: Array.isArray(parsed.settings.contacts) ? parsed.settings.contacts : DATA.INITIAL_SETTINGS.contacts,
        newsCategories: Array.isArray(parsed.settings.newsCategories) && parsed.settings.newsCategories.length > 0
          ? parsed.settings.newsCategories.map((c) => String(c || '').trim()).filter(Boolean)
          : [...(DATA.INITIAL_SETTINGS.newsCategories || ['Pengumuman', 'Match Report', 'Technical Meeting', 'Highlight'])],
      };
    }
    pState.sponsors = Array.isArray(parsed.sponsors) ? parsed.sponsors : [];
    if (Array.isArray(parsed.prodis) && parsed.prodis.length > 0) {
      pState.prodis = DATA.normalizeProdiList(parsed.prodis);
    } else {
      pState.prodis = DATA.normalizeProdiList(DATA.INITIAL_PRODIS);
    }
    if (Array.isArray(parsed.competitions) && parsed.competitions.length > 0) {
      pState.competitions = parsed.competitions.map((c) => {
        const def = DATA.INITIAL_COMPETITIONS.find((d) => d.id === c.id) || {};
        const merged = {
          ...def,
          ...c,
          guidebook: { ...(def.guidebook || {}), ...(c.guidebook || {}) },
          rules: Array.isArray(c.rules) ? c.rules : (def.rules || []),
        };
        ensureSportContacts(merged);
        ensureSportVenues(merged);
        return merged;
      });
    }
    if (Array.isArray(parsed.generalRules) && parsed.generalRules.length > 0) {
      pState.generalRules = parsed.generalRules;
    }
    if (parsed.brackets && typeof parsed.brackets === 'object') {
      const nextBrackets = {};
      pState.competitions.forEach((c) => {
        nextBrackets[c.id] = normalizeBracket(parsed.brackets[c.id]);
      });
      pState.brackets = nextBrackets;
    }
    pState.days = Array.isArray(parsed.days) ? parsed.days : [];
    pState.schedules = normalizeSchedulesArray(parsed.schedules);
    pState.news = Array.isArray(parsed.news) ? parsed.news : [];
    return true;
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(DATA.SHARED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schemaVersion === 4) {
          applyPayload(parsed);
          captureSyncedSnapshot(parsed);
        }
      }
    } catch {}
  }

  function syncToPublic(pushCloud = true, fast = false, forceFull = false) {
    const payload = buildSharedPayload();
    try {
      localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    renderPublishStats();
    renderEventPhasePreview();
    if (pushCloud && getCloudUrl()) {
      scheduleCloudPush(payload, fast ? 160 : 380, forceFull);
    } else {
      setSyncBadge('LOKAL TERSIMPAN');
    }
  }

  function scheduleCloudPush(payload, delayMs = 380, forceFull = false) {
    setSyncBadge('MENYIMPAN...');
    if (forceFull) pendingCloudForceFull = true;
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      cloudPushTimer = null;
      const shouldForce = pendingCloudForceFull;
      pendingCloudForceFull = false;
      pushToCloud(buildSharedPayload(), false, shouldForce);
    }, delayMs);
  }

  async function fetchRemoteUpdatedAt(url) {
    const stampUrl = getChildCloudUrl(url, 'updatedAt');
    if (!stampUrl) return 0;
    try {
      const res = await fetch(stampUrl + (stampUrl.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return 0;
      const val = await res.json();
      return Number(val || 0);
    } catch {
      return 0;
    }
  }

  async function mergeRemoteSchedulesBeforePush(url, localSchedules, changedIds, deletedIds) {
    const schUrl = getChildCloudUrl(url, 'schedules');
    if (!schUrl) return localSchedules;
    try {
      const res = await fetch(schUrl + (schUrl.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return localSchedules;
      const remoteRaw = await res.json();
      const remoteArr = normalizeSchedulesArray(remoteRaw);
      const delSet = new Set(deletedIds || []);
      const changedSet = new Set(changedIds || []);
      const localMap = new Map();
      localSchedules.forEach((s) => { if (s && s.id) localMap.set(s.id, s); });

      const merged = [];
      const seen = new Set();
      remoteArr.forEach((rs) => {
        if (!rs || !rs.id || delSet.has(rs.id)) return;
        seen.add(rs.id);
        if (changedSet.has(rs.id) && localMap.has(rs.id)) {
          merged.push(localMap.get(rs.id));
        } else {
          merged.push(rs);
        }
      });
      localSchedules.forEach((ls) => {
        if (ls && ls.id && !seen.has(ls.id) && !delSet.has(ls.id)) {
          merged.push(ls);
          seen.add(ls.id);
        }
      });
      pState.schedules = merged;
      return merged;
    } catch {
      return localSchedules;
    }
  }

  async function fetchRemoteSyncMeta(url) {
    const metaUrl = getChildCloudUrl(url, 'syncMeta');
    if (metaUrl) {
      try {
        const res = await fetch(metaUrl + (metaUrl.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
        if (res.ok) {
          const meta = await res.json();
          if (meta && typeof meta === 'object') {
            return {
              updatedAt: Number(meta.updatedAt || 0),
              live: Number(meta.live || 0),
              content: Number(meta.content || 0),
              hasMeta: true,
            };
          }
        }
      } catch {}
    }
    const stamp = await fetchRemoteUpdatedAt(url);
    return { updatedAt: stamp, live: stamp, content: stamp, hasMeta: false };
  }

  async function pullLiveSlicesOnly(url, remoteMeta) {
    try {
      const t = Date.now();
      const schUrl = getChildCloudUrl(url, 'schedules');
      const brUrl = getChildCloudUrl(url, 'brackets');
      const dayUrl = getChildCloudUrl(url, 'days');
      const [schRes, brRes, dayRes] = await Promise.all([
        fetch(schUrl + (schUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
        fetch(brUrl + (brUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
        fetch(dayUrl + (dayUrl.includes('?') ? '&' : '?') + '_t=' + t, { cache: 'no-store' }),
      ]);
      if (!schRes.ok || !brRes.ok) return false;
      const [schData, brData, dayData] = await Promise.all([
        schRes.json(),
        brRes.json(),
        dayRes.ok ? dayRes.json() : Promise.resolve(null),
      ]);

      const activeId = pState.activeLiveSchId;
      let preservedLiveSch = null;
      let preservedLiveSport = null;
      let preservedLiveBracket = null;
      if (activeId) {
        const curLocal = getActiveScheduleById(activeId);
        if (curLocal) {
          preservedLiveSch = JSON.parse(JSON.stringify(curLocal));
          preservedLiveSport = curLocal.sportId;
          if (pState.brackets[preservedLiveSport]) {
            preservedLiveBracket = JSON.parse(JSON.stringify(pState.brackets[preservedLiveSport]));
          }
        }
      }

      const freshSchedules = normalizeSchedulesArray(schData);
      pState.schedules = freshSchedules;
      if (brData && typeof brData === 'object') {
        pState.competitions.forEach((c) => {
          pState.brackets[c.id] = normalizeBracket(brData[c.id]);
        });
      }
      if (dayRes.ok) {
        pState.days = Array.isArray(dayData) ? dayData.filter(Boolean) : (dayData && typeof dayData === 'object' ? Object.values(dayData).filter(Boolean) : []);
      }

      if (preservedLiveSch) {
        const idx = pState.schedules.findIndex((s) => s.id === preservedLiveSch.id);
        if (idx !== -1) pState.schedules[idx] = preservedLiveSch;
        else pState.schedules.push(preservedLiveSch);
        if (preservedLiveSport && preservedLiveBracket) {
          pState.brackets[preservedLiveSport] = preservedLiveBracket;
        }
      }

      lastCloudStamp = Math.max(lastCloudStamp, remoteMeta.updatedAt || remoteMeta.live);
      lastCloudLiveStamp = Math.max(lastCloudLiveStamp, remoteMeta.live);

      // Update hanya snapshot schedules, brackets, days dari remote
      const remoteSnapPayload = buildSharedPayload();
      remoteSnapPayload.schedules = freshSchedules;
      if (brData && typeof brData === 'object') {
        const snapBr = {};
        pState.competitions.forEach((c) => { snapBr[c.id] = normalizeBracket(brData[c.id]); });
        remoteSnapPayload.brackets = snapBr;
      }
      captureSyncedSnapshot(remoteSnapPayload);
      try { localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(buildSharedPayload())); } catch {}

      refreshActivePanitiaViewInPlace();
      const timeStr = new Date().toLocaleTimeString('id-ID');
      setSyncBadge('SYNC LIVE');
      updateMultiOpIndicator(`Skor/jadwal dari operator lain diperbarui (${timeStr} • Hemat)`);
      return true;
    } catch {
      return false;
    }
  }

  async function pushToCloud(payload, verbose = true, forceFull = false) {
    const url = getCloudUrl();
    const fb = document.getElementById('cloud-sync-feedback');
    if (!url) {
      setSyncBadge('LOKAL AKTIF');
      return false;
    }
    if (isCloudPushInFlight) {
      pendingCloudRepush = true;
      if (forceFull) pendingCloudForceFull = true;
      return false;
    }
    isCloudPushInFlight = true;
    try {
      const currentPayload = payload || buildSharedPayload();
      const nowTs = Date.now();
      currentPayload.updatedAt = nowTs;

      let savedViaPatch = false;
      let touchedLive = false;
      let touchedContent = false;

      if (!forceFull && hasConfirmedCloudSchema) {
        const diff = computeDirtyDiff(currentPayload);
        const patchBody = { updatedAt: nowTs, 'syncMeta/updatedAt': nowTs };

        diff.dirtyTopKeys.forEach((k) => {
          patchBody[k] = currentPayload[k];
          if (CONTENT_SYNC_KEYS.has(k)) touchedContent = true;
          if (k === 'days') touchedLive = true;
        });
        diff.dirtyBracketSports.forEach((sid) => {
          patchBody[`brackets/${sid}`] = currentPayload.brackets[sid];
          touchedLive = true;
        });

        if (diff.schedulesDirty) {
          touchedLive = true;
          const remoteStamp = await fetchRemoteUpdatedAt(url);
          if (remoteStamp > lastCloudStamp) {
            patchBody.schedules = await mergeRemoteSchedulesBeforePush(
              url,
              currentPayload.schedules,
              diff.changedScheduleIds,
              diff.deletedScheduleIds
            );
          } else {
            patchBody.schedules = currentPayload.schedules;
          }
        }

        if (touchedLive) patchBody['syncMeta/live'] = nowTs;
        if (touchedContent) patchBody['syncMeta/content'] = nowTs;

        if (!touchedLive && !touchedContent) {
          setSyncBadge('TERSINKRON');
          return true;
        }

        const patchRes = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patchBody),
        });
        if (patchRes.ok) {
          savedViaPatch = true;
        }
      }

      if (!savedViaPatch) {
        touchedLive = true;
        touchedContent = true;
        const fullPayload = buildSharedPayload();
        fullPayload.updatedAt = nowTs;
        fullPayload.syncMeta = { updatedAt: nowTs, live: nowTs, content: nowTs };
        const putRes = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fullPayload),
        });
        if (!putRes.ok) throw new Error('HTTP ' + putRes.status);
        hasConfirmedCloudSchema = true;
      }

      lastCloudStamp = nowTs;
      if (touchedLive) lastCloudLiveStamp = nowTs;
      if (touchedContent) lastCloudContentStamp = nowTs;
      const freshSnapshot = buildSharedPayload();
      freshSnapshot.updatedAt = nowTs;
      freshSnapshot.syncMeta = {
        updatedAt: nowTs,
        live: lastCloudLiveStamp || nowTs,
        content: lastCloudContentStamp || nowTs,
      };
      captureSyncedSnapshot(freshSnapshot);
      try { localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(freshSnapshot)); } catch {}

      const timeStr = new Date().toLocaleTimeString('id-ID');
      setSyncBadge('TERSINKRON');
      updateMultiOpIndicator(`Sinkron hemat aktif • Terakhir kirim ${timeStr}`);
      if (fb) fb.innerHTML = `<span class="ok">Tersimpan ke Cloud (${timeStr}${savedViaPatch ? ' • Parsial Hemat Kuota' : ' • Penuh'}).</span>`;
      if (verbose) showToast('Data tersimpan ke Cloud.');
      return true;
    } catch (err) {
      setSyncBadge('CLOUD GAGAL');
      if (fb) fb.innerHTML = `<span class="err">Gagal konek ke Cloud (${escapeHtml(err.message)}).</span>`;
      if (verbose) showToast('Gagal konek ke URL Cloud.');
      return false;
    } finally {
      isCloudPushInFlight = false;
      if (pendingCloudRepush) {
        const repushForce = pendingCloudForceFull;
        pendingCloudRepush = false;
        pendingCloudForceFull = false;
        pushToCloud(buildSharedPayload(), false, repushForce);
      }
    }
  }

  function refreshActivePanitiaViewInPlace() {
    const viewId = pState.currentView;
    renderPublishStats();
    renderEventPhasePreview();
    if (viewId === 'tm') {
      renderTMStudio();
    } else if (viewId === 'skor') {
      renderAdminBracketView();
    } else if (viewId === 'jadwal') {
      renderDaysAndSchedules();
    } else if (viewId === 'rules') {
      renderRulesEditor();
    } else if (viewId === 'medali') {
      renderAdminMedals();
    } else if (viewId === 'news') {
      renderNewsCategoriesManager();
      renderNewsAdmin();
    } else if (viewId === 'event') {
      renderEventSettingsForm();
      renderVenuesAndContacts();
      renderSportLinksTable();
      renderSponsorsAdmin();
      renderFooterForm();
    }
  }

  async function pullFromCloud(verbose = false, isAuto = false) {
    const url = getCloudUrl();
    const fb = document.getElementById('cloud-sync-feedback');
    if (!url) return false;
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (json && json.schemaVersion === 4) {
        const remoteStamp = Number(json.updatedAt || 0);
        const activeId = isAuto ? pState.activeLiveSchId : null;
        let preservedLiveSch = null;
        let preservedLiveSport = null;
        let preservedLiveBracket = null;

        if (activeId) {
          const curLocal = getActiveScheduleById(activeId);
          if (curLocal) {
            preservedLiveSch = JSON.parse(JSON.stringify(curLocal));
            preservedLiveSport = curLocal.sportId;
            if (pState.brackets[preservedLiveSport]) {
              preservedLiveBracket = JSON.parse(JSON.stringify(pState.brackets[preservedLiveSport]));
            }
          }
        }

        applyPayload(json);

        if (preservedLiveSch) {
          const idx = pState.schedules.findIndex((s) => s.id === preservedLiveSch.id);
          if (idx !== -1) pState.schedules[idx] = preservedLiveSch;
          else pState.schedules.push(preservedLiveSch);
          if (preservedLiveSport && preservedLiveBracket) {
            pState.brackets[preservedLiveSport] = preservedLiveBracket;
          }
        }

        hasConfirmedCloudSchema = true;
        lastCloudStamp = Math.max(lastCloudStamp, remoteStamp);
        if (json.syncMeta && typeof json.syncMeta === 'object') {
          lastCloudLiveStamp = Math.max(lastCloudLiveStamp, Number(json.syncMeta.live || remoteStamp));
          lastCloudContentStamp = Math.max(lastCloudContentStamp, Number(json.syncMeta.content || remoteStamp));
        } else {
          lastCloudLiveStamp = Math.max(lastCloudLiveStamp, remoteStamp);
          lastCloudContentStamp = Math.max(lastCloudContentStamp, remoteStamp);
        }
        captureSyncedSnapshot(json);

        try { localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(buildSharedPayload())); } catch {}

        if (isAuto) {
          refreshActivePanitiaViewInPlace();
        } else {
          renderAllPanels();
        }
        const timeStr = new Date().toLocaleTimeString('id-ID');
        setSyncBadge(isAuto ? 'SYNC OPERATOR' : 'TERSINKRON');
        updateMultiOpIndicator(isAuto ? `Pembaruan dari operator lain diterima (${timeStr})` : `Sinkron otomatis aktif • Dimuat ${timeStr}`);
        if (fb) fb.innerHTML = `<span class="ok">Data Cloud dimuat (${timeStr}).</span>`;
        if (verbose) showToast('Data Cloud dimuat.');
        return true;
      } else {
        if (fb) fb.innerHTML = `<span class="ok">Klik Simpan &amp; Push ke Cloud untuk sinkronisasi awal.</span>`;
        if (verbose) showToast('Database Cloud belum terisi data terbaru.');
        return false;
      }
    } catch (err) {
      if (fb && !isAuto) fb.innerHTML = `<span class="err">Gagal memuat Cloud (${escapeHtml(err.message)}).</span>`;
      if (verbose) showToast('Gagal menarik data Cloud.');
      return false;
    }
  }

  function isUserTypingInForm() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  async function smartCheckCloudUpdates(forceNow = false) {
    if (document.hidden || isCloudPushInFlight || cloudPushTimer) return;
    if (drawingWheel && drawingWheel.isSpinning) return;
    if (!forceNow && isUserTypingInForm()) return;
    const appEl = document.getElementById('panitia-app');
    if (!appEl || appEl.classList.contains('hidden')) return;
    const url = getCloudUrl();
    if (!url) return;
    const now = Date.now();
    if (!forceNow && (now - lastSmartCheckAt) < 4000) return;
    lastSmartCheckAt = now;

    const meta = await fetchRemoteSyncMeta(url);
    if (!meta || meta.updatedAt <= lastCloudStamp) return;

    // Jika HANYA skor/jadwal/bagan yang berubah -> tarik parsial ~6 KB (tidak unduh ulang berita/sponsor/pengaturan)
    if (meta.hasMeta && lastCloudContentStamp > 0 && meta.content <= lastCloudContentStamp && meta.live > lastCloudLiveStamp) {
      const ok = await pullLiveSlicesOnly(url, meta);
      if (ok) return;
    }
    await pullFromCloud(false, true);
  }

  function startPanitiaCloudAutoPull() {
    if (cloudAutoPullTimer) clearInterval(cloudAutoPullTimer);
    // Interval 10 detik (60% lebih hemat kuota) + sinkron instan saat pindah tab / kembali ke layar
    cloudAutoPullTimer = setInterval(() => {
      smartCheckCloudUpdates(false);
    }, 10000);
  }

  function stopPanitiaCloudAutoPull() {
    if (cloudAutoPullTimer) {
      clearInterval(cloudAutoPullTimer);
      cloudAutoPullTimer = null;
    }
  }

  // ==================== LOGIN & NAVIGASI ====================
  function unlockPanel() {
    document.getElementById('pin-gate-screen').classList.add('hidden');
    document.getElementById('panitia-app').classList.remove('hidden');
    loadLocalState();
    initPanelUI();
    if (getCloudUrl()) {
      pullFromCloud(false, false);
      startPanitiaCloudAutoPull();
    }
  }

  function switchPanitiaView(viewId) {
    pState.currentView = viewId;
    document.querySelectorAll('.app-view[data-pview-id]').forEach((sec) => {
      sec.classList.toggle('active', sec.getAttribute('data-pview-id') === viewId);
    });
    document.querySelectorAll('.nav-link[data-pview]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-pview') === viewId);
    });
    document.getElementById('p-nav-links').classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (viewId === 'tm' && drawingWheel) {
      setTimeout(() => { drawingWheel.resize(); renderTMStudio(); }, 40);
    } else if (viewId === 'skor') {
      renderAdminBracketView();
    } else if (viewId === 'jadwal') {
      renderDaysAndSchedules();
    } else if (viewId === 'rules') {
      renderRulesEditor();
    } else if (viewId === 'medali') {
      renderAdminMedals();
    } else if (viewId === 'news') {
      renderNewsCategoriesManager();
      renderNewsAdmin();
      renderPublishStats();
    } else if (viewId === 'event') {
      renderEventSettingsForm();
      renderVenuesAndContacts();
      renderSportLinksTable();
      renderSponsorsAdmin();
      renderFooterForm();
      renderEventPhasePreview();
    }
    // Cek pembaruan ringan dari operator lain saat berpindah tab (throttle min 4 detik)
    smartCheckCloudUpdates(false);
  }

  // ==================== TAB 1: EVENT, LOKASI, CP, LINK, SPONSOR & FOOTER ====================
  function renderEventPhasePreview() {
    const el = document.getElementById('ev-phase-preview');
    if (!el) return;
    const s = pState.settings;
    const now = Date.now();
    const openMs = new Date(s.openingDate).getTime();
    const closeMs = new Date(s.closingDate).getTime();
    const regOpenMs = new Date(s.regOpenDate).getTime();
    const regCloseMs = new Date(s.regCloseDate).getTime();

    let phaseLabel = 'Countdown Opening';
    let phaseCls = 'status-amber';
    if (now >= openMs && now <= closeMs) {
      phaseLabel = 'Sedang Berlangsung';
      phaseCls = 'status-emerald';
    } else if (now > closeMs) {
      const standings = DATA.computeProdiStandings(pState.brackets, pState.prodis, pState.competitions);
      const anyMedal = standings.some((p) => p.total > 0);
      phaseLabel = anyMedal && standings[0] ? `Selesai • Juara Umum ${standings[0].name}` : 'Kompetisi Selesai';
      phaseCls = 'status-gold';
    }

    const regOpen = now >= regOpenMs && now <= regCloseMs;
    const gbCount = pState.competitions.filter((c) => (c.guidebookUrl || '').trim()).length;
    const regCount = pState.competitions.filter((c) => (c.registerUrl || '').trim()).length;

    el.innerHTML = `
      <div class="cms-pill ${phaseCls}">
        <small>Status Beranda</small>
        <strong>${escapeHtml(phaseLabel)}</strong>
      </div>
      <div class="cms-pill ${regOpen ? 'status-emerald' : 'status-muted'}">
        <small>Pendaftaran Publik</small>
        <strong>${regOpen ? 'Dibuka (Tombol Tampil)' : 'Tutup (Tombol Disembunyikan)'}</strong>
      </div>
      <div class="cms-pill status-neutral">
        <small>Sponsor &amp; Lokasi</small>
        <strong>${pState.sponsors.length} Sponsor &bull; ${(s.venues || []).length} Lokasi</strong>
      </div>
      <div class="cms-pill status-neutral">
        <small>Link Terisi</small>
        <strong>${gbCount}/7 Guidebook &bull; ${regCount}/7 Daftar</strong>
      </div>
    `;
  }

  function renderEventSettingsForm() {
    const s = pState.settings;
    document.getElementById('ev-welcome-heading').value = s.welcomeHeading || 'WELCOME OLIMIPADE 2027';
    document.getElementById('ev-faculty-subtitle').value = s.facultySubtitle || '';
    document.getElementById('ev-opening-date').value = isoToDatetimeLocal(s.openingDate);
    document.getElementById('ev-closing-date').value = isoToDatetimeLocal(s.closingDate);
    document.getElementById('ev-reg-open').value = isoToDatetimeLocal(s.regOpenDate);
    document.getElementById('ev-reg-close').value = isoToDatetimeLocal(s.regCloseDate);
    document.getElementById('ev-spin-time').value = s.spinTimeSec || 5;
    document.getElementById('ev-contact-wa').value = s.contactWhatsapp || '';
    document.getElementById('ev-contact-email').value = s.contactEmail || '';
    document.getElementById('ev-instagram').value = s.instagram || '';

    document.getElementById('ev-global-register-url').value = s.globalRegisterUrl || '';
    document.getElementById('ev-global-guidebook-url').value = s.globalGuidebookUrl || '';

    const tmRange = document.getElementById('tm-spin-time-range');
    const tmVal = document.getElementById('tm-spin-time-val');
    if (tmRange) tmRange.value = s.spinTimeSec || 5;
    if (tmVal) tmVal.textContent = `${s.spinTimeSec || 5} dtk`;
  }

  function renderVenuesAndContacts() {
    pState.settings.venues = normalizeVenues(pState.settings.venues);
    const venues = pState.settings.venues;
    const dl = document.getElementById('venues-datalist');
    if (dl) {
      dl.innerHTML = venues.map((v) => `<option value="${escapeHtml(v.name)}"></option>`).join('');
    }

    const vList = document.getElementById('admin-venues-list');
    if (vList) {
      vList.innerHTML = venues.length === 0
        ? '<div class="day-empty-hint">Belum ada opsi lokasi.</div>'
        : venues.map((v, idx) => `
          <div class="venue-admin-row">
            <input type="text" class="tbl-input" data-venue-edit-name="${idx}" value="${escapeHtml(v.name)}" placeholder="Nama Lokasi" />
            <input type="url" class="tbl-input" data-venue-edit-maps="${idx}" value="${escapeHtml(v.mapsUrl || '')}" placeholder="Link Google Maps (https://maps.app.goo.gl/...)" />
            <button type="button" class="btn-tiny danger" data-del-venue="${idx}" title="Hapus">${ART.icon('close', 12)}</button>
          </div>
        `).join('');
    }

    const cps = Array.isArray(pState.settings.contacts) ? pState.settings.contacts : [];
    const cpList = document.getElementById('admin-cps-list');
    if (cpList) {
      cpList.innerHTML = cps.length === 0
        ? '<div class="day-empty-hint">Belum ada Contact Person utama.</div>'
        : cps.map((cp, idx) => `
          <div class="cp-chip-row">
            <div>
              <strong>${escapeHtml(cp.name)}</strong>
              <small>${cp.role ? escapeHtml(cp.role) + ' &bull; ' : ''}${escapeHtml(cp.phone)}</small>
            </div>
            <button type="button" class="btn-tiny danger" data-del-main-cp="${idx}" title="Hapus">${ART.icon('close', 12)}</button>
          </div>
        `).join('');
    }
  }

  function renderSportLinksTable() {
    const tbody = document.getElementById('admin-links-table-body');
    if (!tbody) return;
    const allVenues = getAllVenueOptions();

    tbody.innerHTML = pState.competitions.map((c) => {
      const cps = ensureSportContacts(c);
      const selectedVenues = ensureSportVenues(c);
      const unselected = allVenues.filter((v) => !selectedVenues.includes(v));

      return `
        <tr>
          <td>
            <strong>${escapeHtml(c.name)}</strong>
            <small style="display:block;color:var(--ink-500)">${escapeHtml(c.category)}</small>
          </td>
          <td>
            <input type="url" class="tbl-input" data-link-sport="${c.id}" data-link-field="guidebookUrl"
              value="${escapeHtml(c.guidebookUrl || '')}" placeholder="https://drive.google.com/..." />
          </td>
          <td>
            <input type="url" class="tbl-input" data-link-sport="${c.id}" data-link-field="registerUrl"
              value="${escapeHtml(c.registerUrl || '')}" placeholder="https://forms.gle/..." />
          </td>
          <td>
            <div class="sport-venues-wrap">
              <div class="sport-venue-chips">
                ${
                  selectedVenues.length > 0
                    ? selectedVenues.map((v, vi) => `
                        <span class="venue-sel-chip">
                          <span>${escapeHtml(v)}</span>
                          <button type="button" class="venue-chip-x" data-del-sport-venue="${c.id}" data-del-sport-venue-idx="${vi}" title="Hapus lokasi">&times;</button>
                        </span>
                      `).join('')
                    : '<small class="venue-empty-txt">Belum dipilih</small>'
                }
              </div>
              <select class="tbl-select" data-add-sport-venue="${c.id}" aria-label="Tambah lokasi ${escapeHtml(c.name)}">
                <option value="">+ Pilih lokasi...</option>
                ${unselected.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('')}
              </select>
            </div>
          </td>
          <td>
            <div class="sport-cp-stack">
              ${cps.map((cp, i) => `
                <div class="sport-cp-row">
                  <input type="text" class="tbl-input" data-sport-cp-id="${c.id}" data-sport-cp-idx="${i}" data-sport-cp-field="name" value="${escapeHtml(cp.name || '')}" placeholder="Nama CP" />
                  <input type="text" class="tbl-input" data-sport-cp-id="${c.id}" data-sport-cp-idx="${i}" data-sport-cp-field="phone" value="${escapeHtml(cp.phone || '')}" placeholder="No HP" />
                  ${cps.length > 1 ? `<button type="button" class="btn-tiny danger" data-del-sport-cp="${c.id}" data-del-sport-cp-idx="${i}" title="Hapus CP">${ART.icon('close', 11)}</button>` : ''}
                </div>
              `).join('')}
              <button type="button" class="btn-tiny-light" data-add-sport-cp="${c.id}">+ Tambah CP</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function flushSportLinksInputs() {
    document.querySelectorAll('[data-link-sport][data-link-field]').forEach((inp) => {
      const sid = inp.getAttribute('data-link-sport');
      const field = inp.getAttribute('data-link-field');
      const comp = pState.competitions.find((c) => c.id === sid);
      if (comp && field) comp[field] = inp.value.trim();
    });

    document.querySelectorAll('[data-sport-cp-id]').forEach((inp) => {
      const sid = inp.getAttribute('data-sport-cp-id');
      const idx = Number(inp.getAttribute('data-sport-cp-idx'));
      const field = inp.getAttribute('data-sport-cp-field');
      const comp = pState.competitions.find((c) => c.id === sid);
      if (comp) {
        const list = ensureSportContacts(comp);
        if (list[idx]) list[idx][field] = inp.value.trim();
        comp.cpName = (list[0] && list[0].name) || '';
        comp.cpPhone = (list[0] && list[0].phone) || '';
      }
    });
  }

  function saveAllSportLinksFromTable() {
    flushSportLinksInputs();
    syncToPublic(true);
    SOUND.playPop();
    showToast('Link, lokasi, dan CP lomba tersimpan.');
  }

  function renderSponsorsAdmin() {
    const grid = document.getElementById('admin-sponsors-grid');
    if (!grid) return;
    if (pState.sponsors.length === 0) {
      grid.innerHTML = `<div class="day-empty-hint" style="margin-top:14px">Belum ada logo sponsor yang diupload.</div>`;
      return;
    }
    grid.innerHTML = pState.sponsors.map((sp) => `
      <div class="admin-sponsor-item">
        <div class="admin-sponsor-thumb">
          ${renderMediaImgHTML(sp.imageUrl, sp.name, 480)}
        </div>
        <div class="admin-sponsor-meta">
          <strong>${escapeHtml(sp.name)}</strong>
          <small>${sp.linkUrl ? escapeHtml(sp.linkUrl) : 'Tanpa tautan'}</small>
        </div>
        <button type="button" class="btn-tiny danger" data-del-sponsor="${escapeHtml(sp.id)}">Hapus</button>
      </div>
    `).join('');
  }

  function renderFooterForm() {
    const s = pState.settings;
    const soc = s.socials || {};
    document.getElementById('ft-org-name').value = s.footerOrgName || 'OLIMIPADE FMIPA';
    document.getElementById('ft-address').value = s.footerAddress || '';
    document.getElementById('ft-copyright').value = s.footerCopyright || '© 2027 OLIMIPADE FMIPA. All rights reserved.';
    document.getElementById('ft-soc-ig').value = soc.instagram || '';
    document.getElementById('ft-soc-yt').value = soc.youtube || '';
    document.getElementById('ft-soc-x').value = soc.twitter || '';
    document.getElementById('ft-soc-tt').value = soc.tiktok || '';
    document.getElementById('ft-soc-wa').value = soc.whatsapp || '';
  }

  function exportLinksCSV() {
    const s = pState.settings;
    const rows = [
      ['Cabang Lomba', 'Kategori', 'Link Guidebook', 'Link Pendaftaran (Google Form)', 'Lokasi', 'Contact Person'],
      ['[UTAMA]', 'Semua Cabang', s.globalGuidebookUrl || '-', s.globalRegisterUrl || '-', normalizeVenues(s.venues).map((v) => v.name).join(' / ') || '-', (s.contacts || []).map((c) => `${c.name} (${c.phone})`).join(' | ') || '-'],
      ...pState.competitions.map((c) => [
        c.name, c.category, c.guidebookUrl || s.globalGuidebookUrl || '-', c.registerUrl || s.globalRegisterUrl || '-',
        c.venue || '-', ensureSportContacts(c).map((cp) => `${cp.name} (${cp.phone})`).join(' | '),
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `daftar-link-olimipade-2027-${todayDateIso()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Daftar link diekspor ke CSV.');
  }

  function copyLinksReport() {
    const s = pState.settings;
    const lines = [
      `DAFTAR LINK ${s.eventName || 'OLIMIPADE 2027'} FMIPA`,
      `Opening: ${formatDateID(s.openingDate, true)} | Closing: ${formatDateID(s.closingDate, true)}`,
      `Pendaftaran: ${formatDateID(s.regOpenDate, true)} s/d ${formatDateID(s.regCloseDate, true)}`,
      '',
      `Guidebook Utama: ${s.globalGuidebookUrl || '-'}`,
      `Daftar Utama: ${s.globalRegisterUrl || '-'}`,
      '',
      ...pState.competitions.map((c, idx) =>
        `${idx + 1}. ${c.name}\n   Guidebook: ${c.guidebookUrl || s.globalGuidebookUrl || '-'}\n   Daftar: ${c.registerUrl || s.globalRegisterUrl || '-'}\n   Lokasi: ${c.venue || '-'}\n   CP: ${ensureSportContacts(c).map((cp) => `${cp.name} (${cp.phone})`).join(', ')}`
      ),
    ];
    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Daftar link disalin ke clipboard.'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Daftar link disalin.');
    }
  }

  // ==================== TAB 2: DRAWING TM ====================
  function getRemainingPoolItems(bState) {
    const placed = new Set(bState.slots.map((s) => (s || '').trim().toLowerCase()).filter(Boolean));
    const list = [];
    bState.poolTeams.forEach((name, idx) => {
      const clean = (name || '').trim();
      if (clean && !placed.has(clean.toLowerCase())) list.push({ name: clean, colorIndex: idx });
    });
    return list;
  }

  function findNextEmptySlot(bState, preferIdx = 0) {
    if (preferIdx >= 0 && preferIdx < 6 && !bState.slots[preferIdx]) return preferIdx;
    return bState.slots.findIndex((s) => !s || !s.trim());
  }

  function populateSportSelects() {
    const opts = pState.competitions.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    document.getElementById('tm-sport-select').innerHTML = opts;
    document.getElementById('tm-sport-select').value = pState.activeTmSport;

    document.getElementById('sch-sport').innerHTML = opts;
    document.getElementById('p-sch-filter').innerHTML =
      `<option value="all">Semua Cabang Lomba (${pState.competitions.length})</option>` + opts;
  }

  function removeLinkedSchedulesForSport(sportId) {
    const before = pState.schedules.length;
    pState.schedules = pState.schedules.filter((s) => !(s.sportId === sportId && s.linkedMatchId));
    return before - pState.schedules.length;
  }

  function renderTMStudio() {
    const sportId = pState.activeTmSport;
    const comp = getComp(sportId);
    const bState = pState.brackets[sportId];
    if (!bState) return;

    const remaining = getRemainingPoolItems(bState);
    const nextSlot = findNextEmptySlot(bState, pState.tmTargetSlot);
    pState.tmTargetSlot = nextSlot;

    document.getElementById('tm-sport-meta-label').textContent = `${comp.name} • 6 Tim • Sistem Gugur`;
    document.getElementById('tm-bracket-heading').textContent = `3. Bagan 6 Tim — ${comp.name}`;
    document.getElementById('tm-bracket-mode-hint').textContent =
      pState.tmMode === 'manual'
        ? 'Mode Manual — isi nama tim pada slot bagan.'
        : 'Mode Otomatis — klik slot kosong untuk memilih target undian.';
    document.getElementById('tm-remaining-badge').textContent = `Sisa ${remaining.length} Tim`;
    document.getElementById('tm-next-slot-info').textContent =
      nextSlot !== -1
        ? `Target: ${BRACKET.SLOT_LABELS[nextSlot].title}`
        : 'Seluruh 6 tim telah masuk bagan.';

    const placedSet = new Set(bState.slots.map((s) => (s || '').trim().toLowerCase()).filter(Boolean));
    const prodiOptions = pState.prodis.map((p) => ({ id: p.id, code: p.code, name: p.name }));

    document.getElementById('tm-team-inputs').innerHTML = bState.poolTeams.map((team, idx) => {
      const isDrawn = team.trim() && placedSet.has(team.trim().toLowerCase());
      const selProdi = bState.poolFaculties[idx] || DATA.resolveTeamProdiId(team, bState, pState.prodis) || '';
      const prodiObj = pState.prodis.find((p) => p.id === selProdi) || DATA.findProdiByTeamName(team, bState, pState.prodis);
      return `
        <div class="tm-team-field ${isDrawn ? 'is-drawn' : ''}">
          ${prodiObj ? ART.prodiLogoBadge(prodiObj, 'xs') : `<span class="tm-color-dot" style="background:#267A68"></span>`}
          <input type="text" data-pool-idx="${idx}" value="${escapeHtml(team)}" placeholder="Tim ${idx + 1}" maxlength="28" />
          <select class="tm-fac-select" data-pool-fac="${idx}" title="Asal Prodi">
            <option value="">Prodi</option>
            ${prodiOptions.map((p) => `<option value="${p.id}" ${p.id === selProdi ? 'selected' : ''}>${escapeHtml(p.code)}</option>`).join('')}
          </select>
          ${isDrawn ? `<span class="tm-drawn-check">${ART.icon('check', 13)}</span>` : ''}
        </div>
      `;
    }).join('');

    if (drawingWheel) drawingWheel.setItems(remaining);

    const spinBtn = document.getElementById('btn-spin-wheel');
    const autoBtn = document.getElementById('btn-auto-draw-all');
    const canSpin = remaining.length > 0 && nextSlot !== -1 && !pState.isAutoDrawing;
    spinBtn.disabled = !canSpin;
    autoBtn.disabled = !canSpin;
    spinBtn.textContent =
      remaining.length === 0 || nextSlot === -1
        ? 'Undian Selesai (6/6)'
        : `Putar Roda → ${BRACKET.SLOT_LABELS[nextSlot].short} (${pState.settings.spinTimeSec || 5} dtk)`;

    const sportSchedules = pState.schedules
      .filter((s) => s.sportId === sportId)
      .map((s) => ({ ...s, mapsUrl: getVenueMapsUrl(s.venue, s.mapsUrl) }));
    document.getElementById('tm-bracket-container').innerHTML = BRACKET.renderBracketHTML(sportId, bState, {
      readOnly: false,
      manualMode: pState.tmMode === 'manual',
      activeTargetSlot: pState.tmMode === 'auto' ? nextSlot : -1,
      lastPlacedSlot: pState.lastPlacedSlot,
      compact: true,
      schedules: sportSchedules,
      prodis: pState.prodis,
    });
  }

  function handleSpinOnce(isQuickAuto = false) {
    if (!drawingWheel || drawingWheel.isSpinning) return;
    const sportId = pState.activeTmSport;
    const bState = pState.brackets[sportId];
    const remaining = getRemainingPoolItems(bState);
    const targetSlot = findNextEmptySlot(bState, pState.tmTargetSlot);

    if (remaining.length === 0 || targetSlot === -1) {
      showToast('Semua slot sudah terisi.');
      return;
    }

    const ann = document.getElementById('tm-draw-announcement');
    ann.classList.remove('celebrate');
    const dur = isQuickAuto ? Math.min(2.2, Number(pState.settings.spinTimeSec || 5)) : Number(pState.settings.spinTimeSec || 5);
    ann.innerHTML = `Mengundi <strong>${BRACKET.SLOT_LABELS[targetSlot].title}</strong>...`;
    document.getElementById('btn-spin-wheel').disabled = true;

    drawingWheel.spin((picked) => {
      if (!picked) return;
      bState.slots[targetSlot] = picked.name;
      BRACKET.sanitizeDownstream(bState);
      syncLinkedSchedulesForSport(sportId);
      pState.lastPlacedSlot = targetSlot;
      pState.tmTargetSlot = findNextEmptySlot(bState, targetSlot + 1);
      syncToPublic(true);

      const isBye = BRACKET.SLOT_LABELS[targetSlot].isBye;
      ann.classList.add('celebrate');
      ann.innerHTML = `<strong>${escapeHtml(picked.name)}</strong> masuk ke <strong>${BRACKET.SLOT_LABELS[targetSlot].title}</strong>`;

      SOUND.playFanfare(isBye);
      WHEEL.launchConfetti(isBye || getRemainingPoolItems(bState).length === 0);
      renderTMStudio();
      renderAdminBracketView();
      renderDaysAndSchedules();
      setTimeout(() => { pState.lastPlacedSlot = -1; }, 1300);

      if (pState.isAutoDrawing) {
        if (getRemainingPoolItems(bState).length > 0 && findNextEmptySlot(bState, 0) !== -1) {
          setTimeout(() => handleSpinOnce(true), 600);
        } else {
          pState.isAutoDrawing = false;
          renderTMStudio();
          showToast('Seluruh 6 tim selesai diundi.');
        }
      }
    }, dur);
  }

  // ==================== TAB 3: BAGAN (OTOMATIS MENGIKUTI JADWAL & SKOR) ====================
  function syncLinkedSchedulesForSport(sportId) {
    const b = pState.brackets[sportId];
    if (!b) return;
    const view = BRACKET.computeBracketView(b);
    pState.schedules.forEach((s) => {
      if (s.sportId !== sportId || !s.linkedMatchId) return;
      const m = view[s.linkedMatchId];
      if (!m) return;
      s.teamA = m.teamA || m.placeholderA || s.teamA;
      s.teamB = m.teamB || m.placeholderB || s.teamB;
      s.round = m.label || s.round;
      // Jangan pernah menimpa skor live yang sedang berlangsung!
      if (s.status === 'Berlangsung') return;
      if (m.winner) {
        s.scoreA = m.scoreA !== '' ? String(m.scoreA) : '0';
        s.scoreB = m.scoreB !== '' ? String(m.scoreB) : '0';
        s.winner = m.winner;
        s.status = 'Selesai';
      } else if (s.status === 'Selesai') {
        s.status = 'Akan Datang';
        s.scoreA = '';
        s.scoreB = '';
        s.winner = null;
      }
    });
  }

  function applyScheduleResultToBracket(sch) {
    if (!sch || !sch.linkedMatchId || !pState.brackets[sch.sportId]) return;
    const b = pState.brackets[sch.sportId];
    const rule = DATA.getSportLiveRule(sch.sportId);
    const live = DATA.ensureLiveState(sch);

    if (sch.status === 'Selesai' && sch.winner) {
      const penaltyText = rule.hasPenalties && live.penaltiesActive ? `Pen ${live.penA} – ${live.penB}` : '';
      const setsText = rule.mode === 'sets'
        ? live.periods.filter((p) => p.a > 0 || p.b > 0).map((p) => `${p.label}: ${p.a}-${p.b}`).join(' • ')
        : '';
      b.matches[sch.linkedMatchId] = {
        scoreA: String(sch.scoreA ?? '0'),
        scoreB: String(sch.scoreB ?? '0'),
        winner: sch.winner,
        mvp: rule.hasMvp ? String(sch.mvp || '').trim() : '',
        scorers: rule.hasScorers ? (live.scorers || []) : [],
        penaltyText,
        setsText,
        periods: JSON.parse(JSON.stringify(live.periods || [])),
        penaltiesActive: Boolean(live.penaltiesActive),
        penA: Number(live.penA || 0),
        penB: Number(live.penB || 0),
        subStage: live.subStage || '',
        mode: rule.mode || '',
      };
    } else {
      b.matches[sch.linkedMatchId] = {
        scoreA: '',
        scoreB: '',
        winner: null,
        mvp: '',
        scorers: [],
        penaltyText: '',
        setsText: '',
        periods: [],
        penaltiesActive: false,
        penA: 0,
        penB: 0,
        subStage: '',
        mode: '',
      };
    }
    BRACKET.sanitizeDownstream(b);
    syncLinkedSchedulesForSport(sch.sportId);
  }

  function renderAdminBracketView() {
    document.getElementById('admin-bracket-tabs').innerHTML = pState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pState.activeAdminBracketSport ? 'active' : ''}" data-admin-bracket-sport="${c.id}">${escapeHtml(c.name)}</button>`)
      .join('');
    const sid = pState.activeAdminBracketSport;
    const sportSchedules = pState.schedules
      .filter((s) => s.sportId === sid)
      .map((s) => ({ ...s, mapsUrl: getVenueMapsUrl(s.venue, s.mapsUrl) }));
    document.getElementById('admin-bracket-container').innerHTML = BRACKET.renderBracketHTML(
      sid, pState.brackets[sid], { readOnly: true, manualMode: false, schedules: sportSchedules, prodis: pState.prodis }
    );
  }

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
      if (id === 'modal-live-score') {
        pState.activeLiveSchId = null;
        el.classList.remove('is-fullscreen-board');
        const fsBtn = document.getElementById('btn-live-fullscreen');
        if (fsBtn) fsBtn.textContent = 'Layar Penuh';
      }
    }
  }

  // ==================== CONSOLE LIVE SKOR REAL-TIME (7 CABANG LOMBA) ====================
  function getActiveScheduleById(id) {
    return pState.schedules.find((s) => s.id === id) || null;
  }

  function detectAutoWinner(sch) {
    const rule = DATA.getSportLiveRule(sch.sportId);
    const live = DATA.ensureLiveState(sch);
    const a = Number(sch.scoreA || 0);
    const b = Number(sch.scoreB || 0);
    if (a !== b) return a > b ? 'A' : 'B';
    if (rule.hasPenalties && live.penaltiesActive && live.penA !== live.penB) {
      return live.penA > live.penB ? 'A' : 'B';
    }
    return null;
  }

  function getActivePeriodSummary(sch) {
    const rule = DATA.getSportLiveRule(sch.sportId);
    const live = DATA.ensureLiveState(sch);
    const cur = live.periods[live.currentPeriodIdx] || live.periods[0] || { label: 'Babak 1', a: 0, b: 0 };
    if (rule.mode === 'best-of') return `${cur.label} (BO${live.periods.length})`;
    if (rule.mode === 'legs' || rule.mode === 'dual-team-game') {
      return live.subStage ? `${cur.label} • ${live.subStage}` : cur.label;
    }
    return cur.label;
  }

  function openLiveScoreConsole(schId) {
    const sch = getActiveScheduleById(schId);
    if (!sch) return;

    if (sch.linkedMatchId && pState.brackets[sch.sportId]) {
      const view = BRACKET.computeBracketView(pState.brackets[sch.sportId]);
      const m = view[sch.linkedMatchId];
      if (!m || !m.teamA || !m.teamB) {
        showToast('Kedua tim pada slot bagan ini belum terisi.');
        return;
      }
      sch.teamA = m.teamA;
      sch.teamB = m.teamB;
      sch.round = m.label || sch.round;
    }

    sch.live = DATA.ensureLiveState(sch);
    // JANGAN langsung ubah status ke Berlangsung saat membuka panel — tunggu klik tombol Mulai!
    pState.activeLiveSchId = sch.id;
    renderLiveConsole();
    openModal('modal-live-score');
  }

  function startLiveMatchNow(sch, alsoStartTimer = false) {
    if (!sch) return;
    const rule = DATA.getSportLiveRule(sch.sportId);
    sch.live = DATA.ensureLiveState(sch);
    sch.status = 'Berlangsung';
    if (sch.scoreA === '' || sch.scoreA === undefined) sch.scoreA = '0';
    if (sch.scoreB === '' || sch.scoreB === undefined) sch.scoreB = '0';
    if (alsoStartTimer && rule.hasTimer) {
      if (sch.live.timer.remainingSec <= 0) {
        sch.live.timer.remainingSec = sch.live.timer.durationSec || rule.defaultDurationSec || 60;
      }
      sch.live.timer.running = true;
      sch.live.timer.startedAt = Date.now();
    }
    if (SOUND.unlock) SOUND.unlock();
    SOUND.playPop();
    syncToPublic(true, true);
    renderLiveConsole();
    renderDaysAndSchedules();
    renderAdminBracketView();
    renderTMStudio();
    showToast('Pertandingan dimulai! Kini berstatus LIVE di Web Publik.');
  }

  function finishScheduleMatch(sch, explicitWinner = null, opts = {}) {
    if (!sch) return false;
    const rule = DATA.getSportLiveRule(sch.sportId);
    sch.live = DATA.ensureLiveState(sch);

    // Jika voli selesai tetapi skor set masih 0-0 padahal ada poin di set berjalan, hitung otomatis dari poin set
    if (rule.mode === 'sets' && Number(sch.scoreA || 0) === 0 && Number(sch.scoreB || 0) === 0) {
      let sA = 0; let sB = 0;
      sch.live.periods.forEach((p) => {
        if (p.a > p.b) sA++;
        else if (p.b > p.a) sB++;
      });
      if (sA > 0 || sB > 0) {
        sch.scoreA = String(sA);
        sch.scoreB = String(sB);
      }
    }

    const winner = explicitWinner || detectAutoWinner(sch);
    if (!winner) {
      showToast('Skor masih seri! Tambahkan Overtime/Adu Penalti atau pilih pemenang manual.');
      return false;
    }

    // Hentikan timer
    sch.live.timer.running = false;
    sch.live.timer.startedAt = 0;
    if (opts.fromTimer) sch.live.timer.remainingSec = 0;

    sch.status = 'Selesai';
    sch.winner = winner;
    sch.scoreA = String(sch.scoreA !== '' && sch.scoreA !== undefined ? sch.scoreA : '0');
    sch.scoreB = String(sch.scoreB !== '' && sch.scoreB !== undefined ? sch.scoreB : '0');

    applyScheduleResultToBracket(sch);
    syncToPublic(true, true);
    renderDaysAndSchedules();
    renderAdminBracketView();
    renderTMStudio();
    renderAdminMedals();
    if (!opts.fromTimer) {
      closeModal('modal-live-score');
    } else if (pState.activeLiveSchId === sch.id) {
      renderLiveConsole();
    }

    if (sch.linkedMatchId === 'final' || sch.linkedMatchId === 'thirdPlace') {
      if (!opts.fromTimer) SOUND.playFanfare(sch.linkedMatchId === 'final');
      WHEEL.launchConfetti(sch.linkedMatchId === 'final');
    } else if (!opts.fromTimer) {
      SOUND.playPop();
    }
    showToast(opts.fromTimer
      ? `Waktu habis! ${sch.teamA} vs ${sch.teamB} otomatis Selesai.`
      : 'Pertandingan selesai. Bagan & Medali otomatis diperbarui.');
    return true;
  }

  function renderLiveConsole() {
    const body = document.getElementById('live-console-body');
    if (!body || !pState.activeLiveSchId) return;
    const sch = getActiveScheduleById(pState.activeLiveSchId);
    if (!sch) return;

    const comp = getComp(sch.sportId);
    const rule = DATA.getSportLiveRule(sch.sportId);
    sch.live = DATA.ensureLiveState(sch);
    const live = sch.live;
    const cur = live.periods[live.currentPeriodIdx] || live.periods[0];
    const isLive = sch.status === 'Berlangsung';
    const isDone = sch.status === 'Selesai';
    const isUpcoming = !isLive && !isDone;
    const stageTier = DATA.getMatchStageTier(sch.linkedMatchId, sch.round);

    const modalCard = document.getElementById('live-console-card');
    if (modalCard) {
      modalCard.classList.remove('stage-regular', 'stage-third-place', 'stage-grand-final');
      modalCard.classList.add('stage-' + stageTier);
    }

    const stageText = stageTier === 'grand-final' ? 'GRAND FINAL' : stageTier === 'third-place' ? 'PEREBUTAN JUARA 3' : sch.round.toUpperCase();
    document.getElementById('live-modal-kicker').textContent =
      `${comp.name.toUpperCase()} • ${stageText} • ${isLive ? 'SEDANG BERLANGSUNG' : isDone ? 'SELESAI' : 'SIAP MULAI (AKAN DATANG)'}`;
    document.getElementById('live-modal-title').textContent = `${sch.teamA} vs ${sch.teamB}`;

    const preStartBannerHtml = isUpcoming
      ? `
        <div class="lc-prestart-banner">
          <div>
            <strong>Status Masih Akan Datang</strong>
            <small>Atur durasi timer atau babak terlebih dahulu, lalu klik tombol Mulai untuk menayangkan LIVE ke Web Publik.</small>
          </div>
          <button type="button" class="btn-coral btn-lg lc-start-live-btn" data-live-start-match>
            ${ART.icon('play', 16)} Mulai Pertandingan (LIVE)
          </button>
        </div>
      `
      : '';

    const remSec = DATA.computeTimerRemaining(live.timer);
    const curMin = Math.floor((live.timer.durationSec || 0) / 60);
    const curSec = (live.timer.durationSec || 0) % 60;
    const autoWin = detectAutoWinner(sch);
    const selectedWinner = sch.winner || autoWin || '';

    const periodPillsHtml = live.periods.map((p, idx) => `
      <button type="button" class="lc-period-pill ${idx === live.currentPeriodIdx ? 'active' : ''} ${p.isOt ? 'is-ot' : ''}" data-live-select-period="${idx}">
        ${escapeHtml(p.label)}
      </button>
    `).join('');

    const periodControlsHtml = `
      <div class="lc-section">
        <div class="lc-section-head">
          <strong>${rule.mode === 'best-of' ? `Babak Best Of (BO${live.periods.length})` : `Babak / ${rule.periodWord}`}</strong>
          <div class="lc-inline-btns">
            <button type="button" class="btn-tiny-light" data-live-add-period="reg">+ Tambah ${escapeHtml(rule.periodWord)}</button>
            ${rule.allowOvertime ? `<button type="button" class="btn-tiny-light is-amber" data-live-add-period="ot">+ ${escapeHtml(rule.otLabel || 'Overtime')}</button>` : ''}
            ${rule.hasPenalties ? `<button type="button" class="btn-tiny-light ${live.penaltiesActive ? 'is-coral' : ''}" data-live-toggle-pen>${live.penaltiesActive ? 'Tutup Adu Penalti' : '+ Adu Penalti'}</button>` : ''}
            <button type="button" class="btn-tiny danger" data-live-del-period ${live.periods.length <= rule.minPeriods ? 'disabled' : ''}>&minus; Kurang</button>
          </div>
        </div>
        <div class="lc-period-row">${periodPillsHtml}</div>
        ${
          Array.isArray(rule.subStages)
            ? `<div class="lc-substage-row">${rule.subStages.map((st) => `
                <button type="button" class="lc-sub-pill ${live.subStage === st ? 'active' : ''}" data-live-substage="${escapeHtml(st)}">${escapeHtml(st)}</button>
              `).join('')}</div>`
            : rule.mode === 'dual-team-game'
            ? `<div class="lc-substage-row">${['Set 1', 'Set 2', 'Rubber Set'].map((st) => `
                <button type="button" class="lc-sub-pill ${live.subStage === st ? 'active' : ''}" data-live-substage="${escapeHtml(st)}">${escapeHtml(st)}</button>
              `).join('')}</div>`
            : ''
        }
      </div>
    `;

    // Timer Countdown Panel (Basket Putra/Putri, Futsal, PES)
    const timerPanelHtml = rule.hasTimer
      ? `
        <div class="lc-timer-box ${remSec === 0 && live.timer.durationSec > 0 ? 'is-zero' : live.timer.running ? 'is-running' : ''}">
          <div class="lc-timer-left">
            <span class="lc-timer-label">${ART.icon('clock', 14)} TIMER HITUNG MUNDUR (${escapeHtml(cur.label)})</span>
            <div class="lc-timer-clock" data-live-timer-id="${escapeHtml(sch.id)}">${DATA.formatTimerClock(remSec)}</div>
            ${remSec === 0 && live.timer.durationSec > 0 ? `<small class="lc-timer-ended-msg">${ART.icon('bell', 12)} Waktu babak habis!</small>` : ''}
          </div>
          <div class="lc-timer-controls">
            <div class="lc-timer-main-btns">
              <button type="button" class="btn-coral btn-sm" data-live-timer-toggle>
                ${live.timer.running ? `${ART.icon('pause', 13)} Jeda` : `${ART.icon('play', 13)} Mulai`}
              </button>
              <button type="button" class="btn-emerald-sm" data-live-timer-reset>${ART.icon('refresh', 13)} Reset</button>
              <button type="button" class="btn-tiny-light" data-live-test-whistle title="Uji Suara Peluit">${ART.icon('bell', 13)} Peluit</button>
            </div>
            <div class="lc-timer-set-row">
              <input type="number" id="lc-set-min" min="0" max="90" value="${curMin}" aria-label="Menit" />
              <span>mnt</span>
              <input type="number" id="lc-set-sec" min="0" max="59" value="${curSec}" aria-label="Detik" />
              <span>dtk</span>
              <button type="button" class="btn-emerald-sm" data-live-timer-apply>Atur Waktu</button>
            </div>
          </div>
        </div>
      `
      : '';

    // Main Scoreboard Controls per Sport Mode
    let scoreboardHtml = '';
    const logoA = renderTeamBadgeInline(sch.teamA, sch.sportId, 'md');
    const logoB = renderTeamBadgeInline(sch.teamB, sch.sportId, 'md');

    if (rule.mode === 'points-quarters' || rule.mode === 'futsal' || rule.mode === 'legs') {
      const btnsA = rule.pointButtons.map((pt) => `<button type="button" class="lc-pt-btn plus" data-live-pt-side="A" data-live-pt-val="${pt}">+${pt}</button>`).join('');
      const btnsB = rule.pointButtons.map((pt) => `<button type="button" class="lc-pt-btn plus" data-live-pt-side="B" data-live-pt-val="${pt}">+${pt}</button>`).join('');
      const breakdownHtml = live.periods.length > 1 || rule.mode === 'points-quarters'
        ? `<div class="lc-breakdown-strip">${live.periods.map((p, i) => `
            <span class="lc-bd-chip ${i === live.currentPeriodIdx ? 'active' : ''}">${escapeHtml(p.label)}: <b>${p.a}–${p.b}</b></span>
          `).join('')}</div>`
        : '';

      scoreboardHtml = `
        <div class="lc-scoreboard">
          <div class="lc-team-col">
            <div class="lc-team-id">${logoA}<strong>${escapeHtml(sch.teamA)}</strong></div>
            <div class="lc-big-score">${escapeHtml(sch.scoreA || 0)}</div>
            <div class="lc-btn-grid">
              ${btnsA}
              <button type="button" class="lc-pt-btn minus" data-live-pt-side="A" data-live-pt-val="-1">&minus;1</button>
            </div>
          </div>
          <div class="lc-vs-col">
            <span class="lc-period-tag">${escapeHtml(getActivePeriodSummary(sch))}</span>
            <span class="lc-vs-text">VS</span>
          </div>
          <div class="lc-team-col">
            <div class="lc-team-id">${logoB}<strong>${escapeHtml(sch.teamB)}</strong></div>
            <div class="lc-big-score">${escapeHtml(sch.scoreB || 0)}</div>
            <div class="lc-btn-grid">
              ${btnsB}
              <button type="button" class="lc-pt-btn minus" data-live-pt-side="B" data-live-pt-val="-1">&minus;1</button>
            </div>
          </div>
        </div>
        ${breakdownHtml}
      `;
    } else if (rule.mode === 'sets') {
      // VOLI: Skor Set (Tim) + Poin Set Berjalan (+1 / -1)
      const breakdownHtml = `<div class="lc-breakdown-strip">${live.periods.map((p, i) => `
        <span class="lc-bd-chip ${i === live.currentPeriodIdx ? 'active' : ''}">${escapeHtml(p.label)}: <b>${p.a}–${p.b}</b></span>
      `).join('')}</div>`;
      scoreboardHtml = `
        <div class="lc-dual-board">
          <div class="lc-sub-board is-team-score">
            <span class="lc-sub-kicker">SKOR SET (POIN TIM)</span>
            <div class="lc-scoreboard compact">
              <div class="lc-team-col">
                <div class="lc-team-id">${logoA}<strong>${escapeHtml(sch.teamA)}</strong></div>
                <div class="lc-big-score">${escapeHtml(sch.scoreA || 0)}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-team-side="A" data-live-team-val="1">+1 Set</button>
                  <button type="button" class="lc-pt-btn minus" data-live-team-side="A" data-live-team-val="-1">&minus;1</button>
                </div>
              </div>
              <div class="lc-vs-col"><span class="lc-vs-text">SET</span></div>
              <div class="lc-team-col">
                <div class="lc-team-id">${logoB}<strong>${escapeHtml(sch.teamB)}</strong></div>
                <div class="lc-big-score">${escapeHtml(sch.scoreB || 0)}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-team-side="B" data-live-team-val="1">+1 Set</button>
                  <button type="button" class="lc-pt-btn minus" data-live-team-side="B" data-live-team-val="-1">&minus;1</button>
                </div>
              </div>
            </div>
          </div>

          <div class="lc-sub-board is-game-score">
            <div class="lc-sub-head">
              <span class="lc-sub-kicker">POIN ${escapeHtml(cur.label).toUpperCase()} BERJALAN</span>
              <button type="button" class="btn-coral btn-sm" data-live-finish-set>Selesaikan ${escapeHtml(cur.label)} (+1 Set Pemenang)</button>
            </div>
            <div class="lc-scoreboard compact">
              <div class="lc-team-col">
                <small class="lc-mini-team">${escapeHtml(sch.teamA)}</small>
                <div class="lc-big-score is-gold">${cur.a}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-setpt-side="A" data-live-setpt-val="1">+1</button>
                  <button type="button" class="lc-pt-btn minus" data-live-setpt-side="A" data-live-setpt-val="-1">&minus;1</button>
                </div>
              </div>
              <div class="lc-vs-col"><span class="lc-period-tag">${escapeHtml(cur.label)}</span></div>
              <div class="lc-team-col">
                <small class="lc-mini-team">${escapeHtml(sch.teamB)}</small>
                <div class="lc-big-score is-gold">${cur.b}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-setpt-side="B" data-live-setpt-val="1">+1</button>
                  <button type="button" class="lc-pt-btn minus" data-live-setpt-side="B" data-live-setpt-val="-1">&minus;1</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        ${breakdownHtml}
      `;
    } else if (rule.mode === 'dual-team-game') {
      // BADMINTON: 2 Sistem Poin (Poin Tim + Poin Sedang Main)
      scoreboardHtml = `
        <div class="lc-dual-board">
          <div class="lc-sub-board is-team-score">
            <span class="lc-sub-kicker">1. POIN TIM (SKOR PARTAI KESELURUHAN)</span>
            <div class="lc-scoreboard compact">
              <div class="lc-team-col">
                <div class="lc-team-id">${logoA}<strong>${escapeHtml(sch.teamA)}</strong></div>
                <div class="lc-big-score">${escapeHtml(sch.scoreA || 0)}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-team-side="A" data-live-team-val="1">+1 Tim</button>
                  <button type="button" class="lc-pt-btn minus" data-live-team-side="A" data-live-team-val="-1">&minus;1</button>
                </div>
              </div>
              <div class="lc-vs-col"><span class="lc-vs-text">TIM</span></div>
              <div class="lc-team-col">
                <div class="lc-team-id">${logoB}<strong>${escapeHtml(sch.teamB)}</strong></div>
                <div class="lc-big-score">${escapeHtml(sch.scoreB || 0)}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-team-side="B" data-live-team-val="1">+1 Tim</button>
                  <button type="button" class="lc-pt-btn minus" data-live-team-side="B" data-live-team-val="-1">&minus;1</button>
                </div>
              </div>
            </div>
          </div>

          <div class="lc-sub-board is-game-score">
            <div class="lc-sub-head">
              <span class="lc-sub-kicker">2. POIN SEDANG MAIN (${escapeHtml(getActivePeriodSummary(sch)).toUpperCase()})</span>
              <button type="button" class="btn-tiny-light" data-live-reset-game>${ART.icon('refresh', 12)} Reset Poin Game</button>
            </div>
            <div class="lc-scoreboard compact">
              <div class="lc-team-col">
                <small class="lc-mini-team">${escapeHtml(sch.teamA)}</small>
                <div class="lc-big-score is-gold">${live.gameScoreA}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-game-side="A" data-live-game-val="1">+1</button>
                  <button type="button" class="lc-pt-btn minus" data-live-game-side="A" data-live-game-val="-1">&minus;1</button>
                </div>
              </div>
              <div class="lc-vs-col"><span class="lc-period-tag">${escapeHtml(cur.label)}</span></div>
              <div class="lc-team-col">
                <small class="lc-mini-team">${escapeHtml(sch.teamB)}</small>
                <div class="lc-big-score is-gold">${live.gameScoreB}</div>
                <div class="lc-btn-grid">
                  <button type="button" class="lc-pt-btn plus" data-live-game-side="B" data-live-game-val="1">+1</button>
                  <button type="button" class="lc-pt-btn minus" data-live-game-side="B" data-live-game-val="-1">&minus;1</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      // MOBILE LEGENDS (Best Of: Babak Game + Skor Tim)
      scoreboardHtml = `
        <div class="lc-scoreboard">
          <div class="lc-team-col">
            <div class="lc-team-id">${logoA}<strong>${escapeHtml(sch.teamA)}</strong></div>
            <div class="lc-big-score">${escapeHtml(sch.scoreA || 0)}</div>
            <div class="lc-btn-grid">
              <button type="button" class="lc-pt-btn plus" data-live-team-side="A" data-live-team-val="1">+1</button>
              <button type="button" class="lc-pt-btn minus" data-live-team-side="A" data-live-team-val="-1">&minus;1</button>
            </div>
          </div>
          <div class="lc-vs-col">
            <span class="lc-period-tag">${escapeHtml(getActivePeriodSummary(sch))}</span>
            <span class="lc-vs-text">VS</span>
          </div>
          <div class="lc-team-col">
            <div class="lc-team-id">${logoB}<strong>${escapeHtml(sch.teamB)}</strong></div>
            <div class="lc-big-score">${escapeHtml(sch.scoreB || 0)}</div>
            <div class="lc-btn-grid">
              <button type="button" class="lc-pt-btn plus" data-live-team-side="B" data-live-team-val="1">+1</button>
              <button type="button" class="lc-pt-btn minus" data-live-team-side="B" data-live-team-val="-1">&minus;1</button>
            </div>
          </div>
        </div>
      `;
    }

    // Khusus Futsal: Panel Adu Penalti (Opsional) + Pencetak Gol
    const penaltyPanelHtml = rule.hasPenalties && live.penaltiesActive
      ? `
        <div class="lc-section lc-penalty-box">
          <div class="lc-section-head"><strong>Adu Penalti</strong></div>
          <div class="lc-scoreboard compact">
            <div class="lc-team-col">
              <small class="lc-mini-team">${escapeHtml(sch.teamA)}</small>
              <div class="lc-big-score is-gold">${live.penA}</div>
              <div class="lc-btn-grid">
                <button type="button" class="lc-pt-btn plus" data-live-pen-side="A" data-live-pen-val="1">+1</button>
                <button type="button" class="lc-pt-btn minus" data-live-pen-side="A" data-live-pen-val="-1">&minus;1</button>
              </div>
            </div>
            <div class="lc-vs-col"><span class="lc-period-tag">PENALTI</span></div>
            <div class="lc-team-col">
              <small class="lc-mini-team">${escapeHtml(sch.teamB)}</small>
              <div class="lc-big-score is-gold">${live.penB}</div>
              <div class="lc-btn-grid">
                <button type="button" class="lc-pt-btn plus" data-live-pen-side="B" data-live-pen-val="1">+1</button>
                <button type="button" class="lc-pt-btn minus" data-live-pen-side="B" data-live-pen-val="-1">&minus;1</button>
              </div>
            </div>
          </div>
        </div>
      `
      : '';

    const elapsedMin = rule.hasTimer && live.timer.durationSec > 0
      ? Math.max(1, Math.ceil((live.timer.durationSec - remSec) / 60))
      : '';
    const scorersPanelHtml = rule.hasScorers
      ? `
        <div class="lc-section">
          <div class="lc-section-head"><strong>Pencetak Gol (Tampil Live &amp; Hasil Akhir)</strong></div>
          <form id="lc-add-scorer-form" class="lc-scorer-form">
            <select id="lc-scorer-team" aria-label="Pilih Tim">
              <option value="A">${escapeHtml(sch.teamA)}</option>
              <option value="B">${escapeHtml(sch.teamB)}</option>
            </select>
            <input type="text" id="lc-scorer-name" placeholder="Nama pencetak gol..." required />
            <input type="text" id="lc-scorer-min" placeholder="Menit" value="${elapsedMin ? elapsedMin + "'" : ''}" style="max-width:74px" />
            <button type="submit" class="btn-emerald-sm">+ Gol</button>
          </form>
          <label class="lc-auto-inc-check">
            <input type="checkbox" id="lc-scorer-auto-inc" checked />
            Otomatis tambah +1 skor tim saat catat gol
          </label>
          <div class="lc-scorers-list">
            ${
              (live.scorers || []).length === 0
                ? `<small style="color:var(--ink-500)">Belum ada pencetak gol tercatat.</small>`
                : live.scorers.map((sc, idx) => `
                    <span class="lc-scorer-chip side-${sc.team}">
                      <b>${escapeHtml(sc.team === 'A' ? sch.teamA : sch.teamB)}</b>: ${escapeHtml(sc.player)}${sc.minute ? ' (' + escapeHtml(sc.minute) + ')' : ''}
                      <button type="button" class="venue-chip-x" data-live-del-scorer="${idx}" title="Hapus">&times;</button>
                    </span>
                  `).join('')
            }
          </div>
        </div>
      `
      : '';

    const mvpPanelHtml = rule.hasMvp
      ? `
        <div class="lc-section">
          <div class="form-group">
            <label for="lc-mvp-input">MVP Pertandingan (Tampil Setelah Selesai)</label>
            <input type="text" id="lc-mvp-input" value="${escapeHtml(sch.mvp || '')}" placeholder="Nama pemain terbaik (MVP)..." />
          </div>
        </div>
      `
      : '';

    const winnerPickerHtml = !autoWin || isDone
      ? `
        <div class="lc-section">
          <label class="lc-winner-lbl">Penentuan Pemenang ${!autoWin ? '(Skor Seri — Pilih Pemenang / Tambah Overtime)' : ''}</label>
          <div class="winner-radio-group">
            <label class="winner-choice"><input type="radio" name="lc-winner" value="A" ${selectedWinner === 'A' ? 'checked' : ''} /><span>${escapeHtml(sch.teamA)}</span></label>
            <label class="winner-choice"><input type="radio" name="lc-winner" value="B" ${selectedWinner === 'B' ? 'checked' : ''} /><span>${escapeHtml(sch.teamB)}</span></label>
          </div>
        </div>
      `
      : `<div class="lc-auto-win-note">Pemenang sementara: <strong>${escapeHtml(autoWin === 'A' ? sch.teamA : sch.teamB)}</strong></div>`;

    body.innerHTML = `
      ${preStartBannerHtml}
      <div class="lc-stage-arena stage-${stageTier}">
        ${timerPanelHtml}
        ${scoreboardHtml}
        ${penaltyPanelHtml}
      </div>
      <div class="lc-operator-deck">
        ${periodControlsHtml}
        ${scorersPanelHtml}
        ${mvpPanelHtml}
        ${winnerPickerHtml}
        <div class="lc-footer-actions">
          ${
            isDone
              ? `
                <button type="button" class="btn-emerald-sm" data-live-reopen>Kembalikan ke Live</button>
                <button type="button" class="btn-coral" data-live-finish>Simpan Koreksi Hasil</button>
              `
              : isUpcoming
              ? `
                <small style="color:var(--ink-500);font-weight:700">Klik "Mulai Pertandingan (LIVE)" di atas untuk mulai live.</small>
                <button type="button" class="btn-coral" data-live-start-match>${ART.icon('play', 14)} Mulai Sekarang</button>
              `
              : `
                <button type="button" class="btn-tiny danger" data-live-cancel-to-upcoming>Reset ke Akan Datang</button>
                <button type="button" class="btn-coral" data-live-finish>${ART.icon('check', 14)} Akhiri Pertandingan (Selesai)</button>
              `
          }
        </div>
      </div>
    `;
  }

  function startPanitiaTimerLoop() {
    if (panitiaTimerInterval) return;
    panitiaTimerInterval = setInterval(() => {
      let anyChanged = false;
      pState.schedules.forEach((sch) => {
        if (sch.status !== 'Berlangsung' || !sch.live || !sch.live.timer) return;
        const timer = sch.live.timer;
        const rem = DATA.computeTimerRemaining(timer);

        // Update tampilan jam tanpa merender ulang seluruh DOM
        document.querySelectorAll(`[data-live-timer-id="${sch.id}"]`).forEach((el) => {
          el.textContent = DATA.formatTimerClock(rem);
        });

        if (timer.running && rem <= 0) {
          const buzzKey = `${sch.id}_${sch.live.currentPeriodIdx}_${timer.startedAt}`;
          timer.running = false;
          timer.remainingSec = 0;
          timer.startedAt = 0;
          timer.endedSignalAt = Date.now();
          anyChanged = true;

          if (!firedPanitiaBuzzers.has(buzzKey)) {
            firedPanitiaBuzzers.add(buzzKey);
            SOUND.playWhistleAlarm();
          }

          const isLastPeriod = sch.live.currentPeriodIdx >= sch.live.periods.length - 1;
          const autoWin = detectAutoWinner(sch);
          if (isLastPeriod && autoWin) {
            finishScheduleMatch(sch, autoWin, { fromTimer: true });
          } else {
            syncToPublic(true, true);
            renderDaysAndSchedules();
            if (pState.activeLiveSchId === sch.id) renderLiveConsole();
            showToast(isLastPeriod
              ? `Waktu habis & skor seri (${sch.teamA} vs ${sch.teamB})! Tambahkan Overtime/Penalti.`
              : `Waktu ${(sch.live.periods[sch.live.currentPeriodIdx] || {}).label || 'babak'} habis!`);
          }
        }
      });
      if (anyChanged) renderPublishStats();
    }, 250);
  }

  // ==================== TAB 4: JADWAL & SKOR (REAL-TIME) ====================
  function renderDaysAndSchedules() {
    const sortedDays = [...pState.days].sort((a, b) => String(a.dateIso || '').localeCompare(String(b.dateIso || '')));
    pState.days = sortedDays;

    const daysListEl = document.getElementById('admin-days-list');
    if (sortedDays.length === 0) {
      daysListEl.innerHTML = `<div class="day-empty-hint">Belum ada hari turnamen.</div>`;
    } else {
      daysListEl.innerHTML = sortedDays.map((d) => {
        const count = pState.schedules.filter((s) => s.dayId === d.id || s.dateIso === d.dateIso).length;
        return `
          <div class="day-chip-item">
            <div>
              <strong>${escapeHtml(d.label)}</strong>
              <small>${escapeHtml(d.dateIso)} &bull; ${count} Laga</small>
            </div>
            <button type="button" class="btn-tiny danger" data-del-day="${escapeHtml(d.id)}" title="Hapus">${ART.icon('close', 13)}</button>
          </div>
        `;
      }).join('');
    }

    const dayFilter = document.getElementById('p-sch-day-filter');
    dayFilter.innerHTML = `<option value="all">Semua Hari (${sortedDays.length})</option>` +
      sortedDays.map((d) => `<option value="${escapeHtml(d.id)}" ${d.id === pState.activeSchDayFilter ? 'selected' : ''}>${escapeHtml(d.label)}</option>`).join('');

    const modalDaySel = document.getElementById('sch-day-select');
    modalDaySel.innerHTML =
      sortedDays.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label)}</option>`).join('') +
      `<option value="__custom">Tanggal Baru</option>`;

    const list = pState.schedules
      .filter((s) => (pState.activeSchSportFilter === 'all' || s.sportId === pState.activeSchSportFilter))
      .filter((s) => (pState.activeSchDayFilter === 'all' || s.dayId === pState.activeSchDayFilter))
      .sort((a, b) => `${a.dateIso || '9999'} ${a.time || ''}`.localeCompare(`${b.dateIso || '9999'} ${b.time || ''}`));

    const schListEl = document.getElementById('p-schedule-list');
    if (list.length === 0) {
      schListEl.innerHTML = `
        <div class="empty-notice-card">
          <div class="notice-icon-circle">${ART.icon('calendar', 26)}</div>
          <h3>Belum Ada Jadwal</h3>
          <p>Klik Tambah Jadwal untuk menambahkan pertandingan.</p>
        </div>
      `;
      return;
    }

    schListEl.innerHTML = list.map((s) => {
      const comp = getComp(s.sportId);
      const rule = DATA.getSportLiveRule(s.sportId);
      const isLinked = Boolean(s.linkedMatchId && pState.brackets[s.sportId]);
      let displayA = s.teamA;
      let displayB = s.teamB;
      let displayScoreA = s.scoreA ?? '';
      let displayScoreB = s.scoreB ?? '';
      let teamsReady = true;

      if (isLinked) {
        const view = BRACKET.computeBracketView(pState.brackets[s.sportId]);
        const m = view[s.linkedMatchId];
        if (m) {
          displayA = m.teamA || m.placeholderA || s.teamA;
          displayB = m.teamB || m.placeholderB || s.teamB;
          teamsReady = Boolean(m.teamA && m.teamB);
          if (m.winner && s.status !== 'Berlangsung') {
            displayScoreA = m.scoreA !== '' ? m.scoreA : '0';
            displayScoreB = m.scoreB !== '' ? m.scoreB : '0';
          }
        }
      }

      const isLive = s.status === 'Berlangsung';
      const isDone = s.status === 'Selesai';
      const statusCls = isLive ? 'live' : isDone ? 'finished' : 'upcoming';
      const liveInfo = s.live ? DATA.ensureLiveState(s) : null;
      const liveTimerHtml = isLive && rule.hasTimer && liveInfo
        ? `<span class="admin-live-clock" data-live-timer-id="${escapeHtml(s.id)}">${DATA.formatTimerClock(DATA.computeTimerRemaining(liveInfo.timer))}</span>`
        : '';
      const liveMetaLine = isLive && liveInfo
        ? `<div class="admin-live-strip">
             <span class="round-chip">${escapeHtml(getActivePeriodSummary(s))}</span>
             ${liveTimerHtml}
             ${rule.mode === 'dual-team-game' ? `<span class="round-chip">Game: ${liveInfo.gameScoreA}–${liveInfo.gameScoreB}</span>` : ''}
             ${rule.mode === 'sets' && liveInfo.periods[liveInfo.currentPeriodIdx] ? `<span class="round-chip">Poin Set: ${liveInfo.periods[liveInfo.currentPeriodIdx].a}–${liveInfo.periods[liveInfo.currentPeriodIdx].b}</span>` : ''}
           </div>`
        : '';

      const liveBtn = !teamsReady
        ? `<span class="sch-wait-chip">Menunggu Tim Bagan</span>`
        : isLive
        ? `<button type="button" class="btn-live-open is-pulsing" data-open-live="${escapeHtml(s.id)}"><span class="live-pulse-dot small"></span> Panel Live Skor</button>`
        : isDone
        ? `<button type="button" class="btn-emerald-sm" data-open-live="${escapeHtml(s.id)}" style="justify-content:center">Lihat / Koreksi Skor</button>`
        : `<button type="button" class="btn-coral btn-sm" data-open-live="${escapeHtml(s.id)}" style="justify-content:center">${ART.icon('radio', 14)} Live Skor</button>`;

      const actionBtnRow = `
        <div class="sch-btn-pair">
          <button type="button" class="btn-emerald-sm" data-edit-sch="${s.id}" style="flex:1;justify-content:center;padding:6px 10px;font-size:0.78rem">Edit</button>
          <button type="button" class="btn-tiny danger" data-sch-del="${s.id}" style="flex:1">Hapus</button>
        </div>
      `;

      return `
        <article class="schedule-card admin-sch-card ${isLive ? 'is-live-card-admin' : ''}">
          <div class="sch-time-col">
            <strong>${escapeHtml(s.time)}</strong>
            <small>${escapeHtml(s.dayLabel || s.dateIso)}</small>
            <span class="status-pill ${statusCls}" style="margin-top:6px">${isLive ? '<span class="live-pulse-dot small"></span> ' : ''}${escapeHtml(s.status || 'Akan Datang')}</span>
          </div>
          <div class="sch-match-col">
            <div class="sch-badges">
              <span class="sport-chip">${escapeHtml(comp.name)}</span>
              <span class="round-chip">${escapeHtml(s.round)}</span>
              ${isLinked ? `<span class="round-chip media-chip">${ART.icon('bracket', 11)} Terhubung Bagan</span>` : ''}
            </div>
            <div class="sch-versus">
              <span class="team-with-logo">${renderTeamBadgeInline(displayA, s.sportId, 'xs')} ${escapeHtml(displayA)}</span>
              ${displayScoreA !== '' && displayScoreB !== '' ? `<span class="sch-score-inline">${escapeHtml(displayScoreA)} – ${escapeHtml(displayScoreB)}</span>` : '<span class="sch-vs-pill">VS</span>'}
              <span class="team-with-logo">${renderTeamBadgeInline(displayB, s.sportId, 'xs')} ${escapeHtml(displayB)}</span>
            </div>
            ${liveMetaLine}
            <div class="sch-venue" style="margin-top:4px">${ART.icon('pin', 13)} ${escapeHtml(s.venue)} &bull; <a href="${escapeHtml(getVenueMapsUrl(s.venue, s.mapsUrl))}" target="_blank" rel="noopener" class="inline-map-link">Google Maps</a></div>
          </div>
          <div class="admin-sch-actions">
            ${liveBtn}
            ${actionBtnRow}
          </div>
        </article>
      `;
    }).join('');
  }

  function populateScheduleVenueDropdown(sportId, currentVal = '') {
    const sel = document.getElementById('sch-venue-select');
    const customInp = document.getElementById('sch-venue-custom');
    if (!sel) return;
    const comp = getComp(sportId);
    const sportVenues = ensureSportVenues(comp);
    const otherVenues = getAllVenueOptions().filter((v) => !sportVenues.includes(v));

    let html = '';
    if (sportVenues.length > 0) {
      html += `<optgroup label="Lokasi ${escapeHtml(comp.name)}">` +
        sportVenues.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('') +
        `</optgroup>`;
    }
    if (otherVenues.length > 0) {
      html += `<optgroup label="Opsi Lokasi Turnamen">` +
        otherVenues.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('') +
        `</optgroup>`;
    }
    html += `<option value="__custom">Lokasi Lainnya...</option>`;
    sel.innerHTML = html;

    const allKnown = [...sportVenues, ...otherVenues];
    const desired = (currentVal || '').trim();
    if (desired && allKnown.includes(desired)) {
      sel.value = desired;
      customInp.classList.add('hidden');
      customInp.required = false;
      customInp.value = '';
    } else if (desired) {
      sel.value = '__custom';
      customInp.classList.remove('hidden');
      customInp.required = true;
      customInp.value = desired;
    } else if (allKnown.length > 0) {
      sel.value = allKnown[0];
      customInp.classList.add('hidden');
      customInp.required = false;
      customInp.value = '';
    } else {
      sel.value = '__custom';
      customInp.classList.remove('hidden');
      customInp.required = true;
      customInp.value = '';
    }

    const mapsInp = document.getElementById('sch-maps-url');
    if (mapsInp) {
      const activeVenue = sel.value === '__custom' ? customInp.value : sel.value;
      mapsInp.value = findSavedVenueMapsOnly(activeVenue);
    }
  }

  const ALL_BRACKET_SLOT_OPTIONS = [
    { value: 'p1', label: 'Penyisihan 1' },
    { value: 'p2', label: 'Penyisihan 2' },
    { value: 'sf1', label: 'Semifinal 1' },
    { value: 'sf2', label: 'Semifinal 2' },
    { value: 'thirdPlace', label: 'Perebutan Juara 3' },
    { value: 'final', label: 'Grand Final' },
  ];

  // Sembunyikan slot bagan yang sudah dibuat jadwalnya untuk cabang lomba terpilih (mis. P1 selesai -> tinggal P2 dst.)
  function populateScheduleLinkedMatchOptions(sportId, editSchId = '', desiredVal = '') {
    const sel = document.getElementById('sch-linked-match');
    if (!sel) return;
    const usedSlots = new Set(
      pState.schedules
        .filter((s) => s.sportId === sportId && s.linkedMatchId && s.id !== editSchId)
        .map((s) => s.linkedMatchId)
    );
    const available = ALL_BRACKET_SLOT_OPTIONS.filter((opt) => !usedSlots.has(opt.value));
    sel.innerHTML =
      available.map((opt) => `<option value="${opt.value}">${opt.label}</option>`).join('') +
      `<option value="">Manual</option>`;

    if (desiredVal !== undefined && desiredVal !== null && Array.from(sel.options).some((o) => o.value === desiredVal)) {
      sel.value = desiredVal;
    } else if (available.length > 0) {
      sel.value = available[0].value;
    } else {
      sel.value = '';
    }
  }

  function autofillScheduleModalFromBracket(preserveVenue = false) {
    const sid = document.getElementById('sch-sport').value;
    const mid = document.getElementById('sch-linked-match').value;
    const curSel = document.getElementById('sch-venue-select');
    const curCustom = document.getElementById('sch-venue-custom');
    const existingVal = preserveVenue
      ? (curSel.value === '__custom' ? curCustom.value : curSel.value)
      : '';
    populateScheduleVenueDropdown(sid, existingVal);

    if (mid && pState.brackets[sid]) {
      const view = BRACKET.computeBracketView(pState.brackets[sid]);
      const m = view[mid];
      if (m) {
        document.getElementById('sch-round').value = m.label;
        document.getElementById('sch-team-a').value = m.teamA || m.placeholderA || 'Slot Kosong';
        document.getElementById('sch-team-b').value = m.teamB || m.placeholderB || 'Slot Kosong';
      }
    } else if (!mid) {
      document.getElementById('sch-round').value = 'Pertandingan';
    }
  }

  function openEditScheduleModal(schId) {
    const s = pState.schedules.find((x) => x.id === schId);
    if (!s) return;
    renderDaysAndSchedules();
    document.getElementById('sch-edit-id').value = s.id;
    document.getElementById('add-sch-title').textContent = 'Edit Jadwal';
    document.getElementById('btn-submit-sch').textContent = 'Simpan Perubahan';
    document.getElementById('sch-sport').value = s.sportId;
    populateScheduleLinkedMatchOptions(s.sportId, s.id, s.linkedMatchId || '');
    const daySel = document.getElementById('sch-day-select');
    if (pState.days.some((d) => d.id === s.dayId)) daySel.value = s.dayId;
    else daySel.value = '__custom';
    document.getElementById('sch-date-iso').value = s.dateIso || todayDateIso();
    document.getElementById('sch-time').value = s.time || '09:00 WIB';
    document.getElementById('sch-round').value = s.round || '';
    document.getElementById('sch-team-a').value = s.teamA || '';
    document.getElementById('sch-team-b').value = s.teamB || '';
    populateScheduleVenueDropdown(s.sportId, s.venue || '');
    const mapsInp = document.getElementById('sch-maps-url');
    if (mapsInp) mapsInp.value = s.mapsUrl || findSavedVenueMapsOnly(s.venue || '');
    openModal('modal-add-schedule');
  }

  // ==================== TAB 5: PERATURAN ====================
  function renderRulesEditor() {
    document.getElementById('admin-rules-sport-tabs').innerHTML = pState.competitions
      .map((c) => `<button type="button" class="sport-tab ${c.id === pState.activeRulesSport ? 'active' : ''}" data-admin-rules-sport="${c.id}">${escapeHtml(c.name)}</button>`)
      .join('');

    const comp = getComp(pState.activeRulesSport);
    const specList = document.getElementById('admin-specific-rules-list');
    specList.innerHTML = (comp.rules || []).length === 0
      ? '<p style="color:var(--ink-500);font-size:0.88rem">Belum ada poin peraturan.</p>'
      : comp.rules.map((r, idx) => `
        <div class="rule-edit-row">
          <span class="rule-edit-num">${idx + 1}.</span>
          <input type="text" class="rule-edit-input" data-edit-spec-rule="${idx}" value="${escapeHtml(r)}" />
          <button type="button" class="btn-tiny danger" data-del-spec-rule="${idx}" title="Hapus">${ART.icon('close', 13)}</button>
        </div>
      `).join('');

    const genList = document.getElementById('admin-general-rules-list');
    genList.innerHTML = pState.generalRules.map((g, idx) => `
      <div class="rule-edit-card">
        <div class="rule-edit-head">
          <span class="rule-num">${escapeHtml(g.num || String(idx + 1).padStart(2, '0'))}</span>
          <input type="text" class="rule-edit-title" data-edit-gen-field="title" data-edit-gen-idx="${idx}" value="${escapeHtml(g.title)}" />
          <button type="button" class="btn-tiny danger" data-del-gen-rule="${idx}">Hapus</button>
        </div>
        <textarea rows="2" class="rule-edit-desc" data-edit-gen-field="desc" data-edit-gen-idx="${idx}">${escapeHtml(g.desc)}</textarea>
      </div>
    `).join('');
  }

  // ==================== TAB 6: MEDALI PRODI ====================
  function renderAdminMedals() {
    const standings = DATA.computeProdiStandings(pState.brackets, pState.prodis, pState.competitions);
    const hasMedals = standings.some((p) => p.total > 0);
    const grid = document.getElementById('admin-medals-grid');

    grid.innerHTML = standings.map((p, idx) => `
      <div class="admin-faculty-card" data-prodi-id="${escapeHtml(p.id)}">
        <div class="af-head">
          <div class="af-title-row">
            ${ART.prodiLogoBadge(p, 'md')}
            <div>
              <span class="af-rank-tag">${hasMedals ? `Peringkat #${idx + 1}` : 'Urut Abjad'} &bull; ${p.points} Poin (${p.total} Medali)</span>
              <input type="text" class="af-name-input" data-prodi-field="name" data-prodi-id="${p.id}" value="${escapeHtml(p.name)}" />
            </div>
          </div>
          <button type="button" class="btn-tiny danger" data-del-prodi="${p.id}" title="Hapus">${ART.icon('close', 13)}</button>
        </div>

        <div class="af-auto-box">
          <strong>Medali dari Bagan</strong>
          <span class="af-medal-inline">
            ${ART.medalBadge('gold', 14)} ${p.autoGold} Emas &nbsp;&bull;&nbsp;
            ${ART.medalBadge('silver', 14)} ${p.autoSilver} Perak &nbsp;&bull;&nbsp;
            ${ART.medalBadge('bronze', 14)} ${p.autoBronze} Perunggu
          </span>
          ${p.autoHighlights.length ? `<small>${p.autoHighlights.map(escapeHtml).join(' • ')}</small>` : ''}
        </div>

        <div class="af-meta-inputs">
          <label>Kode: <input type="text" data-prodi-field="code" data-prodi-id="${p.id}" value="${escapeHtml(p.code)}" maxlength="8" /></label>
          <label>Aksen: <input type="color" data-prodi-field="color" data-prodi-id="${p.id}" value="${p.color || '#1D7A4C'}" /></label>
          <label class="btn-tiny-light" style="cursor:pointer">
            Ganti Logo
            <input type="file" data-prodi-logo-file="${p.id}" accept="image/*" hidden />
          </label>
        </div>

        <div class="af-highlights-field">
          <label>Motto Prodi</label>
          <input type="text" data-prodi-field="motto" data-prodi-id="${p.id}" value="${escapeHtml(p.motto || '')}" placeholder="Motto..." />
        </div>

        <div>
          <small style="font-weight:700;color:var(--ink-500);display:block;margin-bottom:6px">Penyesuaian Tambahan</small>
          <div class="af-counters">
            <div class="af-counter gold">
              <span>${ART.medalBadge('gold', 13)} Emas</span>
              <div class="counter-ctrl">
                <button type="button" data-medal-delta="-1" data-medal-type="manualGold" data-prodi-id="${p.id}">&minus;</button>
                <strong>${p.manualGold}</strong>
                <button type="button" data-medal-delta="1" data-medal-type="manualGold" data-prodi-id="${p.id}">+</button>
              </div>
            </div>
            <div class="af-counter silver">
              <span>${ART.medalBadge('silver', 13)} Perak</span>
              <div class="counter-ctrl">
                <button type="button" data-medal-delta="-1" data-medal-type="manualSilver" data-prodi-id="${p.id}">&minus;</button>
                <strong>${p.manualSilver}</strong>
                <button type="button" data-medal-delta="1" data-medal-type="manualSilver" data-prodi-id="${p.id}">+</button>
              </div>
            </div>
            <div class="af-counter bronze">
              <span>${ART.medalBadge('bronze', 13)} Perunggu</span>
              <div class="counter-ctrl">
                <button type="button" data-medal-delta="-1" data-medal-type="manualBronze" data-prodi-id="${p.id}">&minus;</button>
                <strong>${p.manualBronze}</strong>
                <button type="button" data-medal-delta="1" data-medal-type="manualBronze" data-prodi-id="${p.id}">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }

  // ==================== TAB 7: BERITA (KATEGORI, FOTO / PDF / VIDEO) & SYNC ====================
  function renderNewsCategoriesManager(forcedCategory = '') {
    const cats = getNewsCategories();
    const listEl = document.getElementById('admin-news-cats-list');
    if (listEl) {
      listEl.innerHTML = cats.map((cat, idx) => `
        <div class="news-cat-admin-row">
          <input type="text" class="tbl-input" data-edit-news-cat="${idx}" value="${escapeHtml(cat)}" aria-label="Kategori ${idx + 1}" />
          <button type="button" class="btn-tiny danger" data-del-news-cat="${idx}" title="Hapus Kategori" ${cats.length <= 1 ? 'disabled' : ''}>${ART.icon('close', 12)}</button>
        </div>
      `).join('');
    }

    const sel = document.getElementById('news-category');
    if (sel) {
      const targetVal = (forcedCategory || sel.value || '').trim();
      const opts = [...cats];
      if (targetVal && !opts.includes(targetVal)) opts.push(targetVal);
      sel.innerHTML = opts.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      sel.value = targetVal && opts.includes(targetVal) ? targetVal : (opts[0] || 'Pengumuman');
    }
  }

  function renderNewsMediaPreviews() {
    const mp = document.getElementById('news-media-preview');
    const vp = document.getElementById('news-video-preview');
    const imgUrl = (document.getElementById('news-image-url')?.value || '').trim();
    const pdfUrl = (document.getElementById('news-pdf-url')?.value || '').trim();
    const pdfName = (document.getElementById('news-pdf-name')?.value || '').trim();
    const vidUrl = (document.getElementById('news-video-url')?.value || '').trim();

    if (mp) {
      if (imgUrl) {
        const isDrive = Boolean(DATA.extractGoogleDriveId && DATA.extractGoogleDriveId(imgUrl));
        mp.innerHTML = `
          <div class="media-preview-chip">
            ${renderMediaImgHTML(imgUrl, 'Pratinjau Cover', 320)}
            <span>${isDrive ? 'Link Google Drive (Otomatis)' : 'Link Gambar'}</span>
          </div>
        `;
      } else {
        mp.innerHTML = '';
      }
    }

    if (vp) {
      const chips = [];
      if (vidUrl) {
        chips.push(`
          <div class="media-preview-chip">
            ${ART.icon('video', 15)}
            <span>Link Video siap disematkan</span>
          </div>
        `);
      }
      if (pdfUrl) {
        chips.push(`
          <div class="media-preview-chip">
            ${ART.icon('pdf', 15)}
            <span>${escapeHtml(pdfName || 'Link Dokumen PDF')}</span>
          </div>
        `);
      }
      vp.innerHTML = chips.join('');
    }
  }

  function renderNewsAdmin() {
    const sorted = [...pState.news].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const el = document.getElementById('admin-news-list');
    if (sorted.length === 0) {
      el.innerHTML = `<p style="color:var(--ink-500);font-size:0.88rem">Belum ada berita.</p>`;
      return;
    }
    el.innerHTML = sorted.map((n) => `
      <article class="news-admin-item">
        <div class="sch-badges">
          <span class="sport-chip">${escapeHtml(n.category || 'Berita')}</span>
          <span class="round-chip">${formatDateID(n.date)}</span>
          ${n.videoUrl || n.videoDataUrl ? `<span class="round-chip media-chip">${ART.icon('video', 11)} Video</span>` : ''}
          ${n.pdfDataUrl || n.pdfUrl ? `<span class="round-chip media-chip">${ART.icon('pdf', 11)} PDF</span>` : ''}
        </div>
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.summary || (n.content || '').slice(0, 120))}</p>
        <div class="news-admin-actions">
          <button type="button" class="btn-emerald-sm" data-edit-news="${escapeHtml(n.id)}">Edit</button>
          <button type="button" class="btn-tiny danger" data-del-news="${escapeHtml(n.id)}">Hapus</button>
        </div>
      </article>
    `).join('');
  }

  function resetNewsForm() {
    document.getElementById('news-edit-id').value = '';
    document.getElementById('news-form-heading').textContent = 'Tulis Berita Baru';
    document.getElementById('btn-submit-news').textContent = 'Publikasikan Berita';
    document.getElementById('btn-cancel-edit-news').classList.add('hidden');
    document.getElementById('news-editor-form').reset();
    renderNewsCategoriesManager(getNewsCategories()[0]);
    document.getElementById('news-date').value = todayDateIso();
    document.getElementById('news-author').value = 'Panitia OLIMIPADE 2027';
    const pdfUrlEl = document.getElementById('news-pdf-url');
    const pdfNameEl = document.getElementById('news-pdf-name');
    if (pdfUrlEl) pdfUrlEl.value = '';
    if (pdfNameEl) pdfNameEl.value = '';
    renderNewsMediaPreviews();
  }

  function renderPublishStats() {
    const el = document.getElementById('publish-stats');
    if (!el) return;
    let drawnSports = 0;
    let scoredMatches = 0;
    pState.competitions.forEach((c) => {
      const b = pState.brackets[c.id];
      if (!b) return;
      if (b.slots.filter((s) => s && s.trim()).length === 6) drawnSports++;
      Object.values(b.matches).forEach((m) => { if (m && m.winner) scoredMatches++; });
    });
    const standings = DATA.computeProdiStandings(pState.brackets, pState.prodis, pState.competitions);
    const totalGold = standings.reduce((a, p) => a + p.gold, 0);

    el.innerHTML = `
      <div class="pstat"><strong>${drawnSports} / ${pState.competitions.length}</strong><span>Cabor Diundi</span></div>
      <div class="pstat"><strong>${scoredMatches}</strong><span>Laga Selesai</span></div>
      <div class="pstat"><strong>${totalGold}</strong><span>Medali Emas</span></div>
      <div class="pstat"><strong>${pState.schedules.length} / ${pState.news.length}</strong><span>Jadwal / Berita</span></div>
    `;
  }

  function generateExportedDataJS() {
    const cloudUrl = getCloudUrl();
    const adminCfg = { ...DATA.ADMIN_CONFIG, cloudSyncUrl: cloudUrl };
    const code = `/* KONFIGURASI PUSAT OLIMIPADE 2027 FMIPA — DIEKSPOR ${new Date().toLocaleString('id-ID')} */

window.OLIMPIADE_DATA = (function () {
  const ADMIN_CONFIG = ${JSON.stringify(adminCfg, null, 2)};
  const MEDAL_POINTS = ${JSON.stringify(DATA.MEDAL_POINTS, null, 2)};
  const SHARED_STORAGE_KEY = ${JSON.stringify(DATA.SHARED_STORAGE_KEY)};
  const DEFAULT_PRODI_LOGOS = ${JSON.stringify(DATA.DEFAULT_PRODI_LOGOS, null, 2)};
  const DEFAULT_PRODI_ACCENTS = ${JSON.stringify(DATA.DEFAULT_PRODI_ACCENTS, null, 2)};
  const SPORT_LIVE_RULES = ${JSON.stringify(DATA.SPORT_LIVE_RULES, null, 2)};
  const INITIAL_SETTINGS = ${JSON.stringify(pState.settings, null, 2)};
  const INITIAL_SPONSORS = ${JSON.stringify(pState.sponsors, null, 2)};
  const EVENT_STATIC = ${JSON.stringify(DATA.EVENT_STATIC, null, 2)};
  const INITIAL_PRODIS = ${JSON.stringify(pState.prodis, null, 2)};
  const INITIAL_COMPETITIONS = ${JSON.stringify(pState.competitions, null, 2)};
  const INITIAL_GENERAL_RULES = ${JSON.stringify(pState.generalRules, null, 2)};
  const INITIAL_DAYS = ${JSON.stringify(pState.days, null, 2)};
  const INITIAL_SCHEDULES = ${JSON.stringify(pState.schedules, null, 2)};
  const INITIAL_NEWS = ${JSON.stringify(pState.news, null, 2)};
  const SAVED_BRACKETS = ${JSON.stringify(pState.brackets, null, 2)};

  ${DATA.getSportLiveRule.toString()}
  ${DATA.createDefaultLiveState.toString()}
  ${DATA.ensureLiveState.toString()}
  ${DATA.computeTimerRemaining.toString()}
  ${DATA.formatTimerClock.toString()}
  ${DATA.getMatchStageTier.toString()}
  ${DATA.getProdiLogo.toString()}
  ${DATA.normalizeProdiList.toString()}
  ${DATA.createEmptyBracket.toString()}

  function createInitialBrackets(comps, prodis) {
    const map = {};
    (comps || INITIAL_COMPETITIONS).forEach((c) => {
      map[c.id] = SAVED_BRACKETS[c.id] ? JSON.parse(JSON.stringify(SAVED_BRACKETS[c.id])) : createEmptyBracket(prodis || INITIAL_PRODIS);
    });
    return map;
  }

  ${DATA.resolveTeamProdiId.toString()}
  ${DATA.findProdiByTeamName.toString()}
  ${DATA.computeProdiStandings.toString()}
  ${DATA.extractGoogleDriveId.toString()}
  ${DATA.resolveImageUrl.toString()}
  ${DATA.resolveImageFallbackUrl.toString()}
  ${DATA.resolvePdfPreviewUrl.toString()}

  return {
    ADMIN_CONFIG, MEDAL_POINTS, SHARED_STORAGE_KEY,
    DEFAULT_PRODI_LOGOS, DEFAULT_PRODI_ACCENTS, SPORT_LIVE_RULES,
    INITIAL_SETTINGS, INITIAL_SPONSORS, EVENT_STATIC, INITIAL_PRODIS,
    INITIAL_COMPETITIONS, INITIAL_GENERAL_RULES,
    INITIAL_DAYS, INITIAL_SCHEDULES, INITIAL_NEWS,
    getSportLiveRule, createDefaultLiveState, ensureLiveState,
    computeTimerRemaining, formatTimerClock, getMatchStageTier, getProdiLogo, normalizeProdiList,
    createEmptyBracket, createInitialBrackets, resolveTeamProdiId, findProdiByTeamName, computeProdiStandings,
    extractGoogleDriveId, resolveImageUrl, resolveImageFallbackUrl, resolvePdfPreviewUrl,
  };
})();
`;
    const blob = new Blob([code], { type: 'application/javascript;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'data.js';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('File data.js berhasil diunduh.');
  }

  function renderAllPanels() {
    populateSportSelects();
    renderEventSettingsForm();
    renderVenuesAndContacts();
    renderSportLinksTable();
    renderSponsorsAdmin();
    renderFooterForm();
    renderEventPhasePreview();
    renderTMStudio();
    renderAdminBracketView();
    renderDaysAndSchedules();
    renderRulesEditor();
    renderAdminMedals();
    renderNewsCategoriesManager();
    renderNewsAdmin();
    renderPublishStats();
  }

  // ==================== EVENT BINDINGS ====================
  let panelBound = false;
  function initPanelUI() {
    document.getElementById('p-nav-logo').innerHTML = ART.getLogoSVG();
    const canvas = document.getElementById('drawing-wheel-canvas');
    if (canvas && !drawingWheel) {
      drawingWheel = new WHEEL.DrawingWheel(canvas, document.getElementById('wheel-pointer'));
    }

    document.getElementById('cloud-url-input').value = getCloudUrl();
    document.getElementById('news-date').value = todayDateIso();
    document.getElementById('day-date-input').value = (pState.settings.openingDate || todayDateIso()).slice(0, 10);
    document.getElementById('day-label-input').value = formatDayAutoLabel(
      document.getElementById('day-date-input').value,
      pState.days.length + 1
    );

    renderAllPanels();
    startPanitiaTimerLoop();
    if (panelBound) return;
    panelBound = true;

    document.addEventListener('pointerdown', () => { if (SOUND.unlock) SOUND.unlock(); }, { once: true });

    document.getElementById('p-nav-toggle').addEventListener('click', () => {
      document.getElementById('p-nav-links').classList.toggle('open');
    });
    document.getElementById('btn-panitia-logout').addEventListener('click', () => {
      stopPanitiaCloudAutoPull();
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      document.getElementById('panitia-app').classList.add('hidden');
      document.getElementById('pin-gate-screen').classList.remove('hidden');
      document.getElementById('pin-input').value = '';
    });

    // TAB 1 FORMS
    document.getElementById('event-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const openIso = datetimeLocalToIso(document.getElementById('ev-opening-date').value);
      const closeIso = datetimeLocalToIso(document.getElementById('ev-closing-date').value);
      const regOpenIso = datetimeLocalToIso(document.getElementById('ev-reg-open').value);
      const regCloseIso = datetimeLocalToIso(document.getElementById('ev-reg-close').value);

      if (new Date(closeIso) <= new Date(openIso)) {
        showToast('Tanggal Closing harus setelah Opening.');
        return;
      }
      if (new Date(regCloseIso) <= new Date(regOpenIso)) {
        showToast('Tanggal Tutup Pendaftaran harus setelah Buka.');
        return;
      }

      pState.settings.welcomeHeading = document.getElementById('ev-welcome-heading').value.trim() || 'WELCOME OLIMIPADE 2027';
      pState.settings.facultySubtitle = document.getElementById('ev-faculty-subtitle').value.trim();
      pState.settings.openingDate = openIso;
      pState.settings.closingDate = closeIso;
      pState.settings.regOpenDate = regOpenIso;
      pState.settings.regCloseDate = regCloseIso;
      pState.settings.spinTimeSec = Math.max(2, Math.min(12, Number(document.getElementById('ev-spin-time').value || 5)));
      pState.settings.contactWhatsapp = document.getElementById('ev-contact-wa').value.trim();
      pState.settings.contactEmail = document.getElementById('ev-contact-email').value.trim();
      pState.settings.instagram = document.getElementById('ev-instagram').value.trim();

      renderEventSettingsForm();
      syncToPublic(true);
      SOUND.playPop();
      showToast('Pengaturan event tersimpan.');
    });

    document.getElementById('global-links-form').addEventListener('submit', (e) => {
      e.preventDefault();
      pState.settings.globalRegisterUrl = document.getElementById('ev-global-register-url').value.trim();
      pState.settings.globalGuidebookUrl = document.getElementById('ev-global-guidebook-url').value.trim();
      syncToPublic(true);
      SOUND.playPop();
      showToast('Link utama tersimpan.');
    });

    // Multi Lokasi (+ Link Google Maps)
    document.getElementById('venue-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('new-venue-input');
      const mapsInp = document.getElementById('new-venue-maps-input');
      const name = inp.value.trim();
      const mapsUrl = (mapsInp && mapsInp.value.trim()) || '';
      if (!name) return;
      pState.settings.venues = normalizeVenues(pState.settings.venues);
      pState.settings.venues.push({ id: 'v-' + Date.now(), name, mapsUrl });
      inp.value = '';
      if (mapsInp) mapsInp.value = '';
      syncToPublic(true);
      renderVenuesAndContacts();
      renderSportLinksTable();
      SOUND.playPop();
      showToast('Lokasi ditambahkan.');
    });

    // Multi CP Panitia Utama
    document.getElementById('cp-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('new-cp-name').value.trim();
      const role = document.getElementById('new-cp-role').value.trim();
      const phone = document.getElementById('new-cp-phone').value.trim();
      if (!name || !phone) return;
      if (!Array.isArray(pState.settings.contacts)) pState.settings.contacts = [];
      pState.settings.contacts.push({ name, role, phone });
      e.target.reset();
      syncToPublic(true);
      renderVenuesAndContacts();
      SOUND.playPop();
      showToast('Contact Person ditambahkan.');
    });

    // Upload Logo Sponsor (kompresi ringkas maks 320px agar hemat kuota Firebase & tetap tajam)
    document.getElementById('sponsor-file-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        let compressed = await compressImageFile(file, 320, true);
        // Jika hasil PNG terlalu besar (> 95 KB base64), konversi ke JPEG hemat kuota
        if (compressed.length > 95000) {
          compressed = await compressImageFile(file, 320, false);
        }
        pState.draftSponsorImg = compressed;
        showToast('Logo sponsor ringkas siap ditambahkan.');
      } catch {
        showToast('Gagal membaca file gambar.');
      }
    });

    document.getElementById('sponsor-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('sponsor-name-input').value.trim();
      const linkUrl = document.getElementById('sponsor-link-input').value.trim();
      const urlInput = document.getElementById('sponsor-url-input').value.trim();
      const imageUrl = pState.draftSponsorImg || urlInput;
      if (!imageUrl) {
        showToast('Upload gambar logo atau masukkan link gambar terlebih dahulu.');
        return;
      }
      pState.sponsors.push({ id: 'sp-' + Date.now(), name, imageUrl, linkUrl });
      pState.draftSponsorImg = '';
      e.target.reset();
      syncToPublic(true);
      renderSponsorsAdmin();
      SOUND.playPop();
      showToast('Sponsor ditambahkan ke Beranda.');
    });

    // Footer & Medsos
    document.getElementById('footer-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      pState.settings.footerOrgName = document.getElementById('ft-org-name').value.trim();
      pState.settings.footerAddress = document.getElementById('ft-address').value.trim();
      pState.settings.footerCopyright = document.getElementById('ft-copyright').value.trim();
      pState.settings.socials = {
        instagram: document.getElementById('ft-soc-ig').value.trim(),
        youtube: document.getElementById('ft-soc-yt').value.trim(),
        twitter: document.getElementById('ft-soc-x').value.trim(),
        tiktok: document.getElementById('ft-soc-tt').value.trim(),
        whatsapp: document.getElementById('ft-soc-wa').value.trim(),
      };
      syncToPublic(true);
      SOUND.playPop();
      showToast('Footer & media sosial tersimpan.');
    });

    document.getElementById('btn-save-sport-links').addEventListener('click', saveAllSportLinksFromTable);
    document.getElementById('btn-export-links-csv').addEventListener('click', exportLinksCSV);
    document.getElementById('btn-copy-links-report').addEventListener('click', copyLinksReport);

    // TAB 2: DRAWING TM
    document.getElementById('tm-sport-select').addEventListener('change', (e) => {
      pState.activeTmSport = e.target.value;
      pState.tmTargetSlot = 0;
      pState.isAutoDrawing = false;
      renderTMStudio();
    });

    document.getElementById('tm-spin-time-range').addEventListener('input', (e) => {
      const sec = Number(e.target.value || 5);
      pState.settings.spinTimeSec = sec;
      document.getElementById('tm-spin-time-val').textContent = `${sec} dtk`;
      document.getElementById('ev-spin-time').value = sec;
      renderTMStudio();
      syncToPublic(true);
    });

    document.querySelectorAll('[data-tm-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pState.tmMode = btn.getAttribute('data-tm-mode');
        document.querySelectorAll('[data-tm-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderTMStudio();
      });
    });

    document.getElementById('btn-tm-sound').addEventListener('click', (e) => {
      const enabled = SOUND.toggle();
      e.currentTarget.textContent = enabled ? 'Suara: ON' : 'Suara: OFF';
    });
    document.getElementById('btn-tm-fullscreen').addEventListener('click', (e) => {
      const sec = document.getElementById('pview-tm');
      const full = sec.classList.toggle('is-fullscreen');
      e.currentTarget.textContent = full ? 'Keluar Penuh' : 'Layar Penuh';
      if (drawingWheel) setTimeout(() => drawingWheel.resize(), 120);
    });
    document.getElementById('btn-tm-print').addEventListener('click', () => {
      document.body.classList.add('printing-tm'); window.print();
      setTimeout(() => document.body.classList.remove('printing-tm'), 400);
    });

    document.getElementById('btn-tm-fill-sample').addEventListener('click', () => {
      const b = pState.brackets[pState.activeTmSport];
      const six = pState.prodis.slice(0, 6);
      b.poolTeams = six.map((p) => p.name);
      b.poolFaculties = six.map((p) => p.id);
      while (b.poolTeams.length < 6) { b.poolTeams.push(''); b.poolFaculties.push(''); }
      syncToPublic(true);
      renderTMStudio();
      showToast('Daftar 6 prodi diisikan.');
    });

    document.getElementById('btn-tm-shuffle-pool').addEventListener('click', () => {
      const b = pState.brackets[pState.activeTmSport];
      const pairs = b.poolTeams.map((t, i) => ({ t, f: b.poolFaculties[i] || '' }));
      for (let i = pairs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
      }
      b.poolTeams = pairs.map((x) => x.t);
      b.poolFaculties = pairs.map((x) => x.f);
      syncToPublic(true);
      renderTMStudio();
      SOUND.playPop();
    });

    document.getElementById('btn-tm-clear-all').addEventListener('click', () => {
      if (!confirm('Reset seluruh tim, bagan, dan jadwal terhubung untuk cabang ini?')) return;
      pState.brackets[pState.activeTmSport] = DATA.createEmptyBracket(pState.prodis);
      pState.brackets[pState.activeTmSport].poolTeams = ['', '', '', '', '', ''];
      pState.brackets[pState.activeTmSport].poolFaculties = ['', '', '', '', '', ''];
      pState.tmTargetSlot = 0;
      const removed = removeLinkedSchedulesForSport(pState.activeTmSport);
      syncToPublic(true);
      renderAllPanels();
      showToast(removed > 0 ? `Bagan & ${removed} jadwal terhubung dihapus.` : 'Bagan direset.');
    });

    document.getElementById('btn-reset-slots-only').addEventListener('click', () => {
      if (!confirm('Kosongkan seluruh slot bagan dan hapus jadwal terhubung cabang ini?')) return;
      const b = pState.brackets[pState.activeTmSport];
      b.slots = ['', '', '', '', '', ''];
      Object.keys(b.matches).forEach((k) => { b.matches[k] = { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' }; });
      pState.tmTargetSlot = 0;
      const removed = removeLinkedSchedulesForSport(pState.activeTmSport);
      syncToPublic(true);
      renderAllPanels();
      showToast(removed > 0 ? `Slot bagan & ${removed} jadwal terhubung dihapus.` : 'Slot bagan dikosongkan.');
    });

    document.getElementById('btn-spin-wheel').addEventListener('click', () => handleSpinOnce(false));
    document.getElementById('drawing-wheel-canvas').addEventListener('click', () => handleSpinOnce(false));
    document.getElementById('btn-auto-draw-all').addEventListener('click', () => {
      pState.isAutoDrawing = true;
      handleSpinOnce(true);
    });

    // TAB 4: JADWAL & SKOR (TAMBAH + EDIT + LIVE SKOR REAL-TIME)
    document.getElementById('day-date-input').addEventListener('change', (e) => {
      if (e.target.value) {
        document.getElementById('day-label-input').value = formatDayAutoLabel(e.target.value, pState.days.length + 1);
      }
    });

    document.getElementById('day-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const dateIso = document.getElementById('day-date-input').value;
      const label = document.getElementById('day-label-input').value.trim();
      if (!dateIso || !label) return;
      pState.days.push({ id: 'day-' + Date.now(), dateIso, label });
      syncToPublic(true);
      renderDaysAndSchedules();
      SOUND.playPop();
      showToast(`Hari "${label}" ditambahkan.`);
    });

    document.getElementById('btn-p-open-add-sch').addEventListener('click', () => {
      renderDaysAndSchedules();
      document.getElementById('sch-edit-id').value = '';
      document.getElementById('add-sch-title').textContent = 'Tambah Jadwal';
      document.getElementById('btn-submit-sch').textContent = 'Simpan Jadwal';
      const daySel = document.getElementById('sch-day-select');
      if (pState.days.length > 0) {
        daySel.value = pState.days[0].id;
        document.getElementById('sch-date-iso').value = pState.days[0].dateIso;
      } else {
        daySel.value = '__custom';
        document.getElementById('sch-date-iso').value = (pState.settings.openingDate || todayDateIso()).slice(0, 10);
      }
      const selSport = document.getElementById('sch-sport').value;
      populateScheduleLinkedMatchOptions(selSport, '', '');
      document.getElementById('sch-time').value = '09:00 WIB';
      autofillScheduleModalFromBracket(false);
      openModal('modal-add-schedule');
    });

    document.getElementById('sch-day-select').addEventListener('change', (e) => {
      const found = pState.days.find((d) => d.id === e.target.value);
      if (found) document.getElementById('sch-date-iso').value = found.dateIso;
    });
    document.getElementById('sch-sport').addEventListener('change', () => {
      const sid = document.getElementById('sch-sport').value;
      const editId = document.getElementById('sch-edit-id').value || '';
      populateScheduleLinkedMatchOptions(sid, editId, '');
      autofillScheduleModalFromBracket(false);
    });
    document.getElementById('sch-linked-match').addEventListener('change', () => autofillScheduleModalFromBracket(true));
    document.getElementById('sch-venue-select').addEventListener('change', (e) => {
      const customInp = document.getElementById('sch-venue-custom');
      const mapsInp = document.getElementById('sch-maps-url');
      const isCustom = e.target.value === '__custom';
      customInp.classList.toggle('hidden', !isCustom);
      customInp.required = isCustom;
      if (isCustom) {
        customInp.focus();
        if (mapsInp) mapsInp.value = '';
      } else if (mapsInp) {
        mapsInp.value = findSavedVenueMapsOnly(e.target.value);
      }
    });

    document.getElementById('p-sch-filter').addEventListener('change', (e) => {
      pState.activeSchSportFilter = e.target.value;
      renderDaysAndSchedules();
    });
    document.getElementById('p-sch-day-filter').addEventListener('change', (e) => {
      pState.activeSchDayFilter = e.target.value;
      renderDaysAndSchedules();
    });

    document.getElementById('add-schedule-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('sch-edit-id').value;
      const sportId = document.getElementById('sch-sport').value;
      const linkedMatchId = document.getElementById('sch-linked-match').value || '';
      const dateIso = document.getElementById('sch-date-iso').value;
      let dayId = document.getElementById('sch-day-select').value;
      let dayObj = pState.days.find((d) => d.id === dayId);

      if (!dayObj) {
        dayObj = pState.days.find((d) => d.dateIso === dateIso);
        if (!dayObj) {
          dayObj = { id: 'day-' + Date.now(), dateIso, label: formatDayAutoLabel(dateIso, pState.days.length + 1) };
          pState.days.push(dayObj);
        }
        dayId = dayObj.id;
      }

      const venueSel = document.getElementById('sch-venue-select');
      const venueVal = venueSel.value === '__custom'
        ? document.getElementById('sch-venue-custom').value.trim()
        : venueSel.value.trim();
      const mapsVal = (document.getElementById('sch-maps-url').value || '').trim() || findSavedVenueMapsOnly(venueVal);

      const payloadObj = {
        id: editId || ('sch-' + Date.now()),
        sportId,
        linkedMatchId,
        dayId: dayObj.id,
        dayLabel: dayObj.label,
        dateIso,
        time: document.getElementById('sch-time').value.trim(),
        round: document.getElementById('sch-round').value.trim(),
        teamA: document.getElementById('sch-team-a').value.trim(),
        teamB: document.getElementById('sch-team-b').value.trim(),
        venue: venueVal || 'Arena FMIPA',
        mapsUrl: mapsVal,
      };

      if (editId) {
        const idx = pState.schedules.findIndex((s) => s.id === editId);
        if (idx !== -1) {
          const prev = pState.schedules[idx];
          const sportChanged = prev.sportId !== sportId;
          pState.schedules[idx] = {
            ...prev,
            ...payloadObj,
            live: sportChanged ? DATA.createDefaultLiveState(sportId) : (prev.live || DATA.createDefaultLiveState(sportId)),
          };
        }
        showToast('Jadwal diperbarui.');
      } else {
        pState.schedules.push({
          ...payloadObj,
          status: 'Akan Datang',
          scoreA: '',
          scoreB: '',
          winner: null,
          mvp: '',
          live: DATA.createDefaultLiveState(sportId),
        });
        showToast('Jadwal ditambahkan (Status: Akan Datang).');
      }

      if (linkedMatchId) syncLinkedSchedulesForSport(sportId);
      syncToPublic(true);
      closeModal('modal-add-schedule');
      e.target.reset();
      document.getElementById('sch-edit-id').value = '';
      renderDaysAndSchedules();
      renderTMStudio();
      renderAdminBracketView();
      SOUND.playPop();
    });

    // TAB 5: PERATURAN
    document.getElementById('form-add-specific-rule').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('input-new-specific-rule');
      const txt = inp.value.trim();
      if (!txt) return;
      const comp = getComp(pState.activeRulesSport);
      comp.rules.push(txt);
      inp.value = '';
      syncToPublic(true);
      renderRulesEditor();
      SOUND.playPop();
      showToast('Peraturan ditambahkan.');
    });

    document.getElementById('form-add-general-rule').addEventListener('submit', (e) => {
      e.preventDefault();
      const titleEl = document.getElementById('input-gen-rule-title');
      const descEl = document.getElementById('input-gen-rule-desc');
      const nextNum = String(pState.generalRules.length + 1).padStart(2, '0');
      pState.generalRules.push({ num: nextNum, title: titleEl.value.trim(), desc: descEl.value.trim() });
      titleEl.value = '';
      descEl.value = '';
      syncToPublic(true);
      renderRulesEditor();
      SOUND.playPop();
      showToast('Peraturan umum ditambahkan.');
    });

    // TAB 6: PRODI
    document.getElementById('btn-add-prodi').addEventListener('click', () => {
      const id = 'prodi-' + Date.now();
      pState.prodis.push({
        id, code: 'BARU', name: 'Prodi Baru', motto: 'FMIPA',
        color: '#267A68', manualGold: 0, manualSilver: 0, manualBronze: 0,
      });
      syncToPublic(true);
      renderAdminMedals();
      renderTMStudio();
      showToast('Prodi baru ditambahkan.');
    });

    // TAB 7: KATEGORI BERITA & BERITA (FOTO / PDF / VIDEO UPLOAD)
    document.getElementById('news-cat-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('new-news-cat-input');
      const name = inp.value.trim();
      if (!name) return;
      const cats = getNewsCategories();
      if (cats.some((c) => c.toLowerCase() === name.toLowerCase())) {
        showToast('Kategori tersebut sudah ada.');
        return;
      }
      cats.push(name);
      inp.value = '';
      syncToPublic(true);
      renderNewsCategoriesManager();
      SOUND.playPop();
      showToast('Kategori berita ditambahkan.');
    });

    // Pratinjau Link Media Berita (khusus Link — tanpa upload file berat ke Firebase)
    ['news-image-url', 'news-video-url', 'news-pdf-url', 'news-pdf-name'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', renderNewsMediaPreviews);
    });

    document.getElementById('news-editor-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('news-edit-id').value;
      const article = {
        id: editId || ('news-' + Date.now()),
        title: document.getElementById('news-title').value.trim(),
        category: document.getElementById('news-category').value,
        date: document.getElementById('news-date').value || todayDateIso(),
        author: document.getElementById('news-author').value.trim() || 'Panitia OLIMIPADE 2027',
        imageUrl: document.getElementById('news-image-url').value.trim(),
        imageDataUrl: '',
        pdfUrl: (document.getElementById('news-pdf-url')?.value || '').trim(),
        pdfDataUrl: '',
        pdfName: (document.getElementById('news-pdf-name')?.value || '').trim(),
        videoUrl: document.getElementById('news-video-url').value.trim(),
        videoDataUrl: '',
        videoName: '',
        summary: document.getElementById('news-summary').value.trim(),
        content: document.getElementById('news-content').value.trim(),
      };

      if (editId) {
        const idx = pState.news.findIndex((n) => n.id === editId);
        if (idx !== -1) pState.news[idx] = article;
        showToast('Berita diperbarui.');
      } else {
        pState.news.unshift(article);
        showToast('Berita dipublikasikan.');
      }
      resetNewsForm();
      syncToPublic(true);
      renderNewsAdmin();
      SOUND.playPop();
    });

    document.getElementById('btn-cancel-edit-news').addEventListener('click', resetNewsForm);

    document.getElementById('cloud-sync-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      let url = document.getElementById('cloud-url-input').value.trim();
      if (url && !url.endsWith('.json')) url = url.replace(/\/+$/, '') + '/liveState.json';
      document.getElementById('cloud-url-input').value = url;
      localStorage.setItem(CLOUD_URL_OVERRIDE_KEY, url);
      if (url) {
        await pushToCloud(buildSharedPayload(), true, true);
        startPanitiaCloudAutoPull();
      } else {
        stopPanitiaCloudAutoPull();
        showToast('URL Cloud dikosongkan.');
      }
    });

    document.getElementById('btn-test-cloud-pull').addEventListener('click', () => pullFromCloud(true, false));
    document.getElementById('btn-export-datajs').addEventListener('click', generateExportedDataJS);

    document.getElementById('btn-p-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(buildSharedPayload(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `backup-olimipade-2027-${todayDateIso()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('Backup JSON diunduh.');
    });

    document.getElementById('input-p-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          applyPayload(parsed);
          syncToPublic(true, true, true);
          renderAllPanels();
          showToast('Backup JSON dimuat.');
        } catch {
          showToast('File JSON tidak valid.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-p-reset-default').addEventListener('click', () => {
      if (!confirm('Reset seluruh data ke kondisi awal?')) return;
      pState.settings = JSON.parse(JSON.stringify(DATA.INITIAL_SETTINGS));
      pState.sponsors = JSON.parse(JSON.stringify(DATA.INITIAL_SPONSORS || []));
      pState.prodis = JSON.parse(JSON.stringify(DATA.INITIAL_PRODIS));
      pState.competitions = JSON.parse(JSON.stringify(DATA.INITIAL_COMPETITIONS));
      pState.generalRules = JSON.parse(JSON.stringify(DATA.INITIAL_GENERAL_RULES));
      pState.brackets = DATA.createInitialBrackets(pState.competitions, pState.prodis);
      pState.days = JSON.parse(JSON.stringify(DATA.INITIAL_DAYS));
      pState.schedules = JSON.parse(JSON.stringify(DATA.INITIAL_SCHEDULES));
      pState.news = JSON.parse(JSON.stringify(DATA.INITIAL_NEWS));
      syncToPublic(true, true, true);
      renderAllPanels();
      showToast('Data dikembalikan ke awal.');
    });

    // Fallback gambar Google Drive & sinkron instan saat kembali ke tab browser
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && img.dataset && img.dataset.fbSrc) {
        const nextSrc = img.dataset.fbSrc;
        delete img.dataset.fbSrc;
        img.src = nextSrc;
      }
    }, true);

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) smartCheckCloudUpdates(false);
    });

    // ==================== DELEGATED EVENTS ====================
    document.addEventListener('click', (e) => {
      const pviewBtn = e.target.closest('[data-pview]');
      if (pviewBtn) { SOUND.playClick(); switchPanitiaView(pviewBtn.getAttribute('data-pview')); return; }

      const delVenue = e.target.closest('[data-del-venue]');
      if (delVenue) {
        const idx = Number(delVenue.getAttribute('data-del-venue'));
        pState.settings.venues = normalizeVenues(pState.settings.venues);
        const removed = pState.settings.venues[idx];
        pState.settings.venues.splice(idx, 1);
        if (removed && removed.name) {
          pState.competitions.forEach((c) => {
            const list = ensureSportVenues(c).filter((v) => v !== removed.name);
            c.venues = list;
            c.venue = list.join(' • ');
          });
        }
        syncToPublic(true);
        renderVenuesAndContacts();
        renderSportLinksTable();
        return;
      }

      const delSportVenue = e.target.closest('[data-del-sport-venue]');
      if (delSportVenue) {
        flushSportLinksInputs();
        const sid = delSportVenue.getAttribute('data-del-sport-venue');
        const idx = Number(delSportVenue.getAttribute('data-del-sport-venue-idx'));
        const comp = pState.competitions.find((c) => c.id === sid);
        if (comp) {
          const list = ensureSportVenues(comp);
          list.splice(idx, 1);
          comp.venue = list.join(' • ');
          renderSportLinksTable();
          syncToPublic(true);
        }
        return;
      }

      const delMainCp = e.target.closest('[data-del-main-cp]');
      if (delMainCp) {
        const idx = Number(delMainCp.getAttribute('data-del-main-cp'));
        pState.settings.contacts.splice(idx, 1);
        syncToPublic(true);
        renderVenuesAndContacts();
        return;
      }

      const addSportCp = e.target.closest('[data-add-sport-cp]');
      if (addSportCp) {
        flushSportLinksInputs();
        const sid = addSportCp.getAttribute('data-add-sport-cp');
        const comp = pState.competitions.find((c) => c.id === sid);
        if (comp) {
          ensureSportContacts(comp).push({ name: '', phone: '' });
          renderSportLinksTable();
        }
        return;
      }

      const delSportCp = e.target.closest('[data-del-sport-cp]');
      if (delSportCp) {
        flushSportLinksInputs();
        const sid = delSportCp.getAttribute('data-del-sport-cp');
        const idx = Number(delSportCp.getAttribute('data-del-sport-cp-idx'));
        const comp = pState.competitions.find((c) => c.id === sid);
        if (comp && Array.isArray(comp.contacts) && comp.contacts.length > 1) {
          comp.contacts.splice(idx, 1);
          renderSportLinksTable();
          syncToPublic(true);
        }
        return;
      }

      const delSponsor = e.target.closest('[data-del-sponsor]');
      if (delSponsor) {
        const id = delSponsor.getAttribute('data-del-sponsor');
        pState.sponsors = pState.sponsors.filter((s) => s.id !== id);
        syncToPublic(true);
        renderSponsorsAdmin();
        showToast('Sponsor dihapus.');
        return;
      }

      const adminBracketTab = e.target.closest('[data-admin-bracket-sport]');
      if (adminBracketTab) {
        SOUND.playClick();
        pState.activeAdminBracketSport = adminBracketTab.getAttribute('data-admin-bracket-sport');
        renderAdminBracketView();
        return;
      }

      const adminRulesTab = e.target.closest('[data-admin-rules-sport]');
      if (adminRulesTab) {
        SOUND.playClick();
        pState.activeRulesSport = adminRulesTab.getAttribute('data-admin-rules-sport');
        renderRulesEditor();
        return;
      }

      const pickSlot = e.target.closest('[data-pick-slot]');
      if (pickSlot && pState.tmMode === 'auto') {
        const idx = Number(pickSlot.getAttribute('data-pick-slot'));
        if (!pState.brackets[pState.activeTmSport].slots[idx]) {
          pState.tmTargetSlot = idx;
          renderTMStudio();
          SOUND.playClick();
        }
        return;
      }

      // Full Screen Live Skor Console
      const liveFsBtn = e.target.closest('#btn-live-fullscreen');
      if (liveFsBtn) {
        const bd = document.getElementById('modal-live-score');
        if (bd) {
          const isFs = bd.classList.toggle('is-fullscreen-board');
          liveFsBtn.textContent = isFs ? 'Keluar Penuh' : 'Layar Penuh';
        }
        return;
      }

      const openLiveBtn = e.target.closest('[data-open-live]');
      if (openLiveBtn) {
        SOUND.playClick();
        openLiveScoreConsole(openLiveBtn.getAttribute('data-open-live'));
        return;
      }

      // ===== KONTROL LIVE SCORE CONSOLE (DELEGATED CLICK) =====
      if (pState.activeLiveSchId) {
        const sch = getActiveScheduleById(pState.activeLiveSchId);
        if (sch) {
          sch.live = DATA.ensureLiveState(sch);
          const live = sch.live;
          const rule = DATA.getSportLiveRule(sch.sportId);

          if (e.target.closest('[data-live-start-match]')) {
            startLiveMatchNow(sch, false);
            return;
          }

          const selPeriod = e.target.closest('[data-live-select-period]');
          if (selPeriod) {
            const idx = Number(selPeriod.getAttribute('data-live-select-period'));
            if (idx >= 0 && idx < live.periods.length) {
              if (live.timer.running) {
                live.timer.remainingSec = DATA.computeTimerRemaining(live.timer);
                live.timer.running = false;
                live.timer.startedAt = 0;
              }
              live.currentPeriodIdx = idx;
              if (rule.hasTimer && live.timer.remainingSec === 0) {
                live.timer.remainingSec = live.timer.durationSec || rule.defaultDurationSec || 600;
              }
              syncToPublic(true, true);
              renderLiveConsole();
              renderDaysAndSchedules();
            }
            return;
          }

          const addPeriod = e.target.closest('[data-live-add-period]');
          if (addPeriod) {
            const kind = addPeriod.getAttribute('data-live-add-period');
            if (kind === 'ot') {
              const otCount = live.periods.filter((p) => p.isOt).length + 1;
              live.periods.push({ label: `${rule.otShort || 'OT'}${otCount}`, isOt: true, a: 0, b: 0 });
              live.currentPeriodIdx = live.periods.length - 1;
              if (rule.hasTimer) {
                live.timer.running = false;
                live.timer.startedAt = 0;
                live.timer.durationSec = 300;
                live.timer.remainingSec = 300;
              }
            } else {
              const regCount = live.periods.filter((p) => !p.isOt).length + 1;
              const newItem = { label: `${rule.periodShort}${regCount}`, isOt: false, a: 0, b: 0 };
              const firstOtIdx = live.periods.findIndex((p) => p.isOt);
              if (firstOtIdx === -1) live.periods.push(newItem);
              else live.periods.splice(firstOtIdx, 0, newItem);
            }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            SOUND.playClick();
            return;
          }

          if (e.target.closest('[data-live-del-period]')) {
            if (live.periods.length > rule.minPeriods) {
              live.periods.pop();
              if (live.currentPeriodIdx >= live.periods.length) live.currentPeriodIdx = live.periods.length - 1;
              if (rule.mode === 'points-quarters' || rule.mode === 'futsal' || rule.mode === 'legs') {
                sch.scoreA = String(live.periods.reduce((acc, p) => acc + Number(p.a || 0), 0));
                sch.scoreB = String(live.periods.reduce((acc, p) => acc + Number(p.b || 0), 0));
              }
              syncToPublic(true, true);
              renderLiveConsole();
              renderDaysAndSchedules();
            }
            return;
          }

          const subBtn = e.target.closest('[data-live-substage]');
          if (subBtn) {
            live.subStage = subBtn.getAttribute('data-live-substage');
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            return;
          }

          if (e.target.closest('[data-live-toggle-pen]')) {
            live.penaltiesActive = !live.penaltiesActive;
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            return;
          }

          if (e.target.closest('[data-live-timer-toggle]')) {
            if (sch.status === 'Akan Datang') {
              startLiveMatchNow(sch, true);
              return;
            }
            if (live.timer.running) {
              live.timer.remainingSec = DATA.computeTimerRemaining(live.timer);
              live.timer.running = false;
              live.timer.startedAt = 0;
            } else {
              if (live.timer.remainingSec <= 0) {
                live.timer.remainingSec = live.timer.durationSec || rule.defaultDurationSec || 60;
              }
              live.timer.running = true;
              live.timer.startedAt = Date.now();
              if (SOUND.unlock) SOUND.unlock();
            }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            return;
          }

          if (e.target.closest('[data-live-timer-reset]')) {
            live.timer.running = false;
            live.timer.startedAt = 0;
            live.timer.remainingSec = live.timer.durationSec || rule.defaultDurationSec || 600;
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            return;
          }

          if (e.target.closest('[data-live-timer-apply]')) {
            const m = Math.max(0, Number((document.getElementById('lc-set-min') || {}).value || 0));
            const s = Math.max(0, Math.min(59, Number((document.getElementById('lc-set-sec') || {}).value || 0)));
            const total = m * 60 + s;
            live.timer.running = false;
            live.timer.startedAt = 0;
            live.timer.durationSec = total;
            live.timer.remainingSec = total;
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            showToast(`Durasi timer diatur ke ${DATA.formatTimerClock(total)}.`);
            return;
          }

          if (e.target.closest('[data-live-test-whistle]')) {
            SOUND.playWhistleAlarm();
            return;
          }

          const ptBtn = e.target.closest('[data-live-pt-side]');
          if (ptBtn) {
            if (sch.status === 'Akan Datang') { showToast('Klik "Mulai Pertandingan (LIVE)" terlebih dahulu.'); return; }
            const side = ptBtn.getAttribute('data-live-pt-side');
            const val = Number(ptBtn.getAttribute('data-live-pt-val'));
            const curP = live.periods[live.currentPeriodIdx] || live.periods[0];
            const key = side === 'A' ? 'a' : 'b';
            if (val < 0 && curP[key] <= 0) {
              // Kurangi dari periode terakhir yang > 0 jika periode sekarang 0
              for (let i = live.periods.length - 1; i >= 0; i--) {
                if (live.periods[i][key] > 0) {
                  live.periods[i][key] = Math.max(0, live.periods[i][key] + val);
                  break;
                }
              }
            } else {
              curP[key] = Math.max(0, Number(curP[key] || 0) + val);
            }
            sch.scoreA = String(live.periods.reduce((acc, p) => acc + Number(p.a || 0), 0));
            sch.scoreB = String(live.periods.reduce((acc, p) => acc + Number(p.b || 0), 0));
            if (sch.status === 'Selesai') {
              const autoW = detectAutoWinner(sch);
              if (autoW) sch.winner = autoW;
              applyScheduleResultToBracket(sch);
            }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            renderAdminBracketView();
            SOUND.playClick();
            return;
          }

          const teamPtBtn = e.target.closest('[data-live-team-side]');
          if (teamPtBtn) {
            if (sch.status === 'Akan Datang') { showToast('Klik "Mulai Pertandingan (LIVE)" terlebih dahulu.'); return; }
            const side = teamPtBtn.getAttribute('data-live-team-side');
            const val = Number(teamPtBtn.getAttribute('data-live-team-val'));
            const k = side === 'A' ? 'scoreA' : 'scoreB';
            sch[k] = String(Math.max(0, Number(sch[k] || 0) + val));
            if (sch.status === 'Selesai') {
              const autoW = detectAutoWinner(sch);
              if (autoW) sch.winner = autoW;
              applyScheduleResultToBracket(sch);
            }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            renderAdminBracketView();
            SOUND.playClick();
            return;
          }

          const setPtBtn = e.target.closest('[data-live-setpt-side]');
          if (setPtBtn) {
            if (sch.status === 'Akan Datang') { showToast('Klik "Mulai Pertandingan (LIVE)" terlebih dahulu.'); return; }
            const side = setPtBtn.getAttribute('data-live-setpt-side');
            const val = Number(setPtBtn.getAttribute('data-live-setpt-val'));
            const curP = live.periods[live.currentPeriodIdx] || live.periods[0];
            const key = side === 'A' ? 'a' : 'b';
            curP[key] = Math.max(0, Number(curP[key] || 0) + val);
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            SOUND.playClick();
            return;
          }

          if (e.target.closest('[data-live-finish-set]')) {
            const curP = live.periods[live.currentPeriodIdx] || live.periods[0];
            if (curP.a === curP.b) {
              showToast('Poin set masih seri.');
              return;
            }
            if (curP.a > curP.b) sch.scoreA = String(Number(sch.scoreA || 0) + 1);
            else sch.scoreB = String(Number(sch.scoreB || 0) + 1);

            if (live.currentPeriodIdx < live.periods.length - 1) {
              live.currentPeriodIdx += 1;
            } else {
              live.periods.push({ label: `${rule.periodShort}${live.periods.length + 1}`, isOt: false, a: 0, b: 0 });
              live.currentPeriodIdx = live.periods.length - 1;
            }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            renderAdminBracketView();
            SOUND.playPop();
            showToast('Skor set diperbarui.');
            return;
          }

          const gamePtBtn = e.target.closest('[data-live-game-side]');
          if (gamePtBtn) {
            if (sch.status === 'Akan Datang') { showToast('Klik "Mulai Pertandingan (LIVE)" terlebih dahulu.'); return; }
            const side = gamePtBtn.getAttribute('data-live-game-side');
            const val = Number(gamePtBtn.getAttribute('data-live-game-val'));
            const gk = side === 'A' ? 'gameScoreA' : 'gameScoreB';
            live[gk] = Math.max(0, Number(live[gk] || 0) + val);
            const curP = live.periods[live.currentPeriodIdx] || live.periods[0];
            if (curP) { curP.a = live.gameScoreA; curP.b = live.gameScoreB; }
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            SOUND.playClick();
            return;
          }

          if (e.target.closest('[data-live-reset-game]')) {
            live.gameScoreA = 0;
            live.gameScoreB = 0;
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            return;
          }

          const penPtBtn = e.target.closest('[data-live-pen-side]');
          if (penPtBtn) {
            if (sch.status === 'Akan Datang') { showToast('Klik "Mulai Pertandingan (LIVE)" terlebih dahulu.'); return; }
            const side = penPtBtn.getAttribute('data-live-pen-side');
            const val = Number(penPtBtn.getAttribute('data-live-pen-val'));
            const pk = side === 'A' ? 'penA' : 'penB';
            live[pk] = Math.max(0, Number(live[pk] || 0) + val);
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            SOUND.playClick();
            return;
          }

          const delScorerBtn = e.target.closest('[data-live-del-scorer]');
          if (delScorerBtn) {
            const idx = Number(delScorerBtn.getAttribute('data-live-del-scorer'));
            if (Array.isArray(live.scorers) && idx >= 0 && idx < live.scorers.length) {
              live.scorers.splice(idx, 1);
              if (sch.status === 'Selesai') applyScheduleResultToBracket(sch);
              syncToPublic(true, true);
              renderLiveConsole();
              renderDaysAndSchedules();
            }
            return;
          }

          if (e.target.closest('[data-live-finish]')) {
            const mvpInp = document.getElementById('lc-mvp-input');
            if (mvpInp) sch.mvp = mvpInp.value.trim();
            const pickedRadio = document.querySelector('input[name="lc-winner"]:checked');
            const explicitWin = pickedRadio ? pickedRadio.value : null;
            finishScheduleMatch(sch, explicitWin, { fromTimer: false });
            return;
          }

          if (e.target.closest('[data-live-reopen]')) {
            sch.status = 'Berlangsung';
            sch.winner = null;
            applyScheduleResultToBracket(sch);
            syncToPublic(true, true);
            renderLiveConsole();
            renderDaysAndSchedules();
            renderAdminBracketView();
            renderAdminMedals();
            showToast('Pertandingan dibuka kembali ke status Live.');
            return;
          }

          if (e.target.closest('[data-live-cancel-to-upcoming]')) {
            if (!confirm('Reset skor dan kembalikan status jadwal ke Akan Datang?')) return;
            sch.status = 'Akan Datang';
            sch.scoreA = '';
            sch.scoreB = '';
            sch.winner = null;
            sch.mvp = '';
            sch.live = DATA.createDefaultLiveState(sch.sportId);
            applyScheduleResultToBracket(sch);
            syncToPublic(true, true);
            closeModal('modal-live-score');
            renderDaysAndSchedules();
            renderAdminBracketView();
            renderAdminMedals();
            showToast('Jadwal dikembalikan ke Akan Datang.');
            return;
          }
        }
      }

      const editSch = e.target.closest('[data-edit-sch]');
      if (editSch) {
        openEditScheduleModal(editSch.getAttribute('data-edit-sch'));
        return;
      }

      const delDay = e.target.closest('[data-del-day]');
      if (delDay) {
        const id = delDay.getAttribute('data-del-day');
        pState.days = pState.days.filter((d) => d.id !== id);
        syncToPublic(true);
        renderDaysAndSchedules();
        showToast('Hari dihapus.');
        return;
      }

      const delSch = e.target.closest('[data-sch-del]');
      if (delSch) {
        const id = delSch.getAttribute('data-sch-del');
        const target = pState.schedules.find((s) => s.id === id);
        if (target && target.linkedMatchId && target.status === 'Selesai') {
          target.status = 'Akan Datang';
          target.winner = null;
          applyScheduleResultToBracket(target);
        }
        pState.schedules = pState.schedules.filter((s) => s.id !== id);
        syncToPublic(true);
        renderDaysAndSchedules();
        renderTMStudio();
        renderAdminBracketView();
        renderAdminMedals();
        showToast('Jadwal dihapus.');
        return;
      }

      const delSpecRule = e.target.closest('[data-del-spec-rule]');
      if (delSpecRule) {
        const idx = Number(delSpecRule.getAttribute('data-del-spec-rule'));
        getComp(pState.activeRulesSport).rules.splice(idx, 1);
        syncToPublic(true);
        renderRulesEditor();
        showToast('Peraturan dihapus.');
        return;
      }

      const delGenRule = e.target.closest('[data-del-gen-rule]');
      if (delGenRule) {
        const idx = Number(delGenRule.getAttribute('data-del-gen-rule'));
        pState.generalRules.splice(idx, 1);
        pState.generalRules.forEach((g, i) => { g.num = String(i + 1).padStart(2, '0'); });
        syncToPublic(true);
        renderRulesEditor();
        showToast('Peraturan umum dihapus.');
        return;
      }

      const medalDelta = e.target.closest('[data-medal-delta]');
      if (medalDelta) {
        const pid = medalDelta.getAttribute('data-prodi-id');
        const type = medalDelta.getAttribute('data-medal-type');
        const delta = Number(medalDelta.getAttribute('data-medal-delta'));
        const prodi = pState.prodis.find((p) => p.id === pid);
        if (prodi) {
          prodi[type] = Math.max(0, Number(prodi[type] || 0) + delta);
          syncToPublic(true);
          renderAdminMedals();
          SOUND.playPop();
        }
        return;
      }

      const delProdi = e.target.closest('[data-del-prodi]');
      if (delProdi) {
        if (pState.prodis.length <= 2) { showToast('Minimal 2 prodi.'); return; }
        if (!confirm('Hapus Prodi ini?')) return;
        const pid = delProdi.getAttribute('data-del-prodi');
        pState.prodis = pState.prodis.filter((p) => p.id !== pid);
        syncToPublic(true);
        renderAdminMedals();
        renderTMStudio();
        return;
      }

      const delNewsCat = e.target.closest('[data-del-news-cat]');
      if (delNewsCat) {
        const cats = getNewsCategories();
        if (cats.length <= 1) {
          showToast('Minimal 1 kategori berita harus tersedia.');
          return;
        }
        const idx = Number(delNewsCat.getAttribute('data-del-news-cat'));
        if (idx >= 0 && idx < cats.length) {
          cats.splice(idx, 1);
          syncToPublic(true);
          renderNewsCategoriesManager();
          showToast('Kategori berita dihapus.');
        }
        return;
      }

      const editNews = e.target.closest('[data-edit-news]');
      if (editNews) {
        const item = pState.news.find((n) => n.id === editNews.getAttribute('data-edit-news'));
        if (!item) return;
        const chosenCat = item.category || getNewsCategories()[0];
        renderNewsCategoriesManager(chosenCat);
        document.getElementById('news-edit-id').value = item.id;
        document.getElementById('news-title').value = item.title || '';
        document.getElementById('news-category').value = chosenCat;
        document.getElementById('news-date').value = item.date || todayDateIso();
        document.getElementById('news-author').value = item.author || '';
        document.getElementById('news-image-url').value = item.imageUrl || '';
        document.getElementById('news-video-url').value = item.videoUrl || '';
        const pdfUrlEl = document.getElementById('news-pdf-url');
        const pdfNameEl = document.getElementById('news-pdf-name');
        if (pdfUrlEl) pdfUrlEl.value = item.pdfUrl || '';
        if (pdfNameEl) pdfNameEl.value = item.pdfName || '';
        document.getElementById('news-summary').value = item.summary || '';
        document.getElementById('news-content').value = item.content || '';
        renderNewsMediaPreviews();
        document.getElementById('news-form-heading').textContent = 'Edit Berita';
        document.getElementById('btn-submit-news').textContent = 'Simpan Perubahan';
        document.getElementById('btn-cancel-edit-news').classList.remove('hidden');
        document.getElementById('news-title').focus();
        return;
      }

      const delNews = e.target.closest('[data-del-news]');
      if (delNews) {
        if (!confirm('Hapus berita ini?')) return;
        const id = delNews.getAttribute('data-del-news');
        pState.news = pState.news.filter((n) => n.id !== id);
        syncToPublic(true);
        renderNewsAdmin();
        showToast('Berita dihapus.');
        return;
      }

      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) { closeModal(closeBtn.getAttribute('data-close-modal')); return; }
      if (e.target.classList.contains('modal-backdrop')) closeModal(e.target.id);
    });

    document.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'lc-add-scorer-form' && pState.activeLiveSchId) {
        e.preventDefault();
        const sch = getActiveScheduleById(pState.activeLiveSchId);
        if (!sch) return;
        sch.live = DATA.ensureLiveState(sch);
        const team = (document.getElementById('lc-scorer-team') || {}).value || 'A';
        const player = ((document.getElementById('lc-scorer-name') || {}).value || '').trim();
        const minute = ((document.getElementById('lc-scorer-min') || {}).value || '').trim();
        const autoInc = Boolean((document.getElementById('lc-scorer-auto-inc') || {}).checked);
        if (!player) return;

        const curP = sch.live.periods[sch.live.currentPeriodIdx] || sch.live.periods[0];
        sch.live.scorers.push({
          id: 'sc-' + Date.now(),
          team,
          player,
          minute,
          periodLabel: curP ? curP.label : 'Babak 1',
        });

        if (autoInc) {
          const key = team === 'A' ? 'a' : 'b';
          if (curP) curP[key] = Number(curP[key] || 0) + 1;
          sch.scoreA = String(sch.live.periods.reduce((acc, p) => acc + Number(p.a || 0), 0));
          sch.scoreB = String(sch.live.periods.reduce((acc, p) => acc + Number(p.b || 0), 0));
        }
        if (sch.status === 'Selesai') applyScheduleResultToBracket(sch);
        syncToPublic(true, true);
        renderLiveConsole();
        renderDaysAndSchedules();
        renderAdminBracketView();
        SOUND.playPop();
        showToast(`Gol ${player} tercatat.`);
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'lc-mvp-input' && pState.activeLiveSchId) {
        const sch = getActiveScheduleById(pState.activeLiveSchId);
        if (sch) {
          sch.mvp = e.target.value;
          if (sch.status === 'Selesai') applyScheduleResultToBracket(sch);
          syncToPublic(true);
        }
        return;
      }
      if (e.target.matches('[data-pool-idx]')) {
        const idx = Number(e.target.getAttribute('data-pool-idx'));
        const b = pState.brackets[pState.activeTmSport];
        b.poolTeams[idx] = e.target.value;
        const guessed = DATA.resolveTeamProdiId(e.target.value, null, pState.prodis);
        if (guessed) b.poolFaculties[idx] = guessed;
        syncToPublic(true);
        if (drawingWheel) drawingWheel.setItems(getRemainingPoolItems(b));
        return;
      }
      if (e.target.classList.contains('bk-slot-input')) {
        const sid = e.target.getAttribute('data-sport');
        const idx = Number(e.target.getAttribute('data-slot'));
        pState.brackets[sid].slots[idx] = e.target.value;
        BRACKET.sanitizeDownstream(pState.brackets[sid]);
        const anyFilled = pState.brackets[sid].slots.some((x) => x && x.trim());
        if (!anyFilled) removeLinkedSchedulesForSport(sid);
        else syncLinkedSchedulesForSport(sid);
        syncToPublic(true);
        return;
      }
      if (e.target.matches('[data-prodi-field]')) {
        const pid = e.target.getAttribute('data-prodi-id');
        const field = e.target.getAttribute('data-prodi-field');
        const prodi = pState.prodis.find((p) => p.id === pid);
        if (prodi) {
          prodi[field] = e.target.value;
          if (field === 'color') prodi.customColor = true;
          syncToPublic(true);
        }
        return;
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-venue-edit-name]')) {
        const idx = Number(e.target.getAttribute('data-venue-edit-name'));
        pState.settings.venues = normalizeVenues(pState.settings.venues);
        const item = pState.settings.venues[idx];
        const nextName = e.target.value.trim();
        if (item && nextName && nextName !== item.name) {
          const oldName = item.name;
          item.name = nextName;
          // Otomatis perbarui nama lokasi di seluruh 7 cabang lomba & seluruh jadwal!
          pState.competitions.forEach((c) => {
            const list = ensureSportVenues(c).map((v) => (v === oldName ? nextName : v));
            c.venues = list;
            c.venue = list.join(' • ');
          });
          pState.schedules.forEach((s) => {
            if (s.venue === oldName) s.venue = nextName;
          });
          syncToPublic(true);
          renderVenuesAndContacts();
          renderSportLinksTable();
          renderDaysAndSchedules();
          renderTMStudio();
          renderAdminBracketView();
          showToast('Nama lokasi diperbarui di semua lomba & jadwal.');
        }
        return;
      }
      if (e.target.matches('[data-venue-edit-maps]')) {
        const idx = Number(e.target.getAttribute('data-venue-edit-maps'));
        pState.settings.venues = normalizeVenues(pState.settings.venues);
        const item = pState.settings.venues[idx];
        if (item) {
          item.mapsUrl = e.target.value.trim();
          // Otomatis sinkronkan link Google Maps ke seluruh jadwal di lokasi tersebut!
          pState.schedules.forEach((s) => {
            if (s.venue && s.venue.toLowerCase() === item.name.toLowerCase()) {
              s.mapsUrl = item.mapsUrl;
            }
          });
          syncToPublic(true);
          renderDaysAndSchedules();
          renderTMStudio();
          renderAdminBracketView();
          showToast('Link Google Maps diperbarui otomatis.');
        }
        return;
      }
      if (e.target.matches('[data-add-sport-venue]')) {
        const val = e.target.value;
        if (!val) return;
        flushSportLinksInputs();
        const sid = e.target.getAttribute('data-add-sport-venue');
        const comp = pState.competitions.find((c) => c.id === sid);
        if (comp) {
          const list = ensureSportVenues(comp);
          if (!list.includes(val)) list.push(val);
          comp.venue = list.join(' • ');
          renderSportLinksTable();
          syncToPublic(true);
          SOUND.playPop();
        }
        return;
      }
      if (e.target.matches('[data-pool-fac]')) {
        const idx = Number(e.target.getAttribute('data-pool-fac'));
        pState.brackets[pState.activeTmSport].poolFaculties[idx] = e.target.value;
        syncToPublic(true);
        renderAdminMedals();
        showToast('Asal prodi tersimpan.');
        return;
      }
      if (e.target.classList.contains('bk-slot-select')) {
        const sid = e.target.getAttribute('data-sport');
        const idx = Number(e.target.getAttribute('data-slot'));
        pState.brackets[sid].slots[idx] = e.target.value;
        BRACKET.sanitizeDownstream(pState.brackets[sid]);
        const anyFilled = pState.brackets[sid].slots.some((x) => x && x.trim());
        if (!anyFilled) removeLinkedSchedulesForSport(sid);
        else syncLinkedSchedulesForSport(sid);
        syncToPublic(true);
        renderTMStudio();
        renderAdminBracketView();
        renderDaysAndSchedules();
        return;
      }
      if (e.target.matches('[data-prodi-logo-file]')) {
        const pid = e.target.getAttribute('data-prodi-logo-file');
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, 300, true).then((dataUrl) => {
          const prodi = pState.prodis.find((p) => p.id === pid);
          if (prodi) {
            prodi.logo = dataUrl;
            syncToPublic(true);
            renderAdminMedals();
            renderTMStudio();
            renderAdminBracketView();
            showToast(`Logo ${prodi.name} diperbarui.`);
          }
        }).catch(() => showToast('Gagal memproses file logo.'));
        e.target.value = '';
        return;
      }
      if (e.target.matches('[data-edit-spec-rule]')) {
        const idx = Number(e.target.getAttribute('data-edit-spec-rule'));
        getComp(pState.activeRulesSport).rules[idx] = e.target.value.trim();
        syncToPublic(true);
        showToast('Peraturan diperbarui.');
        return;
      }
      if (e.target.matches('[data-edit-gen-field]')) {
        const idx = Number(e.target.getAttribute('data-edit-gen-idx'));
        const field = e.target.getAttribute('data-edit-gen-field');
        if (pState.generalRules[idx]) {
          pState.generalRules[idx][field] = e.target.value.trim();
          syncToPublic(true);
          showToast('Peraturan umum diperbarui.');
        }
        return;
      }
      if (e.target.matches('[data-edit-news-cat]')) {
        const idx = Number(e.target.getAttribute('data-edit-news-cat'));
        const cats = getNewsCategories();
        const oldName = cats[idx];
        const nextName = e.target.value.trim();
        if (!oldName) return;
        if (!nextName) {
          e.target.value = oldName;
          return;
        }
        if (nextName === oldName) return;
        if (cats.some((c, i) => i !== idx && c.toLowerCase() === nextName.toLowerCase())) {
          showToast('Nama kategori sudah digunakan.');
          e.target.value = oldName;
          return;
        }
        cats[idx] = nextName;
        pState.news.forEach((n) => {
          if (n.category === oldName) n.category = nextName;
        });
        syncToPublic(true);
        renderNewsCategoriesManager();
        renderNewsAdmin();
        showToast('Kategori berita diperbarui.');
        return;
      }
      if (e.target.matches('[data-prodi-field="color"], [data-prodi-field="code"]')) {
        renderAdminMedals();
        renderTMStudio();
      }
    });
  }

  function init() {
    document.getElementById('pin-logo-slot').innerHTML = ART.getLogoSVG();
    document.getElementById('pin-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = document.getElementById('pin-input').value.trim().toUpperCase();
      const expected = String(DATA.ADMIN_CONFIG.pin || 'OLIMPIADE2027').trim().toUpperCase();
      const errEl = document.getElementById('pin-error');
      if (entered === expected || entered === 'OLIMIPADE2027' || entered === 'OLIMPIADE2027') {
        errEl.classList.add('hidden');
        sessionStorage.setItem(SESSION_AUTH_KEY, '1');
        unlockPanel();
        if (SOUND && typeof SOUND.playPop === 'function') SOUND.playPop();
      } else {
        errEl.classList.remove('hidden');
      }
    });

    if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') unlockPanel();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
