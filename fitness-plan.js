/* Fitness: the thinking. Dates, what is due, what to lift next, equipment, assessments, calendar and hand-off.
   No screens and no storage here, so every rule can be tested by itself (tools/fitness-test.cjs).
   F is the saved state (S.fitness). Days are local calendar days written YYYY-MM-DD. */
(() => {
  const { X, SWAPS, WORKOUTS, PROGRAMMES, EQUIPMENT, STATUSES, MUSCLES } = window.FIT;
  const SLOTS = ['A', 'B', 'C', 'D'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------------- Days. Whole days in UTC, so a clock change can never move one ---------------- */
  const num = (key) => Math.round(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 864e5), key = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (k, n) => key(num(k) + n), diff = (a, b) => num(b) - num(a), dow = (k) => new Date(num(k) * 864e5).getUTCDay();
  const isDay = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && !Number.isNaN(num(k)) && key(num(k)) === k;
  const say = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(num(k) * 864e5).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });

  /* ---------------- Saved state: make whatever is there safe to use ---------------- */
  const n = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null), list = (v) => (Array.isArray(v) ? v : []), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
  const one = (v, of) => (of.includes(v) ? v : null), clockOk = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const EFFORT = ['easy', 'right', 'hard'];
  const cleanSet = (s) => { const o = {}; s = obj(s); for (const [k, hi] of [['reps', 500], ['kg', 500], ['sec', 7200], ['min', 600], ['level', 100]]) { const v = n(s[k], 0, hi); if (v !== null) o[k] = v; } return Object.keys(o).length ? o : null; };
  const cleanItem = (i) => { i = obj(i); return X[i.ex] ? { ex: i.ex, sets: list(i.sets).map(cleanSet).filter(Boolean), effort: one(i.effort, EFFORT), ...(n(i.of, 1, 30) ? { of: i.of } : {}), ...(i.role ? { role: str(i.role, 20) } : {}) } : null; };
  function normalise(raw) {
    const F = obj(raw), P = PROGRAMMES.find((p) => p.id === F.programme) || PROGRAMMES[0];
    F.v = 1; F.programme = P.id;
    const sch = obj(F.schedule); F.schedule = {}; for (const s of SLOTS) { const d = obj(sch[s]), b = P.slots[s]; F.schedule[s] = { dow: n(d.dow, 0, 6) ?? b.dow, time: clockOk(d.time) ? d.time : b.time }; }
    F.moves = Object.fromEntries(Object.entries(obj(F.moves)).filter(([k, v]) => /^\d+-[A-D]$/.test(k) && v && (v.skip === true || isDay(v.to))));
    F.sessions = list(F.sessions).map((s) => { s = obj(s); if (!isDay(s.date) || !WORKOUTS[s.workout]) return null; return { id: str(s.id, 40) || Math.random().toString(36).slice(2), programme: str(s.programme, 40) || P.id, week: n(s.week, 1, 400), slot: one(s.slot, SLOTS), workout: s.workout, date: s.date, minutes: n(s.minutes, 0, 600), energy: n(s.energy, 1, 5), effort: one(s.effort, EFFORT), note: str(s.note, 1000), how: s.how === 'marked' ? 'marked' : 'guided', items: list(s.items).map(cleanItem).filter(Boolean) }; }).filter(Boolean).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const live = obj(F.live); F.live = live.id && WORKOUTS[live.workout] && list(live.items).length && list(live.items).every((i) => i && X[i.ex] && Array.isArray(i.done)) && n(live.at, 0, 99) !== null ? live : null;
    const eq = obj(F.equipment), kept = {};
    for (const e of EQUIPMENT) { const o = obj(eq[e.id]); kept[e.id] = { status: STATUSES[o.status] ? o.status : e.status, ...(e.weights ? { weights: [...new Set(list(o.weights).filter((w) => n(w, .1, 300) !== null))].sort((a, b) => a - b) } : {}) }; }
    for (const [id, o] of Object.entries(eq)) if (/^own-/.test(id) && str(obj(o).name)) kept[id] = { name: str(o.name, 60), status: STATUSES[o.status] ? o.status : 'planned' };
    F.equipment = kept; F.prefer = Object.fromEntries(Object.entries(obj(F.prefer)).filter(([a, b]) => X[a] && X[b]));
    F.body = list(F.body).map((b) => { b = obj(b); const o = { id: str(b.id, 40), date: b.date, kg: n(b.kg, 20, 400), waist: n(b.waist, 30, 250), hips: n(b.hips, 30, 250) }; return isDay(b.date) && (o.kg || o.waist || o.hips) ? o : null; }).filter(Boolean).sort((a, b) => (a.date < b.date ? -1 : 1));
    F.tests = list(F.tests).map((t) => { t = obj(t); return isDay(t.date) && one(t.type, ['pushups', 'plank', 'bike']) && n(t.value, 0, 7200) !== null ? { id: str(t.id, 40), date: t.date, type: t.type, value: t.value, level: n(t.level, 0, 100) } : null; }).filter(Boolean).sort((a, b) => (a.date < b.date ? -1 : 1));
    F.reviews = Object.fromEntries(Object.entries(obj(F.reviews)).filter(([k, r]) => /^[\w-]+:\d+$/.test(k) && r && isDay(r.date)).map(([k, r]) => [k, { date: r.date, recovery: one(r.recovery, ['good', 'mixed', 'poor']), last: one(r.last, ['yes', 'nearly', 'no']), change: str(r.change, 1000) }]));
    F.prep = obj(F.prep); const st = obj(F.settings); F.settings = { rest: n(st.rest, 30, 180) ?? 75, sound: st.sound !== false, pace: st.pace !== false, coach: str(st.coach, 20) || 'team', lead: n(st.lead, 0, 120) ?? 30, helper: str(st.helper, 40), music: st.music === true, track: str(st.track, 60) || 'auto', volume: n(st.volume, .1, 1) ?? .55 }; return F;
  }

  /* ---------------- The programme ---------------- */
  const prog = (F) => PROGRAMMES.find((p) => p.id === F.programme) || PROGRAMMES[0], endDay = (P) => add(P.start, P.weeks * 7 - 1);
  const weekOf = (F, k) => Math.floor(diff(prog(F).start, k) / 7) + 1; // below 1 before it starts, above P.weeks after it ends
  const phaseOf = (F, w) => { const P = prog(F); return P.phases.find((p) => w >= p.from && w <= p.to) || (w < 1 ? P.phases[0] : P.phases.at(-1)); };
  const usual = (F, w, s) => add(prog(F).start, (w - 1) * 7 + (F.schedule[s].dow + 6) % 7);
  function entry(F, w, s, today) {
    const id = `${w}-${s}`, m = F.moves[id] || {}, session = F.sessions.find((x) => x.programme === F.programme && x.week === w && x.slot === s) || null, date = session?.date || m.to || usual(F, w, s);
    return { id, week: w, slot: s, workout: WORKOUTS[s], date, time: F.schedule[s].time, moved: !!m.to, session, optional: !prog(F).core.includes(s), status: session ? 'done' : m.skip ? 'skipped' : date < today ? 'open' : date === today ? 'today' : 'ahead' };
  }
  const weekPlan = (F, w, today) => SLOTS.map((s) => entry(F, w, s, today)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const all = (F, today) => Array.from({ length: prog(F).weeks }, (_, i) => weekPlan(F, i + 1, today)).flat();
  function now(F, today) { // what the dashboard leads with
    const P = prog(F), w = weekOf(F, today), items = all(F, today), waiting = (e) => e.status === 'today' || e.status === 'open' || e.status === 'ahead';
    const due = items.filter((e) => e.date === today && waiting(e)).sort((a, b) => a.optional - b.optional), doneToday = items.find((e) => e.status === 'done' && e.date === today);
    const open = items.filter((e) => e.week === w && e.status === 'open' && !e.optional), next = items.filter((e) => e.status === 'ahead' && e.date > today).sort((a, b) => (a.date < b.date ? -1 : 1));
    return { before: w < 1, after: w > P.weeks, week: w, days: diff(today, P.start), phase: phaseOf(F, w), due: due[0] || null, doneToday, open: open[0] || null, next: next.find((e) => !e.optional) || next[0] || null, nextAny: next[0] || null };
  }
  function totals(F, today) {
    const P = prog(F), core = F.sessions.filter((s) => s.programme === P.id && s.week && P.core.includes(s.slot)), byWeek = Array.from({ length: P.weeks }, (_, i) => new Set(core.filter((s) => s.week === i + 1).map((s) => s.slot)).size), w = weekOf(F, today), ph = phaseOf(F, w), sum = (a) => a.reduce((x, y) => x + y, 0);
    return { byWeek, per: P.core.length, week: w >= 1 && w <= P.weeks ? byWeek[w - 1] : 0, phase: sum(byWeek.slice(ph.from - 1, ph.to)), phaseOf: (ph.to - ph.from + 1) * P.core.length, all: sum(byWeek), allOf: P.weeks * P.core.length, minutes: sum(F.sessions.map((s) => s.minutes || 0)), untimed: F.sessions.filter((s) => s.minutes === null).length, sessions: F.sessions.length };
  }

  /* ---------------- Equipment ---------------- */
  const has = (F, id) => id === 'mat' || F.equipment[id]?.status === 'available'; // a folded towel or carpet will do for a mat
  const missing = (F, id) => X[id].gear.filter((g) => !has(F, g)), can = (F, id) => !missing(F, id).length;
  function resolve(F, id) { // the version to do today: the owner's choice first, then whatever the equipment allows
    let ex = F.prefer[id] || id; const lost = [];
    for (let i = 0; i < 4; i++) { const g = missing(F, ex)[0]; if (!g) break; lost.push(g); ex = SWAPS[g]?.[ex] || 'plank'; }
    return { ex, from: ex === id ? null : id, lost };
  }
  const weightsFor = (F, id) => { const g = X[id].gear.find((x) => x === 'dumbbells' || x === 'kettlebell'); return g ? F.equipment[g].weights || [] : []; };

  /* ---------------- What to do next, one exercise at a time ---------------- */
  // One entry per session, even if the exercise was swapped away and back. of: how many sets were planned that day.
  const past = (F, ex, before) => F.sessions.filter((s) => !before || s.date <= before).flatMap((s) => { const a = s.items.filter((i) => i.ex === ex && i.sets.length && !i.role); return a.length ? [{ date: s.date, session: s.id, ex, sets: a.flatMap((i) => i.sets), effort: a.some((i) => i.effort === 'hard') ? 'hard' : a.map((i) => i.effort).filter(Boolean).at(-1) ?? null, of: a.every((i) => i.of) ? a.reduce((x, i) => x + i.of, 0) : null }] : []; });
  const least = (e, k) => Math.min(...e.sets.map((s) => s[k] ?? 0)), most = (e, k) => Math.max(...e.sets.map((s) => s[k] ?? 0));
  function awayWeeks(F, today) { const last = F.sessions.filter((s) => s.date <= today && s.slot !== 'D').at(-1); return last ? Math.max(0, Math.floor((diff(last.date, today) - 3) / 7)) : 0; }
  function prescribe(F, item, today) {
    const r = resolve(F, item.ex), e = X[r.ex], w = weekOf(F, today), P = { ex: r.ex, from: r.from, lost: r.lost, sets: item.sets, lo: item.lo, hi: item.hi, target: item.lo, kg: null, level: null, step: 'start', why: '', offer: null, role: item.role, parts: item.parts };
    if (e.type === 'hold' && X[item.ex].type !== 'hold') { P.lo = 20; P.hi = 40; P.target = 20; } // the replacement is measured differently
    if (e.type === 'reps' && X[item.ex].type !== 'reps') { P.lo = 8; P.hi = 12; P.target = 8; }
    if (item.role) { P.target = item.hi; let quick = false; P.parts = item.parts.map(([s, id, line]) => { if (can(F, id)) return [s, id, line]; const ex = resolve(F, id).ex, was = quick; quick = !quick; return [s, ex, `${X[ex].name}. ${was ? 'A little quicker, and still able to talk.' : 'Easy pace. Let your breath settle.'}`]; }); return P; } // never show something the equipment does not allow
    const strength = e.type !== 'time' && e.group !== 'mobility', H = past(F, r.ex, today), last = H.at(-1), prev = H.at(-2);
    if (strength && w <= 2) P.sets = Math.min(P.sets, 2);
    if (!last) { P.why = e.load ? `Choose a weight you could lift about three more times at the end of the set. Count ${e.load === 'one dumbbell' ? 'the dumbbell you hold' : e.load}.` : e.type === 'time' ? 'Pick a resistance you can hold for the whole time.' : 'Start comfortably. Stop with a little left.'; return P; }
    const k = e.type === 'hold' ? 'sec' : e.type === 'time' ? 'min' : 'reps', unit = e.type === 'hold' ? 'seconds' : e.type === 'time' ? 'minutes' : 'repetitions', kg = e.load ? most(last, 'kg') || null : null, low = least({ sets: kg ? last.sets.filter((s) => s.kg === kg) : last.sets }, k), enough = (h) => h.sets.length >= (h.of ?? Math.min(2, item.sets)); P.kg = kg; P.level = last.sets.at(-1).level ?? null; P.last = last;
    const hard = last.effort === 'hard', away = awayWeeks(F, today), full = (h) => h && h.effort !== 'hard' && enough(h) && least(h, k) >= P.hi && (!e.load || h.sets.every((s) => (s.kg || null) === kg)) && (e.type !== 'time' || (h.sets.at(-1).level ?? null) === P.level), clip = (v) => Math.max(e.type === 'hold' ? 5 : 1, Math.min(P.hi, v)), lighter = weightsFor(F, r.ex).filter((x) => kg && x < kg).at(-1);
    if (hard && strength) P.sets = Math.min(P.sets, 2);
    if (away >= 3) { P.sets = Math.min(P.sets, 2); if (lighter) P.kg = lighter; else P.target = clip(Math.min(low, P.lo)); P.step = 'return'; P.why = `Welcome back. Start lighter${strength ? ' with two sets' : ''} and build up again over two weeks.`; return P; }
    if (away === 2) { P.sets = Math.max(1, Math.ceil(P.sets * 2 / 3)); P.target = clip(Math.min(low, P.lo)); P.step = 'return'; P.why = 'Welcome back. Fewer sets and the lower target today.'; return P; }
    if (away === 1) { P.target = clip(low); P.step = 'return'; P.why = 'Repeat your last comfortable session before adding anything.'; return P; }
    if (hard) { const drop = low < P.lo && lighter; if (drop) P.kg = lighter; else P.target = clip(Math.min(low, P.lo)); P.step = 'repeat'; P.why = drop ? 'Last time was too hard, so use the lighter weight today.' : 'Last time was too hard, so nothing goes up today.'; if (prev?.effort === 'hard' && e.easy && can(F, e.easy)) P.offer = { ex: e.easy, why: 'It has felt too hard twice. An easier version keeps the same muscles working.' }; return P; }
    if (e.group === 'mobility') { P.target = clip(low); P.step = 'repeat'; P.why = 'No need to push this one.'; return P; }
    if (strength && !enough(last)) { P.sets = Math.min(P.sets, last.of ?? P.sets); P.target = clip(low); P.step = 'repeat'; P.why = `Finish every set at ${P.target} before adding anything.`; return P; }
    if (strength && H.slice(-4).every((h) => h.of && h.of < P.sets)) { P.target = clip(low); P.step = 'sets'; P.why = 'One more set today, so nothing else goes up.'; return P; }
    if (full(last) && full(prev)) { // the top of the range twice in a row
      if (e.type === 'time') { if (P.level !== null) { P.level += 1; P.target = P.lo; P.step = 'level'; P.why = 'You have held the full time twice. One more step of resistance, and back to the shorter time.'; } else { P.target = P.hi; P.step = 'repeat'; P.why = 'You have held the full time twice. Note the resistance today so it can grow from here.'; } return P; }
      if (e.load) {
        const next = kg ? weightsFor(F, r.ex).find((x) => x > kg) : 0, jump = next ? (next - kg) / kg : 0;
        if (next && jump <= .101) { P.kg = next; P.target = P.lo; P.step = 'load'; P.why = `You reached ${P.hi} twice, so move up to ${next} kg and drop back to ${P.lo}.`; return P; }
        const top = P.hi + 6; if (low < top) { P.target = Math.min(top, low + 1); P.hi = top; P.step = 'reps'; P.why = next ? `Your next weight is ${Math.round(jump * 100)}% heavier, which is a big jump. Add repetitions first.` : 'Add repetitions at this weight for now.'; return P; }
        P.target = item.hi; P.step = 'harder'; P.why = 'You have outgrown this weight for sets like these.';
        P.offer = e.hard && can(F, e.hard) ? { ex: e.hard, why: 'Same weight, harder version.' } : null; if (next) P.why += ` You could try one careful set with ${next} kg.`; return P;
      }
      P.target = P.hi; P.step = 'harder'; P.why = 'You have reached the top of the range twice.'; if (e.hard && can(F, e.hard)) P.offer = { ex: e.hard, why: 'Ready for the harder version when you are.' }; return P;
    }
    if (low >= P.hi) { P.target = P.hi; P.step = 'repeat'; P.why = `You reached ${P.hi} ${unit}. Once more like that before anything goes up.`; return P; }
    const up = e.type === 'hold' ? 5 : last.effort === 'easy' ? 2 : 1; P.target = clip(low + up); P.step = 'reps';
    P.why = `${P.target - low === 1 ? 'One more ' + unit.slice(0, -1) : `${P.target - low} more ${unit}`} than last time.`; return P;
  }

  /* ---------------- Records ---------------- */
  // The best set for an exercise in one session: heaviest first, then most repetitions.
  const best = (it) => it.sets.reduce((a, b) => { const v = (s) => [s.kg || 0, s.reps ?? s.sec ?? s.min ?? 0]; const [p, q] = [v(a), v(b)]; return q[0] > p[0] || (q[0] === p[0] && q[1] > p[1]) ? b : a; });
  const setText = (s, e) => [s.kg ? `${s.kg} kg` : '', s.reps !== undefined ? `${s.kg ? '× ' : ''}${s.reps}${s.kg ? '' : s.reps === 1 ? ' rep' : ' reps'}` : '', s.sec !== undefined ? `${s.sec} s` : '', s.min !== undefined ? `${s.min} min` : '', s.level !== undefined ? `resistance ${s.level}` : ''].filter(Boolean).join(e?.type === 'time' ? ', ' : ' ');
  const trained = (F) => [...new Set(F.sessions.flatMap((s) => s.items.filter((i) => i.sets.length && !i.role).map((i) => i.ex)))].filter((id) => X[id].group !== 'mobility');
  function compare(F, ex, from, to) { const H = past(F, ex).filter((h) => (!from || h.date >= from) && (!to || h.date <= to)); if (new Set(H.map((h) => h.session)).size < 2) return null; return { ex, first: { date: H[0].date, set: best(H[0]) }, last: { date: H.at(-1).date, set: best(H.at(-1)) } }; }
  const better = (a, b) => (b.kg || 0) > (a.kg || 0) || ((b.kg || 0) === (a.kg || 0) && (b.reps ?? b.sec ?? b.min ?? 0) > (a.reps ?? a.sec ?? a.min ?? 0));
  function heat(F, today, days = 7) { // hard sets per muscle. Ten or more in the period is the warmest colour.
    const m = {}; for (const s of F.sessions) if (s.date <= today && diff(s.date, today) < days) for (const i of s.items) if (!i.role && X[i.ex].type !== 'time' && X[i.ex].group !== 'mobility') { for (const x of X[i.ex].main) m[x] = (m[x] || 0) + i.sets.length; for (const x of X[i.ex].also) m[x] = (m[x] || 0) + i.sets.length * .4; }
    return m;
  }
  function milestones(F, today) {
    const P = prog(F), t = totals(F, today), S = F.sessions, core = S.filter((s) => s.programme === P.id && s.week && P.core.includes(s.slot)), nth = (a, i) => a[i - 1]?.date || null, out = [];
    const reach = (ex, k, v) => S.find((s) => s.items.some((i) => ex.includes(i.ex) && i.sets.some((q) => (q[k] || 0) >= v)))?.date || null, test = (type, v) => F.tests.find((x) => x.type === type && x.value >= v)?.date || null, first = (...d) => d.filter(Boolean).sort()[0] || null;
    const m = (id, name, date, have, of) => out.push({ id, name, date, have: Math.min(have ?? (date ? 1 : 0), of ?? 1), of: of ?? 1 });
    m('one', 'First workout', nth(S, 1)); const w = t.byWeek.findIndex((x) => x >= t.per); m('week', 'A full week: all three workouts', w < 0 ? null : core.filter((s) => s.week === w + 1).at(-1).date, Math.max(...t.byWeek), t.per);
    m('ten', '10 workouts', nth(core, 10), core.length, 10); m('push', '10 push-ups in one set', first(reach(['pushup', 'close-pushup'], 'reps', 10), test('pushups', 10))); m('plank', 'A 45-second plank', first(reach(['plank', 'plank-lift'], 'sec', 45), test('plank', 45)));
    m('half', 'Halfway: 18 workouts', nth(core, 18), core.length, 18); let mins = 0; const h = S.find((s) => (mins += s.minutes || 0) >= 600); m('hours', '10 hours of training', h?.date || null, t.minutes, 600);
    m('ride', 'A 15-minute steady ride', first(reach(['bike'], 'min', 15), test('bike', 15))); m('all', `All ${t.allOf} core workouts`, nth(core, t.allOf), core.length, t.allOf); return out;
  }

  /* ---------------- Assessments ---------------- */
  const reviewKey = (F, w) => `${F.programme}:${w}`, reviewDay = (F, w) => add(prog(F).start, w * 7 - 1);
  function review(F, w, today) {
    const P = prog(F), i = P.reviews.indexOf(w), from = i > 0 ? add(P.start, P.reviews[i - 1] * 7) : P.start, to = reviewDay(F, w), S = F.sessions.filter((s) => s.date >= from && s.date <= to), t = totals(F, today), wk = t.byWeek.slice(i > 0 ? P.reviews[i - 1] : 0, w), done = wk.reduce((a, b) => a + b, 0), of = wk.length * t.per;
    const pair = (rows, get) => { const r = rows.filter((x) => x.date <= to && get(x) != null); return r.length ? { first: { date: r[0].date, value: get(r[0]) }, last: { date: r.at(-1).date, value: get(r.at(-1)) }, n: r.length } : null; };
    const strength = trained(F).filter((id) => X[id].type === 'reps').map((id) => compare(F, id, null, to)).filter(Boolean), glutes = strength.filter((c) => X[c.ex].main.includes('glutes')), rides = S.flatMap((s) => s.items.filter((x) => X[x.ex].group === 'cardio' && !x.role).flatMap((x) => x.sets)), ef = S.map((s) => s.effort).filter(Boolean), en = S.map((s) => s.energy).filter(Boolean), c = (v) => ef.filter((x) => x === v).length;
    const R = { week: w, from, to, done, of, extra: S.filter((s) => s.slot === 'D').length, minutes: S.reduce((a, s) => a + (s.minutes || 0), 0), strength, improved: strength.filter((x) => better(x.first.set, x.last.set)).length, glutes, weight: pair(F.body, (b) => b.kg), waist: pair(F.body, (b) => b.waist), hips: pair(F.body, (b) => b.hips), pushups: pair(F.tests.filter((x) => x.type === 'pushups'), (x) => x.value), plank: pair(F.tests.filter((x) => x.type === 'plank'), (x) => x.value), bike: pair(F.tests.filter((x) => x.type === 'bike'), (x) => x.value), rides: { n: rides.length, minutes: rides.reduce((a, s) => a + (s.min || 0), 0), longest: rides.length ? Math.max(...rides.map((s) => s.min || 0)) : null }, effort: { easy: c('easy'), right: c('right'), hard: c('hard'), n: ef.length }, energy: en.length ? { mean: Math.round(en.reduce((a, b) => a + b, 0) / en.length * 10) / 10, n: en.length } : null };
    const saved = F.reviews[reviewKey(F, w)] || {};
    R.focus = !S.length ? ['Begin again gently', 'Nothing was recorded in these weeks, so there is nothing to judge. Start with one workout, using the lower targets.'] : done / of < .6 ? ['Make the week easier to keep', 'Choose the two days you are most likely to train and let the third be a bonus. Shorter counts.'] : saved.recovery === 'poor' || (ef.length > 2 && c('hard') / ef.length > .4) ? ['Give your body more room', 'Keep the weights where they are, stay at two sets, and protect your rest days for the next two weeks.'] : ef.length > 2 && c('easy') / ef.length > .5 ? ['Ask a little more of yourself', 'Your sessions feel comfortable. Take the next step whenever the app offers one, one exercise at a time.'] : ['Keep going as you are', 'The routine is holding. Keep adding one small thing at a time.'];
    return R;
  }

  /* ---------------- Calendar and hand-off. Nothing here is sent anywhere ---------------- */
  const it = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'), fold = (l) => { let o = '', c = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (c + b > 73) { o += '\r\n '; c = 1; } o += ch; c += b; } return o; };
  function ics(F, today, app, stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')) {
    const P = prog(F), at = (d, t) => `${d.replace(/-/g, '')}T${t.replace(':', '')}00`, out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Divine Life//Fitness//EN', 'CALSCALE:GREGORIAN'], seq = Math.floor(Date.now() / 6e4) % 1e9;
    const ev = (uid, d, t, mins, name, line, link, extra = []) => out.push('BEGIN:VEVENT', `UID:${uid}@divine-life-fitness`, `DTSTAMP:${stamp}`, `SEQUENCE:${seq}`, `DTSTART:${at(d, t)}`, `DURATION:PT${mins}M`, ...extra, `SUMMARY:${it(name)}`, `DESCRIPTION:${it(line)}`, `URL:${link}`, 'BEGIN:VALARM', `TRIGGER:-PT${F.settings.lead}M`, 'ACTION:DISPLAY', `DESCRIPTION:${it(name)}`, 'END:VALARM', 'END:VEVENT');
    for (const s of SLOTS) {
      const rows = Array.from({ length: P.weeks }, (_, i) => entry(F, i + 1, s, today)), due = rows.filter((e) => usual(F, e.week, s) >= today), W = WORKOUTS[s], t = F.schedule[s].time, off = due.filter((e) => e.status === 'done' || e.status === 'skipped' || e.moved).map((e) => at(usual(F, e.week, s), t));
      if (off.length < due.length) ev(`${P.id}-${s}`, usual(F, due[0].week, s), t, W.mins[1], `${W.name}${W.optional ? ' (optional)' : ''}`, `${W.mins[0]} to ${W.mins[1]} minutes. Open Fitness: ${app}#/fitness`, `${app}#/fitness`, [`RRULE:FREQ=WEEKLY;UNTIL=${at(usual(F, due.at(-1).week, s), "23:59")}`, ...(off.length ? [`EXDATE:${off.join(',')}`] : [])]);
      for (const e of rows) if (e.moved && e.date >= today && (e.status === 'today' || e.status === 'ahead')) ev(`${P.id}-${e.id}`, e.date, t, W.mins[1], W.name, `Moved from ${say(usual(F, e.week, s))}. Open Fitness: ${app}#/fitness/day/${e.id}`, `${app}#/fitness/day/${e.id}`);
    }
    for (const w of P.reviews) if (reviewDay(F, w) >= today) ev(`${P.id}-review-${w}`, reviewDay(F, w), '17:00', 15, `Fitness assessment, week ${w}`, `See how the last four weeks went: ${app}#/fitness/review/${w}`, `${app}#/fitness/review/${w}`);
    out.push('END:VCALENDAR'); return out.map(fold).join('\r\n') + '\r\n';
  }
  function handoff(F, today, app) { // for a personal assistant. Dates and links only: no measurements, notes or photos.
    const P = prog(F), rows = all(F, today).filter((e) => e.date >= today && (e.status === 'today' || e.status === 'ahead')), reviews = P.reviews.filter((w) => reviewDay(F, w) >= today).map((w) => ({ week: w, date: reviewDay(F, w), link: `${app}#/fitness/review/${w}` }));
    const data = { type: 'divine-life-fitness-plan', version: 1, programme: P.name, made: today, note: 'Suggested reminders. Ask before sending any. Links open a page where the owner can start, move, skip or complete a session; a link changes nothing by itself.', sessions: rows.map((e) => ({ id: e.id, date: e.date, time: e.time, name: e.workout.name, minutes: e.workout.mins, optional: e.optional, link: `${app}#/fitness/day/${e.id}` })), assessments: reviews };
    const week = [...SLOTS].sort((a, b) => (F.schedule[a].dow + 6) % 7 - (F.schedule[b].dow + 6) % 7).map((s) => `• ${DAYS[F.schedule[s].dow]} ${F.schedule[s].time}: ${WORKOUTS[s].name}${WORKOUTS[s].optional ? ' (optional)' : ''}, ${WORKOUTS[s].mins.join(' to ')} minutes`).join('\n');
    const text = `${F.settings.helper ? `${F.settings.helper}, please` : 'Please'} help me keep my training plan from ${say(P.start)} to ${say(endDay(P))} ${endDay(P).slice(0, 4)}.\n\n${week}\n\nAssessments: ${reviews.map((r) => say(r.date, { day: 'numeric', month: 'long' })).join(', ') || 'none left'}.\n\nRemind me kindly before each session. If I miss one, ask whether to move it or let it go. Check with me before you switch any reminders on.\n\nOpen the plan: ${app}#/fitness`;
    return { data, text };
  }
  window.FitPlan = { SLOTS, DAYS, add, diff, dow, isDay, say, normalise, prog, endDay, weekOf, phaseOf, usual, entry, weekPlan, all, now, totals, has, missing, can, resolve, weightsFor, past, awayWeeks, prescribe, best, better, setText, trained, compare, heat, milestones, reviewKey, reviewDay, review, ics, handoff, MUSCLES };
})();
