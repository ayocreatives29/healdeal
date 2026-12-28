/* Walk through the year: the page of twelve months, and what you see in each one.
   The walk itself (year-walk.js, year-scenes.js, year-places.js and the sound) loads only when it is opened. Your words live in S.yearWalk, on this device. */
window.DivineYear = (() => {
  const T = window.YEAR_WALK, MONTHS = T.months; let A = null, year = 0, loading = null, asked = 0, shown = '';
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const ahead = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() === 11 ? 1 : 0); }; // in December, the year ahead is next year
  const data = () => { const S = A.S; if (!S.yearWalk || typeof S.yearWalk !== 'object') S.yearWalk = {}; S.yearWalk.notes ||= {}; return S.yearWalk; }, id = (m) => `${year}-${String(m).padStart(2, '0')}`;
  const note = (m) => data().notes[id(m)] || '', setNote = (m, text) => { const n = data().notes; if (text.trim()) n[id(m)] = text; else delete n[id(m)]; A.saveSoon(); };
  const years = () => [...new Set([new Date().getFullYear(), ahead(), year, ...Object.keys(data().notes).map((k) => +k.slice(0, 4))])].filter(Boolean).sort();
  const pic = (m) => `background-position:${(m - 1) % 3 * 50}% ${Math.floor((m - 1) / 3) * 33.333}%`;
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(Error(src)); }; document.head.append(s); });
  const load = () => (loading ||= (async () => { if (!window.CI?.context) await script('ci-gl.js'); if (!window.createYearScenes) await script('year-scenes.js'); if (!window.openYearWalk) await script('year-walk.js'); })().catch((e) => { loading = null; throw e; }));
  // Leaving a walk steps back to the page it came from, so the Back button never opens it again.
  const leave = (home, known) => { if (known) history.back(); else location.replace(home); };
  function begin(month, home, known) {
    const mine = ++asked; load().then(() => { if (mine === asked) window.openYearWalk({ month, year, note, setNote, data: data(), save: A.save, onClose: () => leave(home, known) }); })
      .catch(() => { if (mine !== asked) return; leave(home, known); setTimeout(() => A.toast('The walk couldn’t open. Connect to the internet once, then try again.'), 160); });
  }
  function yearView(v) {
    const at = data().at, seen = MONTHS.filter((_, k) => note(k + 1)).length, on = at > 1 && T.chapters.reduce((a, [t, ch]) => (t <= at ? ch : a), 0);
    v.innerHTML = A.pageTop('Walk through the year', { back: '#/meditate', backLabel: 'Meditation', lede: 'Twelve months, twelve places. Walk through each one, and see what God has for you there.' }) + `<div class="page yr">
      ${years().length > 1 ? `<div class="seg yr-years" role="group" aria-label="Year">${years().map((y) => `<button data-year="${y}" aria-pressed="${y === year}">${y}</button>`).join('')}</div>` : ''}
      <a class="btn lamp block yr-go" href="#/meditate/year/go">${PLAY}${on ? `Continue from ${on > 12 ? 'December' : MONTHS[Math.max(1, on) - 1].name}` : 'Walk the whole year'}</a>
      <p class="small muted yr-hint">${Math.round(T.total / 60)} minutes, with sound. Or choose one month, about a minute each.</p>
      <h2 class="section-h">${year}${seen ? ` · ${seen} of 12 written` : ''}</h2>
      <ol class="yr-grid">${MONTHS.map((q, k) => { const n = note(k + 1); return `<li><a class="yr-card" href="#/meditate/year/${k + 1}"><span class="yr-pic" style="${pic(k + 1)}" aria-hidden="true"></span><span class="yr-body"><span class="h3">${q.name}</span><span class="meta">${A.esc(q.place)}</span>${n ? `<span class="yr-note">${A.esc(n)}</span>` : ''}</span></a></li>`; }).join('')}</ol>
      <p class="tally">What you write stays on this device, and is included in your backup.</p></div>`;
    v.querySelectorAll('[data-year]').forEach((b) => { b.onclick = () => { year = +b.dataset.year; yearView(v); v.querySelector(`[data-year="${year}"]`)?.focus({ preventScroll: true }); }; });
  }
  function monthView(v, m) {
    const q = MONTHS[m - 1], near = (k, label) => k < 1 || k > 12 ? '<span></span>' : `<a class="btn ghost" href="#/meditate/year/${k}">${label}</a>`;
    v.innerHTML = A.pageTop(`${q.name} ${year}`, { back: '#/meditate/year', backLabel: 'The year', lede: A.esc(q.place) }) + `<div class="page yr">
      <a class="yr-hero" href="#/meditate/year/${m}/go" aria-label="Walk in ${q.name}"><span class="yr-pic" style="${pic(m)}"></span><span class="homecoming-play">${PLAY}</span></a>
      <div class="verse-card"><p>${A.esc(q.verse)}</p><p class="ref">${A.esc(q.ref)}</p></div>
      <label class="field"><span>What do you see in ${q.name} ${year}?</span><textarea id="yrNote" maxlength="4000" placeholder="${A.esc(q.look.split('? ')[0].replace(/^.*\. /, '').replace(/[.?]*$/, '') + '?').replace(/^See .*/, 'Write it as though you are there.')}">${A.esc(note(m))}</textarea></label>
      <p class="small muted yr-hint">You will meet these words again the next time you walk here.</p>
      <a class="btn lamp block yr-go" href="#/meditate/year/${m}/go">${PLAY}Walk in ${q.name}</a>
      <div class="yr-near">${near(m - 1, `← ${MONTHS[m - 2]?.name}`)}${near(m + 1, `${MONTHS[m]?.name} →`)}</div></div>`;
    v.querySelector('#yrNote').oninput = (e) => setNote(m, e.target.value);
  }
  return {
    cardHtml: () => `<a class="homecoming-card yr-door" id="yearCard" href="#/meditate/year"><img src="year-poster.webp" alt="" width="1200" height="675"><span class="homecoming-body"><span class="grow"><span class="h3">Walk through the year</span><span class="meta">January to December, a new place for every month. ${Math.round(T.total / 60)} min, or one month at a time.</span></span><span class="homecoming-play">${PLAY}</span></span></a>`,
    view(v, parts, app) { A = app; year ||= ahead(); const m = /^([1-9]|1[0-2])$/.test(parts[0] || '') ? +parts[0] : 0; if (m) monthView(v, m); else yearView(v); const home = m ? `#/meditate/year/${m}` : '#/meditate/year', go = parts[parts.length - 1] === 'go'; if (go) begin(m || null, home, shown === home); shown = go ? '' : home; },
    close() { asked++; window.closeYearWalk?.(); },
  };
})();
