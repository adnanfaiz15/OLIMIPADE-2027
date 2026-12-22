/* ============================================================================
 * MESIN BAGAN PERTANDINGAN 6 TIM SISTEM GUGUR + PEREBUTAN JUARA 3
 * ============================================================================ */

window.OLIMPIADE_BRACKET = (function () {
  const SLOT_LABELS = [
    { index: 0, title: 'Slot 1 • Penyisihan 1 (Tim A)', short: 'Slot 1', isBye: false },
    { index: 1, title: 'Slot 2 • Penyisihan 1 (Tim B)', short: 'Slot 2', isBye: false },
    { index: 2, title: 'Slot 3 • Penyisihan 2 (Tim A)', short: 'Slot 3', isBye: false },
    { index: 3, title: 'Slot 4 • Penyisihan 2 (Tim B)', short: 'Slot 4', isBye: false },
    { index: 4, title: 'Slot 5 • BYE Semifinal 1', short: 'BYE 1', isBye: true },
    { index: 5, title: 'Slot 6 • BYE Semifinal 2', short: 'BYE 2', isBye: true },
  ];

  function ico(name, size) {
    return window.OLIMPIADE_ART && window.OLIMPIADE_ART.icon ? window.OLIMPIADE_ART.icon(name, size) : '';
  }
  function medal(tier, size) {
    return window.OLIMPIADE_ART && window.OLIMPIADE_ART.medalBadge ? window.OLIMPIADE_ART.medalBadge(tier, size) : '';
  }
  function teamLogo(teamName, bracketState, prodis, size = 'xs') {
    if (!teamName || !window.OLIMPIADE_DATA || !window.OLIMPIADE_DATA.findProdiByTeamName || !window.OLIMPIADE_ART || !window.OLIMPIADE_ART.prodiLogoBadge) {
      return '';
    }
    const prodi = window.OLIMPIADE_DATA.findProdiByTeamName(teamName, bracketState, prodis);
    return prodi ? window.OLIMPIADE_ART.prodiLogoBadge(prodi, size) : '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureMatchesShape(state) {
    if (!state.matches) state.matches = {};
    ['p1', 'p2', 'sf1', 'sf2', 'final', 'thirdPlace'].forEach((k) => {
      if (!state.matches[k]) state.matches[k] = { scoreA: '', scoreB: '', winner: null };
    });
    return state.matches;
  }

  function computeBracketView(state) {
    const slots = (state && state.slots) || ['', '', '', '', '', ''];
    const m = state ? ensureMatchesShape(state) : {
      p1: { scoreA: '', scoreB: '', winner: null },
      p2: { scoreA: '', scoreB: '', winner: null },
      sf1: { scoreA: '', scoreB: '', winner: null },
      sf2: { scoreA: '', scoreB: '', winner: null },
      final: { scoreA: '', scoreB: '', winner: null },
      thirdPlace: { scoreA: '', scoreB: '', winner: null },
    };

    const p1A = slots[0] || '';
    const p1B = slots[1] || '';
    const p1Win = m.p1.winner === 'A' ? p1A : m.p1.winner === 'B' ? p1B : '';

    const p2A = slots[2] || '';
    const p2B = slots[3] || '';
    const p2Win = m.p2.winner === 'A' ? p2A : m.p2.winner === 'B' ? p2B : '';

    const sf1A = p1Win;
    const sf1B = slots[4] || '';
    const sf1Win = m.sf1.winner === 'A' ? sf1A : m.sf1.winner === 'B' ? sf1B : '';
    const sf1Lose = m.sf1.winner === 'A' ? sf1B : m.sf1.winner === 'B' ? sf1A : '';

    const sf2A = p2Win;
    const sf2B = slots[5] || '';
    const sf2Win = m.sf2.winner === 'A' ? sf2A : m.sf2.winner === 'B' ? sf2B : '';
    const sf2Lose = m.sf2.winner === 'A' ? sf2B : m.sf2.winner === 'B' ? sf2A : '';

    const finalA = sf1Win;
    const finalB = sf2Win;
    const champion = m.final.winner === 'A' ? finalA : m.final.winner === 'B' ? finalB : '';
    const runnerUp = m.final.winner === 'A' ? finalB : m.final.winner === 'B' ? finalA : '';

    const thirdA = sf1Lose;
    const thirdB = sf2Lose;
    const thirdWinner = m.thirdPlace.winner === 'A' ? thirdA : m.thirdPlace.winner === 'B' ? thirdB : '';
    const fourthPlace = m.thirdPlace.winner === 'A' ? thirdB : m.thirdPlace.winner === 'B' ? thirdA : '';

    return {
      p1: { id: 'p1', label: 'Penyisihan 1', teamA: p1A, teamB: p1B, slotA: 0, slotB: 1, ...m.p1 },
      p2: { id: 'p2', label: 'Penyisihan 2', teamA: p2A, teamB: p2B, slotA: 2, slotB: 3, ...m.p2 },
      sf1: { id: 'sf1', label: 'Semifinal 1', teamA: sf1A, teamB: sf1B, placeholderA: 'Pemenang Penyisihan 1', slotB: 4, isByeB: true, ...m.sf1 },
      sf2: { id: 'sf2', label: 'Semifinal 2', teamA: sf2A, teamB: sf2B, placeholderA: 'Pemenang Penyisihan 2', slotB: 5, isByeB: true, ...m.sf2 },
      final: { id: 'final', label: 'Grand Final', teamA: finalA, teamB: finalB, placeholderA: 'Pemenang Semifinal 1', placeholderB: 'Pemenang Semifinal 2', ...m.final },
      thirdPlace: { id: 'thirdPlace', label: 'Perebutan Juara 3', teamA: thirdA, teamB: thirdB, placeholderA: 'Kalah Semifinal 1', placeholderB: 'Kalah Semifinal 2', ...m.thirdPlace },
      champion,
      runnerUp,
      thirdWinner,
      fourthPlace,
    };
  }

  function sanitizeDownstream(state) {
    ensureMatchesShape(state);
    const view = computeBracketView(state);
    if (!view.p1.teamA || !view.p1.teamB) state.matches.p1.winner = null;
    if (!view.p2.teamA || !view.p2.teamB) state.matches.p2.winner = null;

    const v2 = computeBracketView(state);
    if (!v2.sf1.teamA || !v2.sf1.teamB) {
      state.matches.sf1.winner = null; state.matches.sf1.scoreA = ''; state.matches.sf1.scoreB = '';
    }
    if (!v2.sf2.teamA || !v2.sf2.teamB) {
      state.matches.sf2.winner = null; state.matches.sf2.scoreA = ''; state.matches.sf2.scoreB = '';
    }
    const v3 = computeBracketView(state);
    if (!v3.final.teamA || !v3.final.teamB) {
      state.matches.final.winner = null; state.matches.final.scoreA = ''; state.matches.final.scoreB = '';
    }
    if (!v3.thirdPlace.teamA || !v3.thirdPlace.teamB) {
      state.matches.thirdPlace.winner = null; state.matches.thirdPlace.scoreA = ''; state.matches.thirdPlace.scoreB = '';
    }
    return state;
  }

  function renderTeamRow(opts) {
    const {
      teamName, placeholder, score, isWinner, isLoser, matchId, slotIndex, isBye,
      manualMode, readOnly, activeTargetSlot, poolTeams, lastPlacedSlot, sportId,
    } = opts;

    const isSlotTarget = !readOnly && typeof slotIndex === 'number' && activeTargetSlot === slotIndex;
    const isJustPlaced = typeof slotIndex === 'number' && lastPlacedSlot === slotIndex;
    const tagText = typeof slotIndex === 'number' ? SLOT_LABELS[slotIndex].short : '';

    let rowClass = 'bk-team';
    if (isWinner) rowClass += ' is-winner';
    if (isLoser) rowClass += matchId === 'final' ? ' is-silver-row' : matchId === 'sf1' || matchId === 'sf2' ? ' is-to-bronze' : ' is-eliminated';
    if (isBye) rowClass += ' is-bye-slot';
    if (isSlotTarget) rowClass += ' is-target-slot';
    if (isJustPlaced) rowClass += ' is-just-placed';

    if (!readOnly && manualMode && typeof slotIndex === 'number') {
      const optionsHtml = (poolTeams || [])
        .filter((t) => t && t.trim())
        .map((t) => `<option value="${escapeHtml(t)}" ${t === teamName ? 'selected' : ''}>${escapeHtml(t)}</option>`)
        .join('');

      return `
        <div class="${rowClass} is-manual-row" data-slot-index="${slotIndex}">
          <span class="bk-slot-pill ${isBye ? 'bye' : ''}">${tagText}</span>
          <div class="bk-manual-inputs">
            <select class="bk-slot-select" data-sport="${sportId}" data-slot="${slotIndex}" aria-label="Pilih tim untuk ${tagText}">
              <option value="">-- Pilih Tim --</option>
              ${optionsHtml}
            </select>
            <input type="text" class="bk-slot-input" data-sport="${sportId}" data-slot="${slotIndex}" value="${escapeHtml(teamName)}" placeholder="${isBye ? 'Tim BYE Semifinal' : 'Nama tim'}" maxlength="28" />
          </div>
          ${score !== '' && score !== undefined ? `<span class="bk-score">${escapeHtml(score)}</span>` : ''}
        </div>
      `;
    }

    let statusBadge = '';
    if (isWinner) {
      if (matchId === 'final') statusBadge = '<span class="bk-status gold">EMAS</span>';
      else if (matchId === 'thirdPlace') statusBadge = '<span class="bk-status bronze">PERUNGGU</span>';
      else statusBadge = '<span class="bk-status win">LOLOS</span>';
    } else if (isLoser) {
      if (matchId === 'final') statusBadge = '<span class="bk-status silver">PERAK</span>';
      else if (matchId === 'sf1' || matchId === 'sf2') statusBadge = '<span class="bk-status bronze-next">JUARA 3</span>';
      else statusBadge = '<span class="bk-status out">GUGUR</span>';
    } else if (isSlotTarget) {
      statusBadge = '<span class="bk-status target">TARGET</span>';
    }

    const clickAttr = !readOnly && typeof slotIndex === 'number'
      ? `data-pick-slot="${slotIndex}" title="Pilih slot tujuan undian"`
      : '';

    return `
      <div class="${rowClass}" ${clickAttr}>
        ${tagText ? `<span class="bk-slot-pill ${isBye ? 'bye' : ''}">${tagText}</span>` : ''}
        ${teamName ? teamLogo(teamName, opts.bracketState, opts.prodis, 'xs') : ''}
        <span class="bk-team-name ${!teamName ? 'is-empty' : ''}">
          ${teamName ? escapeHtml(teamName) : escapeHtml(placeholder || 'Menunggu Undian')}
        </span>
        ${statusBadge}
        <span class="bk-score">${score !== '' && score !== undefined ? escapeHtml(score) : '–'}</span>
      </div>
    `;
  }

  function renderMatchCard(match, options) {
    const canScore = Boolean(match.teamA && match.teamB);
    const isWinA = match.winner === 'A';
    const isWinB = match.winner === 'B';

    const schList = Array.isArray(options.schedules) ? options.schedules : [];
    const linkedSch = schList.find((s) => s.linkedMatchId === match.id);
    const isLive = Boolean(linkedSch && linkedSch.status === 'Berlangsung');

    const dispScoreA = isLive && linkedSch.scoreA !== '' && linkedSch.scoreA !== undefined ? linkedSch.scoreA : match.scoreA;
    const dispScoreB = isLive && linkedSch.scoreB !== '' && linkedSch.scoreB !== undefined ? linkedSch.scoreB : match.scoreB;

    // Skor dikelola sepenuhnya lewat menu Jadwal & Skor (bagan hanya mengikuti otomatis!)
    let rightControl = '';
    if (isLive) {
      rightControl = '<span class="bk-live-pill"><span class="live-pulse-dot small"></span> LIVE</span>';
    } else if (match.winner) {
      rightControl = '<span class="bk-done-pill">Selesai</span>';
    } else if (canScore) {
      rightControl = '<span class="bk-ready-pill">Siap Tanding</span>';
    } else {
      rightControl = '<span class="bk-waiting-tag">Menunggu</span>';
    }

    const extraCls = (match.id === 'final' ? 'is-final' : match.id === 'thirdPlace' ? 'is-third' : '') + (isLive ? ' is-live-bk' : '');
    let schStripHtml = '';
    if (linkedSch) {
      const mapsHref = (linkedSch.mapsUrl || '').trim()
        || (linkedSch.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(linkedSch.venue)}` : '');
      schStripHtml = `
        <div class="bk-match-schedule">
          <span>${ico('calendar', 11)} ${escapeHtml(linkedSch.dayLabel || linkedSch.dateIso || '')}${linkedSch.time ? ' • ' + escapeHtml(linkedSch.time) : ''}</span>
          ${
            linkedSch.venue
              ? `<a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener" class="bk-venue-map-link" title="Buka di Google Maps">${ico('pin', 11)} ${escapeHtml(linkedSch.venue)}</a>`
              : ''
          }
        </div>
      `;
    }

    return `
      <div class="bk-match ${extraCls} ${canScore ? 'can-score' : ''}" data-match-id="${match.id}">
        <div class="bk-match-head">
          <span class="bk-round-tag">${match.label}</span>
          ${rightControl}
        </div>
        <div class="bk-match-body">
          ${renderTeamRow({
            teamName: match.teamA, placeholder: match.placeholderA || 'Slot Kosong',
            score: dispScoreA, isWinner: isWinA, isLoser: isWinB, matchId: match.id, slotIndex: match.slotA, isBye: false, ...options,
          })}
          ${renderTeamRow({
            teamName: match.teamB, placeholder: match.placeholderB || (match.isByeB ? 'BYE Semifinal' : 'Slot Kosong'),
            score: dispScoreB, isWinner: isWinB, isLoser: isWinA, matchId: match.id, slotIndex: match.slotB, isBye: Boolean(match.isByeB), ...options,
          })}
        </div>
        ${schStripHtml}
      </div>
    `;
  }

  function renderBracketHTML(sportId, state, opts = {}) {
    const view = computeBracketView(state);
    const readOnly = Boolean(opts.readOnly);
    const options = {
      sportId, readOnly,
      manualMode: !readOnly && Boolean(opts.manualMode),
      activeTargetSlot: !readOnly && typeof opts.activeTargetSlot === 'number' ? opts.activeTargetSlot : -1,
      lastPlacedSlot: typeof opts.lastPlacedSlot === 'number' ? opts.lastPlacedSlot : -1,
      poolTeams: (state && state.poolTeams) || [],
      schedules: Array.isArray(opts.schedules) ? opts.schedules : [],
      prodis: Array.isArray(opts.prodis) ? opts.prodis : (window.OLIMPIADE_DATA ? window.OLIMPIADE_DATA.INITIAL_PRODIS : []),
      bracketState: state,
    };
    const filledCount = ((state && state.slots) || []).filter((s) => s && s.trim()).length;
    const isUnseededPublic = readOnly && filledCount === 0;

    const emptyNoticeHtml = isUnseededPublic
      ? `
        <div class="bracket-empty-notice">
          <div class="notice-icon-circle">${ico('bracket', 26)}</div>
          <div class="notice-body">
            <h4>Bagan Belum Tersedia</h4>
            <p>Pengundian bagan 6 tim akan dilaksanakan saat Technical Meeting.</p>
          </div>
        </div>
      `
      : '';

    return `
      <div class="bracket-wrapper">
        ${emptyNoticeHtml}
        <div class="bracket-scroll-toolbar">
          <div class="bracket-scroll-btns">
            <button type="button" class="btn-scroll-bk" data-scroll-bracket="left" aria-label="Geser ke kiri">${ico('chevLeft', 15)}</button>
            <button type="button" class="btn-scroll-bk" data-scroll-bracket="right" aria-label="Geser ke kanan">${ico('chevRight', 15)}</button>
          </div>
        </div>

        <div class="bracket-scroll-area" data-drag-scroll="true">
          <div class="bracket-tree ${isUnseededPublic ? 'bracket-preview-dim' : ''}">
            <div class="bk-col col-r1">
              <div class="bk-col-title"><span>Babak Penyisihan</span><small>4 Tim • Sistem Gugur</small></div>
              <div class="bk-col-matches">
                <div class="bk-node node-p1">${renderMatchCard(view.p1, options)}</div>
                <div class="bk-node node-p2">${renderMatchCard(view.p2, options)}</div>
              </div>
            </div>
            <div class="bk-connectors conn-1" aria-hidden="true">
              <svg viewBox="0 0 46 360" preserveAspectRatio="none">
                <path d="M0 90 H23 V90 H46" fill="none" stroke="currentColor" stroke-width="2.5"/>
                <path d="M0 270 H23 V270 H46" fill="none" stroke="currentColor" stroke-width="2.5"/>
              </svg>
            </div>
            <div class="bk-col col-sf">
              <div class="bk-col-title"><span>Semifinal</span><small>2 Lolos + 2 BYE</small></div>
              <div class="bk-col-matches">
                <div class="bk-node node-sf1">${renderMatchCard(view.sf1, options)}</div>
                <div class="bk-node node-sf2">${renderMatchCard(view.sf2, options)}</div>
              </div>
            </div>
            <div class="bk-connectors conn-2" aria-hidden="true">
              <svg viewBox="0 0 46 360" preserveAspectRatio="none">
                <path d="M0 90 H23 V180 H46" fill="none" stroke="currentColor" stroke-width="2.5"/>
                <path d="M0 270 H23 V180 H46" fill="none" stroke="currentColor" stroke-width="2.5"/>
              </svg>
            </div>
            <div class="bk-col col-final">
              <div class="bk-col-title"><span>Final &amp; Juara 3</span><small>Penentuan Medali</small></div>
              <div class="bk-col-matches">
                <div class="bk-node node-final">${renderMatchCard(view.final, options)}</div>
                <div class="bk-node node-third">${renderMatchCard(view.thirdPlace, options)}</div>
              </div>
            </div>
            <div class="bk-col col-champion">
              <div class="bk-col-title"><span>Podium</span><small>Hasil Akhir</small></div>
              <div class="bk-col-matches is-centered">
                <div class="bk-champion-card ${view.champion ? 'has-champion' : ''}">
                  <div class="champ-trophy" aria-hidden="true">${view.champion ? teamLogo(view.champion, state, options.prodis, 'md') || ico('trophy', 34) : ico('trophy', 34)}</div>
                  <span class="champ-label">JUARA 1 (5 PT)</span>
                  <strong class="champ-name">${view.champion ? escapeHtml(view.champion) : 'Menunggu Final'}</strong>
                  <div class="champ-medal-stack">
                    <div class="champ-medal-row silver">
                      <span>${medal('silver', 14)} Perak (3 pt)</span>
                      <b class="champ-medal-team">${view.runnerUp ? teamLogo(view.runnerUp, state, options.prodis, 'xs') + ' ' + escapeHtml(view.runnerUp) : '—'}</b>
                    </div>
                    <div class="champ-medal-row bronze">
                      <span>${medal('bronze', 14)} Perunggu (2 pt)</span>
                      <b class="champ-medal-team">${view.thirdWinner ? teamLogo(view.thirdWinner, state, options.prodis, 'xs') + ' ' + escapeHtml(view.thirdWinner) : '—'}</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Aktifkan geser klik-tahan (drag to pan) & tombol panah kiri/kanan pada seluruh bagan
  function bindBracketScrollHelpers() {
    if (window.__olimpiadeBracketScrollBound) return;
    window.__olimpiadeBracketScrollBound = true;

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scroll-bracket]');
      if (!btn) return;
      const wrapper = btn.closest('.bracket-wrapper');
      const area = wrapper && wrapper.querySelector('.bracket-scroll-area');
      if (!area) return;
      const dir = btn.getAttribute('data-scroll-bracket') === 'left' ? -280 : 280;
      area.scrollBy({ left: dir, behavior: 'smooth' });
    });

    let dragArea = null;
    let startX = 0;
    let startScroll = 0;
    document.addEventListener('mousedown', (e) => {
      if (e.target.closest('button, input, select, a')) return;
      const area = e.target.closest('.bracket-scroll-area');
      if (!area) return;
      dragArea = area;
      startX = e.pageX;
      startScroll = area.scrollLeft;
      area.classList.add('is-dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragArea) return;
      e.preventDefault();
      dragArea.scrollLeft = startScroll - (e.pageX - startX);
    });
    window.addEventListener('mouseup', () => {
      if (dragArea) {
        dragArea.classList.remove('is-dragging');
        dragArea = null;
      }
    });
  }

  if (typeof document !== 'undefined') bindBracketScrollHelpers();

  return { SLOT_LABELS, computeBracketView, sanitizeDownstream, renderBracketHTML };
})();
