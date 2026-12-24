/* Observe to Do: assisted meditation on one promise, for one issue, in six stages:
   set the Lord before you (Psalm 16:8, at the golden lampstand), the issue, God's promises, eat the word, observe to do, hold on.
   Eating aloud, then silence with pen and paper, follows the testimony Pastor Poju Oyemade reads in
   The Power of Focused Meditation (from 14:01). Everything written here stays on this device. */
(() => {
  const AREAS = window.PRACTICE_AREAS, GUIDE = window.PRACTICE_GUIDE, ASK = window.PRACTICE_ASK, HOME = '#/meditate/word';
  const SERMON = 'https://www.youtube.com/watch?v=ikJqntMaMfs&t=', GROW = [5, 7, 10, 12, 15, 20, 25], CARE = { health: 'your doctor', case: 'your lawyer or adviser', provision: 'someone skilled with money', work: 'someone skilled in this work' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), S01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const SMALL = new Set('a an and are as at be but by do for from had has have he her him his i if in into is it its me my no nor not of on or our own shall so that the their them then there they this to up us was we were when which who whom will with won’t don’t you your also even let yes all any one may says said am what'.split(' '));
  let A, current = null; // A: what the app lends us (its state, saving, helpers)

  /* ---------------- Words into breaths ---------------- */
  const count = (s) => s.trim().split(/\s+/).length;
  function phrases(text) {
    const parts = text.replace(/[“”‘]/g, '').replace(/([.?!,])’/g, '$1').match(/[^,;:.!?]+[,;:.!?]*[’)]*\s*/g) || [text], out = [];
    const add = (p) => {
      const z = out.at(-1), whole = /[.?!]$/.test(z || ''); // a short piece joins its own sentence, never the one before
      if (z && (count(p) < 3 || count(z) < 3) && count(p) + count(z) <= 9 && (!whole || (count(z) < 3 && /[.?!]$/.test(p)) || (count(p) < 3 && /[.?!]$/.test(p)))) out[out.length - 1] += ' ' + p; else out.push(p);
    };
    for (let p of parts.map((x) => x.trim()).filter(Boolean)) {
      while (count(p) > 10) { // too long for one breath: turn at the joining word nearest the middle
        const w = p.split(/\s+/), mid = w.length / 2; let at = 0;
        w.forEach((x, i) => { if (i > 2 && i < w.length - 2 && /^(and|that|who|which|for|in|to|of|with|because|when|but|from|as|on|by|even|than|according)$/i.test(x) && Math.abs(i - mid) < Math.abs(at - mid)) at = i; });
        if (!at) break; add(w.slice(0, at).join(' ')); p = w.slice(at).join(' ');
      }
      add(p);
    }
    return out;
  }
  const inner = (t) => t.replace(/^(My|Our|The|A|An|His|Her|Their|This)\b/, (w) => w.toLowerCase()); // inside a sentence
  const lean = (words) => { let best = 0, n = -1; words.forEach((w, i) => { const k = w.toLowerCase().replace(/[^a-z’]/g, ''), v = SMALL.has(k) ? 0 : k.length + i * .01; if (v > n) { n = v; best = i; } }); return best; };
  const asks = (area, mins, kind) => {
    if (kind === 'outcome') return ['end1', 'true', 'end2', 'end3'];
    const own = ASK[area] ? [area] : [], more = (area === 'family' ? ['root', 'missing', 'see', 'who', 'limit'] : area === 'person' ? ['root', 'missing', 'limit'] : area === 'case' ? ['who', 'limit', 'see', 'root'] : ['missing', 'limit', 'who', 'see', 'root']), n = mins <= 7 ? 4 : mins <= 10 ? 5 : mins <= 15 ? 6 : 8;
    return ['true', ...own, ...more].slice(0, n - 1).concat('first');
  };

  /* ---------------- The voice ---------------- */
  let pack = null;
  const loadVoice = () => (pack ||= fetch('practice-voice.bin').then((r) => { if (!r.ok) throw Error('voice'); return r.arrayBuffer(); }).then((b) => { const n = new DataView(b).getUint32(0, true); return { index: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, base: 4 + n }; }).catch(() => { pack = null; return null; }));

  /* ---------------- The stream: many scattered thoughts, gathering into one steady flow ---------------- */
  function stream(canvas) {
    const x = canvas.getContext('2d'), N = 34, seed = Array.from({ length: N }, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 9631.77 % 1, Math.sin(i * 3.77) * 751.31 % 1].map(Math.abs));
    const st = { calm: .1, want: .1, level: 0, light: .15, wantLight: .15, y: .5, wantY: .5 }; let raf = 0, last = 0, t = 0, drawn = '';
    const draw = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      x.globalCompositeOperation = 'source-over'; const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0b0e2a'); bg.addColorStop(1, '#070816'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
      const cy = h * st.y, R = Math.max(w, h) * .62, g = x.createRadialGradient(w / 2, cy, 0, w / 2, cy, R), a = st.light * (.9 + .1 * Math.sin(t * .6)); g.addColorStop(0, `rgba(255,205,120,${.5 * a})`); g.addColorStop(.35, `rgba(214,140,70,${.24 * a})`); g.addColorStop(1, 'rgba(60,60,140,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const loose = 1 - st.calm, step = Math.max(12, w / 90); x.lineWidth = d * (1 + .5 * st.calm);
      for (let i = 0; i < N; i++) {
        const [p, q, s] = seed[i], off = (i / (N - 1) - .5), gold = s < .34 + .5 * st.light, al = (.16 + .30 * q) * (.55 + .45 * st.light), c = gold ? '246,205,128' : '132,158,245', line = x.createLinearGradient(0, 0, w, 0); line.addColorStop(0, `rgba(${c},0)`); line.addColorStop(.28, `rgba(${c},${al})`); line.addColorStop(.72, `rgba(${c},${al})`); line.addColorStop(1, `rgba(${c},0)`);
        x.strokeStyle = line; x.beginPath();
        for (let k = 0; k * step <= w + step; k++) { const u = k * step / w, env = Math.sin(Math.PI * Math.min(1, u)); const y = cy + off * h * (.05 + .42 * loose) * (.6 + .4 * Math.sin(u * 3 + p * 6)) + h * loose * (.075 * Math.sin(u * (5 + 6 * p) - t * (.35 + .5 * q) + p * 9) + .05 * Math.sin(u * (11 + 8 * q) + t * (.4 + .4 * p) + s * 9)) + h * .012 * Math.sin(u * 7 - t * .9 + off * 3) + h * .05 * st.level * env * Math.sin(u * (16 + 5 * p) - t * 6 + p * 6); k ? x.lineTo(k * step, y) : x.moveTo(0, y); }
        x.stroke();
      }
    };
    const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 31) return; const dt = Math.min(.1, (now - last) / 1000); last = now; const k = 1 - Math.exp(-dt / 2.2); st.calm += (st.want - st.calm) * k; st.light += (st.wantLight - st.light) * k; st.y += (st.wantY - st.y) * k; st.level *= Math.exp(-dt * 3.2); if (!reduced.matches) t += dt; const sig = [st.calm.toFixed(2), st.light.toFixed(2), canvas.clientWidth, canvas.clientHeight].join(); if (reduced.matches && sig === drawn) return; if (reduced.matches) st.level = 0; drawn = sig; draw(); };
    raf = requestAnimationFrame(loop); st.stop = () => cancelAnimationFrame(raf); return st;
  }

  /* ---------------- The golden lampstand ---------------- */
  const script = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(Error(src)); }; document.head.append(e); });
  let lampFiles = null; // the drawing code and the traced shape, fetched once
  const loadLamp = () => (lampFiles ||= (async () => { const bytes = fetch('lampstand.bin').then((q) => { if (!q.ok) throw Error('lampstand'); return q.arrayBuffer(); }); if (!window.CI?.context) await script('ci-gl.js'); if (!window.createLampstand) await script('lampstand.js'); return new Uint8Array(await bytes); })().catch((e) => { lampFiles = null; throw e; }));
  // One lampstand on one canvas. lit[] eases towards want[]; it only draws while it is shown.
  function lampstand(canvas) {
    const st = { lit: Array(7).fill(0), want: Array(7).fill(0), near: 0, wantNear: 0, rise: 0, shown: false, ready: false, failed: false, onready: null }; let raf = 0, last = 0, t = 0, V = null, scale = 1, slow = 0, dead = false, sig = '';
    const loop = (now) => { raf = 0; if (dead || !V || !st.shown) return; raf = requestAnimationFrame(loop); const gap = now - last; if (gap < 14) return; const dt = Math.min(.1, gap / 1000); last = now; t += dt; let moving = false;
      st.lit = st.lit.map((v, i) => { const w = st.want[i], n = v + (w - v) * (1 - Math.exp(-dt * (w > v ? 1.9 : 3))); if (Math.abs(n - w) > .004) moving = true; return n; }); st.near += (st.wantNear - st.near) * (1 - Math.exp(-dt / 9));
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const still = reduced.matches, key = [w, h, st.lit.map((q) => q.toFixed(2))].join(); if (still && key === sig) return; sig = key;
      const wide = w / h > 1.15, d = Math.min(devicePixelRatio || 1, 2), k = d * Math.min(1, Math.sqrt(1.3e6 / (w * h * d * d))) * scale; V.draw(still ? 3 : t, st.lit, { near: still ? 0 : st.near, rise: wide ? .012 : .055 + st.rise, side: wide ? .2 : 0, still }, w * k, h * k);
      if (!still) { slow = gap > 30 ? slow + 1 : Math.max(0, slow - .3); if (slow > 16 && scale > .5) { scale *= .84; slow = 0; } } };
    st.show = (on) => { st.shown = on; canvas.classList.toggle('on', on && st.ready); if (on && V && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
    st.light = (n) => { const order = [3, 2, 4, 1, 5, 0, 6]; order.forEach((l, i) => { st.want[l] = i < n ? 1 : 0; }); };
    st.stop = () => { dead = true; V = null; cancelAnimationFrame(raf); canvas.ciStage?.gl.getExtension('WEBGL_lose_context')?.loseContext(); };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) { V = null; st.failed = true; canvas.classList.remove('on'); } });
    loadLamp().then((b) => dead ? null : window.createLampstand(canvas, b)).then((v) => { if (dead) return; if (!v) throw Error('webgl'); V = v; st.ready = true; st.show(st.shown); st.onready?.(); }).catch(() => { if (!dead) { st.failed = true; st.onready?.(); } });
    return st;
  }

  /* ---------------- Matters ---------------- */
  const P = () => (A.S.practice ||= { matters: [], voice: true, follow: false, mins: 5 });
  const matter = (id) => P().matters.find((m) => m.id === id);
  const openSteps = () => P().matters.filter((m) => !m.fulfilled).flatMap((m) => m.steps.filter((s) => !s.done).map((s) => ({ m, s })));
  const BY = { today: 'Today', tomorrow: 'Tomorrow', week: 'This week' };
  const dueKey = (by) => { const d = new Date(); d.setDate(d.getDate() + (by === 'tomorrow' ? 1 : by === 'week' ? 6 : 0)); return A.dkey(d); };
  const dueText = (s) => { const k = A.dkey(), late = s.due < k; return s.due === k ? 'Today' : late ? `Waiting since ${A.fmtDate(s.due + 'T12:00')}` : `By ${A.fmtDate(s.due + 'T12:00')}`; };
  const heldText = (s) => { const n = s.held?.length || 0; return !n ? '' : s.held.includes(A.dkey()) ? ' · held today' : ` · held on ${n} ${n === 1 ? 'day' : 'days'}`; };
  // Ready for a longer silence after three full sittings at the present length.
  const nextLength = () => { const done = P().matters.flatMap((m) => m.sits).filter((x) => x.full); for (let i = GROW.length - 1; i >= 0; i--) if (done.filter((x) => x.mins >= GROW[i]).length >= 3) return GROW[Math.min(GROW.length - 1, i + 1)]; return 5; };
  const draft = () => A.S.drafts.sit;
  const stepHtml = (m, s) => `<button class="pray-tick ob-step" data-m="${m.id}" data-s="${s.id}" aria-pressed="${!!s.done}"><span class="ring">${A.ICON.tick}</span><span class="grow"><span class="ob-step-t">${A.esc(s.text)}</span><span class="meta">${s.done ? `Done ${A.fmtDate(s.done)}` : dueText(s) + heldText(s)}</span></span></button>`;
  function bindSteps(v, again) {
    v.querySelectorAll('.ob-step').forEach((b) => { b.onclick = () => { const s = matter(b.dataset.m)?.steps.find((x) => x.id === b.dataset.s); if (!s) return; s.done = s.done ? null : new Date().toISOString(); A.save(); again(); A.toast(s.done ? 'Observed, and done.' : 'Marked as not done yet'); }; });
  }
  function todayHtml(app) {
    A = app; const list = openSteps().sort((a, b) => a.s.due < b.s.due ? -1 : 1).filter(({ s }) => s.due <= dueKey('tomorrow')).slice(0, 3); if (!list.length) return '';
    return `<section class="card ob-today"><p class="eyebrow">Observe to do</p>${list.map(({ m, s }) => stepHtml(m, s)).join('')}<div class="btn-row"><a class="btn lamp" href="#/meditate/hold-${list[0].s.id}">Hold on to it</a><a class="btn" href="${HOME}">My issues</a></div></section>`;
  }

  /* ---------------- Pages ---------------- */
  const STAGES = [['The Lord before you', 'Set your eyes on Him, at the golden lampstand.', 'Psalm 16:8'], ['The issue', 'Bring one thing to be solved.', ''], ['His promises', 'Find what God has promised about it.', '2 Peter 1:4'], ['Eat the Word', 'Say it aloud, slowly, until it is part of you.', 'Jeremiah 15:16'], ['Observe to do', 'Sit in silence, with pen and paper, until you see the step.', 'Joshua 1:8'], ['Hold on', 'Keep hold of what you observed, and do it.', 'Luke 8:15']];
  function hub(v) {
    const p = P(), open = p.matters.filter((m) => !m.fulfilled), past = p.matters.filter((m) => m.fulfilled), sits = p.matters.flatMap((m) => m.sits), best = nextLength(), d = draft();
    const row = (m) => { const left = m.steps.filter((s) => !s.done).length; return `<a class="row-link" href="#/meditate/m-${m.id}"><div class="card"><div class="grow"><h2 class="h3" style="margin:0">${A.esc(m.title)}</h2><div class="muted">${A.esc(m.sits[0]?.ref || m.ref || '')}</div><div class="meta">${m.fulfilled ? `Came to pass ${A.fmtDate(m.fulfilled.date, { day: 'numeric', month: 'long', year: 'numeric' })}` : left ? `${left} ${left === 1 ? 'step' : 'steps'} to do` : `${m.sits.length} ${m.sits.length === 1 ? 'sitting' : 'sittings'}`}</div></div>${A.ICON.chev}</div></a>`; };
    v.innerHTML = A.pageTop('Observe to Do', { back: '#/meditate', backLabel: 'Meditation', lede: 'Set the Lord before you. Take one issue and one promise. Eat the Word, observe the step, and hold on until it is done.' }) + `<div class="page">
      <img class="ob-hero" src="lampstand.webp" alt="The golden lampstand, its seven lamps burning" width="1200" height="675">
      ${d?.started ? `<a class="btn lamp block" href="#/meditate/sit">Continue${d.title ? `: ${A.esc(d.title)}` : ''}</a><a class="btn block" style="margin-top:10px" href="#/meditate/begin">Begin a different issue</a>` : '<a class="btn lamp block" href="#/meditate/begin">Begin a meditation</a>'}
      ${open.length ? `<h2 class="section-h">Issues I’m bringing</h2><div class="list">${open.map(row).join('')}</div>` : ''}
      ${past.length ? `<h2 class="section-h">It came to pass</h2><div class="list">${past.map(row).join('')}</div>` : ''}
      <h2 class="section-h">How it goes</h2>
      <ol class="card ob-how">${STAGES.map(([a, b, c]) => `<li><span class="h3">${a}</span><span class="muted">${b}${c ? ` <span class="ob-cite">${c}</span>` : ''}</span></li>`).join('')}</ol>
      <h2 class="section-h">Your stillness</h2>
      <div class="card"><div class="ob-grow" role="img" aria-label="Your next length of silence is ${best} minutes">${GROW.map((m) => `<span class="${m < best ? 'past' : m === best ? 'now' : ''}">${m}</span>`).join('')}</div>
        <p class="small muted" style="margin:0">${sits.length ? `You have sat ${sits.length} ${sits.length === 1 ? 'time' : 'times'}. ` : ''}Start with 5 minutes. After three full sittings at one length, the next one opens for you.</p></div>
      <p class="scripture-snip ob-verse">“…you shall meditate on it day and night, that you may observe to do according to all that is written in it.”<span class="ref">Joshua 1:8</span></p>
      <p class="tally">The eating and the silence are drawn from Pastor Poju Oyemade’s <a href="${SERMON}836s" target="_blank" rel="noopener noreferrer">The Power of Focused Meditation</a>. The testimony begins at 14:01, and <a href="${SERMON}1032s" target="_blank" rel="noopener noreferrer">aloud, then silent, at 17:17</a>.</p></div>`;
  }

  const myPassages = () => (A.C.scriptures || []).map((q) => { const tr = A.S.translations[q.id]; return { id: q.id, ref: q.ref, verses: tr?.text && A.S.trView[q.id] === 'mine' ? [['', tr.text]] : q.verses.map((x) => [x.n, x.text]) }; });
  // A new sitting. The Lord comes first, before the issue is even named.
  function start(m, kind, preset) {
    const old = draft(); if (old && (old.notes || old.step || old.sat > 60) && !confirm(`You have an unfinished sitting: ${old.title}. Leave it and begin again?`)) { location.replace('#/meditate/sit'); return; }
    const p = preset && myPassages().find((x) => x.id === preset);
    A.S.drafts.sit = { m: m?.id || null, title: m?.title || '', area: m?.area || '', kind: kind || 'step', ref: p?.ref || '', verses: p ? (p.verses.length > 3 ? p.verses.slice(0, 3) : p.verses) : [], mins: Math.min(P().mins || 5, nextLength()), stage: 'gaze', notes: '', step: '', by: 'today', returns: 0, sat: 0, started: new Date().toISOString() };
    A.save(); location.replace('#/meditate/sit');
  }

  function matterPage(v, m) {
    const again = () => { const y = scrollY; matterPage(v, m); scrollTo(0, y); };
    v.innerHTML = A.pageTop('', { back: HOME, backLabel: 'Observe to Do' }) + `<div class="page"><h1 class="title">${A.esc(m.title)}</h1><p class="theme">Brought ${A.fmtDate(m.created, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      ${m.fulfilled ? `<section class="card ob-done"><p class="eyebrow">It came to pass · ${A.fmtDate(m.fulfilled.date, { day: 'numeric', month: 'long' })}</p>${m.fulfilled.text ? `<p>${A.esc(m.fulfilled.text)}</p>` : ''}</section>` : ''}
      ${m.steps.length ? `<h2 class="section-h">Observe to do</h2><div class="card ob-steps">${m.steps.map((s) => stepHtml(m, s)).join('')}${m.fulfilled || !m.steps.some((s) => !s.done) ? '' : `<a class="btn block" style="margin-top:10px" href="#/meditate/hold-${m.steps.find((s) => !s.done).id}">Hold on to it</a>`}</div>` : ''}
      ${m.fulfilled ? '' : `<div class="btn-row" style="margin:6px 0 4px"><a class="btn lamp" href="#/meditate/again-${m.id}">Meditate again</a><a class="btn" href="#/meditate/inquire-${m.id}">Inquire about the outcome</a></div>`}
      <h2 class="section-h">Sittings</h2><div class="list">${m.sits.map((x) => `<div class="card"><p class="eyebrow">${A.fmtDate(x.date)} · ${x.mins ? `${x.mins} min of silence` : 'spoken aloud'}${x.kind === 'outcome' ? ' · the outcome' : ''}</p><h3 class="h3">${A.esc(x.ref)}</h3><p class="ob-word">${A.esc(x.text)}</p>${x.notes ? `<p class="ob-notes">${A.esc(x.notes)}</p>` : '<p class="muted small">Nothing written that time.</p>'}</div>`).join('')}</div>
      ${m.fulfilled ? '<button class="btn block" id="obReopen" style="margin-top:18px">Bring this issue again</button>' : `<details class="paste" style="margin-top:18px"><summary>It has come to pass</summary><label class="field"><span>What did God do?</span><textarea id="obTest" placeholder="Write your testimony"></textarea></label><button class="btn primary" id="obFul">Save my testimony</button></details>`}
      <button class="btn ember block" id="obDel" style="margin-top:14px">Delete this issue</button></div>`;
    const $ = (s) => v.querySelector(s); bindSteps(v, again);
    if ($('#obFul')) $('#obFul').onclick = () => { const text = $('#obTest').value.trim(); m.fulfilled = { date: new Date().toISOString(), text }; A.addJournal({ type: 'meditation', title: `It came to pass: ${m.title}`, fields: text ? [{ label: 'My testimony', text }] : [] }); A.save(); matterPage(v, m); scrollTo(0, 0); A.toast('Thanks be to God.'); };
    if ($('#obReopen')) $('#obReopen').onclick = () => { m.fulfilled = null; A.save(); matterPage(v, m); };
    $('#obDel').onclick = () => { if (!confirm('Delete this issue, with its steps and sittings? Journal entries stay. This can’t be undone.')) return; P().matters = P().matters.filter((x) => x !== m); A.save(); location.hash = HOME; };
  }

  /* ---------------- The sitting ---------------- */
  const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  function sit(d, holding) {
    const el = document.createElement('div'), from = document.activeElement, off = new AbortController(), on = (o, n, f, capture = false) => o.addEventListener(n, f, { signal: off.signal, capture }); el.className = 'ob'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Observe to Do');
    el.innerHTML = `<canvas class="ob-stream" aria-hidden="true"></canvas><canvas class="ob-lamp" aria-hidden="true"></canvas><div class="ob-shade" aria-hidden="true"></div><header class="ob-bar"><button type="button" class="ob-ic" data-x aria-label="Close and keep my place">${X}</button><div class="ob-where"><ol class="ob-flames" aria-hidden="true">${STAGES.map(() => '<li><svg viewBox="0 0 12 18"><path d="M6 1c.6 3.6 4.6 5.800 4.600 10.200A4.600 4.700 0 0 1 6 16.500a4.600 4.700 0 0 1-4.600-5.300C1.400 8.400 4.800 6.800 6 1Z"/></svg></li>').join('')}</ol><p class="ob-name" aria-live="polite"></p></div><button type="button" class="ob-ic ob-v" aria-pressed="true" aria-label="Sonia’s voice">${A.ICON.sound}</button></header><main class="ob-main" tabindex="-1"></main>`;
    document.body.append(el); document.documentElement.classList.add('ob-open'); const $ = (s) => el.querySelector(s), main = $('.ob-main'), flow = stream($('.ob-stream')), lamp = lampstand($('.ob-lamp')), player = new Audio(), told = () => d.verses.map((x) => x[1]).join(' ');
    let lines = d.verses.flatMap((x) => phrases(x[1]));
    let dead = false, voice = P().voice !== false, mic = null, tick = 0, url = '', lock = null, onKey = null, leaveStage = null, spoken = 0; const keep = () => A.saveSoon();
    const setVoice = () => { $('.ob-v').setAttribute('aria-pressed', voice); }; setVoice();
    async function say(id) { const mine = ++spoken, on = () => voice || id === 'bell'; if (!on() || dead) return; const p = await loadVoice(); if (!p || dead || !on() || mine !== spoken) return; const e = p.index[id]; if (!e) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([p.b.slice(p.base + e[0], p.base + e[0] + e[1])], { type: 'audio/mp4' })); player.src = url; try { await player.play(); } catch {} }
    const hush = () => { spoken++; player.pause(); }, talking = () => !player.paused && !player.ended;
    // iPhones only let sound play later if the first play comes from a touch.
    let ready = false; on(el, 'click', () => { if (ready) return; ready = true; if (player.paused) { player.src = SILENT; player.play().catch(() => {}); } }, true);
    async function awake(yes) { try { if (yes && !lock) lock = await navigator.wakeLock?.request('screen'); else if (!yes) { lock?.release(); lock = null; } if (dead) lock?.release(); } catch {} } on(document, 'visibilitychange', () => { if (!document.hidden && lock?.released) { lock = null; awake(true); } });
    function show(stage, html) { leaveStage?.(); leaveStage = null; onKey = null; d.stage = stage; keep(); el.dataset.stage = stage; flow.wantY = { still: .66, issue: .62, promise: .9, length: .88, observe: .95 }[stage] || .5; const at = { gaze: 0, issue: 1, promise: 2, aloud: 3, own: 3, length: 4, still: 4, observe: 4, hold: 5, done: 5 }[stage]; el.querySelectorAll('.ob-flames li').forEach((li, i) => { li.className = i < at ? 'past' : i === at ? 'now' : ''; }); $('.ob-name').innerHTML = `<span class="ob-sr">Stage ${at + 1} of 6: </span>${STAGES[at][0]}`; lamp.show(['gaze', 'hold', 'done'].includes(stage)); main.innerHTML = html; main.scrollTop = 0; }
    const aim = (s) => $(s)?.focus({ preventScroll: true });

    /* Hearing: loudness only, measured here and thrown away. */
    async function listen(onPhrase) {
      if (!P().follow || !navigator.mediaDevices?.getUserMedia) return null;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (dead) { s.getTracks().forEach((t) => t.stop()); return null; }
        const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(), buf = new Float32Array(1024); an.fftSize = 1024; ac.createMediaStreamSource(s).connect(an); ac.resume?.();
        let floor = .01, voiced = 0, quiet = 0, last = performance.now(); const t = setInterval(() => { const now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now; an.getFloatTimeDomainData(buf); let e = 0; for (const q of buf) e += q * q; e = Math.sqrt(e / buf.length); if (talking()) { voiced = quiet = 0; return; } const speaking = e > Math.max(.012, floor * 2.6); if (!speaking) floor += (e - floor) * .05; if (speaking) { voiced += dt; quiet = 0; flow.level = Math.min(1, Math.max(flow.level, e * 7)); } else quiet += dt; m.on?.(speaking); if (voiced >= m.need && quiet > .65) { voiced = quiet = 0; onPhrase(); } }, 50);
        const m = { need: .6, on: null, stop() { clearInterval(t); s.getTracks().forEach((q) => q.stop()); ac.close().catch(() => {}); mic = null; } }; return m;
      } catch { A.toast('Couldn’t use the microphone. Tap to move on instead.'); return null; }
    }

    /* 1. Set the Lord before you. The lamps are lit one by one as the word is said. */
    function gaze() {
      flow.want = .2; flow.wantLight = .1; awake(true);
      show('gaze', `<div class="ob-side"><p class="ob-psalm" aria-live="polite"></p><p class="ob-ref">Psalm 16:8</p><button type="button" class="ob-go" data-go>The Lord is before me</button></div>`);
      const p = $('.ob-psalm'), put = (html) => { p.classList.remove('on'); setTimeout(() => { if (!dead && d.stage === 'gaze') { p.innerHTML = html; p.classList.add('on'); } }, 500); }, L = ['I have set Yahweh always before me.', 'Because he is at my right hand,', 'I shall not be moved.']; let n = 0, at = -1;
      p.textContent = 'Rest your eyes on the light.'; p.classList.add('on'); lamp.lit.fill(0); lamp.light(0); lamp.near = 0; lamp.wantNear = 1;
      const go = () => { if (dead || d.stage !== 'gaze' || at >= 0) return; at = 0; Promise.race([loadVoice(), new Promise((q) => setTimeout(q, 3000))]).then(() => { if (dead || d.stage !== 'gaze') return; say('gaze'); const t = setInterval(() => { at += .25; const want = Math.min(7, Math.floor((at - 1.2) / 1.7) + 1); if (want > n) lamp.light(n = want); if (at === 7.5) { put(L.join(' ')); say('psalm'); } if (at === 45) put('Stay as long as you like.'); if (at === 55) put(L[2]); if (at > 60) clearInterval(t); }, 250); const was = leaveStage; leaveStage = () => { was?.(); clearInterval(t); }; }); };
      lamp.onready = go; if (lamp.ready || lamp.failed) go(); else setTimeout(go, 9000); $('[data-go]').onclick = () => (d.kind === 'outcome' || (d.m && d.title) ? issue(true) : issue()); aim('[data-go]');
    }

    /* 2. The issue. */
    function issue(known) {
      flow.want = .1; flow.wantLight = .12; const inq = d.kind === 'outcome';
      show('issue', known ? `<div class="ob-mid"><h1 class="ob-big">${A.esc(d.title)}</h1><p class="ob-say">${GUIDE[inq ? 'inquire' : 'issue']}</p></div><div class="ob-foot"><button type="button" class="ob-go" data-go>I have asked</button></div>`
        : `<div class="ob-write"><label for="obTitle" class="ob-h">What is the issue?</label><input type="text" id="obTitle" maxlength="90" value="${A.esc(d.title)}" placeholder="e.g. my sister’s papers" autocomplete="off"><p class="ob-lab" id="obAreaQ">What kind of issue is it?</p><div class="ob-chips" role="group" aria-labelledby="obAreaQ">${AREAS.filter((a) => a.id !== 'outcome').map((a) => `<button type="button" data-area="${a.id}" aria-pressed="${a.id === d.area}">${a.label}</button>`).join('')}</div><p class="ob-say">Only one. Tell Him about it, in your own words.</p><button type="button" class="ob-go" data-go>I have told Him</button></div>`);
      say(inq ? 'inquire' : 'issue'); if (known) { $('[data-go]').onclick = () => promise(); return aim('[data-go]'); }
      $('#obTitle').oninput = (e) => { d.title = e.target.value; keep(); }; el.querySelectorAll('[data-area]').forEach((b) => { b.onclick = () => { d.area = b.dataset.area; keep(); el.querySelectorAll('[data-area]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
      $('[data-go]').onclick = () => { if (!d.title.trim()) { A.toast('Name the one issue first.'); return aim('#obTitle'); } if (!d.area) { A.toast('Choose the kind of issue, so I can bring its promises.'); return aim('[data-area]'); } d.title = d.title.trim(); promise(); };
    }

    /* 3. What God has promised about it. */
    function promise() {
      flow.want = .3; flow.wantLight = .3; const mine = myPassages(), list = AREAS.find((a) => a.id === (d.kind === 'outcome' ? 'outcome' : d.area || 'other')).passages, rest = mine.filter((p) => !list.some((q) => q.ref === p.ref)), all = [...list, ...rest]; let own = !!d.ref && !all.some((p) => p.ref === d.ref);
      const card = (p) => `<button type="button" class="ob-pass" data-ref="${A.esc(p.ref)}" aria-pressed="${p.ref === d.ref}"><span class="h3">${A.esc(p.ref)}</span><span class="ob-pass-t">${A.esc(p.verses.map((x) => x[1]).join(' '))}</span></button>`;
      show('promise', `<div class="ob-write"><h1 class="ob-h">What has God promised?</h1><p class="ob-say ob-left-say">Concerning ${A.esc(inner(d.title))}. Choose the one word you will take.</p><div class="ob-passes">${list.map(card).join('')}</div>
        ${rest.length ? `<details${rest.some((p) => p.ref === d.ref) ? ' open' : ''}><summary>From your prayers</summary><div class="ob-passes">${rest.map(card).join('')}</div></details>` : ''}
        <details${own ? ' open' : ''}><summary>Use another scripture</summary><label for="obRef">Reference</label><input type="text" id="obRef" value="${A.esc(own ? d.ref : '')}" placeholder="e.g. Isaiah 43:19"><label for="obText">The words</label><textarea id="obText" placeholder="Paste or type the verse, in the translation you love">${A.esc(own ? told() : '')}</textarea></details><div id="obV"></div></div><div class="ob-foot ob-stick"><button type="button" class="ob-go" data-go>Take this word</button></div>`);
      const verses = () => { const p = all.find((q) => q.ref === d.ref), box = $('#obV'); if (!p || p.verses.length < 3) { box.innerHTML = ''; return; } box.innerHTML = `<p class="ob-lab" id="obVq">Which verses?</p><div class="ob-chips" role="group" aria-labelledby="obVq">${p.verses.map((x, i) => `<button type="button" data-v="${i}" aria-pressed="${d.verses.some((q) => q[0] === x[0])}">${x[0]}</button>`).join('')}</div>`; box.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { const pick = [...box.querySelectorAll('[data-v]')].filter((q) => (q === b) !== (q.getAttribute('aria-pressed') === 'true')).map((q) => +q.dataset.v); if (!pick.length) return; d.verses = pick.map((k) => p.verses[k]); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); keep(); }; }); };
      el.querySelectorAll('.ob-pass').forEach((b) => { b.onclick = () => { const p = all.find((q) => q.ref === b.dataset.ref); own = false; d.ref = p.ref; d.verses = p.verses.length > 3 ? p.verses.slice(0, 3) : p.verses; el.querySelectorAll('.ob-pass').forEach((x) => x.setAttribute('aria-pressed', x === b)); keep(); verses(); }; });
      $('#obRef').oninput = $('#obText').oninput = () => { const t = $('#obText').value.trim(); if (!t) { if (own) { own = false; d.ref = ''; d.verses = []; } return; } own = true; d.ref = $('#obRef').value.trim() || 'My scripture'; d.verses = [['', t]]; el.querySelectorAll('.ob-pass').forEach((x) => x.setAttribute('aria-pressed', 'false')); $('#obV').innerHTML = ''; keep(); };
      $('[data-go]').onclick = () => { if (!d.verses.length) { A.toast('Choose the word you will take.'); return aim('.ob-pass'); } lines = d.verses.flatMap((x) => phrases(x[1])); aloud(0, 0); }; verses(); say('promise'); aim('.ob-pass');
    }

    /* 4. Eat the word: aloud, three times, then in his own words. */
    async function aloud(round, at) {
      const total = lines.length, words = lines.map((l) => l.split(' ')), leans = words.map(lean); let i = at;
      flow.want = .3 + .12 * round; flow.wantLight = .22 + .2 * round; awake(true);
      show('aloud', `<div class="ob-mid"><p class="ob-kick" id="obR"></p><p class="ob-over" hidden>Concerning ${A.esc(inner(d.title))}:</p><p class="ob-line prev" aria-hidden="true"></p><p class="ob-line now" aria-live="polite"></p><p class="ob-line next" aria-hidden="true"></p><p class="ob-ref">${A.esc(d.ref)}</p></div><div class="ob-foot"><button type="button" class="ob-hear" aria-pressed="false">Follow my voice</button><div class="ob-two"><button type="button" class="ob-soft" data-back>Back</button><button type="button" class="ob-go" data-go>I’ve said it</button></div><button type="button" class="ob-text" data-skip>Go to the silence</button></div>`);
      const R = [['Say it aloud', 'aloud'], ['Slowly. Chew on the lit word', 'lean'], ['Say it over the issue', 'over']];
      const paint = () => { $('#obR').textContent = `${R[round][0]} · ${round + 1} of 3`; $('.ob-over').hidden = round !== 2 || i > 0; $('.ob-line.prev').textContent = lines[i - 1] || ''; $('.ob-line.next').textContent = lines[i + 1] || ''; $('.ob-line.now').innerHTML = words[i].map((w, k) => round === 1 ? `<button type="button" class="ob-w${k === leans[i] ? ' lit' : ''}" data-w="${k}">${A.esc(w)}</button>` : `<span>${A.esc(w)}</span>`).join(' '); $('.ob-line.now').classList.remove('in'); void $('.ob-line.now').offsetWidth; $('.ob-line.now').classList.add('in'); $('[data-back]').disabled = !round && !i; el.style.setProperty('--ob-p', (round * total + i) / (3 * total)); if (mic) mic.need = Math.max(.45, words[i].length * (round === 1 ? .2 : .15)); };
      const next = () => { hush(); flow.level = Math.max(flow.level, .55); flow.wantLight = Math.min(.8, flow.wantLight + .02); if (++i < total) return paint(); i = 0; if (++round > 2) return own(); flow.want = .3 + .12 * round; paint(); say(R[round][1]); };
      const back = () => { hush(); if (i) i--; else if (round) { round--; i = total - 1; } paint(); };
      $('[data-go]').onclick = next; $('[data-back]').onclick = back; $('[data-skip]').onclick = () => length();
      main.onclick = (e) => { const w = e.target.closest('[data-w]'); if (w) { leans[i] = +w.dataset.w; $('.ob-line.now').querySelectorAll('.ob-w').forEach((b) => b.classList.toggle('lit', b === w)); } };
      onKey = (e) => { if (['ArrowRight', 'Enter', ' '].includes(e.key) && !e.target.closest('button')) { e.preventDefault(); next(); } if (e.key === 'ArrowLeft') back(); };
      let gone = false; leaveStage = () => { gone = true; mic?.stop(); main.onclick = null; el.style.removeProperty('--ob-p'); }; paint(); aim('[data-go]'); say(R[round][1]);
      const hear = $('.ob-hear'); if (!navigator.mediaDevices?.getUserMedia) hear.remove();
      const follow = async () => { const m = await listen(() => !gone && next()); if (gone) return m?.stop(); mic = m; hear.setAttribute('aria-pressed', !!m); hear.textContent = m ? 'Listening. Speak, then pause.' : 'Follow my voice'; if (m) { m.on = (q) => hear.classList.toggle('on', q); m.need = Math.max(.45, words[i].length * .15); } };
      hear.onclick = () => { if (mic) { mic.stop(); P().follow = false; hear.setAttribute('aria-pressed', 'false'); hear.classList.remove('on'); hear.textContent = 'Follow my voice'; } else { P().follow = true; if (!P().micTold) { P().micTold = true; A.toast('The words will move on as you speak. Nothing is recorded or sent.'); } follow(); } A.save(); };
      if (P().follow) follow();
    }

    function own() {
      flow.want = .62; flow.wantLight = .8;
      show('own', `<div class="ob-mid"><p class="ob-kick">In your own words</p><h1 class="ob-big ob-own">Because this is true, concerning ${A.esc(inner(d.title))}, I…</h1><p class="ob-say">${GUIDE.own}</p></div><div class="ob-foot"><button type="button" class="ob-go" data-go>Now, observe</button></div>`);
      $('[data-go]').onclick = () => length(); aim('[data-go]'); say('own');
    }

    /* 5. Observe to do: silence, then the page. */
    function length() {
      flow.want = .55; flow.wantLight = .5; const best = nextLength(), note = () => d.mins > best ? `${d.mins} minutes is a long first sit. She began with 5 and grew to 25.` : d.mins === best && d.mins > 5 ? 'You’ve built up to this.' : 'Short and steady is how it grows.';
      show('length', `<div class="ob-mid"><h1 class="ob-big ob-own">How long will you be still?</h1><div class="ob-mins" role="group" aria-label="Minutes of silence">${GROW.map((n) => `<button type="button" data-min="${n}" aria-pressed="${n === d.mins}" aria-label="${n} minutes">${n}</button>`).join('')}</div><p class="ob-note" id="obMinNote">${note()}</p><p class="ob-say" style="margin-top:26px">Keep a pen and paper beside you.</p></div><div class="ob-foot"><button type="button" class="ob-go" data-go>Be still</button></div>`);
      el.querySelectorAll('[data-min]').forEach((b) => { b.onclick = () => { d.mins = P().mins = +b.dataset.min; keep(); el.querySelectorAll('[data-min]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#obMinNote').textContent = note(); }; }); $('[data-go]').onclick = () => still(); aim('[data-go]');
    }

    function still() {
      const all = d.mins * 60, list = asks(d.area, d.mins, d.kind), first = Math.min(45, all * .14), times = list.map((_, i) => first + (all * .8 - first) * i / (list.length - 1)); let run = true, last = performance.now(), idle = 0, n = list.findIndex((_, i) => times[i] > d.sat), fadeAt = 0, writing = false, ended = false; if (n < 0) n = list.length; awake(true);
      show('still', `<button type="button" class="ob-veil" aria-label="My mind wandered. Come back to the word."></button><div class="ob-mid"><svg class="ob-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="57"/><circle class="go" cx="60" cy="60" r="57" pathLength="1"/></svg><p class="ob-ask" aria-live="polite"></p><p class="ob-ref">${A.esc(d.ref)}</p></div><div class="ob-foot ob-quiet"><p class="ob-left" aria-live="off"></p><p class="ob-tip">Tap anywhere when your mind wanders.</p><div class="ob-two"><button type="button" class="ob-soft" data-write>Write</button><button type="button" class="ob-soft" data-pause>Pause</button><button type="button" class="ob-soft" data-end>Finish</button></div></div>
        <section class="ob-paper" hidden><label for="obNotes">What are you being shown?</label><textarea id="obNotes">${A.esc(d.notes)}</textarea><button type="button" class="ob-go" data-shut>Back to the stillness</button></section>`);
      const q = $('.ob-ask'), wake = () => { el.classList.remove('dim'); clearTimeout(idle); idle = setTimeout(() => { if (!writing && run) el.classList.add('dim'); }, 9000); };
      const put = (t, secs) => { q.classList.remove('on'); setTimeout(() => { if (dead || ended) return; q.textContent = t; q.classList.add('on'); fadeAt = d.sat + secs; }, 350); };
      const word = () => lines[Math.floor(d.sat / 20) % lines.length];
      put(d.sat ? word() : 'Be still.', d.sat ? 8 : 16); if (!d.sat) say('still'); flow.want = Math.max(flow.want, .62);
      const paint = () => { $('.ob-ring .go').style.strokeDashoffset = 1 - Math.min(1, d.sat / all); const left = Math.ceil((all - d.sat) / 60); $('.ob-left').textContent = run ? `${left} ${left === 1 ? 'minute' : 'minutes'} left` : 'Paused'; };
      const step = () => { const now = performance.now(), dt = (now - last) / 1000; last = now; if (!run) return; d.sat = Math.min(all, d.sat + dt); flow.want = Math.min(.985, flow.want + dt * .012); flow.wantLight = Math.min(1, .45 + .55 * d.sat / all); if (fadeAt && d.sat > fadeAt) { q.classList.remove('on'); fadeAt = 0; } if (n < list.length && d.sat >= times[n]) { const k = list[n++]; if (!writing) { put(ASK[k], 16); say('q-' + k); } } paint(); if (d.sat >= all) finish(true); };
      let saved = 0; tick = setInterval(() => { step(); if (!ended && performance.now() - saved > 5000) { saved = performance.now(); keep(); } }, 250);
      const pause = (p) => { run = !p; last = performance.now(); $('[data-pause]').textContent = p ? 'Resume' : 'Pause'; if (p) hush(); paint(); wake(); };
      const wander = () => { if (!run) return pause(false); d.returns++; flow.calm *= .35; flow.want = .55; put(word(), 9); say('back' + ((d.returns - 1) % 3 + 1)); wake(); };
      const paper = (o) => { writing = o; $('.ob-paper').hidden = !o; wake(); if (o) { hush(); $('#obNotes').focus(); } else { d.notes = $('#obNotes').value; keep(); aim('.ob-veil'); } };
      async function finish(full) { if (ended) return; ended = true; clearInterval(tick); d.full = full; d.notes = $('#obNotes').value; const wrote = writing; hush(); el.classList.remove('dim'); keep(); if (full && !wrote) { await say('bell'); await new Promise((r) => setTimeout(r, 3600)); if (dead) return; say('end'); } else if (full) say('bell'); if (!dead) observe(); }
      $('.ob-veil').onclick = wander; $('[data-write]').onclick = () => paper(true); $('[data-shut]').onclick = () => paper(false); $('#obNotes').oninput = (e) => { d.notes = e.target.value; keep(); }; $('[data-pause]').onclick = () => pause(run); $('[data-end]').onclick = () => finish(false); on(el, 'pointermove', () => el.dataset.stage === 'still' && wake());
      onKey = (e) => { if (writing) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); paper(false); return true; } return; } if (e.key === ' ' && !e.target.closest('.ob-foot')) { e.preventDefault(); wander(); } };
      leaveStage = () => { clearInterval(tick); clearTimeout(idle); el.classList.remove('dim'); }; paint(); wake(); aim('.ob-veil');
    }

    function observe() {
      flow.want = .97; flow.wantLight = .75; awake(false); const care = CARE[d.area], inq = d.kind === 'outcome';
      show('observe', `<div class="ob-write"><label for="obN">${inq ? 'What does He say about how this ends?' : 'What were you shown?'}</label><textarea id="obN" placeholder="Write it before anything else. Even one line.">${A.esc(d.notes)}</textarea>
        <label for="obS">${inq ? 'Is there anything left to do? (optional)' : 'What is the one step?'}</label><input id="obS" type="text" maxlength="160" value="${A.esc(d.step)}" placeholder="${inq ? 'Or leave this empty, and stand still' : 'e.g. Call him again, and read through the emails'}" autocomplete="off">
        <div class="ob-by" role="group" aria-label="When will you do it?">${Object.entries(BY).map(([k, t]) => `<button type="button" data-by="${k}" aria-pressed="${k === d.by}">${t}</button>`).join('')}</div>
        <div class="ob-weigh"><p>Weigh it before you act.</p><ul><li>Does it agree with scripture?</li><li>Is it honest and loving?</li><li>Is it yours to do, and not copied or rushed?</li></ul>${care ? `<p class="ob-care">Being in faith doesn’t rule out skilled help. Take this to ${care} too.</p>` : ''}</div>
        <button type="button" class="ob-go" data-go>Save what I was shown</button><button type="button" class="ob-text" data-none>Nothing clear yet</button></div>`);
      $('#obN').oninput = (e) => { d.notes = e.target.value; keep(); }; $('#obS').oninput = (e) => { d.step = e.target.value; keep(); }; el.querySelectorAll('[data-by]').forEach((b) => { b.onclick = () => { d.by = b.dataset.by; keep(); el.querySelectorAll('[data-by]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
      $('[data-go]').onclick = () => { if (!d.notes.trim() && !d.step.trim()) { A.toast('Write what you were shown, or tap Nothing clear yet.'); $('#obN').focus(); return; } finishUp(); }; $('[data-none]').onclick = finishUp; if (!talking()) aim('#obN');
    }

    function finishUp() {
      const was = nextLength(), now = new Date().toISOString(), word = d.step.trim(), notes = d.notes.trim(), text = told(); let m = matter(d.m), step = null; if (!m) { m = { id: A.uid(), title: d.title, area: d.area, created: now, steps: [], sits: [], fulfilled: null }; P().matters.unshift(m); }
      m.title = d.title; m.sits.unshift({ date: now, ref: d.ref, text, mins: Math.round(d.sat / 60), full: !!d.full, returns: d.returns, notes, kind: d.kind }); if (word) m.steps.unshift(step = { id: A.uid(), text: word, ref: d.ref, word: text, due: dueKey(d.by), done: null, held: [] });
      A.addJournal({ type: 'meditation', title: `${d.title} · ${d.ref}`, fields: [{ label: 'The promise', text }, ...(notes ? [{ label: 'What I was shown', text: notes }] : []), ...(word ? [{ label: 'Observe to do', text: word }] : [])] });
      const gone = d, grew = nextLength(); d = { ...gone }; delete A.S.drafts.sit; A.save(); hold(m, step, { grew: grew > was ? grew : 0, returns: gone.returns });
    }

    /* 6. Hold on: press and keep hold, saying it aloud, until all seven lamps burn. */
    function hold(m, step, more = {}) {
      flow.want = .985; flow.wantLight = 1; awake(true); const text = step ? step.word || '' : told(), first = (count(text) <= 26 ? phrases(text) : phrases(text).slice(0, 2)).join(' ').replace(/[,;:]$/, ''), what = step ? step.text : first || 'the word you were given'; let kept = 0, last = 0, down = false, auto = false, t = 0, ended = false;
      show('hold', `<div class="ob-side ob-holding"><p class="ob-lab">${step ? `${dueText(step)}. Hold on to this` : 'Hold on to this word'}</p><h1 class="ob-big">${A.esc(what)}</h1>${step && first ? `<p class="ob-say">“${A.esc(first)}”</p>` : ''}<p class="ob-tip">Say it aloud while you hold.</p><button type="button" class="ob-grip" data-grip><span>Press and hold</span></button><button type="button" class="ob-text" data-later>Not now</button></div>`);
      lamp.lit.fill(0); lamp.light(0); lamp.near = lamp.wantNear = 0; lamp.rise = innerHeight > 700 ? .012 : .03; const grip = $('[data-grip]'), label = grip.firstElementChild;
      const tickHold = () => { const now = performance.now(), dt = Math.min(.2, (now - last) / 1000); last = now; if (!(down || auto) || ended) return; kept = Math.min(14, kept + dt); lamp.light(Math.floor(kept / 2)); grip.style.setProperty('--k', kept / 14); if (kept >= 14) { ended = true; clearInterval(t); held(); } };
      const take = (on) => { if (ended) return; if (on) hush(); down = on; last = performance.now(); grip.classList.toggle('on', on || auto); label.textContent = on || auto ? 'Holding' : kept ? 'Take hold again' : 'Press and hold'; }; t = setInterval(tickHold, 50); last = performance.now();
      grip.onpointerdown = (e) => { e.preventDefault(); try { grip.setPointerCapture(e.pointerId); } catch {} take(true); }; grip.onpointerup = grip.onpointercancel = () => take(false); grip.oncontextmenu = (e) => e.preventDefault(); grip.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); take(true); } }; grip.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); take(false); } }; grip.onblur = () => take(false);
      grip.onclick = (e) => { if (e.detail === 0 && !ended) { auto = !auto; take(false); } }; // a screen reader's press can't be held, so it starts and stops
      $('[data-later]').onclick = () => finished(m); leaveStage = () => clearInterval(t); say('hold'); aim('[data-grip]');
      function held() { if (step) { const s = matter(m.id)?.steps.find((x) => x.id === step.id); if (s && !(s.held ||= []).includes(A.dkey())) s.held.push(A.dkey()); A.save(); } navigator.vibrate?.(40);
        show('done', `<div class="ob-side ob-holding"><h1 class="ob-big">${A.esc(what)}</h1><p class="ob-say">${step ? 'You have hold of it. Now go and do it.' : 'Keep it before you today.'}</p>${more.returns ? `<p class="ob-note">You came back to the word ${more.returns === 1 ? 'once' : more.returns === 2 ? 'twice' : more.returns + ' times'}. Each return is the practice.</p>` : ''}${more.grew ? `<p class="ob-note">You’re ready for ${more.grew} minutes next time.</p>` : ''}<button type="button" class="ob-go" data-go>Amen</button></div>`); lamp.light(7); lamp.wantNear = .6; $('[data-go]').onclick = () => finished(m); aim('[data-go]'); if (step) say('go'); }
    }
    const finished = (m) => { location.hash = holding ? '#/today' : `#/meditate/m-${m.id}`; };

    function close() {
      if (dead) return; dead = true; leaveStage?.(); mic?.stop(); clearInterval(tick); hush(); player.removeAttribute('src'); player.load(); if (url) URL.revokeObjectURL(url); flow.stop(); lamp.stop(); off.abort(); awake(false); A.save(); el.remove(); document.documentElement.classList.remove('ob-open'); if (from?.isConnected) from.focus({ preventScroll: true });
    }
    current = close; const quit = () => { location.hash = holding ? '#/today' : HOME; };
    $('[data-x]').onclick = quit; $('.ob-v').onclick = () => { voice = !voice; P().voice = voice; A.save(); setVoice(); if (!voice) hush(); };
    on(document, 'keydown', (e) => { if (onKey?.(e)) return; if (e.key === 'Escape') { e.preventDefault(); quit(); } if (e.key === 'Tab') { const f = [...el.querySelectorAll('button,input,textarea')].filter((b) => !b.disabled && b.offsetParent && getComputedStyle(b).visibility === 'visible'), a = f[0], z = f.at(-1); if (a && (!f.includes(document.activeElement) || (e.shiftKey && document.activeElement === a) || (!e.shiftKey && document.activeElement === z))) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } } });
    if (holding) return hold(holding.m, holding.s);
    // Coming back part-way: one tap first, so the phone lets the voice play.
    const to = { issue: () => issue(!!d.m), promise, aloud: () => aloud(0, 0), own, length, still, observe }[d.stage]; if (!to) return gaze();
    const label = d.stage === 'still' && d.sat ? `${Math.max(1, Math.ceil(d.mins - d.sat / 60))} ${d.mins - d.sat / 60 > 1 ? 'minutes' : 'minute'} of silence left` : 'Your place was kept'; show(d.stage, `<div class="ob-mid"><p class="ob-kick">Welcome back</p><h1 class="ob-big">${A.esc(d.title || 'The issue')}</h1><p class="ob-say">${label}</p></div><div class="ob-foot"><button type="button" class="ob-go" data-go>Continue</button></div>`); $('[data-go]').onclick = () => to(); aim('[data-go]');
  }

  window.closePractice = () => { current?.(); current = null; };
  window.DivinePractice = {
    phrases, asks, // for the checks
    todayHtml, bindToday(v, app, again) { A = app; bindSteps(v, again); },
    entryHtml(app) { A = app; const n = openSteps().length, d = draft(); return `<a class="homecoming-card" id="observeCard" href="${HOME}"><img src="lampstand.webp" alt="" width="1200" height="675"><span class="homecoming-body"><span class="grow"><span class="h3">Observe to Do</span><span class="meta">${d?.started && d.title ? `Continue: ${A.esc(d.title)}` : n ? `${n} ${n === 1 ? 'step' : 'steps'} to hold on to` : 'Set the Lord before you, eat one promise, and hold on to the step it shows you.'}</span></span>${A.ICON.chev}</span></a>`; },
    view(v, id, app) {
      A = app; const [, how, rest] = /^(with|again|inquire|hold|m)-(.+)$/.exec(id) || [];
      if (id === 'begin') return start(); if (how === 'with') return start(null, 'step', rest);
      if (how === 'hold') { const m = P().matters.find((x) => x.steps.some((q) => q.id === rest)); if (!m) { location.replace('#/today'); return; } hub(v); return sit({ m: m.id, title: m.title, area: m.area, verses: [], stage: 'hold' }, { m, s: m.steps.find((q) => q.id === rest) }); }
      const m = rest && matter(rest); if (how && !m) { location.replace(HOME); return; }
      if (how === 'm') return matterPage(v, m); if (how) return start(m, how === 'inquire' ? 'outcome' : 'step');
      hub(v); if (id === 'sit') { if (draft()) sit(draft()); else location.replace(HOME); }
    },
  };
})();
