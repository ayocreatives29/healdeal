/* The Fitness figure: one smooth body, drawn live, that shows every exercise.
   A pose says where the hips, hands and feet are. Two-bone joints solve the knees and elbows, so limbs never
   stretch and planted feet stay planted. A fragment shader draws the body as rounded shapes blended together.
   One hidden WebGL canvas does all the drawing and is copied to whichever canvas is on screen. */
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
  function solve(o) {
    const lo = frame(o.t - o.c / 2, o.r), up = frame(o.t + o.c / 2, o.r, o.tw), P = o.p, W = add(P, lo.u, .2), N = add(W, up.u, .32), hd = frame(o.hw ?? o.t + o.c / 2, o.r, o.tw);
    const J = { lo, up, hd, P, W, N, head: add(add(N, up.u, .055), hd.u, .115) };
    for (const [n, m] of [['r', 1], ['l', -1]]) {
      const hip = add(P, lo.s, .095 * m), sh = add(add(N, up.u, -.05), up.s, .185 * m);
      const kp = o['kp' + n] || add(lo.f, lo.s, .12 * m), [knee, ankle, kq] = bend(hip, o['a' + n], .43, .42, kp);
      let g = o['h' + n]; const H = o['H' + n]; if (H) g = add(add(add(N, up.f, H[0]), up.u, H[1]), up.s, H[2]);
      const ep = o['ep' + n] || add(add(up.f.map((v) => -v), up.u, -.5), up.s, .35 * m), [elbow, grip, eq] = bend(sh, g, .29, .33, ep);
      const fd = o['fd' + n], q = o['fp' + n] * R, toe = fd ? unit(fd) : unit([Math.cos(q), -Math.sin(q), .16 * m * Math.cos(q)]);
      const leg = unit(sub(ankle, knee)); let sole = sub(leg, toe.map((v) => v * dot(leg, toe))); sole = len(sole) < .2 ? leg : unit(sole);
      J[n] = { hip, knee, ankle, kq, sh, elbow, grip, eq, toe, sole };
    }
    return J;
  }
  // A move is a list of positions. Each has d: seconds to reach the next one, w: seconds to wait first, cue: what is happening.
  const ready = new Map();
  function prepare(m) { let r = ready.get(m); if (!r) { r = { keys: (m.keys || [{}]).map((k) => sides({ ...m.base, ...k })) }; r.total = r.keys.reduce((s, k) => s + (k.w || 0) + (k.d || 1.4), 0); ready.set(m, r); } return r; }
  function poseAt(m, time) {
    const r = prepare(m), K = r.keys;
    if (m.ride) return ride(m, time);
    if (K.length === 1) { const s = Math.sin(time * 1.7), o = { ...K[0] }; o.p = add(o.p, [0, .004 * s, 0]); return { o, cue: K[0].cue, phase: 1 }; }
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
  const NB = 13, NA = 12, NL = 14, N = NB + NA + NL; // torso and head, two arms, two legs

  /* ---------------- Equipment ---------------- */
  // [a, radius, b, kind, colour]. kind 0 rounded bar, 1 flat-ended cylinder, 2 box (a middle, b half-size). Colours: 5 iron, 6 steel, 7 gold, 8 blue rubber, 9 wood.
  function props(m, J, st, o) {
    const E = [], axis = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    const bell = (c, ax, k = 1) => { const u = unit(ax); E.push([add(c, u, -.07 * k), .014, add(c, u, .07 * k), 0, 6]); for (const s of [1, -1]) E.push([add(c, u, .062 * s * k), .052 * k, add(c, u, .125 * s * k), 1, 5]); };
    const kettle = (c, dn) => { const d = unit(dn), w = J.up.s, top = add(c, d, .012), L = add(top, w, -.055), Q = add(top, w, .055), b = add(c, d, .165); E.push([b, .092, b, 0, 5], [L, .014, Q, 0, 6], [L, .014, add(add(b, w, -.075), d, -.045), 0, 6], [Q, .014, add(add(b, w, .075), d, -.045), 0, 6], [add(b, d, .055), .062, add(b, d, .088), 1, 7]); };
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
    return E.slice(0, 16);
  }

  /* ---------------- The shader ---------------- */
  const FRAG = `precision highp float;
  uniform vec2 S; uniform vec3 O, X, Y, Z, BC; uniform float BR, Q, MAT, EN; uniform vec4 MR;
  uniform vec4 A[${N}], B[${N}]; uniform vec2 M[${N}]; uniform vec4 EA[16], EB[16]; uniform float EC[16]; uniform vec4 GS[6];
  float cap(vec3 p, vec4 a, vec4 b){ vec3 q=p-a.xyz, d=b.xyz-a.xyz; float h=clamp(dot(q,d)/max(dot(d,d),1e-6),0.,1.); return length(q-d*h)-mix(a.w,b.w,h); }
  float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  // Each group (torso, arms, legs, equipment) has a ball around it. Far from the ball, the ball's distance is enough.
  float away(vec3 p, int i){ return (i==0?length(p-GS[0].xyz)-GS[0].w:i==1?length(p-GS[1].xyz)-GS[1].w:i==2?length(p-GS[2].xyz)-GS[2].w:i==3?length(p-GS[3].xyz)-GS[3].w:i==4?length(p-GS[4].xyz)-GS[4].w:length(p-GS[5].xyz)-GS[5].w); }
  float person(vec3 p){
    float t=away(p,0),r=away(p,1),l=away(p,2),g=away(p,3),h=away(p,4);
    if(t<.2){ t=9.; for(int i=0;i<${NB};i++) t=smin(t,cap(p,A[i],B[i]),.05); } else t+=.05;
    if(r<.2){ r=9.; for(int i=${NB};i<${NB + 6};i++) r=smin(r,cap(p,A[i],B[i]),.026); } else r+=.03;
    if(l<.2){ l=9.; for(int i=${NB + 6};i<${NB + 12};i++) l=smin(l,cap(p,A[i],B[i]),.026); } else l+=.03;
    if(g<.2){ g=9.; for(int i=${NB + NA};i<${NB + NA + 7};i++) g=smin(g,cap(p,A[i],B[i]),.036); } else g+=.03;
    if(h<.2){ h=9.; for(int i=${NB + NA + 7};i<${N};i++) h=smin(h,cap(p,A[i],B[i]),.036); } else h+=.03;
    return smin(smin(smin(t,min(r,l),.016),g,.03),h,.03);
  }
  float part(vec3 p, vec4 a, vec4 b){
    if(b.w<.5) return cap(p,a,vec4(b.xyz,a.w));
    if(b.w<1.5){ vec3 ba=b.xyz-a.xyz, pa=p-a.xyz; float L=length(ba); vec3 u=ba/L; float y=dot(pa,u); vec2 w=vec2(length(pa-u*y)-a.w+.008, abs(y-L*.5)-L*.5+.008); return min(max(w.x,w.y),0.)+length(max(w,0.))-.008; }
    vec3 q=abs(p-a.xyz)-b.xyz+a.w; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-a.w;
  }
  float tool(vec3 p){ float d=away(p,5); if(EN<.5) return 9.; if(d>.2) return d; d=9.; for(int i=0;i<16;i++){ if(float(i)>=EN) break; d=min(d,part(p,EA[i],EB[i])); } return d; }
  float map(vec3 p){ return min(person(p),tool(p)); }
  vec3 tone(float c){ return c<.5?vec3(.245,.115,.062):c<1.5?vec3(.055,.25,.36):c<2.5?vec3(.03,.055,.105):c<3.5?vec3(.80,.78,.72):c<4.5?vec3(.012,.009,.009):c<5.5?vec3(.055,.065,.08):c<6.5?vec3(.46,.50,.55):c<7.5?vec3(.80,.55,.18):c<8.5?vec3(.06,.27,.46):vec3(.27,.17,.10); }
  float shade(vec3 p, vec3 l){ float r=1., t=.03; for(int i=0;i<14;i++){ float d=map(p+l*t); r=min(r,9.*d/t); t+=clamp(d,.025,.16); if(r<.02||t>1.7) break; } return clamp(r,0.,1.); }
  void main(){
    vec2 q=(gl_FragCoord.xy*2.-S)/S.y; vec3 D=normalize(X*q.x*Q+Y*q.y*Q+Z), L=normalize(X*-.5+vec3(0.,.95,0.)-Z*.5);
    vec3 oc=O-BC; float b=dot(oc,D), c=dot(oc,oc)-BR*BR, h=b*b-c; float t=-1.; bool hit=false;
    if(h>0.){ h=sqrt(h); t=max(-b-h,0.); float end=-b+h; for(int i=0;i<64;i++){ float d=map(O+D*t); if(d<.0012){hit=true;break;} t+=d*.95; if(t>end) break; } }
    vec4 col=vec4(0.); float tf=D.y<0.?-O.y/D.y:-1.; bool body=hit&&(tf<0.||t<tf+.02);
    if(body||tf>0.){
      vec3 p=O+D*(body?t:tf), n=vec3(0.,1.,0.); // the scene is measured in as few places as possible: that keeps the shader quick to prepare
      if(body){ n=vec3(0.); for(int i=0;i<4;i++){ vec3 e=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.,1.,1.); n+=e*map(p+e*.0016); } n=normalize(n); }
      float sh=shade(p+n*.012,L), near=map(p+n*.07);
      if(body){
        vec3 base=vec3(0.); float glow=0., soft=.25, w=0., g=0.;
        for(int i=0;i<${N};i++){ float v=exp(-max(cap(p,A[i],B[i]),-.02)*170.); base+=tone(M[i].x)*v; g+=M[i].y*v; w+=v; }
        base/=max(w,1e-5); glow=clamp(g/max(w,1e-5),0.,1.);
        float m=.004, k0=-1.; for(int i=0;i<16;i++){ if(float(i)>=EN) break; float e2=part(p,EA[i],EB[i]); if(e2<m&&w<.55){m=e2;k0=EC[i];} }
        if(k0>0.){ base=tone(k0); glow=0.; soft=k0>5.5&&k0<7.5?.9:.45; }
        float di=max(dot(n,L),0.)*mix(.35,1.,sh), up=.5+.5*n.y, ao=clamp(.35+near*9.3,0.,1.);
        float fr=pow(1.-max(dot(n,-D),0.),3.), sp=pow(max(dot(reflect(D,n),L),0.),22.)*sh;
        vec3 li=vec3(1.62,1.40,1.10)*di+vec3(.20,.27,.38)*(.2+.8*up)*ao+vec3(.16,.10,.05)*(1.-up)*ao;
        vec3 k=base*li+vec3(1.,.93,.8)*sp*soft*.26; vec3 gold=vec3(1.,.47,.045);
        k=mix(k,gold*(.20+.85*di+.22*up*ao)+vec3(1.,.85,.55)*sp*.16,glow*.9); k+=gold*glow*fr*.35;
        k+=mix(vec3(.20,.42,.66),vec3(.95,.62,.26),.5+.5*dot(n,X))*fr*.26*ao;
        k=k/(1.+k*.24); col=vec4(pow(k,vec3(.4545)),1.);
      } else {
        float ao=1.-smoothstep(.02,.19,near), a=clamp((1.-sh)*.42+ao*.42,0.,.72)*smoothstep(2.6,1.1,length(p.xz-BC.xz));
        vec2 m=abs(p.xz-MR.xy)-MR.zw+.06; float d=length(max(m,0.))+min(max(m.x,m.y),0.)-.06, f=fwidthish(tf);
        if(MAT>.5){ float on=1.-smoothstep(-f,f,d), line=smoothstep(.022+f,.022,abs(d+.045)); vec3 mc=mix(vec3(.16,.34,.46),vec3(.72,.58,.32),line*.7)*(1.-a*.85); col=mix(vec4(0.,0.,0.,a),vec4(mc,1.),on); }
        else col=vec4(0.,0.,0.,a);
      }
    }
    gl_FragColor=vec4(col.rgb*col.a,col.a);
  }`.replace('float map(vec3 p)', 'float fwidthish(float t){ return t*Q*2./S.y*1.4; }\n  float map(vec3 p)');

  /* ---------------- One shared renderer ---------------- */
  let G = null, dead = false;
  function renderer() {
    if (G || dead) return G;
    try {
      const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) throw Error('webgl');
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
      const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 v; void main(){ gl_Position=vec4(v,0.,1.); }'), fs = sh(gl.FRAGMENT_SHADER, FRAG); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
      const parallel = gl.getExtension('KHR_parallel_shader_compile'), u = {};
      G = { cv, gl, pr, u, ok: null, check() { // true when the shader is ready; never blocks the page while it is compiling
        if (this.ok !== null) return this.ok; if (parallel && !gl.getProgramParameter(pr, parallel.COMPLETION_STATUS_KHR)) return null;
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) { console.warn('figure', gl.getShaderInfoLog(fs)); dead = true; } return (this.ok = false); }
        gl.useProgram(pr); for (const n of ['S', 'O', 'X', 'Y', 'Z', 'BC', 'BR', 'Q', 'MAT', 'EN', 'MR', 'A', 'B', 'M', 'EA', 'EB', 'EC', 'GS']) u[n] = gl.getUniformLocation(pr, n);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'v'); const loc = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        return (this.ok = true);
      } };
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; }); // the next frame builds a new one
    } catch { dead = true; G = null; }
    return G;
  }
  const fA = new Float32Array(N * 4), fB = new Float32Array(N * 4), fM = new Float32Array(N * 2), eA = new Float32Array(64), eB = new Float32Array(64), eC = new Float32Array(16), gS = new Float32Array(24);
  function ball(list, at) { // the ball around a list of [point, radius]
    let c = [0, 0, 0]; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const [p] of list) p.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); c = mid(lo, hi); gS.set([...c, Math.max(0, ...list.map(([p, q]) => len(sub(p, c)) + q))], at * 4);
  }
  const boxes = new Map();
  function bounds(m) { // one steady frame for the whole movement
    let r = boxes.get(m); if (r) return r; let lo = [9, 9, 9], hi = [-9, -9, -9]; const T = m.ride ? 1 : prepare(m).total;
    for (let i = 0; i < 16; i++) { const st = poseAt(m, T * i / 16), J = solve(st.o), E = props(m, J, st, st.o); for (const [a, ra, b, rb] of body(J)) for (const [p, q] of [[a, ra], [b, rb]]) p.forEach((v, k) => { lo[k] = Math.min(lo[k], v - q); hi[k] = Math.max(hi[k], v + q); });
      for (const [a, q, b, kind] of E) for (const p of kind === 2 ? [sub(a, b), add(a, b)] : [a, b]) p.forEach((v, k) => { lo[k] = Math.min(lo[k], v - q); hi[k] = Math.max(hi[k], v + q); }); }
    lo[1] = Math.min(lo[1], 0); if (m.mat) { lo[0] -= .1; hi[0] += .1; lo[2] = Math.min(lo[2], -.38); hi[2] = Math.max(hi[2], .38); } r = { c: mid(lo, hi), lo, hi, r: len(sub(hi, lo)) / 2 }; boxes.set(m, r); return r;
  }
  const FOV = Math.tan(13.5 * R);
  function render(w, h, m, time, { yaw = m.yaw ?? 35, pitch = m.pitch ?? 9, heat = null, zoom = 1, flash = 1, floor = true } = {}) {
    const g = renderer(); if (!g || g.check() !== true) return null; const { gl, cv, u } = g; if (gl.isContextLost()) { G = null; return null; }
    const st = poseAt(m, time), J = solve(st.o), T = body(J), E = props(m, J, st, st.o), box = bounds(m), y = yaw * R, k = pitch * R;
    // yaw 0 looks at the figure's right side; 90 looks at its front
    const back = [Math.sin(y) * Math.cos(k), Math.sin(k), Math.cos(y) * Math.cos(k)], Z = back.map((v) => -v), X = unit(cross(Z, [0, 1, 0])), Y = cross(X, Z), asp = w / h;
    let half = 0, tall = 0; for (let i = 0; i < 8; i++) { const p = sub([i & 1 ? box.hi[0] : box.lo[0], i & 2 ? box.hi[1] : box.lo[1], i & 4 ? box.hi[2] : box.lo[2]], box.c); half = Math.max(half, Math.abs(dot(p, X))); tall = Math.max(tall, Math.abs(dot(p, Y))); }
    const dist = Math.max(half / asp, tall) * 1.06 / FOV / zoom + box.r * .22, O = add(box.c, back, dist);
    T.forEach(([a, ra, b, rb, col, mus], i) => { fA.set([...a, ra], i * 4); fB.set([...b, rb], i * 4); const x = heat ? heat[mus] || 0 : (m.main || []).includes(mus) ? .72 + .28 * st.phase * flash : (m.also || []).includes(mus) ? .3 : 0; fM.set([col, x], i * 2); });
    E.forEach(([a, r, b, kind, col], i) => { eA.set([...a, r], i * 4); eB.set([...b, kind], i * 4); eC[i] = col; });
    [[0, NB], [NB, NB + 6], [NB + 6, NB + 12], [NB + NA, NB + NA + 7], [NB + NA + 7, N]].forEach(([a, b], i) => ball(T.slice(a, b).flatMap((c) => [[c[0], c[1]], [c[2], c[3]]]), i));
    ball(E.length ? E.flatMap(([a, q, b, kind]) => kind === 2 ? [[a, len(b)]] : [[a, q * 1.02], [b, q * 1.02]]) : [[[0, 0, 0], 0]], 5);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    gl.uniform2f(u.S, w, h); gl.uniform3fv(u.O, O); gl.uniform3fv(u.X, X); gl.uniform3fv(u.Y, Y); gl.uniform3fv(u.Z, Z); gl.uniform3fv(u.BC, box.c); gl.uniform1f(u.BR, box.r + .05); gl.uniform1f(u.Q, FOV);
    const mat = m.mat; gl.uniform1f(u.MAT, mat && floor ? 1 : 0); gl.uniform4f(u.MR, mat ? (box.lo[0] + box.hi[0]) / 2 : 0, 0, mat ? Math.max(.9, (box.hi[0] - box.lo[0]) / 2 - .02) : 1, .36); gl.uniform1f(u.EN, E.length);
    gl.uniform4fv(u.A, fA); gl.uniform4fv(u.B, fB); gl.uniform2fv(u.M, fM); gl.uniform4fv(u.EA, eA); gl.uniform4fv(u.EB, eB); gl.uniform1fv(u.EC, eC); gl.uniform4fv(u.GS, gS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return { cv, st };
  }
  function paint(canvas, m, time, opt = {}) { // one picture
    const w = opt.w || canvas.width, h = opt.h || canvas.height, r = render(w, h, m, time, opt); if (!r) return null;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const x = canvas.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(r.cv, 0, 0); return r.st;
  }

  /* ---------------- A live figure on a canvas ---------------- */
  // Drag or use the arrow keys to turn it. It rests when hidden, off screen, or when motion is reduced.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let quality = .85;
  function mount(canvas, move, { onCue, onReady, yaw, turn = true, zoom = 1, still = false } = {}) {
    let m = move, y = yaw ?? m.yaw ?? 35, want = y, t = 0, last = 0, raf = 0, dead1 = false, seen = true, drawn = '', cue = '', drag = null, slow = 0, playing = !still, ready1 = false, step = 0; const ac = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, f, { signal: ac.signal, ...o });
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; if (seen) kick(); }) : null; io?.observe(canvas);
    const moving = () => playing && !calm.matches;
    const loop = (now) => {
      raf = 0; if (dead1 || !seen || document.hidden) return; raf = requestAnimationFrame(loop); const gap = now - last; if (gap < 29) return; last = now; if (moving()) t += Math.min(.1, gap / 1000);
      y += (want - y) * .22; const r = canvas.getBoundingClientRect(), d = Math.max(1.6, Math.min(devicePixelRatio || 1, 2)) * quality, w = Math.min(900, Math.round(r.width * d)), h = Math.round(w * r.height / Math.max(1, r.width)); if (!w || !h) return;
      const sway = moving() && !drag ? 5 * Math.sin(now / 2600) : 0, sig = moving() ? '' : [m.id, y.toFixed(1), w, h, step].join(); if (sig && sig === drawn) return;
      const st = paint(canvas, m, t, { w, h, yaw: y + sway, zoom }); if (!st) { if (!renderer()) stop(); return; } drawn = sig; if (!ready1) { ready1 = true; onReady?.(); } if (st.cue !== cue) onCue?.(cue = st.cue || '');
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
    return { stop, set(n, view) { m = n; t = calm.matches ? keyTime(m, 0) : 0; step = 0; want = view ?? m.yaw ?? 35; if (Math.abs(want - y) > 180) y = want; drawn = ''; cue = ''; kick(); }, play(v) { playing = v; drawn = ''; kick(); }, face(v) { want = v; kick(); }, next() { step++; t = keyTime(m, step % prepare(m).keys.length); drawn = ''; kick(); }, get playing() { return playing; } };
  }
  function keyTime(m, i) { let t = 0; prepare(m).keys.slice(0, i).forEach((k) => { t += (k.w || 0) + (k.d || 1.4); }); return m.ride ? i * .2 : t + .0001; }
  const STAND = { id: 'stand', base: { a: [0, .08, .13], h: [.02, .84, .36], ep: [-1, 0, .2] }, keys: [{}] };
  // The front and back of the body, warmer where the muscles worked harder. heat: { glutes: 0 to 1, … }
  const bodyMap = (canvas, heat, back = false) => paint(canvas, STAND, 0, { yaw: back ? 270 : 90, pitch: 2, heat, floor: false, w: canvas.width, h: canvas.height });
  const whenReady = (fn, tries = 0) => { const g = renderer(); if (!g) return; const k = g.check(); if (k === true) fn(); else if (k === null && tries < 400) setTimeout(() => whenReady(fn, tries + 1), 50); };
  window.DivineFigure = { mount, paint, bodyMap, whenReady, keyTime, poseAt, solve, body, props, seconds: (m) => (m.ride ? 1 : prepare(m).total), get supported() { return !!renderer(); } };
})();
