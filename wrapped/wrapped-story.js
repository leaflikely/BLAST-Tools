/* YEAR WRAPPED, part 1: works out what each card says for one player. The events passed in decide the range (all of a calendar year). No drawing here.
   Uses the Season Report's counting (NCBLSeason) and the Cards tab's stats, so the numbers always agree.
   Every choice below is a fixed rule: the same events always give the same Wrapped. */
(function (root) {
  const FIN = [['Spin Finish', 'Spin', 'spin'], ['Over Finish', 'Over', 'over'], ['Burst Finish', 'Burst', 'burst'], ['Xtreme Finish', 'Xtreme', 'xtreme']];
  const MIN_SIGN = 3;     // wins by a finish before it can be the signature
  const MIN_DAY = 15;     // battles at an event before it can be the best day
  const MIN_TARGET = 10;  // battles against a blade before it can be the favorite target
  const low = (v) => String(v == null ? '' : v).trim().toLowerCase();
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  const tally = (list, of) => { const m = new Map(); list.forEach((x) => { const k = of(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };

  // Every set, with the running score after each battle: only the match card needs this.
  function sets(battles) {
    const m = new Map();
    battles.forEach((b) => {
      const id = b.match + '|||' + b.set;
      if (!m.has(id)) m.set(id, { match: b.match, event: b.event, no: b.set, ts: b.ts, who: b.who, steps: [], score: {}, done: '' });
      const s = m.get(id), w = b.who[b.win];
      if (s.done || !s.who.includes(w)) return;
      s.score[w] = Math.min(4, (s.score[w] || 0) + b.pts);
      s.steps.push({ w, pts: b.pts, fin: b.fin, combo: b.combo[b.win], score: { ...s.score } });
      if (s.score[w] >= 4) s.done = w;
    });
    return [...m.values()].filter((s) => s.done);
  }

  // Z = NCBLSeason.season(...). tools: { battles, parts(combo) -> cd_parts, finish(event, key), kinds: wording of the highlights }
  function wrapped(Z, tools) {
    const all = tools.battles, S = Z.S, everySet = sets(all), lead = (c) => tools.parts(c).lead || c;
    const combos = new Map(Z.pool.map((k) => { const l = Z.F.get(k).log.filter((b) => b.mine), n = l.length; return [k, new Map(tally(l, (b) => b.mine).map(([c, k]) => [c, k / n]))]; }));

    return function story(key) {
      const R = root.NCBLSeason.report(Z, key), p = R.p, f = R.f, log = f.log, out = { name: p.name, events: R.mine.length };
      out.first = R.mine[0].first; out.last = R.mine[R.mine.length - 1].first;

      // 1 + 2. The whole year, one entry per battle in the order they were played.
      // dots: how each battle ended (1 spin, 2 over, 3 burst, 4 xtreme, 5 own finish or launch error). wins: 1 if they won it.
      out.battles = { n: log.length, won: f.wins, matches: f.matches.length, dots: log.map((b) => FIN.findIndex((x) => x[0] === b.fin) + 1 || 5).join(''), wins: log.map((b) => +b.won).join('') };

      // 3. Guess your most used combo. The wrong answers are the player's own second and third.
      const c = R.combos;
      out.guess = { answer: c[0].name, n: c[0].n, w: c[0].w, decks: c[0].decks, count: c.length, options: c.slice(0, 3).map((x) => x.name).sort() };

      // 4. Eras: the blade used most at each event. The same blade at back-to-back events is one era.
      const eras = R.mine.map((e) => { const l = log.filter((b) => b.event === e.name && b.mine), t = tally(l, (b) => lead(b.mine))[0]; return { event: S.short(e.name), ts: e.first, blade: t[0], n: t[1], of: l.length }; });
      out.eras = { list: eras, runs: eras.filter((e, i) => !i || eras[i - 1].blade !== e.blade).length, blades: new Set(eras.map((e) => e.blade)).size };

      // 5. Signature finish: the finish where the player's share of wins ranks highest in the league.
      const fins = FIN.map(([name, short, k]) => ({ name, short, n: f.fin[name] || 0, pos: Z.standing(key, k).pos, share: (f.fin[name] || 0) / f.wins }));
      out.finish = { list: fins, top: fins.filter((x) => x.n >= MIN_SIGN).sort((a, b) => b.pos - a.pos || b.n - a.n)[0] || fins.slice().sort((a, b) => b.n - a.n)[0] };

      // 6. Best day: highest battle win % at one event. A losing day is told by its wins alone.
      const days = R.mine.map((e) => { const l = log.filter((b) => b.event === e.name); let run = 0, best = 0; l.forEach((b) => { run = b.won ? run + 1 : 0; best = Math.max(best, run); });
        const x = p.events.get(e.name), fin = tools.finish(e.name, key); return { event: S.short(e.name), date: e.first, n: l.length, w: l.filter((b) => b.won).length, run: best, W: x.matchW, L: x.matchL, place: fin.missing ? null : fin.place, of: fin.of || null, dots: l.map((b) => +b.won).join('') }; });
      const big = days.filter((d) => d.n >= MIN_DAY);
      out.day = (big.length ? big : days).slice().sort((a, b) => b.w / b.n - a.w / a.n || b.w - a.w)[0];

      // 7. The match: one they won after losing a set, with the biggest deficit turned around in a set they won; then one where they lost the first set; then the longest, then the latest.
      const played = f.matches.filter((m) => m.res === 'W').map((m) => {
        const mine = everySet.filter((x) => x.match === m.id).sort((a, b) => a.no - b.no);
        return { foe: S.name(m.opp), event: S.short(m.event), ts: m.ts, W: m.W, L: m.L, behind: Math.max(...m.sets.filter((x) => x.won).map((x) => x.behind)), n: m.n,
          sets: mine.map((x) => ({ won: x.done === key, my: x.score[key] || 0, their: x.score[m.opp] || 0, steps: x.steps.map((y) => ({ me: y.w === key, fin: FIN.findIndex((z) => z[0] === y.fin) + 1 || 5, pts: y.pts })) })) };
      });
      out.match = played.sort((a, b) => (b.L > 0) - (a.L > 0) || b.behind - a.behind || (b.sets[0].won === false) - (a.sets[0].won === false) || b.n - a.n || b.ts - a.ts)[0] || null;

      // 8. The rarest moment, by the Season Report's highlight rules, leaving out the two kinds that have their own card.
      // Nothing may compare one event's results with another's ('leap'): Leaf finds that varies too much to be helpful.
      const m = Z.moments(key, ['leap']).filter((x) => x.kind !== 'comeback' && x.kind !== 'bestday')[0];
      out.moment = m ? { title: m.title, text: m.text, share: m.share, means: tools.kinds[m.kind][1] } : null;

      // 9. Everyone they faced, and the rival (Season Report rule: most events, then closest record, then most battles).
      const v = R.rival, met = all.filter((b) => b.who.includes(key) && b.who.includes(v.key));
      const against = (k) => (tally(met, (b) => { const c = b.combo[b.who.indexOf(k)]; return c && lead(c); })[0] || [''])[0];   // the blade each brought most when they met
      out.people = { list: R.opps.map((o) => [o.name, o.n]), rival: { name: v.name, W: v.W, L: v.L, n: v.n, ev: v.ev, blade: against(key), theirs: against(v.key) } };

      // 10. Blader twin: whose share of battles with each full combo overlaps the most.
      const mine = combos.get(key), over = (k) => sum([...mine].map(([c, s]) => Math.min(s, combos.get(k).get(c) || 0)));
      const twin = Z.pool.filter((k) => k !== key).map((k) => [k, over(k)]).sort((a, b) => b[1] - a[1])[0], his = combos.get(twin[0]);
      out.twin = { name: S.name(twin[0]), overlap: twin[1], met: R.opps.some((o) => o.key === twin[0]), own: [...mine].slice(0, 3),
        shared: [...mine].filter(([c]) => his.has(c)).map(([c, s]) => [c, s, his.get(c)]).sort((a, b) => Math.min(b[1], b[2]) - Math.min(a[1], a[2])).slice(0, 3) };

      // 11. Play style title, from the Cards tab, with the number behind it.
      const decks = tally(f.matches, (x) => x.deck), T = p.styleParts;
      out.style = p.style ? { title: p.style[0], sub: p.style[1], spin: T.spin, aggro: T.aggro, loyal: T.loyal, mad: T.mad, deck: decks[0][1] } : null;

      // 12. Parts bin: every blade, ratchet and bit they battled with, most used first.
      const mineParts = log.filter((b) => b.mine).map((b) => tools.parts(b.mine));
      out.bin = { blade: tally(mineParts, (x) => x.lead), ratchet: tally(mineParts, (x) => x.ratchet), bit: tally(mineParts, (x) => x.bit) };

      // 13. Favorite target: the blade they beat most often. Only shown when they won more than half.
      const faced = new Map();
      log.forEach((b) => { if (!b.theirs) return; const n = lead(b.theirs), x = faced.get(n) || { blade: n, w: 0, n: 0 }; x.n++; if (b.won) x.w++; faced.set(n, x); });
      const best = [...faced.values()].filter((x) => x.n >= MIN_TARGET).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0];
      out.target = best && best.w * 2 > best.n ? best : null;
      return out;
    };
  }
  root.NCBLWrappedStory = wrapped;
})(typeof window !== 'undefined' ? window : globalThis);
