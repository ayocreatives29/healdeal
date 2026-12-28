/* Walk through the year: the walk. The narration is the clock; the places are drawn live and follow it.
   Works without WebGL (still pictures) and with reduced motion (one still view for each month). */
(() => {
  const T = window.YEAR_WALK, { S } = window.CI, at = Object.fromEntries(T.chapters.map(([t, ch]) => [ch, t])), coarse = matchMedia('(pointer: coarse)').matches;
  const I = { play: '<path d="M8 5.2v13.6L19 12z"/>', pause: '<path d="M8 5.5v13M16 5.5v13"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.4M4 4v4.4h4.4"/>', words: '<path d="M4 6h16v12H4zM7.5 14.5h5M15 14.5h1.5M7.5 11h2M12 11h4.5"/>', stay: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>' }, svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), chapterAt = (t) => T.chapters.reduce((a, [q, ch]) => (q <= t + .01 ? ch : a), 0), monthOf = (ch) => Math.min(12, Math.max(1, ch)), keyOf = (ch) => T.months[monthOf(ch) - 1].key, nameOf = (ch) => (ch === 0 ? 'Before you set out' : ch === 13 ? 'Home' : T.months[ch - 1].name);
  // Short phrases, timed by their share of the sentence.
  const phrases = T.cues.flatMap((c) => { const parts = []; for (const s of c.text.match(/[^.?!]+[.?!]*\s*/g)) { let line = ''; for (const bit of s.match(/[^,]+,?\s*/g)) { if (line && (line + bit).trim().length > 56) { parts.push(line); line = ''; } line += bit; } if (line.trim()) parts.push(line); } const n = parts.reduce((a, p) => a + p.length, 0); let t = c.t0; return parts.map((p, k) => { const d = (c.t1 - c.t0) * p.length / n, o = { t0: t - .15, t1: t + d, text: p.trim(), ref: c.ref, last: k === parts.length - 1 }; t += d; return o; }); });
  phrases.forEach((p, k) => { p.until = Math.min(p.t1 + (p.last ? 1.7 : .3), phrases[k + 1] ? phrases[k + 1].t0 : Infinity); });
  let current; window.closeYearWalk = () => { current?.(); current = null; };

  window.openYearWalk = ({ month = null, year, note, setNote, data, save, onClose } = {}) => {
    window.closeYearWalk(); const from = document.activeElement, el = document.createElement('div'), r0 = month ? at[month] : 0, r1 = month ? at[month + 1] - .4 : T.total, title = month ? T.months[month - 1].name : 'Walk through the year';
    el.className = 'hc hc-dark yw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${title}, a guided visualisation`);
    el.innerHTML = `<div class="yw-still" aria-hidden="true"></div><canvas class="hc-canvas" aria-hidden="true"></canvas><div class="hc-shade" aria-hidden="true"></div>
      <div class="yw-title" aria-hidden="true"><b></b><span></span></div><p class="yw-mine"></p>
      <div class="hc-start"><div class="hc-orbit" aria-hidden="true"></div><div class="hc-welcome"><div class="hc-kicker">Guided visualisation &nbsp; · &nbsp; ${clock(r1 - r0)}</div><h1>${esc(title)}</h1><p>${month ? esc(T.months[month - 1].place) + ', and what is waiting for you there.' : 'Twelve months, twelve places. Stay in any of them for as long as you like.'}</p>
        <div class="hc-load" role="status"><progress max="100" value="0" aria-label="Preparing the walk"></progress><span>Preparing the path…</span></div>
        <button type="button" class="hc-begin" disabled hidden>Begin</button><button type="button" class="hc-reset yw-first" hidden>Start from the beginning</button><p class="yw-safe">Sit or lie down somewhere safe. Never listen while driving.</p></div></div>
      <p class="hc-words" aria-live="off"></p><p class="hc-note" role="status"></p>
      <button type="button" class="hc-btn hc-close" aria-label="Close">${svg('close')}</button><button type="button" class="hc-btn hc-cc" aria-pressed="true" aria-label="Show words">${svg('words')}</button>
      <button type="button" class="yw-stay" aria-pressed="false">${svg('stay')}<span>Stay here</span></button>
      <div class="hc-bar"><button type="button" class="hc-btn hc-back" aria-label="Back 10 seconds">${svg('back')}</button><button type="button" class="hc-btn hc-play" aria-label="Play">${svg('play')}</button>
        <div class="hc-seek"><button type="button" class="hc-chapters" ${month ? 'disabled' : 'aria-haspopup="dialog"'} aria-label="Months"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h2m3 0h11M2 10h2m3 0h11M2 15h2m3 0h11"/></svg><span class="hc-chapter"></span></button><span class="hc-time"></span><input type="range" min="${r0}" max="${r1}" step="0.1" value="${r0}" aria-label="Position"></div></div>
      <dialog class="hc-list" aria-label="Months"><header><h2>Months</h2><button type="button" class="hc-btn" aria-label="Return to the walk">${svg('close')}</button></header><div>${T.chapters.map(([t, ch]) => `<button type="button" data-chapter="${ch}"><span>${ch >= 1 && ch <= 12 ? String(ch).padStart(2, '0') : ''}</span>${esc(nameOf(ch))}<time>${clock(t)}</time></button>`).join('')}</div></dialog>
      <section class="hc-rest" hidden><div class="yw-write"><div class="hc-kicker">Walk through the year</div><h2></h2><label>What did you see in <select aria-label="Month">${T.months.map((m, k) => `<option value="${k + 1}">${m.name} ${year}</option>`).join('')}</select></label><textarea maxlength="4000" aria-label="What you saw" placeholder="Write it down while it is still clear."></textarea><button type="button" class="hc-continue yw-done">Done</button><button type="button" class="hc-reset yw-on">Keep walking</button></div></section>`;
    document.body.append(el); document.documentElement.classList.add('hc-open');
    const $ = (s) => el.querySelector(s), canvas = $('canvas'), still = $('.yw-still'), big = $('.yw-title'), mine = $('.yw-mine'), words = $('.hc-words'), message = $('.hc-note'), begin = $('.hc-begin'), first = $('.yw-first'), seek = $('.hc-seek input'), play = $('.hc-play'), stayB = $('.yw-stay'), list = $('.hc-list'), rest = $('.hc-rest'), pick = $('select'), paper = $('textarea'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const audio = new Audio(); audio.preload = 'auto'; const off = new AbortController(), on = (o, n, f, q = {}) => o.addEventListener(n, f, { signal: off.signal, ...q });
    let E = null, url = '', raf = 0, t = r0, last = 0, started = false, dead = false, resting = false, dragging = false, staying = false, cc = data.words !== false, idle = 0, lock = null, wanted = null, phraseWas, chapterWas = -1, secondWas = -1, stage = { sound: 0, scenes: 0 }, resumeAfterList = false; const extra = {};
    let resume = !month && data.at > 1 && data.at < T.total - 5 ? data.at : 0;
    const say = (m) => { message.textContent = m; }, remember = () => { if (month || !started) return; const v = t > 1 && t < T.total - 5 ? Math.round(t) : 0; if ((data.at || 0) !== v) { data.at = v; save(); } };
    const setWords = () => { $('.hc-cc').setAttribute('aria-pressed', cc); words.hidden = !cc; }; setWords();
    const progress = () => { const p = Math.round(stage.sound * 35 + stage.scenes * 65); $('progress').value = p; $('.hc-load span').textContent = `Preparing the path · ${p}%`; };
    function wake() { el.classList.remove('hc-idle'); clearTimeout(idle); if (started && !audio.paused && !resting && !list.open) idle = setTimeout(() => el.classList.add('hc-idle'), 3200); }
    async function awake() { if (lock && !lock.released) return; try { lock = await navigator.wakeLock?.request('screen'); if (dead || audio.paused) lock?.release().catch(() => {}); } catch {} }
    const playSound = () => audio.play().catch((e) => { if (e.name !== 'AbortError') { say('The sound couldn’t start. Tap play to try again.'); wake(); } });
    const toggle = () => { if (!started || resting || list.open) return; if (audio.paused) playSound(); else audio.pause(); wake(); };
    function jump(x) { t = Math.max(r0, Math.min(r1 - .3, x)); wanted = t; if (audio.readyState > 0) try { audio.currentTime = t; wanted = null; } catch {} hush = performance.now(); wake(); }
    // "Stay here" goes round the quiet part of the month, and the path keeps going.
    const quiet = () => T.quiet[chapterAt(t)];
    function tick() { // also runs from the sound itself, so it still works with the screen locked
      if (!started || resting || dragging) return; const now = audio.currentTime, q = quiet();
      if (staying && q && now >= q[1] && now < q[1] + 3 && !audio.seeking) { const g = keyOf(chapterAt(t)); extra[g] = (extra[g] || 0) + q[1] - q[0]; t = q[0]; audio.currentTime = q[0]; return; }
      if (month && now >= r1) { audio.pause(); t = r1; finish(true); }
    }
    function setStay(v) { staying = v; stayB.setAttribute('aria-pressed', v); stayB.querySelector('span').textContent = v ? 'Walk on' : 'Stay here'; }

    /* ---------- the picture ---------- */
    let hush = -1e9, readyAt = 0, drawn = 0, ema = 0, seen = 0, scale = 1, stamp = '', yaw = 0, pitch = 0, yawT = 0, pitchT = 0, held = null, let_ = 0; const fps = coarse ? 33.3 : 0;
    function picture(now) {
      const ch = chapterAt(t), key = keyOf(ch), g = ch === 0 ? 0 : ch === 13 ? at[12] : at[Math.max(1, ch)], base = key === 'beach' ? (month ? r0 : 0) : g; still.style.backgroundPosition = `${(monthOf(ch) - 1) % 3 * 50}% ${Math.floor((monthOf(ch) - 1) / 3) * 33.333}%`; if (!E) return;
      if (fps && now - drawn < fps - 5) return;
      if (!E.ready(key)) { E.need(key).then(() => { readyAt = performance.now(); }, plain); } else if (started && !month) { const next = keyOf(ch + 1); if (next !== key && t > at[ch] + 5) { E.keep([key, next]); E.need(next).catch(() => {}); } else if (t > at[ch] + 5) E.keep([key]); }
      let light = 0; if (!month) for (const [b, c] of T.chapters) if (c >= 2 && c <= 12) light = Math.max(light, t < b ? S(b - 1.8, b - .1, t) : 1 - S(b + .3, b + 3.0, t)); if (started) light = Math.max(light, 1 - S(r0 + .2, r0 + 3.2, t), month ? S(r1 - 1.6, r1, t) : S(T.total - 4, T.total - .6, t)); light = Math.max(light, 1 - S(0, 900, now - hush), 1 - S(0, 1100, now - readyAt));
      const quietly = reduced.matches, time = t - base + (extra[key] || 0) + 4, place = E.place(key), W = canvas.clientWidth || 2, H = canvas.clientHeight || 2, d = Math.min(devicePixelRatio || 1, 2), k = d * Math.min(1, Math.sqrt((coarse ? .82e6 : 1.15e6) / (W * H * d * d))) * scale;
      if (!held && now - let_ > 2200) { yawT *= .96; pitchT *= .96; } yaw += (yawT - yaw) * .14; pitch += (pitchT - pitch) * .14;
      const sig = [key, !!place, W, H, light.toFixed(3), quietly || (audio.paused && started) ? 'still' : now, t.toFixed(1), yaw.toFixed(3), pitch.toFixed(3)].join(); if (sig === stamp) return; stamp = sig;
      if (started && !audio.paused && !document.hidden && drawn && now - drawn < 400) { ema = ema ? ema * .92 + (now - drawn) * .08 : now - drawn; if (++seen > 24 && ema > (coarse ? 43 : 38) && scale > .5) { scale *= .84; seen = 0; ema = 0; } }
      drawn = now; E.draw(key, started ? time : 4 + (now % 6e5) / 1000 * .15, (quietly ? 9 : started ? time : 4) * (place ? place.speed : 1), { light: started ? light : 0, yaw, pitch, still: quietly }, W * k, H * k);
    }
    function ui() {
      const ch = chapterAt(t), p = started ? phrases.find((q) => t >= q.t0 && t < q.until) : null; if (p !== phraseWas) { phraseWas = p; words.classList.toggle('on', !!p); words.innerHTML = p ? `${esc(p.text)}${p.ref ? `<small>${esc(p.ref)}</small>` : ''}` : ''; }
      const b = at[ch], show = started && (ch >= 1 && ch <= 12 ? S(b + 1.8, b + 3.2, t) * (1 - S(b + 7.4, b + 9, t)) : ch === 0 ? S(2, 4, t) * (1 - S(6, 7, t)) : 0); big.style.opacity = show || 0;
      const q = T.quiet[ch], text = q && started ? note(ch) : '', shown = text ? S(q[0] + .6, q[0] + 2, t) * (staying ? 1 : 1 - S(q[1] - 2.6, q[1] - 1, t)) : 0; if (mine.dataset.text !== text) { mine.dataset.text = text; mine.innerHTML = text ? `<small>What you saw here</small>${esc(text.length > 170 ? text.slice(0, 165).replace(/\s+\S*$/, '') + '…' : text)}` : ''; } mine.style.opacity = cc ? shown : 0;
      if (!dragging) seek.value = t; seek.style.setProperty('--p', `${(t - r0) / (r1 - r0) * 100}%`); stayB.hidden = !started || !q;
      if (ch !== chapterWas || secondWas !== Math.floor(t)) { if (ch !== chapterWas) { if (staying && chapterWas >= 0) setStay(false); big.firstChild.textContent = ch >= 1 && ch <= 12 ? nameOf(ch) : 'Walk through the year'; big.lastChild.textContent = ch >= 1 && ch <= 12 ? T.months[ch - 1].place : String(year); } chapterWas = ch; secondWas = Math.floor(t); $('.hc-chapter').textContent = nameOf(ch); $('.hc-time').textContent = `${clock(t - r0)} / ${clock(r1 - r0)}`; seek.setAttribute('aria-valuetext', `${nameOf(ch)}, ${clock(t - r0)}`); $('.hc-chapters').setAttribute('aria-label', `Months, ${nameOf(ch)}`); }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (resting) return;
      if (started && !audio.paused && !audio.seeking && audio.readyState > 2 && wanted === null) { t += dt; const d = audio.currentTime - t; t = Math.abs(d) > .16 ? audio.currentTime : t + d * .06; tick(); } if (resting) return;
      t = Math.min(t, r1); ui(); try { picture(now); } catch (e) { console.error(e); plain(); }
    }
    function plain() { if (dead || el.classList.contains('hc-plain')) return; const e = E; E = null; try { e?.free(); } catch {} el.classList.add('hc-plain'); stage.scenes = 1; offer(); }

    /* ---------- beginning, resting, leaving ---------- */
    function start(x) {
      if (dead || !url || stage.scenes < 1) return; started = true; resting = false; rest.hidden = true; el.classList.remove('hc-reflect'); el.classList.add('hc-on'); say(''); jump(x); hush = -1e9; playSound(); play.focus({ preventScroll: true });
      if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Divine Life' }); navigator.mediaSession.setActionHandler('play', () => { if (!resting && !list.open) playSound(); }); navigator.mediaSession.setActionHandler('pause', () => audio.pause()); } catch {}
    }
    function finish(ended = false) {
      if (dead || resting) return; if (!started) return leave(); const m = month || monthOf(chapterAt(t)); resting = true; audio.pause(); if (ended && !month) { data.at = 0; save(); } else remember(); resume = ended ? 0 : t; el.classList.add('hc-reflect'); rest.hidden = false;
      $('.hc-rest h2').textContent = ended ? (month ? `You have walked through ${title}.` : 'You have walked the whole year.') : 'Take a breath.'; $('.yw-on').textContent = ended ? 'Walk again' : 'Keep walking'; pick.value = m; paper.value = note(m); $('.yw-done').focus({ preventScroll: true });
    }
    function leave() { window.closeYearWalk(); onClose?.(); }
    function close() {
      if (dead) return; if (!resting) remember(); dead = true; cancelAnimationFrame(raf); clearTimeout(idle); off.abort(); audio.pause(); audio.removeAttribute('src'); audio.load(); if (url) URL.revokeObjectURL(url); lock?.release?.().catch(() => {});
      if (started && 'mediaSession' in navigator) try { for (const a of ['play', 'pause']) navigator.mediaSession.setActionHandler(a, null); navigator.mediaSession.metadata = null; } catch {} try { E?.free(); } catch {} el.remove(); document.documentElement.classList.remove('hc-open'); if (from?.isConnected) from.focus({ preventScroll: true });
    }
    current = close;
    function offer() { progress(); if (dead || !url || stage.scenes < 1 || started) return; $('.hc-load').hidden = true; begin.hidden = begin.disabled = false; begin.textContent = resume ? `Continue from ${nameOf(chapterAt(resume)) === 'Before you set out' ? 'the start' : T.months[monthOf(chapterAt(resume)) - 1].name}` : 'Begin'; first.hidden = !resume; if (el.contains(document.activeElement)) begin.focus({ preventScroll: true }); }
    async function sound() {
      begin.hidden = begin.disabled = true; $('.hc-load').hidden = false; say(''); progress();
      try { const r = await fetch(T.sound); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(); if (dead) return; url = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' })); audio.src = url; stage.sound = 1; offer(); window.caches?.open('year-sound').then(async (c) => { for (const q of await c.keys()) if (!q.url.endsWith(T.sound)) c.delete(q); }).catch(() => {}); }
      catch { if (dead) return; say(navigator.onLine === false ? 'You’re offline. Connect once to load the walk.' : 'The sound couldn’t load. Check your connection and try again.'); $('.hc-load').hidden = true; begin.textContent = 'Try again'; begin.hidden = begin.disabled = false; }
    }
    on(begin, 'click', () => (url ? start(resume || r0) : sound())); on(first, 'click', () => start(r0)); on(play, 'click', toggle); on($('.hc-close'), 'click', () => finish()); on($('.yw-done'), 'click', leave); on($('.yw-on'), 'click', () => start(resume || r0));
    on($('.hc-cc'), 'click', () => { cc = !cc; data.words = cc; save(); setWords(); wake(); }); on($('.hc-back'), 'click', () => jump(t - 10)); on(stayB, 'click', () => { setStay(!staying); wake(); });
    on(pick, 'change', () => { paper.value = note(+pick.value); }); on(paper, 'input', () => setNote(+pick.value, paper.value));
    on(seek, 'input', () => { dragging = true; jump(+seek.value); }); on(seek, 'change', () => { dragging = false; }); on(seek, 'pointercancel', () => { dragging = false; });
    on($('.hc-chapters'), 'click', () => { resumeAfterList = !audio.paused; audio.pause(); const ch = chapterAt(t); list.querySelectorAll('[data-chapter]').forEach((b) => b.setAttribute('aria-current', +b.dataset.chapter === ch ? 'true' : 'false')); list.showModal(); const a = list.querySelector('[aria-current=true]'); a?.focus({ preventScroll: true }); a?.scrollIntoView({ block: 'center' }); });
    on(list, 'click', (e) => { const b = e.target.closest('button'); if (b?.dataset.chapter) jump(at[b.dataset.chapter]); if (b || e.target === list) list.close(); }); on(list, 'close', () => { if (resumeAfterList && !resting) playSound(); wake(); });
    // Drag to look around; tap to hide or show the controls.
    let moved = 0; on(canvas, 'pointerdown', (e) => { if (!started) return; held = [e.clientX, e.clientY]; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} }); on(canvas, 'pointermove', (e) => { if (!held) return; const k = 1.5 / Math.max(320, Math.min(innerWidth, innerHeight)), x = e.clientX - held[0], y = e.clientY - held[1]; moved += Math.abs(x) + Math.abs(y); held = [e.clientX, e.clientY]; if (moved > 8) { yawT = Math.max(-1.9, Math.min(1.9, yawT - x * k)); pitchT = Math.max(-.5, Math.min(.65, pitchT + y * k)); } });
    on(el, 'pointermove', (e) => { if (e.pointerType === 'mouse' && !held) wake(); });
    for (const n of ['pointerup', 'pointercancel']) on(canvas, n, () => { held = null; let_ = performance.now(); });
    on(el, 'click', (e) => { if (resting || !started || list.open || moved > 8 || e.target.closest('button,dialog,.hc-bar')) { moved = 0; return; } if (el.classList.contains('hc-idle')) wake(); else if (!audio.paused) { clearTimeout(idle); el.classList.add('hc-idle'); } });
    on(audio, 'loadedmetadata', () => { if (wanted !== null) { audio.currentTime = wanted; wanted = null; } }); on(audio, 'play', () => { play.innerHTML = svg('pause'); play.setAttribute('aria-label', 'Pause'); say(''); awake(); wake(); }); on(audio, 'pause', () => { play.innerHTML = svg('play'); play.setAttribute('aria-label', 'Play'); if (!resting) remember(); lock?.release?.().catch(() => {}); wake(); });
    on(audio, 'timeupdate', () => { if (document.hidden && !audio.seeking && wanted === null) t = audio.currentTime; tick(); }); on(audio, 'ended', () => { t = r1; finish(true); }); on(audio, 'error', () => { if (started && !dead) say('The sound stopped. Close the walk and open it again.'); });
    on(window, 'pagehide', () => { if (!resting) remember(); }); on(document, 'visibilitychange', () => { if (document.hidden && !resting) remember(); if (!document.hidden && started && !audio.paused) awake(); });
    on(document, 'keydown', (e) => { if (list.open) return; if (e.key === 'Escape') { e.preventDefault(); if (resting) leave(); else finish(); } else if (e.key === ' ' && started && !resting && !e.target.closest('button')) { e.preventDefault(); toggle(); } else if (e.key === 'Tab') { wake(); const f = [...el.querySelectorAll('button,input,select,textarea')].filter((b) => !b.disabled && b.offsetParent && getComputedStyle(b).visibility === 'visible'), a = f[0], z = f[f.length - 1]; if (!a) return e.preventDefault(); if (!f.includes(document.activeElement) || (e.shiftKey && a === document.activeElement) || (!e.shiftKey && z === document.activeElement)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } } });
    sound(); $('.hc-close').focus({ preventScroll: true });
    requestAnimationFrame(() => setTimeout(async () => {
      if (dead) return; try { E = window.createYearScenes(canvas); } catch (e) { console.error(e); } raf = requestAnimationFrame(frame); if (!E) return plain(); on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); plain(); });
      try { const key = keyOf(chapterAt(resume || r0)), ok = E.need(key); t = resume || r0; await E.compiled(); if (dead) return; stage.scenes = .6; progress(); await ok; if (dead) return; readyAt = -1e9; stage.scenes = 1; offer(); } catch (e) { if (!dead) { console.error(e); plain(); } }
    }, 30));
    return { el, audio, jump, start, get engine() { return E; }, get t() { return t; }, extra };
  };
})();
