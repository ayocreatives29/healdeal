/* Homecoming: the player. The narration is the clock; the pictures are drawn live from code and follow it.
   Works without WebGL (words and voice only) and with reduced motion (still views that fade).
   The scenes themselves arrive encrypted and are unlocked in memory by the app. */
(() => {
  const TL = window.HOMECOMING, { S } = window.CI;

  /* One canvas, one list of scenes. Each scene is timed on this device, then drawn as sharply as it can manage smoothly. */
  function engine(canvas, veil, bytes) {
    if (!window.CI.context(canvas)) return null;
    const picture = async (n) => { const b = await bytes(n); return b[0] === 82 && b[1] === 73 ? createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : b; };
    const all = window.FILM(canvas, picture).filter((s) => !s.aside), byId = Object.fromEntries(all.map((s) => [s.id, s])), most = matchMedia('(pointer: coarse)').matches ? 1.05e6 : 1.5e6;
    const e = { built: 0, lost: false, frames: 0 }; let now = null, last = 0, turn = 0, slow = 0, stamp = '', fadeAt = -1e9, fadeFor = 1;
    const size = () => { const w = canvas.clientWidth || 2, h = canvas.clientHeight || 2, d = Math.min(devicePixelRatio || 1, 2), k = d * Math.min(1, Math.sqrt(most / (w * h * d * d))); return [w * k, h * k]; };
    const paint = (s, t, k = 1) => { const [w, h] = size(); s.view.draw(t, w * k, h * k); e.frames++; }, rest = () => new Promise((r) => setTimeout(r));
    e.prepare = async () => {
      let n = 0; const px = new Uint8Array(4);
      for (const s of all) {
        s.view = s.same ? byId[s.same].view : await s.make(); s.scale = 1; s.skip = 1; const gl = s.view.gl, ms = [];
        for (const q of [.02, .5, .97, .3, .7]) { await rest(); if (e.lost) return false; const a = performance.now(); paint(s, s.from + (s.to - s.from) * q); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - a); }
        const m = Math.max(...ms.slice(-2)); s.cost = m; if (m >= 13) { if (m < 17) s.scale = .86; else { s.skip = 2; s.scale = Math.max(.6, Math.min(1, Math.sqrt(30 / m))); } }
        e.onbuilt?.(e.built = ++n / all.length);
      }
      return true;
    };
    /* Between scenes, the last picture stays on a veil that melts away. */
    const change = (s, t, live) => {
      if (now) { const [w, h] = size(); veil.width = Math.round(w * .75); veil.height = Math.round(h * .75); paint(now, now.seen, now.scale); veil.getContext('2d').drawImage(canvas, 0, 0, veil.width, veil.height); veil.style.opacity = 1; fadeAt = performance.now(); fadeFor = live && Math.abs(t - s.from) < .5 ? 1100 : 350; }
      now = s; last = 0; slow = 0; turn = 1;
    };
    e.draw = (t, run, still) => {
      if (e.lost || e.built < 1) return; const v = 1 - S(0, fadeFor, performance.now() - fadeAt); if (+veil.style.opacity !== v) veil.style.opacity = v;
      const s = all.find((q) => t >= q.from && t < q.to) || all[all.length - 1], pose = still ? (s.from + s.to) / 2 + (s.still || 0) : t, [w, h] = size(), sig = [s.id, pose, w | 0, h | 0, run].join(); if (sig === stamp) return;
      if (s !== now) change(s, t, run || still); if (run && s.skip === 2 && last && (turn ^= 1)) return;
      const n = performance.now(); if (run && last) { const d = n - last; slow = d > (s.skip === 2 ? 46 : 29) && d < 400 ? slow + 1 : Math.max(0, slow - .25); if (slow > 14 && (s.scale > .56 || s.skip === 1)) { if (s.skip === 1) s.skip = 2; else s.scale = Math.max(.55, s.scale * .88); slow = 0; } }
      last = run ? n : 0; paint(s, pose, run ? s.scale : 1); s.seen = pose; stamp = sig;
    };
    canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); if (!e.lost) { e.lost = true; e.onlost?.(); } });
    e.free = () => { e.lost = true; veil.style.opacity = 0; canvas.ciStage?.gl.getExtension('WEBGL_lose_context')?.loseContext(); };
    e.scenes = all; return e;
  }

  /* ---------------- player ---------------- */
  const I = { play: '<path d="M8 5.2v13.6L19 12z"/>', pause: '<path d="M8 5.5v13M16 5.5v13"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.4M4 4v4.4h4.4"/>', words: '<path d="M4 6h16v12H4zM7.5 14.5h5M15 14.5h1.5M7.5 11h2M12 11h4.5"/>' }, svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let current;
  window.closeHomecoming = () => { current?.(); current = null; };
  window.openHomecoming = ({ sound, picture, onClose, onDone, standalone = false } = {}) => {
    window.closeHomecoming(); const from = document.activeElement, el = document.createElement('div'); el.className = 'hc hc-dark'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Homecoming, a guided visualisation');
    el.innerHTML = `<canvas class="hc-canvas" aria-hidden="true"></canvas><canvas class="hc-canvas hc-veil" aria-hidden="true"></canvas><div class="hc-shade" aria-hidden="true"></div><div class="hc-title" aria-hidden="true">Homecoming</div>

      <div class="hc-start">
        <div class="hc-orbit" aria-hidden="true"></div>
        <div class="hc-welcome">
          <div class="hc-kicker">Guided visualisation &nbsp; · &nbsp; ${clock(TL.total)}</div>
          <h1>Homecoming</h1><p>Follow the road home, from the first turn to the evening’s standing ovation.</p>
          <div class="hc-load" role="status">
            <progress max="100" value="0" aria-label="Preparing Homecoming"></progress>
            <span>Preparing your journey…</span>
          </div>
          <button type="button" class="hc-begin" disabled hidden>Preparing…</button>
          <button type="button" class="hc-reset hc-only" hidden>Listen without pictures</button>
          <button type="button" class="hc-reset hc-again" hidden>Start again</button>
        </div>
      </div>
      <p class="hc-words" aria-live="off"></p><p class="hc-note" role="status"></p>
      <button type="button" class="hc-btn hc-close" aria-label="Close">${svg('close')}</button>
      <button type="button" class="hc-btn hc-cc" aria-pressed="true" aria-label="Show words">${svg('words')}</button>
      <div class="hc-bar">
        <button type="button" class="hc-btn hc-back" aria-label="Back 10 seconds">${svg('back')}</button>
        <button type="button" class="hc-btn hc-play" aria-label="Pause">${svg('pause')}</button>
        <div class="hc-seek">
          <button type="button" class="hc-chapters" aria-haspopup="dialog" aria-label="Chapters">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h2m3 0h11M2 10h2m3 0h11M2 15h2m3 0h11"/></svg><span class="hc-chapter"></span>
          </button>
          <span class="hc-time"></span>
          <input type="range" min="0" max="${TL.total}" step="0.1" value="0" aria-label="Position">
        </div>
      </div>
      <dialog class="hc-list" aria-label="Chapters">
        <header><h2>Chapters</h2><button type="button" class="hc-btn" aria-label="Return to playback">${svg('close')}</button></header>
        <div>${TL.chapters.map(([at,label],i)=>`<button type="button" data-chapter="${i}"><span>${String(i+1).padStart(2,'0')}</span>${esc(label)}<time>${clock(at)}</time></button>`).join('')}</div>
      </dialog>
      <section class="hc-rest" hidden>
        <div class="hc-kicker">Homecoming</div>
        <h2>Take a breath.</h2>
        <p>Which moment would you like to carry with you today?</p>
        <button type="button" class="hc-continue">Resume</button>
        <button type="button" class="hc-finish hc-reset">${standalone ? 'Back to start' : 'Return to Meditation'}</button>
      </section>`;
    document.body.append(el); document.documentElement.classList.add('hc-open');
    const $ = (s) => el.querySelector(s), canvas = $('canvas'), title = $('.hc-title'), only = $('.hc-only'), words = $('.hc-words'), note = $('.hc-note'), begin = $('.hc-begin'), seek = $('input'), play = $('.hc-play'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const audio = new Audio(); audio.preload = 'auto'; let url = '', built = false; const off = new AbortController(), on = (o, n, f, q = {}) => o.addEventListener(n, f, { signal: off.signal, ...q });
    let E = null, raf = 0, t = 0, last = 0, started = false, cc = true, cueId = '', idle = 0, lock = null, dead = false, dragging = false, stalled = null;
    try { cc = localStorage.getItem('healdeal.homecoming.words') !== 'off'; } catch {}
    const list = $('.hc-list'), rest = $('.hc-rest'), loadBox = $('.hc-load'), reset = $('.hc-again');
    const bookmark = 'healdeal.homecoming.position';
    let resume = 0, reflecting = false, resumeAfterList = false, progress = 0, savedAt = -1;
    try {
      const value = Number(localStorage.getItem(bookmark));
      if (value >= 1 && value < TL.total - 1) resume = value;
    } catch {}
    function remember(value = t) {
      if (!started || dead) return;
      resume = value >= 1 && value < TL.total - 1 ? value : 0;
      savedAt = value;
      try {
        if (resume) localStorage.setItem(bookmark, String(resume));
        else localStorage.removeItem(bookmark);
      } catch {}
    }
    function setProgress() {
      const percent = Math.round((url ? 12 : 0) + (built ? 88 : progress * 86));
      $('progress').value = percent; only.hidden = !url || built || started;
      $('.hc-load span').textContent = (url ? 'Preparing the pictures' : 'Loading the voice') + ' · ' + percent + '%';
    }
    const setCC = () => { $('.hc-cc').setAttribute('aria-pressed', cc); words.hidden = !cc; };
    setCC();
    function wake() {
      el.classList.remove('hc-idle');
      clearTimeout(idle);
      if (started && !audio.paused && !reflecting && !list.open)
        idle = setTimeout(() => el.classList.add('hc-idle'), 3200);
    }
    async function lockScreen() {
      if (lock && !lock.released) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
        if (dead || audio.paused) lock?.release().catch(() => {});
      } catch {}
    }
    function say(m) { note.textContent = m; }
    function playSound() {
      audio.play().catch(err => { if (err.name !== 'AbortError') fail(); });
    }
    function toggle() {
      if (!started || reflecting || list.open) return;
      if (audio.paused) playSound(); else audio.pause();
      wake();
    }
    function fail() {
      if (dead) return;
      say(navigator.onLine === false ? 'You’re offline. Connect once to load Homecoming.' : (url ? 'The pictures couldn’t load. Check your connection and try again.' : 'The narration couldn’t load. Check your connection and try again.'));
      wake();
    }
    // Short phrases stay readable in portrait and clear the transport in landscape.
    const captions = [];
    for (const cue of TL.cues) {
      let phrase = [];
      for (const word of cue.w) {
        if (phrase.length && [...phrase,word].map(w=>w[2]).join(' ').length > 52) {
          captions.push(phrase);
          phrase = [];
        }
        phrase.push(word);
      }
      if (phrase.length) captions.push(phrase);
    }
    // A few trailing words share a timestamp. Keep them together when wrapping.
    for (let i=captions.length-1;i>0;i--) {
      const prev=captions[i-1], next=captions[i];
      while (prev.length>1 && prev[prev.length-1][0]===next[0][0]) next.unshift(prev.pop());
    }
    const timed = captions.map((w,i) => ({
      w, id: i+1, t0: w[0][0]-.22,
      t1: w[w.length-1][1], until: Math.min(w[w.length-1][1]+1.45, (captions[i+1]?.[0][0] ?? Infinity)-.22)
    }));
    const cueAt = x => timed.find(c=>x>=c.t0 && x<c.until);
    let chapter = -1, second = -1;
    function ui() {
      const c = started ? cueAt(t) : null, id = c?.id || 0;
      if (id !== cueId) {
        cueId = id;
        words.classList.toggle('on', !!c);
        words.innerHTML = c ? c.w.map(w => '<span>'+esc(w[2])+'</span>').join(' ') : '';
      }
      if (c && cc) {
        c.w.forEach((w,i)=>words.children[i].classList.toggle('said', t>=w[0]-.12));
        words.style.opacity = 1 - S(c.t1+.95,c.t1+1.45,t);
      }
      title.style.opacity = started ? S(2.2, 4.4, t) * (1 - S(8, 10, t)) : 0;
      if (!dragging) seek.value = t;
      seek.style.setProperty('--p', (t/TL.total*100)+'%');
      const i = TL.chapters.reduce((a,q,j)=>q[0]<=t+.01 ? j : a,0);
      if (i !== chapter || second !== Math.floor(t)) {
        chapter = i;
        second = Math.floor(t);
        const label = TL.chapters[i][1];
        $('.hc-chapter').textContent = label;
        $('.hc-time').textContent = clock(t)+' / '+clock(TL.total);
        seek.setAttribute('aria-valuetext',label+', '+clock(t));
        $('.hc-chapters').setAttribute('aria-label','Chapters, '+label);
      }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
      if (reflecting) return;
      if (started && !audio.paused && Math.abs(t-savedAt)>3) remember();
      if (started && !audio.paused && !audio.seeking && audio.readyState > 2) { t += dt; const d = audio.currentTime - t; t = Math.abs(d) > .16 ? audio.currentTime : t + d * .06; }
      t = Math.min(t, TL.total); ui();
      try {
        E?.draw(started ? t : .02, started && !audio.paused && !reduced.matches, reduced.matches);
      } catch (err) {
        console.error(err);
        E?.onlost?.();
      }
    }
    function jump(x) {
      t = Math.max(0,Math.min(TL.total-.2,x));
      try { audio.currentTime = t; } catch {}
      remember();
      wake();
    }
    function start(at = 0) {
      if (dead || !url || !built) return;
      started = true;
      reflecting = false;
      rest.hidden = true;
      el.classList.remove('hc-reflect');
      el.classList.add('hc-on');
      say('');
      jump(at);
      playSound();
      play.focus({preventScroll:true});
      if ('mediaSession' in navigator) try {
        navigator.mediaSession.metadata = new MediaMetadata({title:'Homecoming',artist:'Divine Life'});
        navigator.mediaSession.setActionHandler('play',()=>{if (!reflecting && !list.open) playSound();});
        navigator.mediaSession.setActionHandler('pause',()=>audio.pause());
      } catch {}
    }
    function reflect(ended = false) {
      if (dead || reflecting) return;
      if (!started) { if (!standalone) leave(); return; }
      reflecting = true;
      audio.pause();
      remember(ended ? 0 : t);
      wake();
      say('');
      el.classList.add('hc-reflect');
      rest.hidden = false;
      $('.hc-continue').textContent = resume ? 'Resume at '+clock(resume) : 'Start again';
      $('.hc-continue').focus({preventScroll:true});
      if (ended) onDone?.();
    }
    function leave() {
      if (!standalone) { window.closeHomecoming(); onClose?.(); return; }
      started = reflecting = false;
      rest.hidden = true;
      el.classList.remove('hc-on','hc-reflect');
      t = 0;
      ui();
      offer();
      begin.focus({preventScroll:true});
    }
    function close() {
      if (dead) return;
      if (!reflecting) remember();
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      off.abort();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (url) URL.revokeObjectURL(url);
      lock?.release?.().catch(()=>{});
      if (started && 'mediaSession' in navigator) try {
        for (const action of ['play','pause']) navigator.mediaSession.setActionHandler(action,null);
        navigator.mediaSession.metadata = null;
      } catch {}
      E?.free();
      el.remove();
      document.documentElement.classList.remove('hc-open');
      if (from?.isConnected) from.focus({preventScroll:true});
    }
    current = close;
    el.classList.toggle('hc-standalone',standalone);
    on(begin,'click',()=>url && built ? start(resume) : load());
    on(only,'click',()=>{ plain(); start(resume); });
    on(reset,'click',()=>start());
    on(play,'click',toggle);
    on($('.hc-close'),'click',()=>reflect());
    on($('.hc-continue'),'click',()=>start(resume));
    on($('.hc-finish'),'click',leave);
    on($('.hc-cc'),'click',()=>{
      cc = !cc;
      try { localStorage.setItem('healdeal.homecoming.words',cc?'on':'off'); } catch {}
      setCC();
      wake();
    });
    on($('.hc-back'),'click',()=>jump(t-10));
    on(seek,'input',()=>{dragging=true; jump(+seek.value);});
    on(seek,'change',()=>{dragging=false;});
    on(seek,'pointercancel',()=>{dragging=false;});
    on($('.hc-chapters'),'click',()=>{
      resumeAfterList = !audio.paused;
      audio.pause();
      list.querySelectorAll('[data-chapter]').forEach((btn,i)=>btn.setAttribute('aria-current',i===chapter?'true':'false'));
      list.showModal();
      const active = list.querySelector('[aria-current=true]');
      active?.focus({preventScroll:true});
      active?.scrollIntoView({block:'center'});
    });
    on(list,'click',e=>{
      const btn = e.target.closest('button');
      if (btn?.hasAttribute('data-chapter')) jump(TL.chapters[+btn.dataset.chapter][0]);
      if (btn || e.target===list) list.close();
    });
    on(list,'close',()=>{
      if (resumeAfterList && !reflecting) playSound();
      wake();
    });
    on(el,'click',e=>{
      if (reflecting || !started || list.open || e.target.closest('button,dialog,.hc-bar')) return;
      if (el.classList.contains('hc-idle')) wake();
      else if (!audio.paused) { clearTimeout(idle); el.classList.add('hc-idle'); }
    });
    on(el,'pointermove',e=>{if(e.pointerType==='mouse') wake();});
    on(audio,'play',()=>{
      play.innerHTML=svg('pause');
      play.setAttribute('aria-label','Pause');
      say('');
      lockScreen();
      wake();
    });
    on(audio,'pause',()=>{
      play.innerHTML=svg('play');
      play.setAttribute('aria-label','Play');
      if (!reflecting) remember();
      lock?.release?.().catch(()=>{});
      wake();
    });
    on(audio,'waiting',()=>{if(started && !audio.paused) say('Loading…');});
    on(audio,'playing',()=>say(''));
    on(audio,'error',()=>{if(started) fail();});
    on(audio,'ended',()=>{t=TL.total; reflect(true);});
    on(window,'pagehide',()=>{if(!reflecting) remember();});
    on(document,'visibilitychange',()=>{
      if (document.hidden && !reflecting) remember();
      if (!document.hidden && started && !audio.paused) lockScreen();
    });
    on(document,'keydown',e=>{
      if (list.open) return;
      if (e.key==='Escape') {
        e.preventDefault();
        if (reflecting) leave(); else reflect();
      } else if (e.key===' ' && started && !e.target.closest('button')) {
        e.preventDefault();
        toggle();
      } else if (e.key==='Tab') {
        wake();
        const f=[...el.querySelectorAll('button,input')].filter(b=>!b.disabled && b.offsetParent && getComputedStyle(b).visibility==='visible');
        const a=f[0],z=f[f.length-1];
        if(!a) { e.preventDefault(); return; }
        if(!f.includes(document.activeElement) || (e.shiftKey && a===document.activeElement) || (!e.shiftKey && z===document.activeElement)) {
          e.preventDefault();
          (e.shiftKey?z:a).focus();
        }
      }
    });
    function offer() {
      if (dead || !built || !url || started) return;
      loadBox.hidden = true;
      begin.disabled = begin.hidden = false;
      begin.textContent = resume ? 'Resume at '+clock(resume) : 'Begin';
      reset.hidden = !resume;
      if (el.contains(document.activeElement) || standalone) begin.focus({preventScroll:true});
    }
    async function load() {
      begin.disabled = begin.hidden = true;
      loadBox.hidden = false;
      say('');
      setProgress();
      const again = stalled; stalled = null; again?.();
      if (url) return;
      try {
        const b = await sound();
        if (dead) return;
        url = URL.createObjectURL(b);
        audio.src = url;
        setProgress();
        offer();
      } catch { retry(); }
    }
    function retry() {
      if (dead || started) return;
      fail();
      loadBox.hidden = true;
      begin.textContent='Try again';
      begin.disabled = begin.hidden = false;
    }
    // A picture that can't be fetched waits here for "Try again", so nothing already prepared is lost.
    let waiting = null;
    async function bytes(name) {
      for (;;) {
        try { return await picture(name); }
        catch { if (dead || built) throw Error('closed'); waiting ||= new Promise((ok) => { stalled = () => { waiting = null; ok(); }; retry(); }); await waiting; }
      }
    }
    function ready() {
      if (dead || built) return;
      built = true; only.hidden = true;
      setProgress();
      offer();
    }
    function plain() {
      const e = E; E = null; e?.free();
      el.classList.add('hc-plain');
      ready();
    }
    load();
    $('.hc-close').focus({preventScroll:true});
    requestAnimationFrame(()=>setTimeout(()=>{
      if (dead) return;
      try { E = engine(canvas, $('.hc-veil'), bytes); } catch (err) { console.error(err); }
      if (!E) plain();
      else {
        E.onlost = plain;
        E.onbuilt = (fraction) => { progress = fraction; setProgress(); };
        // Seek and resume can land in any chapter, so every scene is ready before any is offered.
        E.prepare().then((ok) => { if (ok) ready(); }).catch((err) => { if (dead || built) return; console.error(err); plain(); });
      }
      raf=requestAnimationFrame(frame);
    },30));
    return { el, audio, get engine() { return E; }, seek: jump, start };
  };
})();
