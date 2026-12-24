/* SEASON REPORT: the counting and the page design behind the Season Report tab.
   Plain JavaScript, no React. The tab itself (menus, buttons) is at the end of index.html.
   Everything the Cards tab also shows (records, win rates, "Top %", badges) comes from cd_seasonStats in index.html,
   so a player's report and card can never disagree. This file only adds what the cards do not need.
   Highlights use fixed steps and fixed wording: the same season always gives the same page. */
(function (root) {
  const SET_POINTS = 4;              // a set goes to whoever reaches 4, and a set score never shows more than 4
  const MIN_FACED = 6;               // battles against a combo before it is listed under hardest / best to face
  const MIN_BOSS = 10;               // battles against a combo before it can be the Nemesis or the Freebie
  const MIN_PAIR = 4;                // the player's own battles in a blade + bit matchup before it is compared with everyone's
  const MIN_EDGE = 5;                // the same for a matchup by blade alone, or for a combo they used
  const MIN_CROWD = 15;              // battles by everyone else before their PPB is used for that comparison
  const MIN_DAY = 15;                // battles at one event before it can be the best day
  const low = (v) => String(v == null ? '' : v).trim().toLowerCase();
  const sum = (list) => list.reduce((a, b) => a + b, 0);

  /* ── COUNTING ─────────────────────────────────────────────────────────── */

  // Every counted battle, oldest first. Same rules as cd_seasonStats: no 0 point launch errors, and a winner must be recorded.
  function battles(rows, eventNames, tools) {
    const wanted = new Set(eventNames), byEvent = new Map(), out = [];
    rows.forEach((r) => {
      const t = (r.Tournament || '').trim();
      if (!wanted.has(t)) return;
      if (!byEvent.has(t)) byEvent.set(t, []);
      byEvent.get(t).push(r);
    });
    byEvent.forEach((list, event) => {
      const keys = tools.matchKeys(list);
      list.forEach((r) => {
        const fin = (r.FinishType || '').trim();
        if ((fin === 'LER Strike' || fin === 'Launch Error') && parseInt(r.Points || '0', 10) === 0) return;
        const who = [low(r.P1), low(r.P2)], win = who.indexOf(low(r.Winner));
        if (!who[0] || !who[1] || win < 0) return;
        const combo = [0, 1].map((i) => ((i === win && r.WinnerCombo) || (i ? r.P2Combo : r.P1Combo) || '').trim());
        out.push({ event, ts: Date.parse(r.Timestamp) || 0, who, win, fin, pts: tools.points(r), match: event + '|||' + tools.matchKey(r, keys), set: parseInt(r.Set || '0', 10), combo });
      });
    });
    return out.sort((a, b) => a.ts - b.ts);
  }

  // One entry per player: their matches in order, set by set, plus combos used and faced.
  function facts(list) {
    const players = new Map(), matches = new Map();
    const player = (k) => {
      if (!players.has(k)) players.set(k, { key: k, wins: 0, fin: {}, matches: [], used: new Map(), faced: new Map(), opp: new Map(), log: [], run: [], bestRun: [], sRun: [], bestSRun: [], mRun: [], bestMRun: [], trailed: 0, comebacks: 0, wireW: 0, wireL: 0 });
      return players.get(k);
    };
    list.forEach((b) => {
      const w = b.who[b.win], l = b.who[1 - b.win];
      let m = matches.get(b.match);
      if (!m) {
        const side = () => ({ wins: 0, xtremes: 0, combos: new Set() });
        matches.set(b.match, m = { id: b.match, event: b.event, ts: b.ts, who: b.who, sets: new Map(), won: [], n: 0, side: { [b.who[0]]: side(), [b.who[1]]: side() } });
      }
      const known = m.side[w] && m.side[l];
      b.who.forEach((k, i) => {
        const p = player(k), o = b.who[1 - i], won = i === b.win, mine = b.combo[i], theirs = b.combo[1 - i], pts = won ? b.pts : -b.pts;
        p.log.push({ event: b.event, ts: b.ts, won, fin: b.fin, mine, theirs });
        if (won) {
          p.wins++; p.fin[b.fin] = (p.fin[b.fin] || 0) + 1;
          p.run.push({ event: b.event, fin: b.fin, ts: b.ts }); if (p.run.length > p.bestRun.length) p.bestRun = p.run.slice();
        } else p.run = [];
        if (mine) {
          if (!p.used.has(mine)) p.used.set(mine, { decks: new Set(), events: new Map() });
          const u = p.used.get(mine); u.decks.add(b.match);
          if (!u.events.has(b.event)) u.events.set(b.event, { w: 0, n: 0 });
          u.events.get(b.event).n++; if (won) u.events.get(b.event).w++;
        }
        if (theirs) {
          if (!p.faced.has(theirs)) p.faced.set(theirs, { w: 0, l: 0, pts: 0 });
          const f = p.faced.get(theirs); f[won ? 'w' : 'l']++; f.pts += pts;
        }
        if (!p.opp.has(o)) p.opp.set(o, { key: o, w: 0, l: 0, events: new Set(), matches: [] });
        const q = p.opp.get(o); q[won ? 'w' : 'l']++; q.events.add(b.event);
        if (known) { const s = m.side[k]; if (mine) s.combos.add(mine); if (won) { s.wins++; if (b.fin === 'Xtreme Finish') s.xtremes++; } }
      });
      if (!known) return;
      m.n++;
      const [a, z] = m.who;
      let s = m.sets.get(b.set);
      if (!s) m.sets.set(b.set, s = { no: b.set, score: { [a]: 0, [z]: 0 }, worst: { [a]: null, [z]: null }, behind: { [a]: 0, [z]: 0 }, order: [], done: '', before: m.won.slice() });
      if (s.done) return;
      s.score[w] += b.pts; s.order.push({ w, fin: b.fin });
      [a, z].forEach((k) => {
        const o = k === a ? z : a, gap = s.score[o] - s.score[k];
        if (gap > s.behind[k]) { s.behind[k] = gap; s.worst[k] = { my: s.score[k], their: Math.min(SET_POINTS, s.score[o]), at: s.order.length }; }
      });
      if (s.score[w] >= SET_POINTS) { s.done = w; m.won.push(w); }
    });
    [...matches.values()].sort((a, b) => a.ts - b.ts).forEach((m) => {
      const done = [...m.sets.values()].filter((s) => s.done).sort((a, b) => a.no - b.no);
      m.who.forEach((k, i) => {
        const o = m.who[1 - i], p = player(k), W = m.won.filter((x) => x === k).length, L = m.won.length - W;
        const sets = done.map((s) => {
          const won = s.done === k, at = s.worst[k] ? s.worst[k].at : 0, after = s.order.slice(at);
          const before = s.before.filter((x) => x === k).length - s.before.filter((x) => x !== k).length;
          return { no: s.no, won, my: Math.min(SET_POINTS, s.score[k]), their: Math.min(SET_POINTS, s.score[o]), behind: s.behind[k], worst: s.worst[k], setDown: before < 0, battles: s.order.length, after: after.length, straight: after.every((x) => x.w === k), last: s.order[s.order.length - 1].fin };
        });
        sets.forEach((s) => {
          if (s.behind >= 2) { p.trailed++; if (s.won) p.comebacks++; }
          if (s.won) { p.sRun.push({ event: m.event, ts: m.ts, their: s.their }); if (p.sRun.length > p.bestSRun.length) p.bestSRun = p.sRun.slice(); } else p.sRun = [];
          if (s.my + s.their === 7) p[s.won ? 'wireW' : 'wireL']++;
        });
        const x = { id: m.id, event: m.event, ts: m.ts, opp: o, W, L, res: W > L ? 'W' : L > W ? 'L' : '', sets, n: m.n, wins: m.side[k].wins, xtremes: m.side[k].xtremes, deck: [...m.side[k].combos].sort().join(' + '), combos: [...m.side[k].combos], margin: sum(sets.map((s) => s.my - s.their)) };
        p.matches.push(x);
        if (p.opp.has(o)) p.opp.get(o).matches.push(x);
        if (x.res === 'W') { p.mRun.push(x); if (p.mRun.length > p.bestMRun.length) p.bestMRun = p.mRun.slice(); } else if (x.res === 'L') p.mRun = [];
      });
    });
    return players;
  }

  // How a player does in each matchup, and with each combo, next to everyone else in the same spot. Matchups are counted
  // twice: by blade + bit (any ratchet), and by blade alone for players without enough battles in any blade + bit matchup.
  // "Everyone else" leaves out every battle the player was in. side(combo, withBit) gives the name a combo is counted under.
  function crowd(list, side) {
    const combos = new Map(), own = new Map();
    const add = (map, id, pts) => { if (!map.has(id)) map.set(id, { w: 0, n: 0, pts: 0 }); const x = map.get(id); x.n++; x.pts += pts; if (pts > 0) x.w++; };
    const line = (x, n, pts) => ({ w: x.w, l: x.n - x.w, n: x.n, ppb: x.pts / x.n, others: n, theirs: pts / n, gap: x.pts / x.n - pts / n });
    const each = (f) => list.forEach((b) => b.who.forEach((k, i) => f(k, b.combo[i], b.combo[1 - i], i === b.win ? b.pts : -b.pts)));
    const mine = (map, k) => { if (!map.has(k)) map.set(k, new Map()); return map.get(k); };
    const level = (withBit, min) => {
      const all = new Map(), of = new Map(), names = new Map();
      const name = (c) => { if (!names.has(c)) names.set(c, side(c, withBit)); return names.get(c); };
      each((k, a, z, pts) => {
        if (!a || !z || name(a) === name(z)) return;   // the same thing on both sides always evens out
        const id = name(a) + '|' + name(z);
        add(all, id, pts); add(mine(of, k), id, pts);
      });
      return (key) => {
        const me = mine(of, key), out = [];
        me.forEach((x, id) => {
          const [a, foe] = id.split('|'), t = all.get(id), back = me.get(foe + '|' + a) || { n: 0, pts: 0 }, n = t.n - x.n - back.n;
          if (x.n >= min && n >= MIN_CROWD) out.push({ a, foe, ...line(x, n, t.pts - x.pts + back.pts) });
        });
        return out;
      };
    };
    each((k, a, z, pts) => { if (a) { add(combos, a, pts); add(mine(own, k), a, pts); } });
    const pairs = level(true, MIN_PAIR), blades = level(false, MIN_EDGE);
    return (key) => {
      const used = [];
      mine(own, key).forEach((x, name) => { const t = combos.get(name), n = t.n - x.n; if (x.n >= MIN_EDGE && n >= MIN_CROWD) used.push({ name, ...line(x, n, t.pts - x.pts) }); });
      return { pairs: pairs(key), blades: blades(key), used: used.sort((a, b) => b.n - a.n) };
    };
  }

  /* ── HIGHLIGHTS ───────────────────────────────────────────────────────── */
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const word = (n) => WORDS[n] || String(n);
  const Word = (n) => word(n).replace(/^./, (c) => c.toUpperCase());
  const A_FIN = { 'Xtreme Finish': 'an Xtreme Finish', 'Over Finish': 'an Over Finish', 'Burst Finish': 'a Burst Finish', 'Spin Finish': 'a Spin Finish', 'Own Finish': 'an Own Finish' };
  const ending = (fin) => (A_FIN[fin] ? ', ending on ' + A_FIN[fin] : '');
  const wonMatch = (m) => (m.res === 'W' ? ' You won the match ' + m.W + '–' + m.L + '.' : '');
  // Every type of highlight: its category, and what the percentage beside it means ("3% of players made a comeback this big").
  const KINDS = {
    matchrun: ['Streaks', 'won this many matches in a row'], setrun: ['Streaks', 'won this many sets in a row'], battlerun: ['Streaks', 'won this many battles in a row'],
    comeback: ['Sets and matches', 'made a comeback this big'], marathon: ['Sets and matches', 'won a set this long'], bigwin: ['Sets and matches', 'won a match by this much'], quick: ['Sets and matches', 'won a match this quickly'],
    xtremes: ['Finishes', 'hit this many Xtremes in a match'], xtremeday: ['Finishes', 'hit this many Xtremes in an event'], overday: ['Finishes', 'hit this many Overs in an event'], burstday: ['Finishes', 'hit this many Bursts in an event'], spinday: ['Finishes', 'hit this many Spins in an event'],
    freeday: ['Finishes', 'won this many by Own Finish in an event'], xtremerun: ['Finishes', 'won with this many Xtremes in a row'], overrun: ['Finishes', 'won with this many Overs in a row'], spinrun: ['Finishes', 'won with this many Spins in a row'],
    mirror: ['Combos', 'won this many blade mirrors in a row'], comborun: ['Combos', 'won this many in a row with one combo'], unbeaten: ['Combos', 'went this far unbeaten with a combo'], variety: ['Combos', 'won with this many combos in an event'],
    bestday: ['Events', 'had a day this good'], start: ['Events', 'started an event this well'], leap: ['Events', 'improved this much between events'], comebackday: ['Events', 'made this many comebacks in an event'],
    wireday: ['Events', 'won this many 4–3 sets in an event'], shutday: ['Events', 'won this many 4–0 sets in an event'], sweepday: ['Events', 'won this many matches 2–0 in an event'],
  };
  const KIND_ORDER = Object.keys(KINDS), MAX_SAME = 2;   // a page shows at most two highlights from one category
  // Finish types counted per event and in a row: [name, plural, least in one event, least in a row (0 = not used), types].
  const FINISHES = [['Xtreme Finish', 'Xtremes', 6, 3, 'xtremeday', 'xtremerun'], ['Over Finish', 'Overs', 10, 3, 'overday', 'overrun'], ['Burst Finish', 'Bursts', 3, 0, 'burstday', ''], ['Spin Finish', 'Spins', 24, 5, 'spinday', 'spinrun']];
  // The longest stretch of a list where every item passes.
  const longest = (list, ok) => { let best = [], now = []; list.forEach((x) => { if (ok(x)) { now.push(x); if (now.length > best.length) best = now.slice(); } else now = []; }); return best; };

  // Every moment a player had, each with a size (bigger = rarer). S = { short, name, winRate, regular, place, blade(combo) }.
  // A moment must not depend on who the opponent was (no upsets or paybacks): Leaf does not count those as rare.
  function moments(p, S) {
    const out = [], add = (kind, size, x) => out.push({ kind, size, ...x });
    p.matches.forEach((m) => {
      const opp = S.name(m.opp), at = S.short(m.event), base = { match: m.id, opp: m.opp, event: m.event, ts: m.ts };
      m.sets.forEach((s) => {
        if (s.won && s.behind >= 2) add('comeback', s.behind * 2 + (s.setDown ? 1 : 0), { ...base, title: 'Down ' + s.worst.my + '–' + s.worst.their + ', Won 4–' + s.their,
          text: 'Set ' + s.no + ' against ' + opp + ' at ' + at + (s.setDown ? ', already a set down' : '') + '. '
            + (s.straight ? (s.after === 1 ? 'You won it with ' + (A_FIN[s.last] || 'the next battle') + '.' : 'You won ' + word(s.after) + ' battles in a row' + ending(s.last) + '.') : 'It took ' + word(s.after) + ' more battles' + ending(s.last) + '.') + wonMatch(m) });
        if (s.won && s.battles >= 6) add('marathon', s.battles, { ...base, title: 'A ' + s.battles + '-Battle Set', a: s.battles,
          text: 'Set ' + s.no + ' against ' + opp + ' at ' + at + '. You took it 4–' + s.their + ending(s.last) + '.' + wonMatch(m) });
      });
      if (m.xtremes >= 2) add('xtremes', m.xtremes, { ...base, title: m.xtremes + ' Xtremes In One Match',
        text: 'Against ' + opp + ' at ' + at + '.' + (m.xtremes === m.wins ? ' Every battle you won was an Xtreme.' : '') + wonMatch(m) });
      if (m.res === 'W') {
        if (m.L === 0 && m.sets.length > 1 && m.n <= 5) add('quick', 10 - m.n, { ...base, title: 'Won A Match In ' + m.n + ' Battles',
          text: m.W + '–0 over ' + opp + ' at ' + at + '.' + (m.xtremes ? ' ' + Word(m.xtremes) + ' of your wins ' + (m.xtremes === 1 ? 'was an Xtreme.' : 'were Xtremes.') : '') });
        if (m.margin >= 5) {
          const scores = m.sets.map((s) => s.my + '–' + s.their), same = m.sets.length > 1 && scores.every((s) => s === scores[0]);
          const shut = m.sets.every((s) => s.their === 0);
          add('bigwin', m.margin, { ...base, title: 'Won A Match By ' + m.margin + ' Points',
            text: m.W + '–' + m.L + ' over ' + opp + ' at ' + at + ', ' + (same ? scores[0] + ' in ' + (scores.length === 2 ? 'both' : 'all ' + word(scores.length)) + ' sets' : scores.slice(0, -1).join(', ') + ' and ' + scores[scores.length - 1]) + '.'
              + (shut ? ' They never scored, and it took only ' + word(m.n) + ' battles.' : ' It took ' + word(m.n) + ' battles.') + (m.xtremes >= 2 ? ' ' + Word(m.xtremes) + ' of your wins were Xtremes.' : '') });
        }
      }
    });
    const span = (list) => { const ev = [...new Set(list.map((x) => x.event))]; return ev.length === 1 ? 'All of them at ' + S.short(ev[0]) + '.' : 'From ' + S.short(ev[0]) + ' to ' + S.short(ev[ev.length - 1]) + '.'; };
    const some = (n, of, one, more) => (!n ? '' : n === of ? ' Every one was ' + one + '.' : ' ' + Word(n) + ' of the ' + word(of) + (n === 1 ? ' was ' + one : ' were ' + more) + '.');
    const sets = p.bestSRun, bats = p.bestRun;
    if (sets.length >= 4) add('setrun', sets.length, { ts: sets[0].ts, title: sets.length + ' Set Wins In A Row', text: span(sets) + some(sets.filter((s) => s.their === 0).length, sets.length, 'a 4–0 win', '4–0 wins') });
    if (bats.length >= 5) add('battlerun', bats.length, { ts: bats[0].ts, title: bats.length + ' Battle Wins In A Row', text: span(bats) + some(bats.filter((b) => b.fin === 'Xtreme Finish').length, bats.length, 'an Xtreme', 'Xtremes') });
    const run = p.bestMRun;
    if (run.length >= 3) {
      const clean = run.filter((m) => m.W === 2 && m.L === 0).length, n = run.length;
      const known = run.map((m) => m.opp).filter(S.regular), best = (known.length ? known : run.map((m) => m.opp)).sort((a, b) => S.winRate(b) - S.winRate(a))[0];
      add('matchrun', n, { ts: run[0].ts, title: n + ' Match Wins In A Row',
        text: span(run) + some(clean, n, 'a 2–0 win', '2–0 wins') + ' ' + S.name(best) + ' was the toughest opponent you got past.' });
    }
    const finished = (event) => { const place = S.place(event, p.key); return place === 1 ? ' You won the event.' : place === 2 || place === 3 ? ' You finished ' + (place === 2 ? '2nd' : '3rd') + '.' : place && place <= 8 ? ' You made the Top 8.' : ''; };
    const days = new Map();
    p.matches.forEach((m) => { if (!days.has(m.event)) days.set(m.event, { event: m.event, ts: m.ts, w: 0, n: 0, W: 0, L: 0, matches: [], log: [] }); const d = days.get(m.event); d.w += m.wins; d.n += m.n; d.matches.push(m); if (m.res) d[m.res]++; });
    p.log.forEach((b) => { if (days.has(b.event)) days.get(b.event).log.push(b); });
    const long = [...days.values()].filter((d) => d.n >= MIN_DAY), record = (d) => { const rec = S.record(d.event, p.key) || d; return rec.W > rec.L ? ' Your match record was ' + rec.W + '–' + rec.L + '.' : ''; };
    long.slice().sort((a, b) => b.w / b.n - a.w / a.n || a.ts - b.ts).slice(0, 1).forEach((d) => {
      add('bestday', d.w / d.n, { event: d.event, ts: d.ts, title: 'Your Best Day', text: S.short(d.event) + ', where you won ' + d.w + ' of ' + d.n + ' battles.' + finished(d.event) + record(d) });
    });
    long.slice(1).forEach((d, i) => {
      const was = Math.round(long[i].w / long[i].n * 100), now = Math.round(d.w / d.n * 100);
      if (now - was >= 12) add('leap', now - was, { event: d.event, ts: d.ts, title: 'Battle Win % Up ' + (now - was) + ' Points', text: 'From ' + was + '% at ' + S.short(long[i].event) + ' to ' + now + '% at ' + S.short(d.event) + '.' });
    });
    days.forEach((d) => {
      const at = S.short(d.event), base = { event: d.event, ts: d.ts }, won = d.log.filter((b) => b.won), done = d.matches.flatMap((m) => m.sets), got = done.filter((s) => s.won);
      const day = (kind, n, least, title, text) => { if (n >= least) add(kind, n, { ...base, title, text }); };
      FINISHES.forEach(([fin, many_, least, , kind]) => { const n = won.filter((b) => b.fin === fin).length; day(kind, n, least, n + ' ' + many_ + ' In One Event', 'At ' + at + ', out of ' + won.length + ' battle wins.'); });
      const free = won.filter((b) => b.fin === 'Own Finish').length;
      day('freeday', free, 3, free + ' Free Wins In One Event', 'At ' + at + ', opponents beat themselves with ' + word(free) + ' Own Finishes.');
      const back = got.filter((s) => s.behind >= 2).length, wire = got.filter((s) => s.their === 3).length, shut = got.filter((s) => s.their === 0).length, sweep = d.matches.filter((m) => m.W === 2 && m.L === 0).length;
      day('comebackday', back, 3, back + ' Comebacks In One Event', 'At ' + at + ', you won ' + word(back) + ' sets after trailing by 2 or more points.');
      day('wireday', wire, 4, wire + ' Sets Won 4–3 In One Event', 'At ' + at + ', where ' + word(done.filter((s) => s.my + s.their === 7).length) + ' of your sets went to 4–3.');
      day('shutday', shut, 5, shut + ' Sets Won 4–0 In One Event', 'At ' + at + ', out of ' + done.length + ' sets you played.' + finished(d.event));
      day('sweepday', sweep, 3, sweep + ' Matches Won 2–0 In One Event', 'At ' + at + '.' + finished(d.event) + record(d));
      const start = d.matches.findIndex((m) => m.res !== 'W'), first = start < 0 ? d.matches.length : start;
      day('start', first, 3, first === d.matches.length ? 'Won All ' + first + ' Of Your Matches' : 'Won Your First ' + first + ' Matches', 'At ' + at + '.' + finished(d.event));
      const each = new Map();
      d.log.forEach((b) => { if (!b.mine) return; if (!each.has(b.mine)) each.set(b.mine, { w: 0, n: 0 }); const c = each.get(b.mine); c.n++; if (b.won) c.w++; });
      const used = [...each.values()].filter((c) => c.w).length;
      day('variety', used, 6, 'Won With ' + used + ' Combos In One Event', 'At ' + at + (used === each.size ? '. Every combo you used won a battle.' : ', out of ' + each.size + ' you used.'));
      each.forEach((c, name) => { if (c.w === c.n) day('unbeaten', c.n, 3, c.n + '–0 With One Combo', name + ' never lost a battle at ' + at + '.'); });
    });
    FINISHES.forEach(([fin, many_, , least, , kind]) => { if (!least) return; const r = longest(p.log, (b) => b.won && b.fin === fin); if (r.length >= least) add(kind, r.length, { ts: r[0].ts, title: r.length + ' ' + many_ + ' In A Row', text: 'You won ' + word(r.length) + ' battles in a row, all by ' + fin + '. ' + span(r) }); });
    const mirrors = longest(p.log.filter((b) => b.mine && b.theirs && S.blade(b.mine) === S.blade(b.theirs)), (b) => b.won);
    if (mirrors.length >= 4) {
      const n = new Map(); mirrors.forEach((b) => n.set(S.blade(b.mine), (n.get(S.blade(b.mine)) || 0) + 1));
      const [name, c] = [...n.entries()].sort((a, b) => b[1] - a[1])[0];
      add('mirror', mirrors.length, { ts: mirrors[0].ts, title: mirrors.length + ' Blade Mirror Wins In A Row', text: 'Same blade on both sides. ' + span(mirrors) + (c === mirrors.length ? ' Every one was ' : ' ' + Word(c) + ' of the ' + word(mirrors.length) + (c === 1 ? ' was ' : ' were ')) + name + ' against ' + name + '.' });
    }
    p.used.forEach((_, name) => { const r = longest(p.log.filter((b) => b.mine === name), (b) => b.won); if (r.length >= 8) add('comborun', r.length, { ts: r[0].ts, title: r.length + ' Straight Wins With One Combo', text: name + ' won ' + word(r.length) + ' battles in a row. ' + span(r) }); });
    return out;
  }

  // Rarest first; one of each kind, at most two from one category, never the same match or opponent twice, and at most two from one event.
  function pickMoments(all) {
    const kept = [], count = {};
    all.slice().sort((a, b) => a.share - b.share || b.size - a.size || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.ts - b.ts).forEach((x) => {
      if (kept.length === 5 || kept.some((k) => k.kind === x.kind || (x.match && k.match === x.match) || (x.opp && k.opp === x.opp)) || (x.event && count[x.event] >= 2)
        || kept.filter((k) => KINDS[k.kind][0] === KINDS[x.kind][0]).length >= MAX_SAME) return;
      kept.push(x);
      if (x.event) count[x.event] = (count[x.event] || 0) + 1;
    });
    return kept;
  }

  /* ── ONE SEASON ───────────────────────────────────────────────────────── */
  // stats = cd_seasonStats(...). opts: { rows, events: [{ name, first }], short: name -> short name, place(event, key), side(combo, withBit) -> the name it is counted under in the matchups, minEvents, tools }
  function season(stats, opts) {
    const list = battles(opts.rows, opts.events.map((e) => e.name), opts.tools), F = facts(list), pl = stats.players;
    const regular = (k) => !!pl.get(k) && pl.get(k).events.size >= opts.minEvents;
    const pool = [...pl.keys()].filter((k) => regular(k) && F.has(k));
    const rate = (k) => (pl.get(k) && pl.get(k).values.battles) || 0;
    const S = { short: opts.short, name: (k) => (pl.get(k) ? pl.get(k).name : k), winRate: rate, regular, place: opts.place, blade: (c) => opts.side(c, false),
      record: (e, k) => { const x = pl.get(k) && pl.get(k).events.get(e); return x ? { W: x.matchW, L: x.matchL } : null; } };
    const extra = new Map();
    pool.forEach((k) => {
      const f = F.get(k), share = (n) => (f.wins ? (f.fin[n] || 0) / f.wins : null);
      extra.set(k, { comeback: f.trailed ? f.comebacks / f.trailed : null, wire: f.wireW + f.wireL ? f.wireW / (f.wireW + f.wireL) : null,
        spin: share('Spin Finish'), over: share('Over Finish'), xtreme: share('Xtreme Finish'), burst: share('Burst Finish'), own: share('Own Finish') });
    });
    const value = (k, key) => (key in pl.get(k).values ? pl.get(k).values[key] : extra.get(k)[key]);
    // Where a player stands in one stat: the league average, how many players are below, and "Top %".
    const standing = (k, key) => {
      const all = pool.map((x) => value(x, key)).filter((v) => v !== null), v = value(k, key), T = all.length;
      if (v === null || !T) return { value: null, avg: T ? sum(all) / T : null, top: null, pos: null };
      const above = all.filter((x) => x > v + 1e-9).length;
      return { value: v, avg: sum(all) / T, top: Math.max(1, Math.ceil((above + 1) / T * 100)), pos: T > 1 ? (T - 1 - above) / (T - 1) : 1 };
    };
    const all = new Map(pool.map((k) => [k, moments(F.get(k), S)])), best = {};
    KIND_ORDER.forEach((kind) => { best[kind] = pool.map((k) => Math.max(0, ...all.get(k).filter((x) => x.kind === kind).map((x) => x.size))); });
    all.forEach((list) => list.forEach((x) => { x.share = best[x.kind].filter((b) => b >= x.size - 1e-9).length / pool.length; }));
    return { stats, F, S, pool, standing, crowd: crowd(list, opts.side), moments: (k) => pickMoments(all.get(k)), events: opts.events, opts };
  }

  // Everything one player's pages say, worked out before anything is drawn.
  function report(Z, key) {
    const p = Z.stats.players.get(key), f = Z.F.get(key), S = Z.S;
    const at = (events) => { const e = [...new Set(events)]; return !e.length ? '' : e.length === 1 ? 'At ' + S.short(e[0]) : 'Across ' + e.length + ' events'; };
    const mine = Z.events.filter((e) => p.events.has(e.name));
    // The deck brought to the most matches. A full deck is three combos; shorter ones are matches that ended early.
    const decks = new Map();
    f.matches.forEach((m) => { if (!m.deck) return; if (!decks.has(m.deck)) decks.set(m.deck, { combos: m.combos, n: 0, bat: 0, W: 0, L: 0 }); const d = decks.get(m.deck); d.n++; d.bat += m.n; if (m.res) d[m.res]++; });
    const full = [...decks.values()].filter((d) => d.combos.length === 3), deck = (full.length ? full : [...decks.values()]).sort((a, b) => b.n - a.n || b.W - a.W || b.bat - a.bat)[0] || null;
    const combos = [...p.combos.values()].map((c) => ({ name: c.name, n: c.w + c.l, w: c.w, ppb: c.pts / (c.w + c.l), first: c.first, decks: f.used.has(c.name) ? f.used.get(c.name).decks.size : 0,
      events: mine.filter((e) => f.used.has(c.name) && f.used.get(c.name).events.has(e.name)).map((e) => ({ event: e.name, ...f.used.get(c.name).events.get(e.name) })) })).sort((a, b) => b.n - a.n || a.first - b.first);
    if (deck) deck.combos = deck.combos.slice().sort((a, b) => { const n = (x) => (p.combos.get(x) ? p.combos.get(x).w + p.combos.get(x).l : 0); return n(b) - n(a); }).slice(0, 3);
    const faced = [...f.faced.entries()].map(([name, c]) => ({ name, w: c.w, l: c.l, n: c.w + c.l, ppb: c.pts / (c.w + c.l) })).filter((c) => c.n >= MIN_FACED).sort((a, b) => a.ppb - b.ppb || b.n - a.n);
    const versus = matchups(Z.crowd(key), faced);
    const opps = [...f.opp.values()].map((o) => {
      const W = o.matches.filter((m) => m.res === 'W').length, L = o.matches.filter((m) => m.res === 'L').length;
      return { ...o, name: S.name(o.key), W, L, pts: sum(o.matches.map((m) => m.margin)), n: o.w + o.l, ev: o.events.size, last: o.matches[o.matches.length - 1] };
    }).sort((a, b) => b.n - a.n || b.matches.length - a.matches.length || a.name.localeCompare(b.name));
    // Rival: met at the most events, then the closest record, then the most battles.
    const rival = opps.slice().sort((a, b) => b.ev - a.ev || (b.W + b.L > 1) - (a.W + a.L > 1) || Math.abs(a.W - a.L) - Math.abs(b.W - b.L) || b.n - a.n)[0] || null;
    const fav = opps.filter((o) => o !== rival && o.W > o.L && o.pts > 0).sort((a, b) => b.pts - a.pts || b.n - a.n)[0] || null;
    const owed = opps.filter((o) => o !== rival && o.L > o.W).sort((a, b) => (b.L - b.W) - (a.L - a.W) || b.n - a.n)[0] || null;
    return { key, p, f, mine, at, deck, combos, opps, rival, fav, owed, st: (k) => Z.standing(key, k), ...versus, moments: Z.moments(key) };
  }

  // Nemesis and Freebie: the combos that scored the most and the fewest PPB against the player. Someone who has not met two
  // combos often enough is judged on the lower minimum. The lists beside them never repeat either one.
  // Potential Weakness: everyone else comes out ahead in the matchup, but the player does not. Overcomers: the other way round.
  // Blade + bit matchups come first. With none, the same by blade alone, and with none of those either, the blade matchup
  // furthest from everyone else's PPB (near: true).
  function matchups(C, faced) {
    const often = faced.filter((c) => c.n >= MIN_BOSS), from = often.length > 1 ? often : faced;
    const nemesis = from[0] || null, freebie = from.length > 1 ? from[from.length - 1] : null, rest = faced.filter((c) => c !== nemesis && c !== freebie);
    const pick = (dir) => {
      const beyond = (list) => list.filter((e) => e.gap * dir > 0).sort((a, b) => (b.gap - a.gap) * dir || b.n - a.n), real = (e) => e.ppb * dir > 0 && e.theirs * dir < 0;
      const pairs = beyond(C.pairs).filter(real), all = beyond(C.blades), blades = all.filter(real);
      return { byBlade: !pairs.length, near: !pairs.length && !blades.length, list: pairs.length ? pairs.slice(0, 3) : blades.length ? blades.slice(0, 3) : all.slice(0, 1) };
    };
    return { nemesis, freebie, often: from === often, hard: rest.filter((c) => c.ppb < 0).slice(0, 3), easy: rest.filter((c) => c.ppb > 0).reverse().slice(0, 3), weak: pick(-1), over: pick(1), shared: C.used.slice(0, 5) };
  }

  /* ── DRAWING (approved design, letter size: 816 x 1056 px) ────────────── */
  const BG = '#0E1122', GO = '#F2C14E', MU = '#A9B1D6', GR = '#4CC38A', RO = '#E0707A', W0 = '#FFFFFF';
  const BC = "font-family: 'Barlow Condensed', sans-serif";
  const BAND = 'background: rgba(242,193,78,0.08); box-shadow: inset 0 0 0 1px rgba(242,193,78,0.22); border-radius: 16px; box-sizing: border-box';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // fit: this text stays on one line, and shrinks if it is too wide for its spot (see fit() below)
  const ONE = 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-bottom: 0.12em; margin-bottom: -0.12em';
  const big = (t, s, c = W0, x = '', tag = 'div', fit) => `<${tag}${fit ? ' data-fit' : ''} style="margin: 0; ${BC}; font-weight: 800; font-size: ${s}px; line-height: 0.95; letter-spacing: -0.5px; color: ${c}; ${x}${fit ? '; ' + ONE : ''}">${esc(t)}</${tag}>`;
  const lab = (t, s = 13, c = GO, x = '', fit) => `<div${fit ? ' data-fit' : ''} style="${BC}; font-weight: 700; font-size: ${s}px; line-height: 1.15; letter-spacing: 1.5px; color: ${c}; ${x}${fit ? '; ' + ONE : ''}">${esc(t)}</div>`;
  const body = (t, s = 19, c = MU, x = '', fit) => `<div${fit ? ' data-fit' : ''} style="font-family: Inter, sans-serif; font-weight: 500; font-size: ${s}px; line-height: 1.4; color: ${c}; ${x}${fit ? '; ' + ONE : ''}">${esc(t)}</div>`;
  const grid = (n, x) => `<div style="display: grid; grid-template-columns: repeat(${n}, minmax(0, 1fr)); gap: 12px">${x}</div>`;
  const tile = (l, v, r) => `<div style="${BAND}; height: 104px; padding: 13px 14px">${lab(l, 14)}${big(v, 38, W0, 'margin-top: 6px')}${r ? body(r, 13, MU, 'margin-top: 7px', true) : ''}</div>`;
  const TD = `border-bottom: 1px solid rgba(169,177,214,0.18); ${BC}; font-weight: 700; font-size: 17px; color: ${W0}`;
  function table(cols, rows, py) {
    const cell = (c, i) => { const t = i ? 'td' : 'th scope="row"', v = Array.isArray(c) ? c : [c]; return `<${t} style="text-align: ${cols[i][2]}; padding: ${py}px 8px ${py}px 0; ${TD}${v[1] ? '; color: ' + v[1] : ''}"><div data-fit style="${ONE}">${esc(v[0])}</div></${i ? 'td' : 'th'}>`; };
    return `<table class="sr-t" style="width: 100%; table-layout: fixed"><thead><tr>${cols.map(([c, w, a]) => `<th scope="col" style="width: ${w}%; text-align: ${a}; padding: 0 8px 6px 0; ${BC}; font-weight: 700; font-size: 14px; color: ${MU}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map(cell).join('') + '</tr>').join('')}</tbody></table>`;
  }
  const pct0 = (v) => Math.round(v * 100) + '%', pct1 = (v) => (Math.round(v * 1000) / 10).toFixed(1) + '%';
  const signed = (v) => { const n = Math.round(v * 100) / 100; return (n < 0 ? '–' : '+') + Math.abs(n).toFixed(2); };
  const ppb = (v) => [signed(v), v >= 0.1 ? GR : v <= -0.1 ? RO : W0];
  const place = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
  const many = (n, one, more) => n + ' ' + (n === 1 ? one : more || one + 's');
  // Caption rule: the top half gets "Top X%", everyone gets the average.
  const cap = (s, show) => (s.top !== null && s.top <= 50 ? 'Top ' + s.top + '%. ' : '') + (s.avg === null ? '' : 'Average player: ' + show(s.avg));
  const rings = () => '<svg aria-hidden="true" width="816" height="1056" viewBox="0 0 816 1056" style="position: absolute; left: 0; top: 0">' + [[150, 0.5, 5, ''], [205, 0.32, 3, ' stroke-dasharray="4 14"'], [270, 0.2, 3, ''], [350, 0.12, 3, '']].map(([r, o, w, d]) => `<circle cx="800" cy="40" r="${r * 0.9}" fill="none" stroke="${GO}" stroke-opacity="${o}" stroke-width="${w}"${d}></circle>`).join('') + '</svg>';

  function page(o, n, title, kick, inner) {
    return `<section class="sr-page" aria-label="${esc(title)}" style="width: 816px; height: 1056px; position: relative; overflow: hidden; box-sizing: border-box; background: ${BG}; color: ${W0}; font-family: Inter, sans-serif; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact">${rings()}
<div style="position: absolute; left: 48px; right: 48px; top: 36px; display: flex; align-items: center; gap: 14px"><img src="${esc(o.logo)}" alt="NCBL logo" style="width: 64px; height: 64px; object-fit: contain"><div style="flex: 1 1 0; min-width: 0">${lab('NorCal Beyblade League', 13, W0)}${big('Season report: ' + o.name, 24, W0, 'margin-top: 4px', 'div', true)}</div><div style="text-align: right">${big(o.season, 28, W0, 'white-space: nowrap')}${big(n + ' / ' + PAGES.length, 22, GO, 'margin-top: 7px')}</div></div>
<div class="sr-body" style="position: absolute; left: 48px; right: 48px; top: 126px; bottom: 40px"><div class="sr-fit" style="display: flex; flex-direction: column; gap: 22px; height: 100%"><div>${lab(kick, 14)}${big(title, 50, W0, 'margin-top: 6px', 'h1')}</div>${inner}</div></div></section>`;
  }

  function overview(R, o) {
    const { p, f, mine } = R, st = R.st, S = o.Z.S;
    const span = (() => { const m = (e) => new Date(e.first).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'long' }), y = (e) => new Date(e.first).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric' }), a = mine[0], z = mine[mine.length - 1]; return !a || !a.first ? '' : ', ' + (m(a) === m(z) && y(a) === y(z) ? '' : m(a) + (y(a) === y(z) ? '' : ' ' + y(a)) + ' to ') + m(z) + ' ' + y(z); })();
    const v = p.values, show = (x) => (x === null ? 'None yet' : pct1(x)), rows = mine.map((e) => {
      const x = p.events.get(e.name), pl = o.finish(e.name, R.key);
      return [S.short(e.name), o.date(e.first), pl.missing ? ['Not linked', MU] : [place(pl.place) + ' of ' + pl.of, pl.place === 1 ? GO : W0], pct1(x.w / (x.w + x.l)), ppb(x.pts / (x.w + x.l))];
    });
    const bar = (l, k) => { const s = st(k), n = (s.value || 0) * 100; return `<div style="display: grid; grid-template-columns: 130px minmax(0, 1fr) 60px 130px; align-items: center; gap: 14px">${lab(l, 17, W0, 'letter-spacing: 0.3px')}<div style="height: 18px; border-radius: 4px; background: rgba(169,177,214,0.14)"><div style="width: ${n.toFixed(1)}%; height: 18px; border-radius: 4px; background: ${GO}"></div></div>${big(Math.round(n) + '%', 22, W0, 'text-align: right')}${lab('Average: ' + pct0(s.avg), 15, MU, 'text-align: right; letter-spacing: 0.3px')}</div>`; };
    return page(o, 1, 'Your Season In Full', many(mine.length, 'event') + span,
      grid(3, tile('Match win %', show(v.matches), cap(st('matches'), pct0)) + tile('Set win %', show(v.sets), cap(st('sets'), pct0)) + tile('Battle win %', show(v.battles), cap(st('battles'), pct0))
        + tile('Match record', p.matchW + '–' + p.matchL) + tile('Set record', p.setW + '–' + p.setL) + tile('Points per battle (PPB)', signed(v.ppb), cap(st('ppb'), signed))
        + tile('Longest match win streak', p.badgeValues.onFire, R.at(f.bestMRun.map((m) => m.event))) + tile('Longest battle win streak', p.badgeValues.unstoppable, R.at(f.bestRun.map((b) => b.event))) + tile('Comebacks', f.comebacks + ' of ' + f.trailed, 'Sets won after trailing by 2+'))
      + `<div>${lab('Event by event', 14, GO, 'margin-bottom: 8px')}${table([['Event', 40, 'left'], ['Date', 15, 'left'], ['Finish', 17, 'left'], ['Battle win %', 15, 'right'], ['PPB', 13, 'right']], rows, rows.length <= 5 ? 7.5 : rows.length <= 7 ? 4 : 2)}</div>`
      + `<div>${lab('How you won your battles', 14, GO, 'margin-bottom: 14px')}<div style="display: flex; flex-direction: column; gap: 12px">${bar('Spin Finish', 'spin')}${bar('Over Finish', 'over')}${bar('Xtreme Finish', 'xtreme')}${bar('Burst Finish', 'burst')}${bar('Own Finish', 'own')}</div></div>`);
  }

  function comboArt(name, o) {
    const c = o.parts(name), lead = c.tiles.find((t) => t.kind === 'blade' || t.kind === 'main') || c.tiles[0], rest = c.tiles.filter((t) => t !== lead);
    const two = rest.length > 2, pic = (t, z) => { const src = t && o.pics && o.pics[t.kind + '|' + t.name]; return src ? `<img src="${esc(src)}" alt="${esc(t.name)}" style="width: ${z}px; height: ${z}px; object-fit: contain; display: block">` : `<div role="img" aria-label="${esc(t ? t.name : '')}" style="width: ${z}px; height: ${z}px; border-radius: 50%; border: 2px dashed rgba(169,177,214,0.35); box-sizing: border-box"></div>`; };
    const tail = [c.ratchet, c.bit].filter(Boolean).join(' ');
    return `<div style="display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0"><div style="display: flex; align-items: center; gap: 6px; height: 122px">${pic(lead, two ? 108 : 122)}<div style="display: grid; grid-template-columns: ${two ? 'auto auto' : 'auto'}; gap: 6px">${rest.map((t) => pic(t, two ? (rest.length > 4 ? 38 : 46) : 58)).join('')}</div></div><div style="text-align: center; width: 100%">${big(c.blade || name, 25, W0, '', 'div', true)}${tail ? big(tail, 25, W0, '', 'div', true) : ''}</div></div>`;
  }

  function played(R, o) {
    const S = o.Z.S, few = R.combos.slice(0, 6), top = R.combos.slice(0, 2), slots = R.mine.length > 5 ? 5 : 6;
    const bars = (c) => {
      const ev = c.events.slice().sort((a, b) => b.n - a.n).slice(0, slots).map((x) => x.event), avg = c.w / c.n * 100, X = `calc(182px + (100% - 304px) * ${(avg / 100).toFixed(4)})`;
      const rows = c.events.filter((x) => ev.includes(x.event)).map((x) => `<div style="display: grid; grid-template-columns: 170px minmax(0, 1fr) 110px; align-items: center; gap: 12px">${lab(S.short(x.event), 15, W0, 'letter-spacing: 0.3px', true)}<div style="height: 16px; border-radius: 4px; background: rgba(169,177,214,0.14)"><div style="width: ${Math.round(x.w / x.n * 100)}%; height: 16px; border-radius: 4px; background: ${GO}"></div></div>${lab(pct0(x.w / x.n) + ' of ' + x.n, 15, W0, 'letter-spacing: 0.3px; text-align: right')}</div>`).join('');
      return `<div>${lab(c.name + ', win % by event' + (c.events.length > slots ? ' (the ' + slots + ' with the most battles)' : ''), 14, GO, 'margin-bottom: 4px')}<div style="position: relative; padding-top: 26px"><div style="display: flex; flex-direction: column; gap: 6px">${rows}</div><div style="position: absolute; left: ${X}; top: 20px; bottom: -4px; width: 2px; background: ${W0}"></div><div style="position: absolute; left: ${X}; top: 0; transform: translateX(-50%); white-space: nowrap">${lab('Your average: ' + Math.round(avg) + '%', 14, W0, 'letter-spacing: 0.3px')}</div></div></div>`;
    };
    const d = R.deck;
    return page(o, 2, 'What You Played', many(R.combos.length, 'different combo'),
      (d ? `<div style="${BAND}; padding: 16px 18px"><div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px">${lab('Most used deck', 18)}${lab(many(d.n, 'match', 'matches') + ', ' + d.W + '–' + d.L + ' record', 18, W0, 'letter-spacing: 0.3px')}</div>${grid(3, d.combos.map((c) => comboArt(c, o)).join(''))}</div>` : '')
      + `<div>${lab('Most used combos', 14, GO, 'margin-bottom: 8px')}${table([['Combo', 44, 'left'], ['Decks', 13, 'right'], ['Battles', 14, 'right'], ['Win %', 15, 'right'], ['PPB', 14, 'right']], few.map((c) => [c.name, String(c.decks), String(c.n), pct1(c.w / c.n), ppb(c.ppb)]), 3)}${body('One deck is one match you brought the combo to.', 13, MU, 'margin-top: 8px')}</div>`
      + top.map(bars).join(''));
  }

  function league(R, o) {
    const st = R.st, f = R.f;
    const strip = (l, k, show) => { const s = st(k), x = s.pos === null ? null : s.pos * 100; return `<div style="display: grid; grid-template-columns: 200px minmax(0, 1fr) 150px; align-items: center; gap: 18px"><div>${lab(l, 17, W0, 'letter-spacing: 0.3px')}${body('Average player: ' + pct0(s.avg), 13, MU, 'margin-top: 2px')}</div><div style="position: relative; height: 6px; border-radius: 3px; background: rgba(169,177,214,0.22)"><div style="position: absolute; left: 50%; top: -5px; width: 2px; height: 16px; background: ${MU}"></div>${x === null ? '' : `<div style="position: absolute; left: calc(${x.toFixed(1)}% - 9px); top: -6px; width: 18px; height: 18px; border-radius: 50%; background: ${GO}"></div>`}</div><div style="text-align: right">${big(s.value === null ? 'None yet' : show(s.value), 24)}${s.top !== null && s.top <= 50 ? lab('Top ' + s.top + '%', 14, GO, 'margin-top: 4px; letter-spacing: 0.3px') : ''}</div></div>`; };
    const wire = st('wire');
    return page(o, 3, 'You Against The League', 'Percentiles and combos',
      `<div style="${BAND}; padding: 22px 20px"><div style="display: flex; flex-direction: column; gap: 12px">${strip('Match win %', 'matches', pct1)}${strip('Set win %', 'sets', pct1)}${strip('Battle win %', 'battles', pct1)}${strip('Comeback %', 'comeback', pct1)}${strip('Xtremes, % of your wins', 'xtreme', pct1)}</div>${body('Comeback % is how often you still won a set after falling 2 or more points behind.', 13, MU, 'margin-top: 18px')}</div>`
      + `<div>${lab("Your combo vs. everyone's", 14, GO, 'margin-bottom: 10px')}${R.shared.length ? table([['Combo', 40, 'left'], ['Your battles', 14, 'right'], ['Your PPB', 14, 'right'], ["Everyone else's", 17, 'right'], ['Difference', 15, 'right']], R.shared.map((c) => [c.name, String(c.n), [signed(c.ppb), W0], [signed(c.theirs), MU], ppb(c.gap)]), 6) : body('Nobody else used your combos enough to compare.', 14, MU)}</div>`
      + body("Your most used combos, next to every other player's battles with the same combo.", 13)
      + `<div style="${BAND}; padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; gap: 24px"><div>${lab('Sets that ended 4–3', 14)}${body(cap(wire, (x) => pct0(x) + ' won'), 14, W0, 'margin-top: 8px')}</div>${big(f.wireW + '–' + f.wireL, 64)}</div>`);
  }

  function versus(R, o) {
    const boss = (l, c, x, tie) => `<div style="${BAND}; padding: 16px 18px">${lab(l, 20, c)}${x ? `<div style="margin-top: 12px">${comboArt(x.name, o)}</div><div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px"><div>${big(signed(-x.ppb), 44, c)}${lab('PPB against you', 14, W0, 'margin-top: 4px; letter-spacing: 0.3px')}</div><div style="text-align: right">${big(x.w + '–' + x.l, 32)}${body('Your record in ' + x.n + ' battles', 13, MU, 'margin-top: 6px')}</div></div>${tie ? body(tie, 13, MU, 'margin-top: 10px') : ''}` : body('You have not met enough combos ' + MIN_FACED + ' or more times yet.', 14, MU, 'margin-top: 12px')}</div>`;
    const cols = [['Combo faced', 50, 'left'], ['Record', 16, 'left'], ['Battles', 17, 'right'], ['PPB', 17, 'right']];
    const also = (l, c, x) => `<div>${x.length ? lab(l, 14, c, 'margin-bottom: 8px') + table(cols, x.map((r) => [r.name, r.w + '–' + r.l, String(r.n), ppb(r.ppb)]), 4) : ''}</div>`;
    const src = (t) => t && o.pics && o.pics[t.kind + '|' + t.name];
    const pic = (name) => { const [lead, bit] = o.sideTiles(name); return `<div style="position: relative; width: 46px; height: 46px">${src(lead) ? `<img src="${esc(src(lead))}" alt="" style="width: 44px; height: 44px; object-fit: contain; display: block">` : '<div style="width: 44px; height: 44px; border-radius: 50%; border: 2px dashed rgba(169,177,214,0.35); box-sizing: border-box"></div>'}${src(bit) ? `<img src="${esc(src(bit))}" alt="" style="position: absolute; right: -3px; bottom: -5px; width: 24px; height: 24px; object-fit: contain">` : ''}</div>`; };
    const edge = (l, c, x, why, near) => { const col = 'display: grid; grid-template-columns: 98px minmax(0, 1fr) 42px 42px; gap: 7px; align-items: center', num = (v, k) => big(signed(v), 21, k, 'text-align: right');
      return `<div>${lab(l, 20, c)}${body(!x.list.length ? 'None yet. Next season is wide open.' : x.near ? near : why + (x.byBlade ? ' Any bit.' : ''), 13, MU, 'margin-top: 4px')}${x.list.length ? `<div style="${col}; margin-top: 8px"><span></span><span></span>${lab('You', 14, MU, 'text-align: right; letter-spacing: 0.3px')}${lab('Others', 14, MU, 'text-align: right; letter-spacing: 0.3px')}</div>` : ''}${x.list.map((e, i) => `<div style="${col}; padding: 8px 0; ${i ? 'border-top: 1px solid rgba(169,177,214,0.18)' : ''}"><div style="display: flex; gap: 6px">${pic(e.a)}${pic(e.foe)}</div><div style="min-width: 0">${lab(e.a, 17, W0, 'letter-spacing: 0.2px', true)}${lab('vs. ' + e.foe, 17, W0, 'letter-spacing: 0.2px', true)}${body(e.w + '–' + e.l + ' record', 12, MU)}</div>${num(e.ppb, c)}${num(e.theirs, W0)}</div>`).join('')}</div>`; };
    const N = R.nemesis, E = R.freebie, two = (x, gap) => `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${gap}px">${x}</div>`;
    return page(o, 4, 'Your Matchups', 'What you beat, and what beats you',
      two(boss('Nemesis', RO, N, N && N.ppb >= 0 ? 'The toughest you met, and you still held your own.' : '') + boss('Freebie', GR, E, E && E.ppb <= 0 ? 'The closest you have to an easy one so far.' : ''), 14)
      + (R.hard.length || R.easy.length ? two(also('Also hard to face', RO, R.hard) + also('Also good to face', GR, R.easy), 28) : '')
      + two(edge('Potential Weakness', RO, R.weak, 'Others come out ahead here. You haven\'t yet.', 'Where you trail everyone else the most.') + edge('Overcomers', GR, R.over, 'Others come out behind here. You come out ahead.', "Where you beat everyone else's PPB the most."), 28)
      + body('Numbers are PPB (points won minus points lost, per battle). Others means every battle by other players in the same matchup. Ratchets are combined.' + (R.often ? ' Nemesis and Freebie are combos you faced ' + MIN_BOSS + ' or more times, and the lists under them ' + MIN_FACED + ' or more.' : ' Combos listed are ones you faced ' + MIN_FACED + ' or more times.'), 13));
  }

  function rivals(R, o) {
    const S = o.Z.S, dash = (n) => (n > 0 ? '+' : n < 0 ? '–' : '') + Math.abs(n);
    const feat = (l, n, rec, a, b, c) => `<div style="${BAND}; padding: 18px 18px 16px">${lab(l, 14, c)}${big(n, 34, W0, 'margin-top: 10px', 'div', true)}${big(rec, 58, c, 'margin-top: 14px')}${body(a, 14, W0, 'margin-top: 12px')}${body(b, 14, MU, 'margin-top: 4px')}</div>`;
    const v = R.rival, a = R.fav, u = R.owed, cards = [];
    if (v) cards.push(feat('Your rival', v.name, v.W + '–' + v.L, (v.W === v.L ? 'All square' : v.W > v.L ? 'You lead' : 'They lead') + ' after ' + many(v.n, 'battle'), 'Met at ' + many(v.ev, 'event'), GO));
    if (a) cards.push(feat('Favorite opponent', a.name, a.W + '–' + a.L, dash(a.pts) + ' points across ' + many(a.n, 'battle'), a.pts >= Math.max(...R.opps.map((x) => x.pts)) ? 'Your best score against one player' : 'One of your best scores against a player', GR));
    if (u) cards.push(feat('Unfinished business', u.name, u.W + '–' + u.L, (u.L - u.W === 1 ? 'One win' : word(u.L - u.W).replace(/^./, (x) => x.toUpperCase()) + ' wins') + ' away from even', 'Your next match to look forward to', MU));
    const rows = R.opps.slice(0, 10).map((x) => [x.name, x.W + '–' + x.L, x.w + ' of ' + x.n, [dash(x.pts), x.pts > 0 ? GR : x.pts < 0 ? RO : W0], '', x.last ? (x.last.res === 'W' ? 'Won ' : x.last.res === 'L' ? 'Lost ' : 'Tied ') + x.last.W + '–' + x.last.L + ', ' + S.short(x.last.event) : '']);
    return page(o, 5, 'Head To Head', many(R.opps.length, 'different opponent'),
      grid(3, tile('Opponents faced', R.opps.length) + tile('Beaten at least once', R.opps.filter((x) => x.W).length) + tile('Never lost to', R.opps.filter((x) => !x.L).length)) + (cards.length ? grid(3, cards.join('')) : '')
      + `<div>${lab('Players you met most', 14, GO, 'margin-bottom: 8px')}${table([['Opponent', 25, 'left'], ['Matches', 12, 'left'], ['Battles won', 17, 'left'], ['Points +/–', 13, 'right'], ['', 4, 'left'], ['Last meeting', 29, 'left']], rows, 5)}</div>`
      + body('Matches are wins first, then losses. Points +/– is set points scored minus set points given up.', 13));
  }

  function highlights(R, o) {
    const h = R.moments, pc = (x) => Math.max(1, Math.round(x.share * 100)) + '%';
    if (!h.length) return page(o, 6, 'Season Highlights', 'Your rarest moments', body('No highlights yet. They start with a comeback, a big win or a win streak.', 19, W0));
    return page(o, 6, 'Season Highlights', h.length === 1 ? 'Your rarest moment' : 'Your ' + word(h.length) + ' rarest moments',
      `<div style="${BAND}; padding: 26px 28px 28px">${lab((h[0].share <= 0.25 ? 'Only ' : '') + pc(h[0]) + ' of players ' + KINDS[h[0].kind][1], 20, GO, 'letter-spacing: 0.5px')}${big(h[0].title, 68, W0, 'margin-top: 12px', 'div', true)}${body(h[0].text, 19, W0, 'margin-top: 16px; max-width: 600px')}</div>`
      + `<div style="display: flex; flex-direction: column">${h.slice(1).map((x, i) => `<div style="display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 20px; padding: 18px 0; ${i ? 'border-top: 1px solid rgba(169,177,214,0.18)' : ''}"><div>${big(pc(x), 38, GO)}${lab('of players ' + KINDS[x.kind][1], 16, GO, 'margin-top: 4px; letter-spacing: 0.3px')}</div><div style="min-width: 0">${big(x.title, 34, W0, '', 'div', true)}${body(x.text, 16, MU, 'margin-top: 8px')}</div></div>`).join('')}</div>`);
  }

  const GROUPS = [['Clutch', { comeback: 'Sets won from 2+ down', brink: 'Sets won from 0–3 and a set down', iceCold: 'Won of sets that ended 4–3', decider: 'Won of three-set matches' }],
    ['Finishes', { xtreme: 'Of your wins were Xtremes', over: 'Of your wins were Overs', burst: 'Of your wins were Bursts', spin: 'Of your wins were Spins' }],
    ['Hot streaks', { unstoppable: 'Battle wins in a row', onFire: 'Match wins in a row', flawless: 'Matches won without giving up a point' }],
    ['Rivals', { giant: 'Players beaten from the top 25%', social: 'Different opponents beaten', revenge: 'Players beaten after losing to them' }],
    ['Decks', { loyalist: 'Matches with the same deck', mad: 'Different combos used', oneOfOne: 'Battles with combos only you used' }],
    ['Season', { topFinish: 'Best place at an event', century: 'Battle wins', iron: 'Events entered' }]];
  const RATES = ['iceCold', 'decider', 'xtreme', 'over', 'burst', 'spin'];
  const MEDAL = { gold: ['Gold', '#F2C14E', '#F2C14E'], silver: ['Silver', '#C9D2EE', '#C9D2EE'], bronze: ['Bronze', '#C98A5A', '#DDA173'] };

  // The lowest value that still earns a medal, worked out from the medals the players were given.
  function cutoff(Z, key, medal) {
    const rank = ['gold', 'silver', 'bronze'], ok = Z.pool.map((k) => Z.stats.players.get(k)).filter((p) => p.badges.some((b) => b.key === key && rank.indexOf(b.medal) <= rank.indexOf(medal))).map((p) => p.badgeValues[key]);
    return key === 'topFinish' ? Math.max(...ok) : Math.min(...ok);
  }
  function badges(R, o) {
    const show = (k, v) => (RATES.includes(k) ? pct0(v) : k === 'topFinish' ? place(v) : String(v)), all = [];
    const medal = (c, v) => `<div style="flex: none; width: 68px; height: 68px; clip-path: polygon(50% 0, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%); background: ${c}; display: flex; align-items: center; justify-content: center; ${BC}; font-weight: 800; font-size: ${v.length < 3 ? 27 : v.length < 4 ? 22 : 19}px; line-height: 1; color: ${BG}">${esc(v)}</div>`;
    const rows = GROUPS.map(([name, what]) => {
      const got = R.p.badges.filter((b) => what[b.key]).slice(0, 3);   // already in order: best medal, then best standing
      if (!got.length) return '';
      return `<div style="border-top: 1px solid rgba(169,177,214,0.25); padding-top: 11px; height: 122px; box-sizing: border-box">${lab(name, 16, GO, 'margin-bottom: 5px')}<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px">${got.map((b) => {
        all.push(b.medal);
        const [word_, fill, ink] = MEDAL[b.medal], c = cutoff(o.Z, b.key, b.medal);
        return `<div style="display: flex; gap: 11px; align-items: center">${medal(fill, show(b.key, R.p.badgeValues[b.key]))}<div style="min-width: 0">${big(b.name, 21, W0, '', 'div', true)}${body(what[b.key], 13, MU, 'margin-top: 4px; line-height: 1.3')}${lab(word_ + ': ' + (b.key === 'topFinish' ? place(c) + (c === 1 ? '' : ' or better') : show(b.key, c) + '+'), 16, ink, 'margin-top: 5px; letter-spacing: 0.2px')}</div></div>`;
      }).join('')}</div></div>`;
    }).join('');
    const n = (m) => all.filter((x) => x === m).length, kick = ['gold', 'silver', 'bronze'].filter(n).map((m) => n(m) + ' ' + m).join(', ');
    return page(o, 7, 'Badges', kick || 'Your season medals',
      (rows ? `<div style="display: flex; flex-direction: column; gap: 4px">${rows}</div>` : body('No medals this season. They start at the top 50% of players in a stat.', 19, W0))
      + body('Your best three in each group. Gold is the top 15% of players this season, silver the top 30%, bronze the top 50%. The Finishes badges leave out wins by Own Finish.', 13));
  }

  const PAGES = [overview, played, league, versus, rivals, highlights, badges];
  // o: { Z, season, logo, date(ms), finish(event, key), parts(combo), sideTiles(name) -> [blade piece, bit] for a matchup name, pics }
  function pages(R, o) {
    const x = { ...o, name: R.p.name };
    return PAGES.map((f) => f(R, x));
  }

  // The pictures the pages need: [{ name, kind }].
  function pictures(R, parts, sideTiles) {
    const seen = new Map();
    const add = (t) => { if (t && t.name) seen.set(t.kind + '|' + t.name, t); };
    [...(R.deck ? R.deck.combos : []), ...[R.nemesis, R.freebie].filter(Boolean).map((c) => c.name)].forEach((c) => parts(c).tiles.forEach(add));
    [...R.weak.list, ...R.over.list].forEach((e) => { sideTiles(e.a).forEach(add); sideTiles(e.foe).forEach(add); });
    return [...seen.entries()].map(([id, t]) => ({ id, name: t.name, kind: t.kind }));
  }

  // Call once the pages are on screen and the lettering is loaded. Shrinks one-line text that is too wide, then any page that is too tall.
  function fit(el) {
    el.querySelectorAll('[data-fit]').forEach((n) => {
      let s = parseFloat(getComputedStyle(n).fontSize); const least = s * 0.55;
      while (n.scrollWidth > n.clientWidth + 0.5 && s > least) { s -= 0.5; n.style.fontSize = s + 'px'; }
    });
    el.querySelectorAll('.sr-body').forEach((b) => {
      const n = b.firstElementChild;
      for (let k = 1; k > 0.6 && n.scrollHeight > n.clientHeight + 1; ) { k -= 0.02; n.style.width = 100 / k + '%'; n.style.height = 100 / k + '%'; n.style.transformOrigin = '0 0'; n.style.transform = 'scale(' + k + ')'; }
    });
  }

  // Event names as shown on the pages: no date in front, and no host name. "12/19 GalaXy Games: Sagittarius Cup" becomes
  // "Sagittarius Cup". A long name with a subtitle keeps the part before the colon. Staff can type their own in the tab.
  function shortEvent(name) {
    const t = String(name).trim().replace(/^\d{1,2}\/\d{1,2}(\/\d{2,4})?\s+/, '').replace(/^(galaxy games|aye bey bee)\s*:\s*/i, '');
    const i = t.indexOf(': ');
    return (t.length > 28 && i > 3 && t.slice(0, i).trim()) || t || String(name).trim();
  }

  const CSS = '.sr-t{border-collapse:separate;border-spacing:0}.sr-t tbody tr:last-child td,.sr-t tbody tr:last-child th{border-bottom:0}.sr-t th,.sr-t td{vertical-align:middle}';
  root.NCBLSeason = { season, report, pages, pictures, fit, shortEvent, battles, facts, CSS };
})(typeof window !== 'undefined' ? window : globalThis);
