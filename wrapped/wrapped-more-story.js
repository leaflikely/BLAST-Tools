/* YEAR WRAPPED: the numbers behind the slides that open up (wrapped-more.js draws them).
   Same inputs as wrapped-story.js. s = the story that file made for the same player. Fixed rules, no drawing here. */
(function (root) {
  const FIN = ['Spin Finish', 'Over Finish', 'Burst Finish', 'Xtreme Finish'], MIN_TARGET = 10, MIN_PREY = 5;
  const count = (list, of) => { const m = new Map(); list.forEach((x) => { const k = of(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  const best = (list) => { let run = 0, top = 0; list.forEach((won) => { run = won ? run + 1 : 0; top = Math.max(top, run); }); return top; };

  root.NCBLWrappedMoreStory = function (Z, tools) {
    const all = tools.battles, S = Z.S, cache = new Map(), parts = (c) => { if (!cache.has(c)) cache.set(c, tools.parts(c)); return cache.get(c); }, lead = (c) => parts(c).lead || c;
    const shares = new Map(Z.pool.map((k) => { const m = new Map(count(Z.F.get(k).log, (b) => b.mine)), n = [...m.values()].reduce((a, b) => a + b, 0); return [k, new Map([...m].map(([c, x]) => [c, x / n]))]; }));
    const styled = Z.pool.map((k) => Z.stats.players.get(k)).filter((p) => p.styleParts);

    return function (key, s) {
      const f = Z.F.get(key), log = f.log, mine = all.filter((b) => b.who.includes(key)), out = {};
      const side = (b) => b.who.indexOf(key), won = (b) => b.who[b.win] === key;

      // The most used combo, piece by piece.
      const top = s.guess.answer, with_ = mine.filter((b) => b.combo[side(b)] === top), pieces = parts(top).tiles.filter((t) => t.name);
      const prey = count(with_, (b) => { const c = b.combo[1 - side(b)]; return c && lead(c); }).map(([blade, n]) => ({ blade, n, w: with_.filter((b) => won(b) && lead(b.combo[1 - side(b)] || '-') === blade).length })).filter((x) => x.n >= MIN_PREY && x.w * 2 > x.n).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0] || null;
      const ends = count(with_.filter(won), (b) => FIN.includes(b.fin) && b.fin)[0];
      out.build = { combo: top, n: with_.length, w: with_.filter(won).length, run: best(with_.map(won)), ppb: with_.reduce((a, b) => a + (won(b) ? b.pts : -b.pts), 0) / with_.length, events: new Set(with_.map((b) => b.event)).size, matches: new Set(with_.map((b) => b.match)).size, prey, ends: ends || null,
        pieces: pieces.map((t) => ({ name: t.name, kind: t.kind, n: mine.filter((b) => { const c = b.combo[side(b)]; return c && parts(c).tiles.some((x) => x.kind === t.kind && x.name === t.name); }).length })) };

      // For each finish: every player's share of wins that ended that way (always in the same player order), and the combo that got this player most of them.
      const others = Z.pool.filter((k) => k !== key && Z.F.get(k).wins);
      out.league = FIN.map((fin) => { const share = (k) => { const x = Z.F.get(k); return (x.fin[fin] || 0) / x.wins; }, list = others.map((k) => +share(k).toFixed(4)), me = share(key);
        return { fin, list, me, n: f.fin[fin] || 0, avg: (list.reduce((a, b) => a + b, 0) + me) / (list.length + 1), below: list.filter((x) => x < me - 1e-4).length / list.length, by: count(log.filter((b) => b.won && b.fin === fin), (b) => b.mine)[0] || null }; });

      // Every blade beaten more often than not, over 10 or more battles.
      const faced = new Map();
      log.forEach((b) => { if (!b.theirs) return; const n = lead(b.theirs), x = faced.get(n) || { blade: n, w: 0, n: 0 }; x.n++; if (b.won) x.w++; faced.set(n, x); });
      const hits = [...faced.values()].filter((x) => x.n >= MIN_TARGET && x.w * 2 > x.n).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n);
      out.hits = { list: hits.slice(0, 7), total: hits.length, by: s.target ? count(log.filter((b) => b.won && b.theirs && lead(b.theirs) === s.target.blade), (b) => b.mine)[0] || null : null };

      // The best event, match by match.
      const e = Z.events.find((x) => S.short(x.name) === s.day.event && x.first === s.day.date);
      out.road = f.matches.filter((m) => m.event === e.name).map((m) => ({ foe: S.name(m.opp), W: m.W, L: m.L, res: m.res, w: m.wins }));

      // Every match against the rival, battle by battle.
      const v = Z.pool.concat([...Z.stats.players.keys()]).find((k) => S.name(k) === s.people.rival.name), met = mine.filter((b) => b.who.includes(v));
      const ms = f.matches.filter((m) => m.opp === v);
      out.meet = { list: ms.map((m) => { const l = met.filter((b) => b.match === m.id); return { event: S.short(m.event), ts: m.ts, W: m.W, L: m.L, res: m.res, dots: l.map((b) => FIN.indexOf(b.fin) + 1 || 5).join(''), wins: l.map((b) => +won(b)).join('') }; }),
        me: (count(met.filter(won), (b) => FIN.includes(b.fin) && b.fin)[0] || [''])[0], them: (count(met.filter((b) => !won(b)), (b) => FIN.includes(b.fin) && b.fin)[0] || [''])[0] };

      // Twin: the combos only one of the two used, beside the shared ones.
      const t = Z.pool.find((k) => k !== key && S.name(k) === s.twin.name), a = shares.get(key), b = shares.get(t);
      const only = (x, y) => [...x].filter(([c]) => !y.has(c)).slice(0, 2).map(([c]) => c), both = [...a].filter(([c]) => b.has(c));
      out.venn = { me: only(a, b), them: only(b, a), both: both.sort((x, y) => Math.min(y[1], b.get(y[0])) - Math.min(x[1], b.get(x[0]))).slice(0, 2).map(([c]) => c), nMe: a.size - both.length, nThem: b.size - both.length, nBoth: both.length };

      // Where the player stands on each of the five play styles (0 = last, 1 = first). Same maths as cd_styles.
      const p = Z.stats.players.get(key);
      out.styles = p.styleParts ? Object.keys(tools.styles).map((k) => { const x = p.styleParts[k], n = styled.length - 1; return [tools.styles[k][0], (styled.filter((q) => q.styleParts[k] < x).length + (styled.filter((q) => q.styleParts[k] === x).length - 1) / 2) / n]; }) : null;
      return out;
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
