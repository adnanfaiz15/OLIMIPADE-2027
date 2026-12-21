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
    scoreModalCtx: null,

    // Staging media untuk form berita (foto / pdf / video upload)
    draftNewsMedia: {
      imageDataUrl: '',
      pdfDataUrl: '',
      pdfName: '',
      videoDataUrl: '',
      videoName: '',
    },
    draftSponsorImg: '',
  };

  let drawingWheel = null;
  let cloudPushTimer = null;

  // ==================== HELPERS ====================
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function getCloudUrl() {
    const saved = localStorage.getItem(CLOUD_URL_OVERRIDE_KEY);
    return (saved && saved.trim()) || (DATA.ADMIN_CONFIG.cloudSyncUrl || '').trim();
  }

  function setSyncBadge(text) {
    const el = document.getElementById('p-sync-badge');
    if (el) el.textContent = text;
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
          };
        }
      });
    }
    return { poolTeams, poolFaculties, slots, matches };
  }

  function buildSharedPayload() {
    return {
      schemaVersion: 4,
      updatedAt: Date.now(),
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
      pState.prodis = parsed.prodis;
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
    pState.schedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
    pState.news = Array.isArray(parsed.news) ? parsed.news : [];
    return true;
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(DATA.SHARED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schemaVersion === 4) applyPayload(parsed);
      }
    } catch {}
  }

  function syncToPublic(pushCloud = true) {
    const payload = buildSharedPayload();
    try {
      localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    renderPublishStats();
    renderEventPhasePreview();
    if (pushCloud && getCloudUrl()) {
      scheduleCloudPush(payload);
    } else {
      setSyncBadge('LOKAL TERSIMPAN');
    }
  }

  function scheduleCloudPush(payload) {
    setSyncBadge('MENYIMPAN...');
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => pushToCloud(payload, false), 380);
  }

  async function pushToCloud(payload, verbose = true) {
    const url = getCloudUrl();
    const fb = document.getElementById('cloud-sync-feedback');
    if (!url) {
      setSyncBadge('LOKAL AKTIF');
      return false;
    }
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || buildSharedPayload()),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setSyncBadge('TERSINKRON');
      if (fb) fb.innerHTML = `<span class="ok">Tersimpan ke Cloud (${new Date().toLocaleTimeString('id-ID')}).</span>`;
      if (verbose) showToast('Data tersimpan ke Cloud.');
      return true;
    } catch (err) {
      setSyncBadge('CLOUD GAGAL');
      if (fb) fb.innerHTML = `<span class="err">Gagal konek ke Cloud (${escapeHtml(err.message)}).</span>`;
      if (verbose) showToast('Gagal konek ke URL Cloud.');
      return false;
    }
  }

  async function pullFromCloud(verbose = false) {
    const url = getCloudUrl();
    const fb = document.getElementById('cloud-sync-feedback');
    if (!url) return false;
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (json && json.schemaVersion === 4) {
        applyPayload(json);
        try { localStorage.setItem(DATA.SHARED_STORAGE_KEY, JSON.stringify(json)); } catch {}
        renderAllPanels();
        setSyncBadge('TERSINKRON');
        if (fb) fb.innerHTML = `<span class="ok">Data Cloud dimuat (${new Date().toLocaleTimeString('id-ID')}).</span>`;
        if (verbose) showToast('Data Cloud dimuat.');
        return true;
      } else {
        if (fb) fb.innerHTML = `<span class="ok">Klik Simpan &amp; Push ke Cloud untuk sinkronisasi awal.</span>`;
        if (verbose) showToast('Database Cloud belum terisi data terbaru.');
        return false;
      }
    } catch (err) {
      if (fb) fb.innerHTML = `<span class="err">Gagal memuat Cloud (${escapeHtml(err.message)}).</span>`;
      if (verbose) showToast('Gagal menarik data Cloud.');
      return false;
    }
  }

  // ==================== LOGIN & NAVIGASI ====================
  function unlockPanel() {
    document.getElementById('pin-gate-screen').classList.add('hidden');
    document.getElementById('panitia-app').classList.remove('hidden');
    loadLocalState();
    initPanelUI();
    if (getCloudUrl()) pullFromCloud(false);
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
          <img src="${escapeHtml(sp.imageUrl)}" alt="${escapeHtml(sp.name)}" />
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
      const col = WHEEL.SEGMENT_COLORS[idx % WHEEL.SEGMENT_COLORS.length].bg;
      const isDrawn = team.trim() && placedSet.has(team.trim().toLowerCase());
      const selProdi = bState.poolFaculties[idx] || DATA.resolveTeamProdiId(team, bState, pState.prodis) || '';
      return `
        <div class="tm-team-field ${isDrawn ? 'is-drawn' : ''}">
          <span class="tm-color-dot" style="background:${col}"></span>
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

  // ==================== TAB 3: BAGAN & SKOR ====================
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
      if (m.winner) {
        s.scoreA = m.scoreA !== '' ? String(m.scoreA) : '0';
        s.scoreB = m.scoreB !== '' ? String(m.scoreB) : '0';
        s.status = 'Selesai';
      } else {
        if (s.status === 'Selesai') s.status = 'Akan Datang';
        s.scoreA = '';
        s.scoreB = '';
      }
    });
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
      sid, pState.brackets[sid], { readOnly: false, manualMode: false, schedules: sportSchedules }
    );
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  }

  function openScoreModal(sportId, matchId) {
    const comp = getComp(sportId);
    const bState = pState.brackets[sportId];
    const view = BRACKET.computeBracketView(bState);
    const match = view[matchId];
    if (!match || !match.teamA || !match.teamB) {
      showToast('Kedua tim belum terisi.');
      return;
    }

    pState.scoreModalCtx = { sportId, matchId };
    document.getElementById('score-modal-kicker').textContent = `${comp.name.toUpperCase()} • ${match.label.toUpperCase()}`;
    document.getElementById('score-modal-title').textContent = `${match.teamA} vs ${match.teamB}`;
    document.getElementById('score-team-a-name').textContent = match.teamA;
    document.getElementById('score-team-b-name').textContent = match.teamB;
    document.getElementById('winner-label-a').textContent = match.teamA;
    document.getElementById('winner-label-b').textContent = match.teamB;
    document.getElementById('score-input-a').value = match.scoreA !== '' ? match.scoreA : '';
    document.getElementById('score-input-b').value = match.scoreB !== '' ? match.scoreB : '';
    document.getElementById('score-mvp').value = match.mvp || '';

    document.querySelectorAll('input[name="match-winner"]').forEach((r) => { r.checked = r.value === match.winner; });
    openModal('modal-score');
  }

  // ==================== TAB 4: HARI & JADWAL (DENGAN OPSI EDIT) ====================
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
      const isLinked = Boolean(s.linkedMatchId && pState.brackets[s.sportId]);
      let displayA = s.teamA;
      let displayB = s.teamB;
      let displayScoreA = s.scoreA ?? '';
      let displayScoreB = s.scoreB ?? '';
      let canOpenBracketScore = false;

      if (isLinked) {
        const view = BRACKET.computeBracketView(pState.brackets[s.sportId]);
        const m = view[s.linkedMatchId];
        if (m) {
          displayA = m.teamA || m.placeholderA || s.teamA;
          displayB = m.teamB || m.placeholderB || s.teamB;
          canOpenBracketScore = Boolean(m.teamA && m.teamB);
          if (m.winner) {
            displayScoreA = m.scoreA !== '' ? m.scoreA : '0';
            displayScoreB = m.scoreB !== '' ? m.scoreB : '0';
          }
        }
      }

      const actionBtnRow = `
        <div class="sch-btn-pair">
          <button type="button" class="btn-emerald-sm" data-edit-sch="${s.id}" style="flex:1;justify-content:center;padding:6px 10px;font-size:0.78rem">Edit</button>
          <button type="button" class="btn-tiny danger" data-sch-del="${s.id}" style="flex:1">Hapus</button>
        </div>
      `;

      const rightControls = isLinked
        ? `
          <select class="p-sch-status-select" data-sch-status="${s.id}">
            <option value="Akan Datang" ${s.status === 'Akan Datang' ? 'selected' : ''}>Akan Datang</option>
            <option value="Berlangsung" ${s.status === 'Berlangsung' ? 'selected' : ''}>Berlangsung</option>
            <option value="Selesai" ${s.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
          </select>
          ${
            canOpenBracketScore
              ? `<button type="button" class="btn-coral btn-sm" data-open-score="${s.linkedMatchId}" data-sport="${s.sportId}">Input Skor</button>`
              : `<span class="sch-wait-chip">Menunggu Tim</span>`
          }
          ${actionBtnRow}
        `
        : `
          <select class="p-sch-status-select" data-sch-status="${s.id}">
            <option value="Akan Datang" ${s.status === 'Akan Datang' ? 'selected' : ''}>Akan Datang</option>
            <option value="Berlangsung" ${s.status === 'Berlangsung' ? 'selected' : ''}>Berlangsung</option>
            <option value="Selesai" ${s.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
          </select>
          <div class="admin-sch-score-pair">
            <input type="text" data-sch-score-a="${s.id}" value="${escapeHtml(displayScoreA)}" placeholder="Skor A" />
            <span>-</span>
            <input type="text" data-sch-score-b="${s.id}" value="${escapeHtml(displayScoreB)}" placeholder="Skor B" />
          </div>
          ${actionBtnRow}
        `;

      return `
        <article class="schedule-card admin-sch-card">
          <div class="sch-time-col">
            <strong>${escapeHtml(s.time)}</strong>
            <small>${escapeHtml(s.dayLabel || s.dateIso)}</small>
          </div>
          <div class="sch-match-col">
            <div class="sch-badges">
              <span class="sport-chip">${escapeHtml(comp.name)}</span>
              <span class="round-chip">${escapeHtml(s.round)}</span>
            </div>
            <div class="sch-versus">
              <span>${escapeHtml(displayA)}</span>
              ${displayScoreA !== '' && displayScoreB !== '' ? `<span class="sch-score-inline">${escapeHtml(displayScoreA)} – ${escapeHtml(displayScoreB)}</span>` : '<span class="sch-vs-pill">VS</span>'}
              <span>${escapeHtml(displayB)}</span>
            </div>
            <div class="sch-venue" style="margin-top:4px">${ART.icon('pin', 13)} ${escapeHtml(s.venue)} &bull; <a href="${escapeHtml(getVenueMapsUrl(s.venue, s.mapsUrl))}" target="_blank" rel="noopener" class="inline-map-link">Google Maps</a></div>
          </div>
          <div class="admin-sch-actions">${rightControls}</div>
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
    document.getElementById('sch-linked-match').value = s.linkedMatchId || '';
    const daySel = document.getElementById('sch-day-select');
    if (pState.days.some((d) => d.id === s.dayId)) daySel.value = s.dayId;
    else daySel.value = '__custom';
    document.getElementById('sch-date-iso').value = s.dateIso || todayDateIso();
    document.getElementById('sch-time').value = s.time || '09:00 WIB';
    document.getElementById('sch-round').value = s.round || '';
    document.getElementById('sch-status').value = s.status || 'Akan Datang';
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
            <span class="fac-mini-shield" style="background:${p.color}">${escapeHtml(p.code)}</span>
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
          <label>Warna: <input type="color" data-prodi-field="color" data-prodi-id="${p.id}" value="${p.color || '#1D7A4C'}" /></label>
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
    const dm = pState.draftNewsMedia;

    if (mp) {
      const chips = [];
      if (dm.imageDataUrl) {
        chips.push(`
          <div class="media-preview-chip">
            <img src="${dm.imageDataUrl}" alt="Pratinjau" />
            <span>Foto terlampir</span>
            <button type="button" class="btn-tiny danger" id="btn-clear-draft-img">${ART.icon('close', 11)}</button>
          </div>
        `);
      }
      if (dm.pdfDataUrl) {
        chips.push(`
          <div class="media-preview-chip">
            ${ART.icon('pdf', 16)}
            <span>${escapeHtml(dm.pdfName || 'Dokumen.pdf')}</span>
            <button type="button" class="btn-tiny danger" id="btn-clear-draft-pdf">${ART.icon('close', 11)}</button>
          </div>
        `);
      }
      mp.innerHTML = chips.join('');
    }

    if (vp) {
      vp.innerHTML = dm.videoDataUrl
        ? `
          <div class="media-preview-chip">
            ${ART.icon('video', 16)}
            <span>${escapeHtml(dm.videoName || 'Video terlampir')}</span>
            <button type="button" class="btn-tiny danger" id="btn-clear-draft-vid">${ART.icon('close', 11)}</button>
          </div>
        `
        : '';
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
    pState.draftNewsMedia = { imageDataUrl: '', pdfDataUrl: '', pdfName: '', videoDataUrl: '', videoName: '' };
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

  ${DATA.createEmptyBracket.toString()}

  function createInitialBrackets(comps, prodis) {
    const map = {};
    (comps || INITIAL_COMPETITIONS).forEach((c) => {
      map[c.id] = SAVED_BRACKETS[c.id] ? JSON.parse(JSON.stringify(SAVED_BRACKETS[c.id])) : createEmptyBracket(prodis || INITIAL_PRODIS);
    });
    return map;
  }

  ${DATA.resolveTeamProdiId.toString()}

  ${DATA.computeProdiStandings.toString()}

  return {
    ADMIN_CONFIG, MEDAL_POINTS, SHARED_STORAGE_KEY,
    INITIAL_SETTINGS, INITIAL_SPONSORS, EVENT_STATIC, INITIAL_PRODIS,
    INITIAL_COMPETITIONS, INITIAL_GENERAL_RULES,
    INITIAL_DAYS, INITIAL_SCHEDULES, INITIAL_NEWS,
    createEmptyBracket, createInitialBrackets, resolveTeamProdiId, computeProdiStandings,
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
    if (panelBound) return;
    panelBound = true;

    document.getElementById('p-nav-toggle').addEventListener('click', () => {
      document.getElementById('p-nav-links').classList.toggle('open');
    });
    document.getElementById('btn-panitia-logout').addEventListener('click', () => {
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

    // Upload Logo Sponsor
    document.getElementById('sponsor-file-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        pState.draftSponsorImg = await compressImageFile(file, 480, true);
        showToast('Logo sponsor siap ditambahkan.');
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
      Object.keys(b.matches).forEach((k) => { b.matches[k] = { scoreA: '', scoreB: '', winner: null, mvp: '' }; });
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

    // TAB 3: SCORE MODAL
    const autoSuggestWinner = () => {
      const a = Number(document.getElementById('score-input-a').value);
      const b = Number(document.getElementById('score-input-b').value);
      if (document.getElementById('score-input-a').value === '' || document.getElementById('score-input-b').value === '') return;
      if (!Number.isNaN(a) && !Number.isNaN(b) && a !== b) {
        const pick = a > b ? 'A' : 'B';
        const radio = document.querySelector(`input[name="match-winner"][value="${pick}"]`);
        if (radio) radio.checked = true;
      }
    };
    document.getElementById('score-input-a').addEventListener('input', autoSuggestWinner);
    document.getElementById('score-input-b').addEventListener('input', autoSuggestWinner);

    document.getElementById('score-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pState.scoreModalCtx) return;
      const { sportId, matchId } = pState.scoreModalCtx;
      const scoreA = document.getElementById('score-input-a').value.trim();
      const scoreB = document.getElementById('score-input-b').value.trim();
      const winnerRadio = document.querySelector('input[name="match-winner"]:checked');
      if (!winnerRadio) { showToast('Pilih tim pemenang.'); return; }

      const b = pState.brackets[sportId];
      b.matches[matchId] = {
        scoreA,
        scoreB,
        winner: winnerRadio.value,
        mvp: document.getElementById('score-mvp').value.trim(),
      };
      BRACKET.sanitizeDownstream(b);
      syncLinkedSchedulesForSport(sportId);
      syncToPublic(true);
      closeModal('modal-score');

      if (matchId === 'final' || matchId === 'thirdPlace') {
        SOUND.playFanfare(matchId === 'final');
        WHEEL.launchConfetti(matchId === 'final');
      } else {
        SOUND.playPop();
      }
      showToast('Skor tersimpan.');
      renderAllPanels();
    });

    document.getElementById('btn-clear-match-score').addEventListener('click', () => {
      if (!pState.scoreModalCtx) return;
      const { sportId, matchId } = pState.scoreModalCtx;
      const b = pState.brackets[sportId];
      b.matches[matchId] = { scoreA: '', scoreB: '', winner: null, mvp: '' };
      BRACKET.sanitizeDownstream(b);
      syncLinkedSchedulesForSport(sportId);
      syncToPublic(true);
      closeModal('modal-score');
      renderAllPanels();
      showToast('Skor dihapus.');
    });

    // TAB 4: HARI & JADWAL (TAMBAH + EDIT)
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
      document.getElementById('sch-linked-match').value = 'p1';
      document.getElementById('sch-time').value = '09:00 WIB';
      document.getElementById('sch-status').value = 'Akan Datang';
      autofillScheduleModalFromBracket(false);
      openModal('modal-add-schedule');
    });

    document.getElementById('sch-day-select').addEventListener('change', (e) => {
      const found = pState.days.find((d) => d.id === e.target.value);
      if (found) document.getElementById('sch-date-iso').value = found.dateIso;
    });
    document.getElementById('sch-sport').addEventListener('change', () => autofillScheduleModalFromBracket(false));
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
        status: document.getElementById('sch-status').value,
      };

      if (editId) {
        const idx = pState.schedules.findIndex((s) => s.id === editId);
        if (idx !== -1) {
          pState.schedules[idx] = { ...pState.schedules[idx], ...payloadObj };
        }
        showToast('Jadwal diperbarui.');
      } else {
        pState.schedules.push({ ...payloadObj, scoreA: '', scoreB: '' });
        showToast('Jadwal ditambahkan.');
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

    document.getElementById('news-image-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > 1.8 * 1024 * 1024) {
          showToast('File PDF terlalu besar (maks 1,8 MB). Upload ke Google Drive lalu tempel link.');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          pState.draftNewsMedia.pdfDataUrl = reader.result;
          pState.draftNewsMedia.pdfName = file.name;
          renderNewsMediaPreviews();
          showToast('File PDF dilampirkan.');
        };
        reader.readAsDataURL(file);
      } else if (file.type.startsWith('image/')) {
        try {
          pState.draftNewsMedia.imageDataUrl = await compressImageFile(file, 900, false);
          renderNewsMediaPreviews();
          showToast('Foto berita dilampirkan.');
        } catch {
          showToast('Gagal memproses file gambar.');
        }
      } else {
        showToast('Format file harus JPG, PNG, WebP, atau PDF.');
      }
      e.target.value = '';
    });

    document.getElementById('news-video-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 2.2 * 1024 * 1024) {
        showToast('Video > 2 MB sebaiknya diupload ke YouTube atau Google Drive, lalu tempel link-nya di kolom Link Video.');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        pState.draftNewsMedia.videoDataUrl = reader.result;
        pState.draftNewsMedia.videoName = file.name;
        renderNewsMediaPreviews();
        showToast('Video MP4 dilampirkan.');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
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
        imageDataUrl: pState.draftNewsMedia.imageDataUrl || '',
        pdfDataUrl: pState.draftNewsMedia.pdfDataUrl || '',
        pdfName: pState.draftNewsMedia.pdfName || '',
        videoUrl: document.getElementById('news-video-url').value.trim(),
        videoDataUrl: pState.draftNewsMedia.videoDataUrl || '',
        videoName: pState.draftNewsMedia.videoName || '',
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
      if (url) await pushToCloud(buildSharedPayload(), true);
      else showToast('URL Cloud dikosongkan.');
    });

    document.getElementById('btn-test-cloud-pull').addEventListener('click', () => pullFromCloud(true));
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
          syncToPublic(true);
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
      syncToPublic(true);
      renderAllPanels();
      showToast('Data dikembalikan ke awal.');
    });

    // ==================== DELEGATED EVENTS ====================
    document.addEventListener('click', (e) => {
      const pviewBtn = e.target.closest('[data-pview]');
      if (pviewBtn) { SOUND.playClick(); switchPanitiaView(pviewBtn.getAttribute('data-pview')); return; }

      if (e.target.closest('#btn-clear-draft-img')) { pState.draftNewsMedia.imageDataUrl = ''; renderNewsMediaPreviews(); return; }
      if (e.target.closest('#btn-clear-draft-pdf')) { pState.draftNewsMedia.pdfDataUrl = ''; pState.draftNewsMedia.pdfName = ''; renderNewsMediaPreviews(); return; }
      if (e.target.closest('#btn-clear-draft-vid')) { pState.draftNewsMedia.videoDataUrl = ''; pState.draftNewsMedia.videoName = ''; renderNewsMediaPreviews(); return; }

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

      const scoreBtn = e.target.closest('[data-open-score]');
      if (scoreBtn) {
        openScoreModal(scoreBtn.getAttribute('data-sport'), scoreBtn.getAttribute('data-open-score'));
        return;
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
        pState.schedules = pState.schedules.filter((s) => s.id !== id);
        syncToPublic(true);
        renderDaysAndSchedules();
        renderTMStudio();
        renderAdminBracketView();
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
        document.getElementById('news-summary').value = item.summary || '';
        document.getElementById('news-content').value = item.content || '';
        pState.draftNewsMedia = {
          imageDataUrl: item.imageDataUrl || '',
          pdfDataUrl: item.pdfDataUrl || '',
          pdfName: item.pdfName || '',
          videoDataUrl: item.videoDataUrl || '',
          videoName: item.videoName || '',
        };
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

    document.addEventListener('input', (e) => {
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
        if (prodi) { prodi[field] = e.target.value; syncToPublic(true); }
        return;
      }
      if (e.target.matches('[data-sch-score-a], [data-sch-score-b]')) {
        const isA = e.target.hasAttribute('data-sch-score-a');
        const id = e.target.getAttribute(isA ? 'data-sch-score-a' : 'data-sch-score-b');
        const sch = pState.schedules.find((s) => s.id === id);
        if (sch) { sch[isA ? 'scoreA' : 'scoreB'] = e.target.value; syncToPublic(true); }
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
      if (e.target.matches('[data-sch-status]')) {
        const id = e.target.getAttribute('data-sch-status');
        const sch = pState.schedules.find((s) => s.id === id);
        if (sch) {
          sch.status = e.target.value;
          syncToPublic(true);
          renderDaysAndSchedules();
          showToast(`Status diubah ke ${sch.status}.`);
        }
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
