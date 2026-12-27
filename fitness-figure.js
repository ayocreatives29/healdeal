/* The Fitness figure: how every exercise moves. fitness-body.js draws the person.
   A pose says where the hips, hands and feet are. Two-bone joints solve the knees and elbows, so limbs never
   stretch and planted feet stay planted. */
(() => {
  const R = Math.PI / 180, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t);
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

  /* ---------------- Poses ---------------- */
  // p hips [x, y, z]. t lean (0 upright, 90 face down, -90 face up). c spine curl. r roll. tw chest turn. hw head angle in the world.
  // a feet, h hands (world). H hands from the chest [forward, up, side]. al/ar/hl/hr set one side. fp foot pitch. kp/ep which way knees and elbows point.
  const BASE = { p: [0, .925, 0], t: 0, c: 0, r: 0, tw: 0, a: [0, .08, .11], fp: 0 };
  const flip = (v) => v && [v[0], v[1], -v[2]];
  function sides(k) { // spell out both sides, so any two poses can be blended
    const o = { ...BASE, ...k };
    o.p = [o.p[0], o.p[1], o.p[2] || 0]; if (o.hw === undefined) o.hw = null;
    o.ar = o.ar || o.a; o.al = o.al || flip(o.a);
    if (o.H) { o.Hr = o.H; o.Hl = flip(o.H); } else { o.hr = o.hr || o.h || [.05, .79, .22]; o.hl = o.hl || flip(o.h) || [.05, .79, -.22]; }
    for (const [n, m] of [['kp', 1], ['ep', 1], ['fd', 1]]) { o[n + 'r'] = o[n + 'r'] || o[n] || null; o[n + 'l'] = o[n + 'l'] || (o[n] && flip(o[n])) || null; }
    o.fpr = o.fpr ?? o.fp; o.fpl = o.fpl ?? o.fp; return o;
  }
  function blend(a, b, t) {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[k], y = b[k];
      if (Array.isArray(x) && Array.isArray(y) && typeof x[0] === 'number') o[k] = mid(x, y, t);
      else if (typeof x === 'number' && typeof y === 'number') o[k] = x + (y - x) * t; else o[k] = x ?? y;
    }
    for (const s of ['r', 'l']) { // hands may travel in an arc, and a stepping foot lifts
      const v = a['via' + s] || a.via && (s === 'r' ? a.via : flip(a.via)), key = (a.Hr ? 'H' : 'h') + s;
      if (v && a[key] && b[key]) { const c = v.map((m, i) => 2 * m - (a[key][i] + b[key][i]) / 2); o[key] = mid(mid(a[key], c, t), mid(c, b[key], t), t); }
      const f = 'a' + s, d = Math.abs(a[f][0] - b[f][0]); if (d > .2 && a[f][1] < .25 && b[f][1] < .25) o[f] = add(o[f], [0, .11 * Math.sin(Math.PI * t), 0]);
    }
    return o;
  }
  function bend(A, B, l1, l2, pole) { // where the joint between A and B goes
    let d = sub(B, A), L = len(d); const max = l1 + l2 - .004; if (L > max) { B = add(A, d, max / L); d = sub(B, A); L = max; }
    const n = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); let q = sub(pole, n.map((v) => v * dot(pole, n))); if (len(q) < 1e-3) q = [0, 1, 0]; q = unit(q);
    return [add(add(A, n, x), q, Math.sqrt(Math.max(0, l1 * l1 - x * x))), B, q];
  }
  const frame = (pitch, roll, yaw = 0) => { // u: towards the head. f: the way the chest faces. s: the body's right.
    const a = pitch * R, b = roll * R; let u = [Math.sin(a), Math.cos(a), 0], f = [Math.cos(a), -Math.sin(a), 0], s = [0, 0, 1];
    if (b) { const F = add(f.map((v) => v * Math.cos(b)), s, Math.sin(b)); s = add(s.map((v) => v * Math.cos(b)), f, -Math.sin(b)); f = F; }
    if (yaw) { const c = Math.cos(yaw * R), z = Math.sin(yaw * R); const F = add(f.map((v) => v * c), s, z); s = add(s.map((v) => v * c), f, -z); f = F; }
    return { u, f, s };
  };
  function solve(o, wide = .185) {
    const lo = frame(o.t - o.c / 2, o.r), up = frame(o.t + o.c / 2, o.r, o.tw), P = o.p, W = add(P, lo.u, .2), N = add(W, up.u, .32), hd = frame(o.hw ?? o.t + o.c / 2, o.r, o.tw);
    const J = { bend, lo, up, hd, P, W, N, head: add(add(N, up.u, .055), hd.u, .115) };
    for (const [n, m] of [['r', 1], ['l', -1]]) {
      const hip = add(P, lo.s, .095 * m), sh = add(add(N, up.u, -.05), up.s, wide * m);
      const kp = o['kp' + n] || add(lo.f, lo.s, .12 * m), [knee, ankle, kq] = bend(hip, o['a' + n], .43, .42, kp);
      let g = o['h' + n]; const H = o['H' + n]; if (H) g = add(add(add(N, up.f, H[0]), up.u, H[1]), up.s, H[2]);
      const ep = o['ep' + n] || add(add(up.f.map((v) => -v), up.u, -.5), up.s, .35 * m), [elbow, grip, eq] = bend(sh, g, .29, .33, ep);
      const fd = o['fd' + n], q = o['fp' + n] * R, toe = fd ? unit(fd) : unit([Math.cos(q), -Math.sin(q), .16 * m * Math.cos(q)]);
      const leg = unit(sub(ankle, knee)); let sole = sub(leg, toe.map((v) => v * dot(leg, toe))); sole = len(sole) < .2 ? leg : unit(sole);
      J[n] = { hip, knee, ankle, kq, sh, elbow, grip, eq, toe, sole, pole: ep };
    }
    return J;
  }
  // A move is a list of positions. Each has d: seconds to reach the next one, w: seconds to wait first, cue: what is happening.
  const ready = new Map();
  function prepare(m) { let r = ready.get(m); if (!r) { r = { keys: (m.keys || [{}]).map((k) => sides({ ...m.base, ...k })) }; r.total = r.keys.reduce((s, k) => s + (k.w || 0) + (k.d || 1.4), 0); ready.set(m, r); } return r; }
  function poseAt(m, time) {
    const r = prepare(m), K = r.keys;
    if (m.ride) return ride(m, time);
    if (K.length === 1) { const s = Math.sin(time * 1.7), o = { ...K[0] }; o.p = add(o.p, [0, .0015 * s, 0]); return { o, cue: K[0].cue, phase: 1 }; }
    let t = time % r.total;
    for (let i = 0; i < K.length; i++) {
      const a = K[i], b = K[(i + 1) % K.length], w = a.w || 0, d = a.d || 1.4; if (t < w) return { o: a, cue: a.hold || a.cue, phase: a.on ?? .6 }; t -= w;
      if (t < d) { const e = ease(t / d); return { o: blend(a, b, e), cue: a.cue, phase: (a.on ?? .6) + ((b.on ?? .6) - (a.on ?? .6)) * e }; } t -= d;
    }
    return { o: K[0], cue: K[0].cue, phase: .6 };
  }
  const CRANK = [.06, .40, 0], ARM = .15;
  function ride(m, time) { // cycling: the feet follow the pedals
    const w = (m.rpm || 70) / 60 * 2 * Math.PI, a = -time * w, foot = (q, z) => [CRANK[0] + Math.cos(q) * ARM - .055, CRANK[1] + Math.sin(q) * ARM + .085, z];
    const o = sides({ p: [-.24, .985 + .003 * Math.sin(2 * a), 0], t: m.lean || 34, c: 8, hw: 8, ar: foot(a, .125), al: foot(a + Math.PI, -.125), fpr: 10 + 10 * Math.sin(a), fpl: 10 - 10 * Math.sin(a), kp: [1, .35, .04], h: [.46, 1.13, .19], ep: [-.4, -1, .5] });
    return { o, cue: m.cue || 'Smooth, steady circles', phase: .75, crank: a };
  }

  /* ---------------- The body, as rounded shapes ---------------- */
  // [from, radius, to, radius, colour, muscle]. Colours: 0 skin, 1 top, 2 shorts, 3 shoes, 4 hair. Order and counts match GROUPS in the shader.
  function body(J) {
    const { lo, up, hd, P, W, N } = J, T = [], C = (a, ra, b, rb, col, mus) => T.push([a, ra, b, rb, col, mus]), at = (o, F, f, u, s) => add(add(add(o, F.f, f), F.u, u), F.s, s);
    C(at(P, lo, 0, 0, -.075), .098, at(P, lo, 0, 0, .075), .098, 2, 'hips');
    for (const m of [1, -1]) C(at(P, lo, 0, .06, .055 * m), .092, at(W, up, 0, .03, .058 * m), .09, 1, 'obliques');
    for (const m of [1, -1]) C(at(W, up, -.004, .06, .06 * m), .094, at(N, up, -.012, -.10, .092 * m), .092, 1, 'lats');
    for (const m of [1, -1]) C(at(N, up, .048, -.135, .072 * m), .068, at(N, up, .038, -.115, .115 * m), .058, 1, 'chest');
    C(at(P, lo, .046, .05, 0), .064, at(W, up, .05, .07, 0), .062, 1, 'abs');
    C(at(P, lo, -.04, .05, 0), .066, at(W, up, -.036, .10, 0), .07, 1, 'lowback');
    C(at(N, up, -.045, -.06, -.07), .056, at(N, up, -.045, -.06, .07), .056, 1, 'upback');
    C(at(N, up, -.01, -.03, 0), .056, add(N, up.u, .09), .05, 0, 'neck');
    C(at(J.head, hd, .016, -.045, 0), .062, at(J.head, hd, .006, .024, 0), .084, 0, '');
    C(at(J.head, hd, -.03, .008, 0), .083, at(J.head, hd, -.016, .046, 0), .089, 4, '');
    for (const n of ['r', 'l']) {
      const { sh, elbow, grip } = J[n], ax = unit(sub(elbow, sh)), fw = unit(sub(grip, elbow)); let b = sub(fw, ax.map((v) => v * dot(fw, ax))); b = len(b) < .15 ? J[n].eq.map((v) => -v) : unit(b);
      C(at(N, up, -.012, -.045, (n === 'r' ? 1 : -1) * .10), .052, sh, .062, 1, 'shoulders');
      C(add(sh, ax, .02), .057, add(sh, ax, .085), .046, 0, 'shoulders');
      C(add(add(sh, ax, .06), b, .012), .038, add(add(sh, ax, .23), b, .009), .034, 0, 'biceps');
      C(add(add(sh, ax, .05), b, -.016), .04, add(add(sh, ax, .24), b, -.01), .032, 0, 'triceps');
      C(add(elbow, fw, .01), .038, add(elbow, fw, .25), .025, 0, 'forearms');
      C(add(elbow, fw, .285), .035, add(elbow, fw, .325), .036, 0, '');
    }
    for (const n of ['r', 'l']) {
      const { hip, knee, ankle, toe, sole } = J[n], m = n === 'r' ? 1 : -1, ax = unit(sub(knee, hip)), sx = unit(sub(ankle, knee)); let q = sub(sx, ax.map((v) => v * dot(sx, ax))); q = len(q) < .12 ? J[n].kq : unit(q).map((v) => -v);
      let c = sub(ax.map((v) => -v), sx.map((v) => v * -dot(ax, sx))); c = len(c) < .12 ? J[n].kq.map((v) => -v) : unit(c);
      C(at(hip, lo, -.05, -.005, -.022 * m), .088, at(hip, lo, -.036, -.055, -.008 * m), .078, 2, 'glutes');
      C(add(add(hip, ax, .02), q, .012), .078, add(add(hip, ax, .2), q, .018), .068, 2, 'quads');
      C(add(add(hip, ax, .2), q, .018), .066, add(add(hip, ax, .4), q, .004), .05, 0, 'quads');
      C(add(add(hip, ax, .07), q, -.022), .07, add(add(hip, ax, .37), q, -.012), .046, 0, 'hamstrings');
      C(knee, .047, add(ankle, sx, -.02), .031, 0, '');
      C(add(add(knee, sx, .06), c, .02), .044, add(add(knee, sx, .22), c, .01), .034, 0, 'calves');
      C(add(add(ankle, sole, .036), toe, -.035), .04, add(add(ankle, sole, .046), toe, .125), .031, 3, '');
    }
    return T;
  }
  /* ---------------- Equipment ---------------- */
  // [a, radius, b, kind, colour]. kind 0 rounded bar, 1 flat-ended cylinder, 2 box (a middle, b half-size). Colours: 5 iron, 6 steel, 7 gold, 8 blue rubber, 9 wood.
  function props(m, J, st, o) {
    const E = [], axis = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    const bell = (c, ax, k = 1) => { const u = unit(ax), n0 = E.length; E.push([add(c, u, -.07 * k), .014, add(c, u, .07 * k), 0, 6]); for (const s of [1, -1]) E.push([add(c, u, .062 * s * k), .052 * k, add(c, u, .125 * s * k), 1, 5]); E[n0].mesh = ['dumbbell', c, u, k]; for (let i = n0 + 1; i < E.length; i++) E[i].skip = true; };
    const kettle = (c, dn) => { const d = unit(dn), w = J.up.s, top = add(c, d, .012), L = add(top, w, -.055), Q = add(top, w, .055), b = add(c, d, .165), n0 = E.length; E.push([b, .092, b, 0, 5], [L, .014, Q, 0, 6], [L, .014, add(add(b, w, -.075), d, -.045), 0, 6], [Q, .014, add(add(b, w, .075), d, -.045), 0, 6], [add(b, d, .055), .062, add(b, d, .088), 1, 7]); E[n0].mesh = ['kettlebell', c, d, 1, w]; for (let i = n0 + 1; i < E.length; i++) E[i].skip = true; };
    for (const w of [].concat(m.with || [])) {
      const both = mid(J.r.grip, J.l.grip);
      if (w === 'db') for (const n of ['r', 'l']) bell(J[n].grip, Array.isArray(m.axis) ? m.axis : axis[m.axis || 'x']);
      if (w === 'db1') bell(J[m.hand || 'r'].grip, axis[m.axis || 'x']);
      if (w === 'goblet') bell(add(both, J.up.u, -.035), J.up.u, 1.15);
      if (w === 'behind') bell(add(both, [0, -.05, 0]), J.up.u, 1.05);
      if (w === 'kb') kettle(both, sub(both, mid(J.r.sh, J.l.sh)));
      if (w === 'hips') bell(add(add(J.P, J.lo.f, .15), J.lo.u, .01), [0, 0, 1], 1.5);
      if (w === 'ball') E.push([o.b || m.ball, m.ballR || .3, o.b || m.ball, 0, 8]);
      if (w === 'bench') E.push([m.bench[0], .025, m.bench[1], 2, 9]);
      if (w === 'bike') {
        const k = st.crank || 0, c = CRANK, e = (q, z) => [c[0] + Math.cos(q) * ARM, c[1] + Math.sin(q) * ARM, z];
        E.push([[.42, .36, -.022], .22, [.42, .36, .022], 1, 5], [[.42, .36, -.03], .05, [.42, .36, .03], 1, 7], [[-.42, .035, -.2], .03, [-.42, .035, .2], 0, 5], [[.56, .035, -.2], .03, [.56, .035, .2], 0, 5], [[-.42, .05, 0], .026, [.02, .33, 0], 0, 6], [[.02, .33, 0], .032, [.56, .05, 0], 0, 6],
          [[.03, .36, 0], .026, [-.27, .84, 0], 0, 6], [[-.36, .865, 0], .05, [-.14, .875, 0], 0, 5], [[.30, .24, 0], .026, [.40, 1.06, 0], 0, 6], [[.45, 1.12, -.2], .017, [.45, 1.12, .2], 0, 5], [[.40, 1.06, 0], .02, [.45, 1.12, 0], 0, 6], [add(c, [0, 0, -.035]), .065, add(c, [0, 0, .035]), 1, 7],
          [[c[0], c[1], .06], .014, e(k, .07), 0, 6], [[c[0], c[1], -.06], .014, e(k + Math.PI, -.07), 0, 6], [e(k, .07), .014, e(k, .17), 0, 5], [e(k + Math.PI, -.07), .014, e(k + Math.PI, -.17), 0, 5]);
      }
    }
    return E;
  }

  const boxes = new Map();
  function bounds(m) { // one steady frame for the whole movement
    let r = boxes.get(m); if (r) return r; let lo = [9, 9, 9], hi = [-9, -9, -9]; const pts = [], T = m.ride ? 1 : prepare(m).total;
    for (let i = 0; i < 16; i++) { const st = poseAt(m, T * i / 16), J = solve(st.o), E = props(m, J, st, st.o); pts.push([...add(J.head, J.hd.u, .055), .15]); for (const [a, ra, b, rb] of body(J)) for (const [p, q] of [[a, ra], [b, rb]]) if (pts.push([...p, q])) p.forEach((v, k) => { lo[k] = Math.min(lo[k], v - q); hi[k] = Math.max(hi[k], v + q); });
      for (const [a, q, b, kind] of E) for (const p of kind === 2 ? [sub(a, b), add(a, b)] : [a, b]) if (pts.push([...p, kind === 2 ? 0 : Math.min(q, .1)])) p.forEach((v, k) => { lo[k] = Math.min(lo[k], v - q); hi[k] = Math.max(hi[k], v + q); }); }
    lo[1] = Math.min(lo[1], 0); if (m.mat) for (const x of [lo[0] - .06, hi[0] + .06]) for (const z of [-.27, .27]) pts.push([x, 0, z, 0]);
    if (m.mat) { lo[0] -= .1; hi[0] += .1; lo[2] = Math.min(lo[2], -.38); hi[2] = Math.max(hi[2], .38); } r = { c: mid(lo, hi), lo, hi, pts, r: len(sub(hi, lo)) / 2 }; boxes.set(m, r); return r;
  }
  const FOV = Math.tan(13.5 * R);
  const cast = (m, who) => { const id = who || window.DivineFigure.who(m); return window.DivineBody?.standIn(id) || id; };
  function render(w, h, m, time, { yaw = m.yaw ?? 35, pitch = m.pitch ?? 9, heat = null, zoom = 1, flash = 1, floor = true, who, focus } = {}) {
    const st = poseAt(m, time), J = solve(st.o, window.DivineBody?.CAST[cast(m, who)]?.shoulder), E = props(m, J, st, st.o), box = bounds(m), y = yaw * R, k = pitch * R;
    // yaw 0 looks at the figure's right side; 90 looks at its front
    const back = [Math.sin(y) * Math.cos(k), Math.sin(k), Math.cos(y) * Math.cos(k)], Z = back.map((v) => -v), X = unit(cross(Z, [0, 1, 0])), Y = cross(X, Z), asp = w / h;
    // stand just far enough back for the whole movement to fit, with a little air around it
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const P = box.pts.map(([a, b, c, q]) => { const p = [a - box.c[0], b - box.c[1], c - box.c[2]], u = dot(p, X), v = dot(p, Y); x0 = Math.min(x0, u - q); x1 = Math.max(x1, u + q); y0 = Math.min(y0, v - q); y1 = Math.max(y1, v + q); return [u, v, dot(p, back), q + .035]; });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let far = 0; for (const [u, v, d, q] of P) far = Math.max(far, d + (Math.abs(u - cx) + q) / (FOV * asp), d + (Math.abs(v - cy) + q) / FOV);
    const at = focus || add(add(box.c, X, cx), Y, cy), O = add(at, back, far * 1.02 / zoom), glow = (mus) => (heat ? heat[mus] || 0 : (m.main || []).includes(mus) ? .72 + .28 * st.phase * flash : (m.also || []).includes(mus) ? .3 : 0);
    const cv = window.DivineBody?.draw(w, h, J, m, st.o, E, glow, { O, X, Y, Z, fov: FOV, box }, { who: cast(m, who), floor, time, phase: heat ? 0 : st.phase }); return cv ? { cv, st } : null;
  }
  function paint(canvas, m, time, opt = {}) { // one picture
    const w = opt.w || canvas.width, h = opt.h || canvas.height, r = render(w, h, m, time, opt); if (!r) return null;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const x = canvas.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(r.cv, 0, 0); return r.st;
  }

  /* ---------------- A live figure on a canvas ---------------- */
  // Drag or use the arrow keys to turn it. It rests when hidden, off screen, or when motion is reduced.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let quality = .85;
  function mount(canvas, move, { onCue, onReady, yaw, turn = true, zoom = 1, still = false, who } = {}) {
    let m = move, y = yaw ?? m.yaw ?? 35, want = y, t = 0, last = 0, raf = 0, dead1 = false, seen = true, drawn = '', cue = '', drag = null, slow = 0, playing = !still, ready1 = false, step = 0; const ac = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, f, { signal: ac.signal, ...o });
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; if (seen) kick(); }) : null; io?.observe(canvas);
    const moving = () => playing && !calm.matches;
    const loop = (now) => {
      raf = 0; if (dead1 || !seen || document.hidden) return; raf = requestAnimationFrame(loop); const gap = now - last; if (gap < 29) return; last = now; if (moving()) t += Math.min(.1, gap / 1000);
      y += (want - y) * .22; const r = canvas.getBoundingClientRect(), d = Math.max(1.6, Math.min(devicePixelRatio || 1, 2)) * quality, w = Math.min(900, Math.round(r.width * d)), h = Math.round(w * r.height / Math.max(1, r.width)); if (!w || !h) return;
      const sway = moving() && !drag ? 5 * Math.sin(now / 2600) : 0, sig = moving() ? '' : [m.id, y.toFixed(1), w, h, step].join(); if (sig && sig === drawn) return;
      const st = paint(canvas, m, t, { w, h, yaw: y + sway, zoom, who }); if (!st) { if (window.DivineBody?.status(cast(m, who)) === false) stop(); return; } drawn = sig; if (!ready1) { ready1 = true; onReady?.(); } if (st.cue !== cue) onCue?.(cue = st.cue || '');
      if (gap > 48 && gap < 400) { if (++slow > 14 && quality > .42) { quality *= .82; slow = 0; } } else slow = Math.max(0, slow - .5);
    };
    const kick = () => { if (!raf && !dead1) { last = performance.now() - 40; raf = requestAnimationFrame(loop); } };
    function stop() { dead1 = true; cancelAnimationFrame(raf); io?.disconnect(); ac.abort(); }
    on(document, 'visibilitychange', kick); on(calm, 'change', kick);
    if (turn) {
      on(canvas, 'pointerdown', (e) => { drag = { x: e.clientX, y: want }; canvas.setPointerCapture?.(e.pointerId); });
      on(canvas, 'pointermove', (e) => { if (drag) { want = drag.y - (e.clientX - drag.x) * .6; kick(); } });
      for (const n of ['pointerup', 'pointercancel']) on(canvas, n, () => { drag = null; });
      on(canvas, 'keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { want += e.key === 'ArrowLeft' ? 15 : -15; e.preventDefault(); kick(); } });
    }
    if (calm.matches) t = keyTime(m, 0); kick();
    return { stop, set(n, view) { m = n; t = calm.matches ? keyTime(m, 0) : 0; step = 0; want = view ?? m.yaw ?? 35; if (Math.abs(want - y) > 180) y = want; drawn = ''; cue = ''; kick(); }, play(v) { playing = v; drawn = ''; kick(); }, face(v) { want = v; kick(); }, at(sec, run = true) { if (calm.matches) return; if (Math.abs(t - sec) > .22) { t = sec; drawn = ''; } playing = run; kick(); }, next() { step++; t = keyTime(m, step % prepare(m).keys.length); drawn = ''; kick(); }, get playing() { return playing; } };
  }
  function keyTime(m, i) { let t = 0; prepare(m).keys.slice(0, i).forEach((k) => { t += (k.w || 0) + (k.d || 1.4); }); return m.ride ? i * .2 : t + .0001; }
  const STAND = { id: 'stand', base: { a: [0, .08, .13], h: [.02, .84, .36], ep: [-1, 0, .2] }, keys: [{}] };
  // The front and back of the body, warmer where the muscles worked harder. heat: { glutes: 0 to 1, … }
  const bodyMap = (canvas, heat, back = false) => paint(canvas, STAND, 0, { yaw: back ? 270 : 90, pitch: 2, heat, floor: false, w: canvas.width, h: canvas.height });
  const whenReady = (fn, who, tries = 0) => { const k = window.DivineBody ? window.DivineBody.status(who || cast(STAND)) : false; if (k === true) fn(); else if (k === null && tries < 600) setTimeout(() => whenReady(fn, who, tries + 1), 50); };
  window.DivineFigure = { mount, paint, bodyMap, whenReady, keyTime, poseAt, solve, body, props, who: (m) => window.DivineBody?.who(m.id), seconds: (m) => (m.ride ? 1 : prepare(m).total), get supported() { return !!window.DivineBody?.supported; } };
})();
