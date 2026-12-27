/* The demonstrators' bodies: sculpted in C++Intelligence, moved here by the poses in fitness-figure.js.
   Every person shares one skeleton, so any exercise works for all of them. One hidden WebGL2 canvas draws whoever is asked for.
   A pack holds a body in its rest pose; each point follows up to four bones, and knows which muscle it belongs to. */
(() => {
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], neg = (a) => a.map((v) => -v), mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* ---------------- Small matrix kit: 3x3 as three columns ---------------- */
  const mul = (A, B) => B.map((c) => add(add(A[0].map((v) => v * c[0]), A[1], c[1]), A[2], c[2])), turn = (A) => [0, 1, 2].map((i) => [A[0][i], A[1][i], A[2][i]]), at = (A, p) => add(add(A[0].map((v) => v * p[0]), A[1], p[1]), A[2], p[2]);
  const toQ = (m) => { const [a, b, c] = m, t = a[0] + b[1] + c[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(b[2] - c[1]) / s, (c[0] - a[2]) / s, (a[1] - b[0]) / s, s / 4]; } else if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; q = [s / 4, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s]; } else if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; q = [(b[0] + a[1]) / s, s / 4, (c[1] + b[2]) / s, (c[0] - a[2]) / s]; } else { const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; q = [(c[0] + a[2]) / s, (c[1] + b[2]) / s, s / 4, (a[1] - b[0]) / s]; } return q; };
  const fromQ = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
  const between = (A, B, t = .5) => { const a = toQ(A); let b = toQ(B); if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) b = b.map((v) => -v); const q = a.map((v, i) => v + (b[i] - v) * t), l = Math.hypot(...q) || 1; return fromQ(q.map((v) => v / l)); };
  const spin = (ax, t) => { const [x, y, z] = unit(ax), c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
  const base = (y, z) => { y = unit(y); z = sub(z, y.map((v) => v * dot(z, y))); z = len(z) < 1e-4 ? unit(cross(y, [.3, .1, .9])) : unit(z); return [cross(y, z), y, z]; }; // columns: across, along, front

  /* ---------------- The skeleton at rest (metres; x to the body's left, y up, z forward). Matches scenes/athlete/athlete.hpp ---------------- */
  const ARM = unit([.643, -.766, 0]), LEG = unit([.139, -.990, 0]), side = (v, m) => [v[0] * m, v[1], v[2]], HOLD = [.0005, .0815, .0185], WR = .256;
  const restOf = (S) => { const REST = {}; for (const [n, m] of [['l', 1], ['r', -1]]) { const A = side(ARM, m), L = side(LEG, m), sh = [S * m, .47, 0], hip = [.095 * m, 0, 0], el = add(sh, A, .29), kn = add(hip, L, .43), an = add(kn, L, .42); REST[n] = { arm: base(A, [0, 0, 1]), leg: base(L, [0, 0, 1]), foot: base([0, -1, 0], [0, 0, 1]), sh, el, wr: add(sh, A, .546), hip, kn, an, ball: add(an, [0, -.062, .115]) }; } return REST; };
  const EYES = { p: [0, .702, .064], s: .01065 };
  // Fists, flat palms and easy hands: how far each finger row bends.
  const GRIPS = {
    fist: { f: [1.18, 1.48, .91], thumb: [.53, .63, .51], spread: .04 },
    handle: { f: [1.07, 1.37, .83], thumb: [.47, .56, .46], spread: .09 },
    flat: { f: [.025, .045, .018], thumb: [-.16, .08, .055], spread: .78 },
    easy: { f: [.30, .49, .28], thumb: [.16, .23, .14], spread: .32 },
    cup: { f: [.53, .65, .39], thumb: [.08, .31, .22], spread: .54 },
  };
  const UNDER = new Set(['curl', 'slow-curl']);

  /* ---------------- From a pose to every bone ---------------- */
  // Hands need more than the pose says: what they hold, or the floor they press on. The elbow is then solved again for the wrist.
  function hands(J, m, o, PALM) {
    const w = [].concat(m.with || []), ax = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, out = {};
    for (const [n, s] of [['r', 1], ['l', -1]]) {
      const a = J[n], up = J.up, g = a.grip, high = step(.05, .95, dot(unit(sub(a.grip, a.sh)), up.u)); a.sh = add(add(a.sh, up.u, .034 * high), up.s, -.014 * s * high); const fw = unit(sub(g, a.elbow)), upper = unit(sub(a.elbow, a.sh)); let flex = sub(neg(upper), fw.map((v) => v * -dot(upper, fw))); flex = len(flex) < .18 ? neg(a.eq) : unit(flex);
      const inward = neg(up.s.map((v) => v * s)), palmOf = (y, z) => (n === 'l' ? cross(y, z) : cross(z, y)), thumbOf = (y, p) => (n === 'l' ? cross(p, y) : cross(y, p)); let y = fw, z = null, palm = null, grip = 'easy', hold = null;
      let bar = null, sign = 0; if (w.includes('db') || (w.includes('db1') && n === (m.hand || 'r'))) bar = Array.isArray(m.axis) ? m.axis : ax[m.axis || 'x']; else if (w.includes('kb')) bar = up.s; else if (w.includes('bike')) bar = [0, 0, 1]; else if (w.includes('hips')) bar = g[1] > .2 ? [0, 0, 1] : null; else if (w.includes('behind')) bar = J.up.u;
      if (bar) { // the bar runs from the little finger to the thumb
        const lateral = up.s.map((v) => v * s); sign = Math.abs(dot(bar, up.s)) > .7 ? Math.sign(dot(bar, lateral)) * (UNDER.has(m.id) || m.under ? 1 : -1) : (dot(bar, flex) + dot(bar, up.f) * .6 + .001 >= 0 ? 1 : -1);
        z = bar.map((v) => v * sign); y = sub(fw, unit(z).map((v) => v * dot(fw, unit(z)))); if (len(y) < .25) y = inward; y = unit(y); grip = w.includes('kb') || w.includes('bike') ? 'handle' : 'fist'; hold = HOLD;
      } else if (w.includes('goblet')) { y = unit(add(add(up.u.map((v) => v * .9), up.f, .45), inward, .2)); palm = inward; grip = 'cup'; hold = [0, .06, .03]; }
      else if (g[1] < .10 || (w.includes('bench') && g[1] < .56) || (m.id === 'cat-cow' && g[1] < .12)) { // a palm on the floor or bench
        const steep = fw[1] < -.5; let ahead = steep ? [up.u[0], 0, up.u[2]] : [fw[0], 0, fw[2]]; if (steep && len(ahead) < .3) ahead = [up.f[0], 0, up.f[2]]; y = unit(add(ahead, up.s, .10 * s * (steep ? 1 : 0))); palm = [0, -1, 0]; if (Math.abs(up.f[1]) > .7 && up.f[1] > 0 && !steep) palm = [0, -1, 0]; grip = 'flat'; hold = [0, .05, .016]; }
      if (z) palm = palmOf(y, z); else if (palm) z = thumbOf(y, palm); else z = flex; const F = base(y, z), P = n === 'l' ? F[0] : neg(F[0]);
      const wr = hold ? sub(sub(sub(g, F[1].map((v) => v * hold[1] * PALM)), P.map((v) => v * hold[2] * PALM)), F[2].map((v) => v * hold[0] * PALM)) : add(g, fw, -.074 * PALM);
      out[n] = { F, wr, grip }; const [el, end, q] = J.bend(a.sh, wr, .29, WR, a.pole); a.elbow = el; a.wrist = end; a.eq = q;
    } return out;
  }
  const FJ = { v: null };
  function fingers(grip, n, REST, PALM) { // each finger bone in hand space (centimetres), then carried to the body's rest space
    const g = GRIPS[grip], out = []; for (let i = 0; i < 5; i++) { const J = FJ.v[i]; let R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], T = [0, 0, 0]; const axes = i ? [[1, 0, 0], [1, 0, 0], [1, 0, 0]] : [[-.25, .35, .9], [.55, -.35, .55], [.55, -.35, .55]], c = i ? g.f.map((v, k) => v * (1 + (i - 2) * .05 * (k < 1 ? 1 : .5))) : g.thumb; for (let k = 0; k < 3; k++) { let q = spin(axes[k], c[k]); if (!k && i) q = mul(spin([0, 0, 1], g.spread * (i - 2.4) * .09), q); const L = sub(J[k], at(q, J[k])); T = add(at(R, L), T); R = mul(R, q); out.push([R, T]); } }
    const m = n === 'l' ? 1 : -1, r = REST[n], O = r.wr, k = .01 * PALM, across = [-ARM[1] * m, ARM[0], 0], along = side(ARM, m), C = [[0, 0, 1], along, neg(across)]; // hand x is towards the thumb, y the fingers, z out of the palm
    return out.map(([R, T]) => { const M = mul(mul(C, R), turn(C)); return [M, add(sub(O, at(M, O)), at(C, T), k)]; }); // C may be mirrored: its inverse is still its transpose
  }
  const NB = 77, TAIL = [0, .77016, -.1064], TAIL_MID = [0, .6594, -.15965], DOWN = [0, -1, 0];
  function bones(J, m, o, buf, C) {
    const REST = C.rest ||= restOf(C.shoulder);
    const PALM = C.palm, H = hands(J, m, o, PALM), F = (f) => [neg(f.s), f.u, f.f], put = (i, M, from, to) => { const t = sub(to, at(M, from)); buf.set([M[0][0], M[1][0], M[2][0], t[0], M[0][1], M[1][1], M[2][1], t[1], M[0][2], M[1][2], M[2][2], t[2]], i * 12); return M; };
    const lo = F(J.lo), up = F(J.up), hd = F(J.hd), neckAt = add(J.N, J.up.u, .055); put(0, lo, [0, 0, 0], J.P); put(1, between(lo, up), [0, .2, 0], J.W); put(2, up, [0, .52, 0], J.N); put(3, between(up, hd), [0, .575, 0], neckAt); put(4, hd, [0, .575, 0], neckAt);
    const X = { head: [hd, sub(neckAt, at(hd, [0, .575, 0]))], flex: {} };
    // Let gravity draw the tail towards the back, then slide along it in a forward lean.
    const root = add(X.head[1], at(hd, TAIL)), back = neg(J.up.f), along = neg(J.up.u);
    const drape = (origin, span, bias) => {
      const low = 1 - step(.05, span + .07, origin[1]);
      const clear = (.126 - dot(sub(origin, J.N), back)) / span;
      const fall = add(add(DOWN, along, .32), back, bias);
      const slide = add(fall, back, Math.max(0, clear * len(fall) - dot(fall, back)));
      const ground = unit([J.hd.u[0] + .4 * hd[0][0], 0, J.hd.u[2] + .4 * hd[0][2]]);
      return unit(mid(unit(slide), ground, low));
    };
    const segment = (dir, rest) => mul(base(dir, cross(hd[0], dir)), turn(base(rest, cross([1, 0, 0], rest))));
    const link = sub(TAIL_MID, TAIL), upper = drape(root, len(link), .46);
    const tail = put(59, segment(upper, link), TAIL, root);
    const hinge = add(root, at(tail, link)), lower = unit(mid(upper, drape(hinge, .16, .04), .85));
    put(76, segment(lower, DOWN), TAIL_MID, hinge);
    const helpers = (i, parent, child, pivot, joint) => {
      put(i, between(parent, child, .25), pivot, joint);
      put(i + 1, between(parent, child, .75), pivot, joint);
    };
    for (const [n, k] of [['l', 0], ['r', 1]]) {
      const j = J[n], r = REST[n], A = 5 + 6 * k, L = 17 + 6 * k, h = H[n], ax = unit(sub(j.elbow, j.sh)), fw = unit(sub(j.wrist, j.elbow)); let b = sub(fw, ax.map((v) => v * dot(fw, ax))); const bent = len(b); b = bent < .10 ? neg(j.eq) : unit(b); let c = sub(neg(ax), fw.map((v) => v * -dot(ax, fw))); c = len(c) < .10 ? b : unit(c);
      const ua = mul(base(ax, b), turn(r.arm)), fa = mul(base(fw, c), turn(r.arm)), hF = h.F, ha = mul(hF, turn(r.arm));
      helpers(60 + 4 * k, up, ua, r.sh, j.sh);
      helpers(62 + 4 * k, ua, fa, r.el, j.elbow);
      put(A, between(up, ua), r.sh, j.sh); put(A + 1, ua, r.sh, j.sh); put(A + 2, between(ua, fa), r.el, j.elbow); put(A + 3, fa, r.el, j.elbow);
      // the forearm rolls with the hand, about its own length
      const z0 = base(fw, c)[2], z1 = base(fw, hF[2])[2], roll = Math.atan2(dot(cross(z0, z1), fw), dot(z0, z1)); put(A + 4, mul(spin(fw, roll * (1 - step(2.12, Math.PI, Math.abs(roll)))), fa), r.wr, j.wrist); put(A + 5, ha, r.wr, j.wrist);
      const hT = sub(j.wrist, at(ha, r.wr)); fingers(h.grip, n, REST, PALM).forEach(([M, t], i) => { const R = mul(ha, M), T = add(at(ha, t), hT); buf.set([R[0][0], R[1][0], R[2][0], T[0], R[0][1], R[1][1], R[2][1], T[1], R[0][2], R[1][2], R[2][2], T[2]], (29 + 15 * k + i) * 12); });
      const tx = unit(sub(j.knee, j.hip)), sx = unit(sub(j.ankle, j.knee)); let q = sub(sx, tx.map((v) => v * dot(sx, tx))); q = len(q) < .10 ? j.kq : neg(unit(q)); let sf = sub(tx, sx.map((v) => v * dot(tx, sx))); sf = len(sf) < .10 ? q : unit(sf);
      // Lock a planted sole to the floor independently of shin twist. Fade out as the heel lifts.
      const contact = (1 - step(.115, .16, j.ankle[1])) * (1 - step(.10, .28, Math.abs(j.toe[1])))
        * step(.18, .29, j.knee[1]) * (1 - step(.5, .8, Math.abs(J.lo.s[1])));
      const flatToe = unit([j.toe[0], 0, j.toe[2]]);
      if (contact < 1) { const a = dot(j.toe, sf), b0 = dot(j.toe, sx), out = add(add(j.toe, sf, -a), sx, -b0), p = Math.atan2(b0, a), top = j.ankle[1] < .13 ? 1.52 : j.ankle[1] < .2 ? 1.05 : .50, c = clamp(p, -.60, top); const w = Math.cos(Math.asin(clamp(len(out), 0, .9))); if (len(j.toe) > .5) { j.toe = unit(add(add(out, sf, Math.cos(c) * w), sx, Math.sin(c) * w)); let so = add(sx.map((v) => v * Math.cos(c)), sf, -Math.sin(c)); so = sub(so, j.toe.map((v) => v * dot(so, j.toe))); j.sole = unit(so); } }
      if (contact > 0) {
        j.toe = unit(mid(j.toe, flatToe, contact));
        const down = add(DOWN, j.toe, -dot(DOWN, j.toe));
        j.sole = unit(mid(j.sole, down, contact));
      }
      const th = mul(base(tx, q), turn(r.leg)), sn = mul(base(sx, sf), turn(r.leg)), ft = mul(base(j.sole, j.toe), turn(r.foot)); put(L, between(lo, th), r.hip, j.hip); put(L + 1, th, r.hip, j.hip); put(L + 2, between(th, sn), r.kn, j.knee); put(L + 3, sn, r.kn, j.knee); put(L + 4, ft, r.an, j.ankle);
      // toes stay flat on the floor when the heel lifts
      const ball = add(add(j.ankle, j.toe, .115), j.sole, .062), dn = -j.toe[1], bend = dn > .2 && ball[1] < .11 ? clamp(Math.asin(clamp(dn, -1, 1)) - .06, 0, 1.45) : 0, toe = add(j.toe.map((v) => v * Math.cos(bend)), j.sole, -Math.sin(bend)), sole = add(j.sole.map((v) => v * Math.cos(bend)), j.toe, Math.sin(bend)); put(L + 5, mul(base(sole, toe), turn(r.foot)), r.ball, ball);
      helpers(68 + 4 * k, lo, th, r.hip, j.hip);
      helpers(70 + 4 * k, th, sn, r.kn, j.knee);
      X.flex[n] = {
        elbow: clamp((1 - dot(ax, fw)) / 1.7, 0, 1), knee: clamp((1 - dot(tx, sx)) / 1.7, 0, 1),
        raised: step(-.15, .88, dot(ax, J.up.u)), hip: step(-.65, .47, dot(tx, J.lo.u)),
        ankle: step(.12, .68, dot(j.toe, sx)),
      };
    } return X;
  }

  /* ---------------- Drawing ---------------- */
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
  const SKIN = `layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 a;layout(location=4)in uvec4 b;layout(location=5)in vec4 w;layout(location=6)in uvec4 mu;layout(location=7)in vec4 m0;layout(location=8)in vec4 m1;
    uniform sampler2D bone;uniform vec3 lo,size;uniform float heat[18],bulgeL[18],bulgeR[18],blink,effort,breath;uniform mat4 vp;
    out vec3 L;
    mat4x3 B(uint i){int x=int(i)*3;vec4 r=texelFetch(bone,ivec2(x,0),0),s=texelFetch(bone,ivec2(x+1,0),0),t=texelFetch(bone,ivec2(x+2,0),0);return mat4x3(r.x,s.x,t.x,r.y,s.y,t.y,r.z,s.z,t.z,r.w,s.w,t.w);}
    float correction(uint muscle,vec3 normal,float side){
      if(muscle==0u)return smoothstep(-.15,.75,-normal.z);
      if(muscle==11u)return smoothstep(-.1,.65,normal.x*side);
      return 1.;
    }
    vec3 rest(){
      L = lo + p.xyz * size;
      vec3 q=L+(m0.xyz*blink+m1.xyz*effort)*1.3;
      vec2 flex=L.x>=0.?vec2(bulgeL[mu.x],bulgeL[mu.y]):vec2(bulgeR[mu.x],bulgeR[mu.y]);
      vec3 normal=normalize(n.xyz);
      // Keep the overhead correction lateral and the hip correction behind the pelvis.
      vec2 gain=vec2(correction(mu.x,normal,sign(L.x)),correction(mu.y,normal,sign(L.x)));
      q+=normal*dot(flex*gain,vec2(mu.zw)/255.);
      float chest=smoothstep(23.,32.,L.y)*(1.-smoothstep(42.,49.,L.y));
      float belly=smoothstep(5.,15.,L.y)*(1.-smoothstep(23.,32.,L.y));
      float torso=1.-smoothstep(14.,19.,abs(L.x));
      q.xz+=breath*torso*(.25*chest*normal.xz+.10*belly*vec2(0.,max(normal.z,0.)));
      return q;
    }`;
  const FS = `in vec3 W,N,L;in vec4 col;in vec3 aux;in float glow;flat in int mt;out vec4 o;uniform vec3 eye,right,KD,look;uniform sampler2DShadow shade;uniform mat4 svp;uniform vec4 wear;
    float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float shadow(vec3 w,vec3 n){float sl=1.-max(dot(n,KD),0.);vec4 q=svp*vec4(w+n*(.006+.012*sl),1.);vec3 s=q.xyz*.5+.5;float b=.0016+.0028*sl,r=0.;for(int i=0;i<9;i++)r+=texture(shade,vec3(s.xy+(vec2(i%3,i/3)-1.)*1.15/1024.,s.z-b));return r/9.;}
    float ggx(vec3 n,vec3 v,vec3 l,float ro){vec3 h=normalize(v+l);float a=ro*ro,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d)*max(dot(n,l),0.)/max(.12,4.*max(dot(n,v),.08)*.5);}
    vec3 sky(vec3 d,float ro){float u=d.y;vec3 c=mix(vec3(.055,.045,.04),vec3(.16,.21,.30),smoothstep(-.6,.7,u));c+=vec3(1.5,1.25,.95)*exp(-pow(max(0.,1.-dot(d,KD))/(.10+ro*.8),1.))*.55;c+=vec3(.45,.65,1.)*pow(max(0.,dot(d,normalize(right*1.+vec3(0,.25,0)))),mix(18.,3.,ro))*.8;return c;}
    vec3 film(vec3 x){x*=1.05;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}`;
  const BODY = `
    in vec3 gar;
    uniform int outfit;
    uniform vec3 dye,dye2,trim,stitch;
    uniform float matte;

    float threadLine(float d,float width,float aa){
      return smoothstep(-width-aa,-width+aa,d)-smoothstep(width-aa,width+aa,d);
    }
    void main(){
      vec3 gaa = max(fwidth(gar) * 0.75, vec3(0.02));
      vec3 mask=1.-smoothstep(-gaa,gaa,gar);
      float mTop=mask.x,mBot=mask.y,mTrim=mask.z;
      float pixel=length(fwidth(L));
      if(W.y<.001)discard;
      vec3 n=normalize(N),V=normalize(eye-W),R=normalize(right*.92+vec3(0.,.28,0.)-V*.35),K2=normalize(-right*.75+vec3(0.,.1,0.)+V*.3);
      if(dot(n,V)<0.)n=-n;
      float s=shadow(W,n),ao=aux.x,gl=aux.y;
      vec3 a=pow(col.rgb,vec3(2.2)),KC=vec3(2.45,2.22,1.98),RC=vec3(.62,.86,1.25);
      int m=mt;
      vec3 c;float edge=1.-clamp(dot(n,V),0.,1.),fr=pow(edge,5.);
      if(m==1){
        float fine=1.-smoothstep(.045,.32,pixel);
        vec3 grain=vec3(ns(L*6.),ns(L*9.+3.),ns(L*13.+7.))-.5;
        a*=look*(1.+.10*grain.x*fine);
        a=mix(vec3(dot(a,vec3(.35,.5,.15))),a,.88)*mix(vec3(1.),vec3(1.06,.93,.88),(1.-ao)*.8);
        // Premultiplied fabric coverage keeps fractional edges continuous over skin.
        vec3 bottom=pow(dye2,vec3(2.2))+.004;
        vec3 fabric=mix(vec3(0.),bottom,mBot);
        fabric=mix(fabric,pow(dye,vec3(2.2)),mTop);
        fabric=mix(fabric,pow(trim,vec3(2.2)),mTrim);
        float cloth=mix(mix(mBot,1.,mTop),1.,mTrim);
        float seam=mix(threadLine(gar.y+.74,.14,gaa.y)*mBot,threadLine(gar.x+.55,.12,gaa.x),mTop);
        seam=mix(seam,threadLine(gar.z+.32,.085,gaa.z),mTrim);
        if(outfit==0){
          float waist=smoothstep(0.,3.,L.y)*threadLine(gar.y+.82,.065,gaa.y);
          fabric=mix(fabric,pow(stitch,vec3(2.2))*cloth,.24*waist);
        }
        vec3 fq=L*vec3(.5,.16,.5);
        float f0=ns(fq);
        vec3 fold=vec3(ns(fq+vec3(.4,0,0))-f0,0.,ns(fq+vec3(0,0,.4))-f0);
        float knit=sin((L.x+L.z)*29.+sin(L.y*24.))*sin(L.y*32.)*(1.-smoothstep(.055,.20,pixel));
        vec3 nn=normalize(n+mix(grain*.028*fine,-fold*.5*wear.z,cloth));
        float g=glow*(.88+.12*ns(L*vec3(1.1,.5,1.1)));
        fabric=mix(fabric,vec3(.68,.39,.025)*cloth,.44*g);
        fabric*= (1.+.035*knit+.05*(f0-.5))*(1.-.23*seam);
        a=mix(a,vec3(.82,.46,.04),.32*g)*(1.-cloth)+fabric;
        vec3 wr=mix(vec3(.34,.17,.10),vec3(.16),cloth);
        vec3 kd=clamp((dot(nn,KD)+wr)/(1.+wr),0.,1.);
        kd*=mix(kd*.35+.65,vec3(1.),cloth);
        vec3 ks=pow(vec3(s),mix(vec3(.72,.96,1.05),vec3(1.),cloth));
        vec3 ac=pow(vec3(ao),mix(vec3(.75,1.,1.1),vec3(1.),cloth));
        float up=.5+.5*nn.y;
        c=a*(KC*kd*ks+RC*pow(clamp((dot(nn,R)+.2)/1.2,0.,1.),1.6)*.95
          +vec3(.9,.7,.5)*.20*clamp((dot(nn,K2)+.4)/1.4,0.,1.)+mix(vec3(.20,.14,.11),vec3(.34,.42,.56),up)*ac*.95);
        float rg=mix(.70-.10*gl+.025*grain.x*fine,.76+.09*matte,cloth);
        float spec=mix(.026,.0035,cloth);
        c+=KC*s*spec*(ggx(nn,V,KD,rg)*.93+ggx(nn,V,KD,rg*.62)*.07*(1.-cloth));
        c+=RC*ggx(nn,V,R,rg)*mix(.026,.0035,cloth);
        c+=sky(reflect(-V,nn),rg)*(.020+.13*fr)*ao*(1.-cloth);
        c+=(a*.18+.004)*edge*edge*cloth*(RC+KC*s*.35)*(1.-.45*matte);
        c+=vec3(1.,.68,.08)*g*(.022+.28*pow(edge,2.2))*(1.-.22*seam*cloth);
      }else if(m==22){
        float g1=ns(L*3.6),g2=ns(L*8.5),g=g1*.6+g2*.4;
        n=normalize(n+(vec3(g1,g2,fract(g1*5.7+g2))-.5)*wear.w);
        a*=.65+.7*g;
        vec3 rim=vec3(.83,.67,.53);
        c=a*(KC*s*(.3+.7*max(dot(n,KD),0.))+rim*(max(dot(n,R),0.)*.7+fr)+vec3(.41,.36,.32)*ao)
          +rim*.007*edge*edge+KC*s*ggx(normalize(N),V,KD,.6)*.012;
      }
      else if(m==23){vec3 hp=(L-vec3(0.,70.2,6.4))/1.065;vec3 u=hp.z<-16.2?vec3(L.x*2.6,L.y*.10,L.z*2.6):vec3(atan(hp.x,hp.y+3.5)*15.,hp.z*.14,1.);float g=ns(u)*.55+ns(u*vec3(3.1,2.,3.1))*.45;n=normalize(n+vec3(ns(u*2.+3.)-.5,0.,ns(u*2.+9.)-.5)*.55);vec3 T=normalize(cross(n,cross(vec3(0,1,0),n))+1e-4);a*=.55+.9*g;c=a*(KC*s*(.3+.7*max(dot(n,KD),0.))+RC*(max(dot(n,R),0.)*.8+fr)+vec3(.35,.42,.55)*ao);float th=dot(T,normalize(KD+V)),t2=dot(T,normalize(R+V));c+=(KC*s*vec3(1.,.72,.5)*pow(max(0.,1.-th*th),26.)*.050+RC*pow(max(0.,1.-t2*t2),18.)*.030)*(.4+g)*ao;}
      else{c=a*(KC*s*max(dot(n,KD)*.85+.15,0.)+RC*max(dot(n,R),0.)*.8+mix(vec3(.22,.20,.19),vec3(.38,.46,.60),.5+.5*n.y)*ao);c+=KC*s*ggx(n,V,KD,1.-gl*.7)*.03+sky(reflect(-V,n),.5)*fr*.25;if(m==3)c*=.6;}
      o=vec4(film(c),1.);}`;
  let G = null, dead = false;
  const people = new Map(); // id -> { state, pack }
  const nearF = .2, farF = 14;
  function gpu() {
    if (G || dead) return G;
    try {
      const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) throw Error('webgl2');
      const jobs = [], build = (vs, fs) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, HEAD + s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); const o = { p, sh, u: {} }; jobs.push(o); return o; };
      const vb = SKIN + `out vec3 W,N,gar;out vec4 col;out vec3 aux;out float glow;flat out int mt;void main(){vec3 q=rest();gar=vec3((p.w-.5)*8.,m0.w*4.,m1.w*4.);mat4x3 M=B(b.x)*w.x+B(b.y)*w.y+B(b.z)*w.z+B(b.w)*w.w;W=M*vec4(q*.01,1.);N=mat3(M)*n.xyz;col=vec4(c.rgb,1.);mt=int(c.a*255.+.5);aux=a.xyz;glow=clamp(heat[mu.x]*float(mu.z)/255.+heat[mu.y]*float(mu.w)/255.,0.,1.);gl_Position=vp*vec4(W,1.);}`;
      const P = {
        body: build(vb, FS + BODY),
        depth: build(SKIN + `void main(){vec3 q=rest();mat4x3 M=B(b.x)*w.x+B(b.y)*w.y+B(b.z)*w.z+B(b.w)*w.w;gl_Position=vp*vec4(M*vec4(q*.01,1.),1.);}`, `void main(){}`),
        eye: build(`layout(location=0)in vec3 p;uniform mat4 vp;uniform mat4x3 M;uniform vec3 at;uniform float sc;out vec3 q,W,N;out float hy;void main(){q=p;vec3 e=p*1.21*(1.+.055*(1.-smoothstep(0.,.50,length(p.xy)))*step(0.,p.z));vec3 h=e+at;hy=e.y;W=M*vec4(h*sc,1.);N=mat3(M)*p;gl_Position=vp*vec4(W,1.);}`, FS.replace('in vec3 W,N,L;in vec4 col;in vec3 aux;in float glow;flat in int mt;', 'in vec3 q,W,N;in float hy;').replace('uniform vec4 wear;', 'uniform float blink;') + `void main(){vec3 n=normalize(N),V=normalize(eye-W);float s=shadow(W,n),r=length(q.xy),an=atan(q.y,q.x),R=.47,k=clamp((r-.17)/(R-.17),0.,1.),fi=ns(vec3(an*6.,r*9.,2.));vec3 c=mix(vec3(.345,.32,.305),vec3(.32,.225,.20),smoothstep(.55,1.,r)*.5);vec3 ir=mix(vec3(.075,.030,.012),vec3(.026,.011,.006),k)*(.6+.9*fi)*(1.-.7*smoothstep(.75,1.,k));ir=mix(vec3(.004),ir,smoothstep(.15,.19,r));c=mix(ir,c,smoothstep(R-.03,R+.03,r));float sh=(1.-smoothstep(.035,.53,hy+.13*r+.40*blink))*mix(1.,.64,smoothstep(.6,1.,r));vec3 l=vec3(2.45,2.22,1.98)*s*clamp(dot(n,KD)*.6+.4,0.,1.)*.75+vec3(.42,.46,.54);c*=l*mix(.28,1.,sh);vec3 H=normalize(KD+V);c+=vec3(1.)*(pow(max(dot(n,H),0.),260.)*1.6*s+pow(max(dot(n,normalize(V+vec3(0,.55,0)+right*-.25)),0.),420.)*.8)*sh;c+=sky(reflect(-V,n),.05)*.018;o=vec4(film(c),1.);}`),
        thing: build(`layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 a;uniform vec3 lo,size;uniform mat4 vp;uniform mat4x3 M;uniform vec4 tint;out vec3 W,N,L;out vec4 col;out vec3 aux;out float glow;flat out int mt;void main(){vec3 q=lo+p.xyz*size;L=q;W=M*vec4(q*.01,1.);N=transpose(inverse(mat3(M)))*n.xyz;bool own=tint.a<.5;col=vec4(own?c.rgb:tint.rgb,1.);mt=own?int(c.a*255.+.5):int(tint.a);aux=own?a.xyz:vec3(1.,mt==6?.75:.4,0.);glow=0.;gl_Position=vp*vec4(W,1.);}`, FS + `void main(){vec3 n=normalize(N),V=normalize(eye-W),R=normalize(right*.92+vec3(0.,.28,0.)-V*.35);if(dot(n,V)<0.)n=-n;float s=shadow(W,n),ao=aux.x,gl=aux.y,fr=pow(1.-max(dot(n,V),0.),5.);vec3 a=pow(col.rgb,vec3(2.2)),KC=vec3(2.45,2.22,1.98),RC=vec3(.62,.86,1.25);bool metal=mt==6;float ro=mt==5||metal?1.-gl*.8:.62;vec3 F0=metal?a:vec3(.05),c=a*(metal?.12:1.)*(KC*s*max(dot(n,KD),0.)+RC*max(dot(n,R),0.)+vec3(.3,.36,.46)*ao);c+=(F0+(1.-F0)*fr*.6)*(sky(reflect(-V,n),ro)*ao+KC*s*ggx(n,V,KD,ro)*.6+RC*ggx(n,V,R,ro)*.7);o=vec4(film(c),1.);}`),
        floor: build(`uniform mat4 vp;uniform vec4 area;uniform float y0;out vec3 W;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;W=vec3(area.x+q.x*area.z,y0,area.y+q.y*area.w);gl_Position=vp*vec4(W,1.);}`, FS.replace('in vec3 W,N,L;in vec4 col;in vec3 aux;in float glow;flat in int mt;', 'in vec3 W;') + `uniform vec4 MR;uniform float MAT;uniform vec3 ctr;uniform vec4 blob[8];uniform float reach;void main(){float s=shadow(W,vec3(0,1,0)),ao=0.;for(int i=0;i<8;i++){vec3 d=blob[i].xyz-W;float r=blob[i].w,l=length(d);if(r>0.)ao=max(ao,clamp(r*r/(l*l)*max(0.,d.y/l+.25)*1.15,0.,1.));}float a=clamp((1.-s)*.46+ao*.45,0.,.78)*(1.-smoothstep(reach*.45,reach,length(W.xz-ctr.xz)));vec2 m=abs(W.xz-MR.xy)-MR.zw+.06;float d=length(max(m,0.))+min(max(m.x,m.y),0.)-.06,f=max(.00001,length(fwidth(W.xz))*.75);if(MAT>.5){float on=1.-smoothstep(-f,f,d),line=1.-smoothstep(.0065-f*.2,.0065+f,abs(d+.045));float g=.94+.12*ns(W*vec3(60.));vec3 mc=mix(vec3(.050,.150,.215)*g,vec3(.62,.42,.15),line)*(vec3(1.35,1.25,1.1)*mix(.42,1.,s)*(1.-ao*.6)+.12);o=mix(vec4(0.,0.,0.,a),vec4(film(mc),1.),on);}else o=vec4(0.,0.,0.,a);o.rgb*=o.a;}`),
        simple: build(`layout(location=0)in vec4 p;uniform vec3 lo,size;uniform mat4 vp;uniform mat4x3 M;void main(){gl_Position=vp*vec4(M*vec4((lo+p.xyz*size)*.01,1.),1.);}`, `void main(){}`),
      };
      const par = gl.getExtension('KHR_parallel_shader_compile'), g = { cv, gl, P, ok: null, meshes: {} };
      g.check = () => { if (g.ok !== null) return g.ok; if (par) for (const o of jobs) if (!gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) return null; for (const o of jobs) { if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { if (!gl.isContextLost()) { console.warn('figure', o.sh.map((h) => gl.getShaderInfoLog(h)).join('\n'), gl.getProgramInfoLog(o.p)); dead = true; } return (g.ok = false); } const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(o.p, i), k = a.name.replace('[0]', ''); o.u[k] = gl.getUniformLocation(o.p, a.name); } } return (g.ok = true); };
      const tex = (w, h, f, fmt, type, filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fmt, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      g.shadow = tex(1024, 1024, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); g.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, g.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, g.shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      g.bone = tex(NB * 3, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST); g.empty = gl.createVertexArray();
      g.own = (v, i) => { // a mesh made here: [x,y,z, nx,ny,nz], centimetres
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: i.length, type: gl.UNSIGNED_SHORT, lo: [0, 0, 0], size: [1, 1, 1] }; };
      const turned = (prof, seg = 28) => { const v = [], ix = [], n = prof.length; prof.forEach(([r, y, nr, ny]) => { for (let k = 0; k <= seg; k++) { const t = k * 2 * Math.PI / seg, x = Math.cos(t), z = Math.sin(t); v.push(x * r, y, z * r, x * nr, ny, z * nr); } }); for (let j = 0; j + 1 < n; j++) for (let k = 0; k < seg; k++) { const e = j * (seg + 1) + k; ix.push(e, e + seg + 1, e + seg + 2, e, e + seg + 2, e + 1); } return g.own(v, ix); };
      { const p = []; for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + Math.PI * i / 12; p.push([Math.cos(t), Math.sin(t), Math.cos(t), Math.sin(t)]); } g.meshes.ball = turned(p, 32); g.meshes.half = turned(p.slice(6)); g.meshes.tube = turned([[1, 0, 1, 0], [1, 1, 1, 0]]); g.meshes.disc = turned([[0, 0, 0, -1], [.93, 0, 0, -1], [.98, .02, .7, -.7], [1, .07, 1, 0], [1, .93, 1, 0], [.98, .98, .7, .7], [.93, 1, 0, 1], [0, 1, 0, 1]], 48); const v = [], ix = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, o = v.length / 6; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s; p[b] = x; p[c] = y; n[a] = s; v.push(...p, ...n); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.meshes.box = g.own(v, ix); }
      { const v = [], ix = []; for (let j = 0; j <= 20; j++) for (let k = 0; k <= 28; k++) { const a = j / 20 * 1.9, b = k * 2 * Math.PI / 28; v.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a), 0, 0, 1); } for (let j = 0; j < 20; j++) for (let k = 0; k < 28; k++) { const e = j * 29 + k; ix.push(e, e + 29, e + 30, e, e + 30, e + 1); } g.meshes.eye = g.own(v, ix); }
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; for (const p of people.values()) p.gpu = null; }); G = g;
    } catch (e) { dead = true; G = null; }
    return G;
  }
  async function unpack(buf) { let b = new Uint8Array(buf); if (b[0] === 31) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); const n = new DataView(b.buffer).getUint32(4, true), toc = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), o = 8 + n; return { toc, bytes: (at, l) => new Uint8Array(b.buffer, o + at, l) }; }
  let shared = null; // the weights, and how fingers are jointed: the same for everyone
  function person(id) {
    let p = people.get(id); if (p) return p; const C = CAST[id] || CAST[ORDER[0]]; p = { state: 'loading', C }; people.set(id, p);
    const get = async (f) => { if (navigator.onLine === false && window.caches && !(await caches.match(f))) throw Error('offline'); return load(f); }, load = (f) => fetch(f).then((r) => { if (!r.ok) throw Error(f); return r.arrayBuffer(); }).then(unpack); shared ||= get('fitness-weights.bin').catch((e) => { shared = null; throw e; });
    p.wait = Promise.all([get(C.file), shared]).then(([k, w]) => { p.pack = k; p.kit = w; if (!FJ.v) { const e = w.toc.fingers, f = new Float32Array(w.bytes(e.at, e.n).slice().buffer); FJ.v = Array.from({ length: 5 }, (_, i) => Array.from({ length: 4 }, (_, j) => [...f.subarray((i * 4 + j) * 3, (i * 4 + j) * 3 + 3)])); } p.state = 'ready'; }).catch(() => { p.state = 'failed'; setTimeout(() => { if (people.get(id) === p) people.delete(id); }, 4000); }); return p;
  }
  function upload(g, p) {
    if (p.gpu) return p.gpu; const { gl } = g, mesh = (k, n) => { const e = k.toc[n], vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, k.bytes(e.v, e.nv * 20), gl.STATIC_DRAW); [[0, 4, gl.UNSIGNED_SHORT, 0], [1, 4, gl.BYTE, 8], [2, 4, gl.UNSIGNED_BYTE, 12], [3, 4, gl.UNSIGNED_BYTE, 16]].forEach(([i, c, t, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, true, 20, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, k.bytes(e.i, e.ni * (e.wide ? 4 : 2)), gl.STATIC_DRAW); return { vao, n: e.ni, type: e.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, lo: e.lo, size: e.size }; };
    const b = mesh(p.pack, 'body'), r = p.pack.toc.rig; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, p.pack.bytes(r.at, r.n), gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 20, 0); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 20, 4); gl.enableVertexAttribArray(6); gl.vertexAttribIPointer(6, 4, gl.UNSIGNED_BYTE, 20, 8); for (const i of [0, 1]) { gl.enableVertexAttribArray(7 + i); gl.vertexAttribPointer(7 + i, 4, gl.BYTE, true, 20, 12 + i * 4); }
    if (!g.meshes.dumbbell) for (const n of ['dumbbell', 'kettlebell']) g.meshes[n] = mesh(p.kit, n); gl.bindVertexArray(null); return p.gpu = b;
  }
  const mat4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const view = (e, x, y, z) => [x[0], y[0], -z[0], 0, x[1], y[1], -z[1], 0, x[2], y[2], -z[2], 0, -dot(x, e), -dot(y, e), dot(z, e), 1];
  const boneBuf = new Float32Array(NB * 12), heatBuf = new Float32Array(18), bulgeL = new Float32Array(18), bulgeR = new Float32Array(18), BLOB = new Float32Array(32);
  const MUS = ['glutes', 'hips', 'quads', 'hamstrings', 'calves', 'abs', 'obliques', 'lowback', 'upback', 'lats', 'chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'neck'];
  const TINT = { 5: [.17, .18, .20, 5], 6: [.62, .66, .70, 6], 7: [.80, .60, .27, 6], 8: [.10, .33, .50, 9], 9: [.40, .29, .20, 9] };
  // cam: { O eye, X, Y, Z, fov (half-height tangent), box }. Returns the canvas, or null while it is still getting ready.
  function draw(w, h, J, m, o, E, heat, cam, { who, floor = true, time = 0, phase = 0 } = {}) {
    const g = gpu(); if (!g) return null; const p = person(who), ok = g.check(); if (ok !== true || p.state !== 'ready') return null; const { gl, cv, P } = g; if (gl.isContextLost()) { G = null; return null; } const body = upload(g, p), C = p.C;
    const X = bones(J, m, o, boneBuf, C); MUS.forEach((n, i) => { heatBuf[i] = heat(n); });
    for (const [flex, buf] of [[X.flex.l, bulgeL], [X.flex.r, bulgeR]]) {
      const bend = step(.2, .95, flex.elbow), squat = step(.18, .9, flex.knee);
      buf[12] = C.power * bend;
      buf[13] = C.power * (.24 * (1 - bend) * heatBuf[13] - .18 * bend);
      buf[2] = C.power * .36 * squat;
      buf[4] = C.power * (.18 * squat + .29 * flex.ankle);
      buf[11] = (.33 + .35 * C.power) * flex.raised;
      buf[0] = (.38 + .54 * C.power) * flex.hip;
    }
    const { O, X: R, Y: U, Z: D, fov, box } = cam, asp = w / h, vp = mat4([1 / (fov * asp), 0, 0, 0, 0, 1 / fov, 0, 0, 0, 0, (farF + nearF) / (nearF - farF), -1, 0, 0, 2 * farF * nearF / (nearF - farF), 0], view(O, R, U, D));
    // the light stands to the left of whoever is watching, so faces are always lit
    const flat = unit([D[0], 0, D[2]]), KD = unit(add(add(R.map((v) => v * -.62), [0, 1, 0], .92), flat, -.72)), rad = box.r * 1.12 + .12, lz = neg(KD), lx = unit(cross(lz, [0, 1, 0])), ly = cross(lx, lz), svp = mat4([1 / rad, 0, 0, 0, 0, 1 / rad, 0, 0, 0, 0, -1 / (rad * 2), 0, 0, 0, 0, 1], view(box.c, lx, ly, lz));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.bone); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB * 3, 1, gl.RGBA, gl.FLOAT, boneBuf); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    const cyc = (time * .23 + C.blinkOff) % 1, blink = cyc > .955 ? Math.sin((cyc - .955) / .045 * Math.PI) : 0;
    const breath = Math.sin(time * 1.7), effort = step(.45, 1, phase) * (.60 + .12 * breath);
    const things = []; const T = (n, M, tint) => things.push([g.meshes[n], M, tint || [0, 0, 0, 0]]), M12 = (a, t) => new Float32Array([...a[0], ...a[1], ...a[2], ...t]);
    for (const e of E) { if (e.skip) continue; if (e.mesh) { const [n, c, d, k, sidew] = e.mesh, B = base(d, sidew || [.21, .3, .93]); T(n, M12((n === 'kettlebell' ? [B[2], neg(B[1]), B[0]] : B).map((v) => v.map((q) => q * k)), c)); continue; }
      const [a, r, b, kind, colr] = e, t = TINT[colr]; if (kind === 2) { T('box', M12([[b[0] * 100, 0, 0], [0, b[1] * 100, 0], [0, 0, b[2] * 100]], a), t); continue; } const d = sub(b, a), L = len(d); if (L < 1e-4) { T('ball', M12([[r * 100, 0, 0], [0, r * 100, 0], [0, 0, r * 100]], a), t); continue; } const B = base(d, [.21, .3, .93]), S = [B[0].map((v) => v * r * 100), B[1].map((v) => v * L * 100), B[2].map((v) => v * r * 100)]; if (kind === 1) T('disc', M12(S, a), t); else { T('tube', M12(S, a), t); T('half', M12([S[0], B[1].map((v) => v * r * 100), S[2]], b), t); T('half', M12([S[0], B[1].map((v) => v * -r * 100), S[2]], a), t); } }
    const skin = (q, mtx) => { gl.useProgram(q.p); const u = q.u; gl.uniform1i(u.bone, 1); gl.uniform3fv(u.lo, body.lo); gl.uniform3fv(u.size, body.size); u.heat && gl.uniform1fv(u.heat, heatBuf); gl.uniform1fv(u.bulgeL, bulgeL); gl.uniform1fv(u.bulgeR, bulgeR); gl.uniform1f(u.breath, breath); gl.uniform1f(u.blink, blink); gl.uniform1f(u.effort, effort); gl.uniformMatrix4fv(u.vp, false, mtx); gl.bindVertexArray(body.vao); }, one = (q, [k, M]) => { gl.uniform3fv(q.u.lo, k.lo); gl.uniform3fv(q.u.size, k.size); gl.uniformMatrix4x3fv(q.u.M, false, M); gl.bindVertexArray(k.vao); gl.drawElements(gl.TRIANGLES, k.n, k.type, 0); };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, g.fb); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); skin(P.depth, svp); gl.drawElements(gl.TRIANGLES, body.n, body.type, 0); gl.useProgram(P.simple.p); gl.uniformMatrix4fv(P.simple.u.vp, false, svp); for (const t of things) one(P.simple, t);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, g.shadow);
    const light = (q) => { const u = q.u; u.shade && gl.uniform1i(u.shade, 0); u.eye && gl.uniform3fv(u.eye, O); u.right && gl.uniform3fv(u.right, R); u.KD && gl.uniform3fv(u.KD, KD); u.svp && gl.uniformMatrix4fv(u.svp, false, svp); u.look && gl.uniform3fv(u.look, C.skin); u.wear && gl.uniform4f(u.wear, C.shoulder * 100, 0, C.drape, C.curl); };
    { const u = P.floor.u, c = box.c; gl.useProgram(P.floor.p); light(P.floor); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform4f(u.area, c[0], c[2], box.r * 2.2 + .6, box.r * 2.2 + .6); gl.uniform1f(u.y0, 0); gl.uniform1f(u.reach, box.r * 1.6 + .5); gl.uniform1f(u.MAT, m.mat && floor ? 1 : 0); gl.uniform4f(u.MR, (box.lo[0] + box.hi[0]) / 2, 0, Math.max(.9, (box.hi[0] - box.lo[0]) / 2 - .02), .36); gl.uniform3fv(u.ctr, c);
      [[J.P, .13], [J.W, .12], [add(J.N, J.up.u, -.1), .13], [J.r.knee, .06], [J.l.knee, .06], [add(J.r.ankle, J.r.sole, .03), .075], [add(J.l.ankle, J.l.sole, .03), .075], [J.head, .09]].forEach(([q, r], i) => BLOB.set([...q, floor ? r : 0], i * 4)); gl.uniform4fv(u.blob, BLOB); if (floor) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(g.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthMask(true); } }
    skin(P.body, vp); light(P.body);
    const u = P.body.u;
    gl.uniform1i(u.outfit, C.outfit); gl.uniform1f(u.matte, C.matte);
    gl.uniform3fv(u.dye, C.top || C.bottom); gl.uniform3fv(u.dye2, C.bottom);
    gl.uniform3fv(u.trim, C.trim); gl.uniform3fv(u.stitch, C.stitch || C.trim);
    gl.drawElements(gl.TRIANGLES, body.n, body.type, 0);
    gl.useProgram(P.eye.p); light(P.eye); gl.uniformMatrix4fv(P.eye.u.vp, false, vp); { const [Mh, Th] = X.head, e0 = add(Th, at(Mh, EYES.p)); gl.uniformMatrix4x3fv(P.eye.u.M, false, M12(Mh, e0)); gl.uniform1f(P.eye.u.sc, EYES.s); P.eye.u.blink && gl.uniform1f(P.eye.u.blink, blink); const k = g.meshes.eye; gl.bindVertexArray(k.vao); for (const s of [-1, 1]) { gl.uniform3f(P.eye.u.at, s * 3.12, 0, 0); gl.drawElements(gl.TRIANGLES, k.n, k.type, 0); } }
    if (things.length) { gl.useProgram(P.thing.p); light(P.thing); gl.uniformMatrix4fv(P.thing.u.vp, false, vp); for (const t of things) { gl.uniform4fv(P.thing.u.tint, t[2]); one(P.thing, t); } } gl.bindVertexArray(null); return cv;
  }

  /* ---------------- The team ---------------- */
  // Original people. skin multiplies the painted tone; outfit: 0 shorts, 1 layered vest, 2 fitted top, 3 tee.
  const CAST = {
    david: { name: 'David', file: 'fitness-david.bin', skin: [.56, .62, .74], outfit: 0, shoulder: .185, palm: 1.04, bottom: [.098, .141, .200], trim: [.176, .216, .275], stitch: [.659, .522, .306], power: .75, drape: .40, curl: 1.15, matte: .35, blinkOff: 0 },
    grace: { name: 'Grace', file: 'fitness-grace.bin', skin: [.86, .88, .92], outfit: 1, shoulder: .168, palm: .96, top: [.431, .529, .557], bottom: [.122, .149, .173], trim: [.094, .239, .271], power: .32, drape: .38, curl: 1.15, matte: .25, blinkOff: .27 },
    naomi: { name: 'Naomi', file: 'fitness-naomi.bin', skin: [.42, .45, .56], outfit: 2, shoulder: .164, palm: .95, top: [.902, .898, .863], bottom: [.122, .208, .322], trim: [.204, .302, .420], power: .42, drape: .35, curl: .50, matte: .25, blinkOff: .54 },
    anna: { name: 'Anna', file: 'fitness-anna.bin', skin: [1, 1.06, 1.12], outfit: 3, shoulder: .165, palm: .96, top: [.243, .357, .384], bottom: [.133, .153, .180], trim: [.176, .271, .294], power: .30, drape: .85, curl: .95, matte: 1, blinkOff: .81 },
  };
  const ORDER = Object.keys(CAST);
  // The whole team takes turns, or one chosen person shows everything. A ride keeps the same rider.
  let chosen = null; const turns = new Map();
  const who = (id) => { if (chosen && CAST[chosen]) return chosen; if (/^bike/.test(id || '')) return 'anna'; if (!turns.size) Object.keys(window.FIT?.X || {}).filter((k) => !/^bike/.test(k)).forEach((k, i) => turns.set(k, ORDER[i % ORDER.length])); return turns.get(id) || ORDER[0]; };
  // If someone could not be fetched, a teammate who is already here steps in.
  const standIn = (id) => (people.get(id)?.state !== 'failed' ? id : [...people].find(([, p]) => p.state === 'ready')?.[0] || id);
  // Bring the rest of the team into the offline store, one at a time, without holding them in memory.
  let gathered = false; async function gather() { if (gathered || !navigator.serviceWorker?.controller || navigator.connection?.saveData) return; gathered = true; for (const id of ORDER) try { if (!(await caches.match(CAST[id].file))) await (await fetch(CAST[id].file)).arrayBuffer(); } catch { gathered = false; return; } }
  window.DivineBody = { gather, standIn, who, choose(id) { chosen = CAST[id] ? id : null; }, draw, CAST, ORDER, bones, person, get supported() { return !!gpu(); }, status(who) { const g = gpu(); if (!g) return false; const p = person(who), k = g.check(); return k === false || p.state === 'failed' ? false : k === true && p.state === 'ready' ? true : null; } };
})();
