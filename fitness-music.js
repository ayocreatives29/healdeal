/* Fitness: uplifting workout music player and private on-device track store.
   Built-in tracks loop seamlessly via Web Audio; imported tracks live only in IndexedDB ('healdeal-fitness', v2). */
(() => {
  const DB = 'healdeal-fitness', DB_VER = 2;
  const MAX_FILE = 40 * 1024 * 1024, MAX_DECODE = 18 * 1024 * 1024;
  const EXT_OK = /\.(mp3|m4a|wav|aac|ogg|opus|flac|mp4|webm)$/i;
  const BUILTIN = [
    { id: 'warmup', name: 'Morning Lift', sub: 'Warm-up · sunlit bounce', bpm: 112, file: 'media/fit-warmup.m4a', loopSec: 16 * 4 * 60 / 112 },
    { id: 'strength', name: 'Rise & Drive', sub: 'Strength · steady drive', bpm: 122, file: 'media/fit-strength.m4a', loopSec: 16 * 4 * 60 / 122 },
    { id: 'cardio', name: 'Full Stride', sub: 'Cardio · high energy', bpm: 130, file: 'media/fit-cardio.m4a', loopSec: 16 * 4 * 60 / 130 },
    { id: 'cooldown', name: 'Still Waters', sub: 'Cool-down · gentle calm', bpm: 88, file: 'media/fit-cooldown.m4a', loopSec: 16 * 4 * 60 / 88 },
  ];
  const BY_ID = Object.fromEntries(BUILTIN.map((t) => [t.id, t]));

  /* ---------------- Shared IndexedDB (photos + tracks) ---------------- */
  let db = null;
  const openDb = () => new Promise((ok, no) => {
    if (db) return ok(db);
    const r = indexedDB.open(DB, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('tracks')) d.createObjectStore('tracks', { keyPath: 'id' });
    };
    r.onerror = () => no(r.error);
    r.onblocked = () => no(Error('blocked'));
    r.onsuccess = () => {
      db = r.result;
      db.onversionchange = () => { db.close(); db = null; };
      db.onclose = () => { db = null; };
      ok(db);
    };
  });
  const closeDb = () => { try { db?.close(); } catch {} db = null; };
  const tx = async (mode, fn) => {
    const d = await openDb();
    return new Promise((ok, no) => {
      const t = d.transaction('tracks', mode), r = fn(t.objectStore('tracks'));
      t.oncomplete = () => ok(r?.result);
      t.onerror = t.onabort = () => no(t.error || Error('tracks'));
    });
  };

  /* ---------------- On-device track store ---------------- */
  const cleanName = (f) => (f || 'Track').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Track';
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const probeDur = (blob) => new Promise((resolve) => {
    let done = false, u = '';
    const fin = (v) => { if (done) return; done = true; clearTimeout(tm); if (u) URL.revokeObjectURL(u); resolve(v); };
    const tm = setTimeout(() => fin(null), 2500);
    try {
      u = URL.createObjectURL(blob);
      const a = new Audio(); a.preload = 'metadata';
      a.onloadedmetadata = () => fin(Number.isFinite(a.duration) && a.duration > 0 ? Math.round(a.duration) : null);
      a.onerror = () => fin(null);
      a.src = u;
    } catch { fin(null); }
  });
  async function list() {
    try {
      const rows = await tx('readonly', (s) => s.getAll());
      return rows.map(({ blob, ...meta }) => meta).sort((a, b) => (a.added || 0) - (b.added || 0));
    } catch { return []; }
  }
  async function getBlob(id) {
    try { return await tx('readonly', (s) => s.get(id)); } catch { return null; }
  }
  async function add(fileList) {
    const files = [...(fileList || [])];
    let added = 0, skipped = 0, error = null;
    for (const f of files) {
      const isAudio = (f.type && f.type.startsWith('audio/')) || EXT_OK.test(f.name || '');
      if (!isAudio || !f.size || f.size > MAX_FILE) { skipped++; continue; }
      try {
        const duration = await probeDur(f);
        const rec = { id: uid(), name: cleanName(f.name), type: f.type || 'audio/mpeg', size: f.size, duration, added: Date.now(), blob: f };
        await tx('readwrite', (s) => s.put(rec));
        added++;
      } catch (e) {
        error = e?.name === 'QuotaExceededError' ? 'Storage on this device is full.' : 'That track could not be saved.';
        skipped++;
      }
    }
    return { added, skipped, error };
  }
  async function remove(id) {
    if (curKey === `own:${id}` || previewKey === `own:${id}`) stop();
    await tx('readwrite', (s) => s.delete(id));
  }

  /* ---------------- Audio graph & playback ---------------- */
  // source -> trackGain -> volGain -> duckGain -> ctx.destination (so volume & ducking work on iPhone Safari)
  let ctx = null, volGain = null, duckGain = null;
  let active = null; // { key, kind, src?, gain?, el?, url?, buf? }
  let curKey = null, previewKey = null, wantKey = null, volume = .55, seq = 0, shuffleBag = [];
  const listeners = new Set(), emit = () => listeners.forEach((f) => { try { f(previewKey); } catch {} });

  // An iPhone mutes Web Audio when its silent switch is on. While music plays, ask to be treated as a music player; older iPhones need a silent <audio> running alongside.
  let hum = null;
  const silence = () => { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (at, s) => [...s].forEach((ch, i) => b.setUint8(at + i, ch.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
  function claim() {
    try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
      if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !navigator.maxTouchPoints) return;
      if (!hum) { hum = new Audio(silence()); hum.loop = true; }
      hum.play().catch(() => {});
    } catch {}
  }
  function letGo() { try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; hum?.pause(); } catch {} }
  // A call, Siri or the lock screen can pause the sound. Carry on when the app is back, or at the next tap.
  const wake = () => { if ((active || wantKey) && ctx && ctx.state !== 'running' && !document.hidden) { claim(); try { ctx.resume()?.catch?.(() => {}); } catch {} } };
  for (const n of ['pointerup', 'touchend', 'click']) document.addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', wake);

  function ensureGraph(c) {
    if (!c) return null;
    if (ctx !== c || !volGain || !duckGain) {
      ctx = c;
      volGain = ctx.createGain();
      duckGain = ctx.createGain();
      volGain.gain.value = volume;
      duckGain.gain.value = 1;
      volGain.connect(duckGain).connect(ctx.destination);
    }
    try { if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {}); /* 'suspended', or 'interrupted' on iPhone */ } catch {}
    return ctx;
  }
  function setVolume(v) {
    volume = Math.min(1, Math.max(.1, Number(v) || .55));
    if (volGain && ctx) volGain.gain.setTargetAtTime(volume, ctx.currentTime, .03);
    if (active?.kind === 'el' && !active.routed && active.el) active.el.volume = volume;
  }
  function duck(ms = 650) {
    if (!duckGain || !ctx || !active) return;
    const t = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(t);
    duckGain.gain.setValueAtTime(duckGain.gain.value, t);
    duckGain.gain.linearRampToValueAtTime(.32, t + .05);
    duckGain.gain.linearRampToValueAtTime(1, t + Math.max(.12, ms / 1000));
  }
  function releaseNode(node, fadeSec = .75) {
    if (!node) return;
    try {
      if (node.kind === 'buf') {
        const g = node.gain, s = node.src;
        if (ctx && fadeSec > 0) {
          const t = ctx.currentTime;
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0, t + fadeSec);
          setTimeout(() => { try { s.stop(); } catch {} try { s.disconnect(); g.disconnect(); } catch {} }, Math.round(fadeSec * 1000) + 60);
        } else { try { s.stop(); } catch {} try { s.disconnect(); g.disconnect(); } catch {} }
        node.buf = null;
      } else if (node.kind === 'el') {
        const el = node.el, g = node.gain, u = node.url;
        if (g && ctx && fadeSec > 0) {
          const t = ctx.currentTime;
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0, t + fadeSec);
          setTimeout(() => { try { el.pause(); el.src = ''; } catch {} try { node.src?.disconnect(); g.disconnect(); } catch {} if (u) URL.revokeObjectURL(u); }, Math.round(fadeSec * 1000) + 60);
        } else {
          try { el.pause(); el.src = ''; } catch {}
          try { node.src?.disconnect(); g?.disconnect(); } catch {}
          if (u) URL.revokeObjectURL(u);
        }
      }
    } catch {}
  }
  function stop(fadeSec = .28) {
    seq++; wantKey = null; curKey = null;
    if (previewKey) { previewKey = null; emit(); }
    if (active) { const old = active; active = null; releaseNode(old, fadeSec); }
    const my = seq; setTimeout(() => { if (my === seq) letGo(); }, Math.round(fadeSec * 1000) + 80);
  }
  function stopPreview() {
    if (!previewKey) return;
    previewKey = null; emit();
    stop(.2);
  }
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function nextShuffleKey(excludeId) {
    const items = await list();
    if (!items.length) return null;
    const valid = new Set(items.map((x) => x.id));
    shuffleBag = shuffleBag.filter((id) => valid.has(id));
    if (!shuffleBag.length) {
      shuffleBag = shuffle(items.map((x) => x.id));
      if (shuffleBag.length > 1 && shuffleBag[0] === excludeId) shuffleBag.push(shuffleBag.shift());
    }
    return `own:${shuffleBag.shift()}`;
  }
  async function startKey(key, c, { loop = true, fade = .75, onEnded = null } = {}) {
    const my = ++seq;
    wantKey = key;
    claim();
    if (!ensureGraph(c)) return false;
    try {
      const built = BY_ID[key];
      let buf = null, elNode = null;
      if (built) {
        const res = await fetch(built.file);
        if (!res.ok) throw Error('fetch');
        const arr = await res.arrayBuffer();
        if (my !== seq) return false;
        buf = await ctx.decodeAudioData(arr);
        if (my !== seq) { buf = null; return false; }
      } else if (key.startsWith('own:')) {
        const id = key.slice(4), rec = await getBlob(id);
        if (!rec?.blob || my !== seq) return false;
        if (rec.blob.size <= MAX_DECODE) {
          try {
            const arr = await rec.blob.arrayBuffer();
            if (my !== seq) return false;
            buf = await ctx.decodeAudioData(arr);
            if (my !== seq) { buf = null; return false; }
          } catch { buf = null; }
        }
        if (!buf) {
          const url = URL.createObjectURL(rec.blob), el = new Audio();
          el.preload = 'auto'; el.loop = loop; el.playsInline = true; el.src = url;
          let src = null, gain = null, routed = false;
          try { src = ctx.createMediaElementSource(el); gain = ctx.createGain(); gain.gain.value = 0; src.connect(gain).connect(volGain); routed = true; }
          catch { el.volume = volume; }
          if (onEnded) el.onended = () => { if (my === seq) onEnded(); };
          elNode = { key, kind: 'el', el, src, gain, url, routed };
          await el.play();
          if (my !== seq) { releaseNode(elNode, 0); return false; }
        }
      } else return false;

      if (active) { const old = active; active = null; releaseNode(old, fade); }
      if (buf) {
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = buf;
        src.loop = loop;
        if (built) { src.loopStart = 0; src.loopEnd = Math.min(buf.duration, built.loopSec); }
        gain.gain.value = 0;
        src.connect(gain).connect(volGain);
        if (onEnded) src.onended = () => { if (my === seq) onEnded(); };
        src.start(0);
        const t = ctx.currentTime;
        gain.gain.linearRampToValueAtTime(1, t + Math.max(.08, fade));
        active = { key, kind: 'buf', src, gain, buf };
      } else if (elNode) {
        if (elNode.gain) {
          const t = ctx.currentTime;
          elNode.gain.gain.linearRampToValueAtTime(1, t + Math.max(.08, fade));
        }
        active = elNode;
      }
      curKey = key;
      return true;
    } catch {
      if (my === seq) { curKey = wantKey = null; if (!active) letGo(); }
      return false;
    }
  }

  /* ---------------- Mood routing & public API ---------------- */
  const moodFor = (ex, role, mode) => {
    if (role === 'Cool-down' || mode === 'finish') return 'cooldown';
    if (role === 'Warm-up' || ex?.group === 'mobility') return 'warmup';
    if (ex?.group === 'cardio' || ex?.id === 'kb-swing') return 'cardio';
    return 'strength';
  };
  async function play(trackId, c, { ex, role, mode, fade = .75 } = {}) {
    if (previewKey) return false;
    if (trackId === 'own:shuffle') {
      if (curKey?.startsWith('own:') && active) return true;
      const k = await nextShuffleKey(null);
      if (!k) return play(moodFor(ex, role, mode), c, { fade });
      return startKey(k, c, { loop: false, fade, onEnded: () => play('own:shuffle', c, { fade: .4 }) });
    }
    const key = trackId === 'auto' || !trackId ? moodFor(ex, role, mode) : (BY_ID[trackId] || trackId.startsWith('own:') ? trackId : moodFor(ex, role, mode));
    if (key === curKey && active) { ensureGraph(c); return true; }
    const isOwn = key.startsWith('own:');
    return startKey(key, c, { loop: true, fade, onEnded: isOwn ? null : null });
  }
  async function preview(trackId, c) {
    if (previewKey === trackId) { stopPreview(); return false; }
    let key = trackId;
    if (trackId === 'own:shuffle') {
      key = await nextShuffleKey(null);
      if (!key) return false;
    }
    previewKey = trackId; emit();
    const ok = await startKey(key, c, { loop: true, fade: .22 });
    if (!ok && previewKey === trackId) { previewKey = null; emit(); return null; } // null: it could not play
    return ok;
  }
  function labelFor(settings, ownList = []) {
    if (!settings?.music) return 'Off';
    const t = settings.track || 'auto';
    if (t === 'auto') return 'Match the exercise';
    if (t === 'own:shuffle') return 'Shuffle my tracks';
    if (BY_ID[t]) return BY_ID[t].name;
    if (t.startsWith('own:')) {
      const m = ownList.find((x) => `own:${x.id}` === t);
      return m ? m.name : 'Match the exercise';
    }
    return 'Match the exercise';
  }
  let gathered = false;
  async function gather() {
    if (gathered || !navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
    gathered = true;
    for (const t of BUILTIN) {
      try { if (!(await caches.match(t.file))) await (await fetch(t.file)).arrayBuffer(); }
      catch { gathered = false; return; }
    }
  }
  window.DivineMusic = {
    BUILTIN, DB, DB_VER, openDb, closeDb, list, add, remove,
    setVolume, duck, play, stop, preview, stopPreview, moodFor, labelFor, gather,
    get previewing() { return previewKey; },
    onPreview(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
