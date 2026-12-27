/* NCBLAST RESHOOT (called Wrapped until 2026-12-27; the code keeps the old name), part 2: draws the cards from a story (wrapped-story.js) and runs the tapping.
   Sizes are in cqw (hundredths of the card's width), so a card looks the same on any screen. */
(function (root) {
  const INK = '#15110F', RED = '#FF3B2B', YEL = '#FFD02B', BLU = '#2A3CF5', PNK = '#FF9ACB', MNT = '#27D3A0', WHT = '#FFFFFF';
  const DOT = ['', '#5B8CFF', YEL, PNK, RED, WHT];                       // spin, over, burst, xtreme, own finish or launch error
  const WIN = '#2BE07F', LOSS = '#FF3B2B';
  const STYLE = { SURVIVOR: MNT, 'COMBO KILLER': RED, TACTICIAN: BLU, LOYALIST: PNK, 'MAD SCIENTIST': YEL };
  const lightText = (c) => c === BLU || c === INK || c === RED;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'], word = (n) => WORDS[n] || String(n);
  const name = (c) => esc(c).replace(/\d+-\d+/g, '<span class="nb">$&</span>');   // a ratchet never breaks over two lines
  const many = (n, one, more) => n + ' ' + (n === 1 ? one : more || one + 's'), pct = (v) => Math.round(v * 100) + '%';
  const place = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
  const title = (t) => t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const month = (ms) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'long' }), day = (ms) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'long', day: 'numeric' });
  const count = (from, to) => `<span data-from="${from}" data-to="${to}">${to}</span>`;   // runs from one number to the other when its card opens
  const rings = (x, y, c) => `<svg class="rings" aria-hidden="true" viewBox="0 0 90 160" preserveAspectRatio="none">${[22, 34, 47, 61, 76, 92].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${i % 2 ? 0.5 : 2.6}" opacity="${0.26 - i * 0.03}" style="--i:${i};transform-origin:${x}px ${y}px"/>`).join('')}</svg>`;

  // The year as one long spin trail: first battle in the middle, last battle on the outside.
  // The inside of a dot is how the battle ended, the ring around it is who won.
  function trail(B, hole = 0) {   // hole = radius kept empty in the middle, for a picture
    const n = B.dots.length, many = n > 450, skip = Math.max(4, n * hole * hole / (94 * 94 - hole * hole)), turn = (i) => Math.sqrt(9 * (i + skip)), gap = 94 / turn(n), size = Math.min(4.6, gap * 2);   // gap = how far the trail moves out per radian
    return `<svg class="trail${many ? ' wide' : ''}" aria-hidden="true" viewBox="-100 -100 200 200">${[...B.dots].map((d, i) => { const a = turn(i), r = gap * a, x = (r * Math.cos(a)).toFixed(1), y = (r * Math.sin(a)).toFixed(1);
      return `<g style="--i:${(i / n).toFixed(3)}"><circle cx="${x}" cy="${y}" r="${(size * 0.64).toFixed(2)}" fill="${DOT[d]}"/><circle cx="${x}" cy="${y}" r="${(size * 0.9).toFixed(2)}" fill="none" stroke="${B.wins[i] === '1' ? WIN : LOSS}" stroke-width="${(size * 0.2).toFixed(2)}"/></g>`; }).join('')}</svg>`;
  }

  // Left-spin blades turn counterclockwise, as they do in the game (Leaf, 2026-12-27). Every other blade turns clockwise.
  const LEFT_SPIN = ['cobaltdragoon', 'meteordragoon', 'lusterdragoon', 'lightningldrago', 'dragoonstorm'], spinsLeft = (n) => LEFT_SPIN.includes(String(n).toLowerCase().replace(/[^a-z]/g, ''));

  // The pieces every card shares: a part picture, a combo's main piece, and a whole combo.
  function kit(o) {
    const pic = (name, kind = 'blade') => { const src = o.pic(kind, name); return src ? `<img${kind !== 'ratchet' && kind !== 'bit' && spinsLeft(name) ? ' class="ccw"' : ''} src="${esc(src)}" alt="${esc(name)}">` : `<i class="nopic">${esc(name)}</i>`; };
    const lead = (combo) => { const t = o.parts(combo); return t.find((x) => x.kind === 'blade' || x.kind === 'main') || t[0]; };
    const combo = (name) => { const l = lead(name), rest = o.parts(name).filter((t) => t.kind !== l.kind || t.name !== l.name); return `<div class="combo"><div class="lead">${pic(l.name, l.kind)}</div>${rest.map((t) => `<div class="bit">${pic(t.name, t.kind)}</div>`).join('')}</div>`; };
    return { pic, lead, combo };
  }

  // o: { year, parts(combo) -> [{ kind, name }], pic(kind, name) -> picture address, logo }
  function cards(s, o) {
    const { pic, lead, combo } = kit(o);
    const list = [], add = (id, bg, html, rule) => list.push({ id, bg, ink: lightText(bg) ? WHT : INK, html, rule });
    const main = lead(s.guess.answer), G = s.guess, D = s.day, C = s.match, P = s.people, T = s.twin, Y = s.style, F = s.finish;

    add('start', INK, `<div class="burst"></div>${rings(45, 74, WHT)}<h2 class="fit huge">${esc(s.name)}</h2><button class="launch" data-next aria-label="Launch your year"><span class="disc">${o.cover}</span></button><div class="foot"><p class="big">${esc(o.year)} NCBLAST Reshoot</p><p>3, 2, 1...</p></div>`,
      'Pegasus Blast is the cover blade for every player, so the first card gives nothing away.');

    const B = s.battles;
    add('battles', INK, `<h2>You played ${B.n} battles.</h2>${trail(B)}<div class="key"><p>${['Spin', 'Over', 'Burst', 'Xtreme', 'Own/error'].map((x, i) => `<span><i style="background:${DOT[i + 1]}"></i>${x}</span>`).join('')}</p><p><span><i class="o" style="--c:${WIN}"></i>You won</span><span><i class="o" style="--c:${LOSS}"></i>You lost</span></p></div><div class="foot"><p>From ${day(s.first)} in the middle to ${day(s.last)} at the edge. Nobody else has this pattern.</p></div>`,
      'Every counted battle, in order. The inside color is the finish that ended it, whoever got it. The ring is green for a win and red for a loss. White is an Own Finish or a launch error that gave a point.');

    add('guess', YEL, `<h2>Which combo did you use the most?</h2><div class="opts">${G.options.map((x, i) => `<button class="opt" style="--i:${i}" data-pick="${x === G.answer ? 1 : 0}"><span class="pics">${pic(lead(x).name, lead(x).kind)}</span><b>${name(x)}</b></button>`).join('')}</div><div class="answer" aria-live="polite"><p class="verdict"></p>${combo(G.answer)}<p class="big">${name(G.answer)}</p><p>${many(G.n, 'battle')} and ${many(G.decks, 'match', 'matches')}${G.w * 2 >= G.n ? `, with ${G.w} battles won` : ''}. You tried ${G.count} different combos this year.</p></div>`,
      'The three choices are the player\'s own three most used combos. Battles won is only shown when it is at least half.');

    const E = s.eras, runs = [];
    E.list.forEach((e) => { const x = runs[runs.length - 1]; if (x && x.blade === e.blade) { x.n++; x.to = e; } else runs.push({ blade: e.blade, n: 1, from: e, to: e }); });
    const when = (x) => (month(x.from.ts) === month(x.to.ts) ? month(x.from.ts) : month(x.from.ts) + ' to ' + month(x.to.ts)), two = runs.length > 7, lines = two ? Math.ceil(runs.length / 2) : runs.length;
    add('eras', BLU, `<h2>${E.runs === 1 ? `One year. All ${esc(E.list[0].blade)}.` : `Your year had ${word(E.runs)} eras.`}</h2><ol class="eras${two ? ' two' : ''}" style="--h:${Math.min(two ? 17 : 27, 108 / lines - 2.4).toFixed(1)}cqw;--n:${lines}">${runs.map((x, i) => `<li style="--i:${i}"><span class="chip">${pic(x.blade, lead(x.blade).kind)}</span><span><b>${esc(x.blade)}</b>${two ? month(x.from.ts) : x.n === 1 ? `${esc(x.from.event)}, ${month(x.from.ts)}` : `${when(x)}, ${x.n} events`}</span></li>`).join('')}</ol>`,
      'The blade used in the most battles at each event. A new era starts when that blade changes, and events in a row with the same blade are one era.');

    const K = s.bin, all = [...K.blade.map(([n]) => [n, 'blade']), ...K.ratchet.map(([n]) => [n, 'ratchet']), ...K.bit.map(([n]) => [n, 'bit'])];
    const z = Math.min(1, Math.sqrt(5200 / all.reduce((a, [, k]) => a + { blade: 25, ratchet: 17, bit: 15 }[k] ** 2, 0)));
    add('bin', WHT, `<h2>Your whole parts bin.</h2><div class="pile">${all.map(([n, k], i) => `<span style="--z:${({ blade: 27, ratchet: 19, bit: 17 }[k] * Math.min(1.25, z * 1.12)).toFixed(1)}cqw;--r:${(i * 137) % 70 - 35}deg;--y:${(i * 53) % 5 - 2}cqw;--i:${i}">${pic(n, k === 'blade' ? lead(n).kind : k)}</span>`).join('')}</div><dl class="trio"><div><dd>${K.blade.length}</dd><dt>${K.blade.length === 1 ? 'blade' : 'blades'}</dt></div><div><dd>${K.ratchet.length}</dd><dt>${K.ratchet.length === 1 ? 'ratchet' : 'ratchets'}</dt></div><div><dd>${K.bit.length}</dd><dt>${K.bit.length === 1 ? 'bit' : 'bits'}</dt></div></dl><div class="foot"><p class="big">${all.length} parts in ${many(s.events, 'event')}.</p><p>Every one of them saw battle.</p></div>`,
      'Every blade, ratchet and bit they battled with this year. Lock chips, over blades and assist blades are not counted.');

    const f = F.top, others = F.list.filter((x) => x.name !== f.name && x.n).sort((a, b) => b.n - a.n), d = (x) => Math.sqrt(x.share), k = Math.min(56 / d(f), 74 / others.reduce((a, x) => a + d(x), 0), 68 / (d(f) + Math.max(0, ...others.map(d)))), below = Math.floor(f.pos * 100);
    const ball = (x, on) => `<div class="ball ${on ? 'on' : ''}" ><i style="width:${Math.max(3, k * d(x)).toFixed(1)}cqw;height:${Math.max(3, k * d(x)).toFixed(1)}cqw">${k * d(x) > 17 ? x.n : ''}</i><span>${k * d(x) > 17 ? '' : x.n + ' '}${x.short}</span></div>`;
    add('finish', PNK, `<h2>${f.name} is your signature.</h2><div class="balls"><div>${ball(f, true)}</div><div>${others.map((x) => ball(x)).join('')}</div></div><div class="foot"><p>${f.n} of your ${B.won} wins ended this way. ${below >= 100 ? 'No other player leaned on it more.' : `That's a bigger share than ${below}% of players.`}</p></div>`,
      'Not simply the finish they had most (that would be Spin for nearly everyone). It is the one where their share of wins ranks highest against the league.');

    const V = s.target;
    if (V) add('target', YEL, `<h2>You vs.<span class="fit">${esc(V.blade)}</span></h2><div class="bull">${[0, 1, 2, 3].map((i) => `<i style="--k:${i}"></i>`).join('')}<span>${pic(V.blade, lead(V.blade).kind)}</span></div><div class="foot"><b class="giant fit">${V.w}–${V.n - V.w}</b><p class="big">${V.w / V.n >= 0.75 ? 'It never stood a chance.' : 'Your favorite target.'}</p><p>You beat it more often than any other blade you faced regularly.</p></div>`,
      'The blade they beat most often, out of blades they faced in 10 or more battles. It only shows if they won more than half.');

    const R = 41, half = D.w * 2 >= D.n;
    const ticks = `<svg class="ticks" aria-hidden="true" viewBox="-50 -50 100 100">${[...(half ? D.dots : '1'.repeat(D.w))].map((x, i, all) => { const a = i / all.length * 360 - 90; return `<line x1="30" x2="${x === '1' ? 47 : 33}" transform="rotate(${a.toFixed(1)})" stroke="${INK}" stroke-width="${(Math.min(2.4, R * 6.28 / all.length * 0.5)).toFixed(2)}" stroke-linecap="round" opacity="${x === '1' ? 1 : 0.35}" style="--i:${(i / all.length).toFixed(3)}"/>`; }).join('')}</svg>`;
    add('day', MNT, `<h2>Your best event was ${esc(D.event)}.</h2><div class="dial">${ticks}<div><b>${D.w}</b>battle wins</div></div><div class="foot"><p class="big">${D.place === 1 ? 'You won the whole thing.' : D.place && D.place <= 8 ? `You finished ${place(D.place)} of ${D.of}.` : day(D.date)}</p><p>${[half ? `You won ${D.w} of ${D.n} battles` : `You won ${D.w} battles`, D.run >= 4 ? `, including ${D.run} in a row` : ''].join('')}.${D.W > D.L ? ` Your match record was ${D.W}–${D.L}.` : ''}</p></div>`,
      'The event with their best battle win %, counting events with 15 or more battles. On a losing day only the wins are drawn. Finishing place shows for Top 8 only, and match record only when it is a winning one.');

    if (C) { let t = 0; const lost = C.sets.findIndex((x) => !x.won);
      add('match', INK, `<h2>${lost === 0 ? 'You lost set one, then won.' : lost > 0 ? 'It came down to the last set.' : 'You never let go of this one.'}</h2><div class="score"><span>You</span><b>${C.W}</b><i>–</i><b>${C.L}</b><span class="fit">${esc(C.foe)}</span></div><div class="sets">${C.sets.map((x, n) => `<div class="set"><header><b>Set ${n + 1}</b><b>${x.my}–${x.their}</b></header><div class="lanes" style="--n:${Math.max(5, x.steps.length)}">${x.steps.map((y, q) => `<i class="${y.me ? 'me' : ''}" style="background:${DOT[y.fin]};color:${y.fin === 4 || y.fin === 1 ? WHT : INK};--i:${t++};--col:${q + 1}" data-end="${y === x.steps[x.steps.length - 1] ? (x.won ? 'W' : 'L') : ''}">+${y.pts}</i>`).join('')}</div></div>`).join('')}</div><p class="key"><span class="k">${['Spin', 'Over', 'Burst', 'Xtreme', 'Own/error'].map((x, i) => (C.sets.some((q) => q.steps.some((y) => y.fin === i + 1)) ? `<span><i style="background:${DOT[i + 1]}"></i>${x}</span>` : '')).join('')}</span></p><div class="foot"><p>${esc(C.event)}. You are the top row in each set.${C.behind >= 2 ? ` You were ${C.behind} points down in a set you won.` : ''}</p></div>`,
        'Plays back a whole match, battle by battle. It is a match they won after losing a set, with the biggest deficit they turned around.'); }

    const M = s.moment;
    if (M) add('moment', YEL, `${rings(80, 24, RED)}<h2 class="mid">${esc(M.title).replace(/\d+-[A-Z]\w+/g, '<span class="nb">$&</span>')}</h2><p class="lead2">${esc(M.text)}</p><div class="foot">${M.share <= 0.25 ? `<b class="giant">${count(99, Math.max(1, Math.round(M.share * 100)))}%</b><p class="big">of players ${esc(M.means)}.</p>` : '<p class="big">That one is yours to keep.</p>'}</div>`,
      'The rarest moment by the same highlight rules as the Season Report. Comebacks and best day are left out because they have their own cards, and improvement between events is never used. The percentage only shows at 25% or lower.');

    const v = P.rival, crowd = P.list.map((x) => x[0]).filter((n) => n !== v.name), tape = crowd.map((n) => `<span>${esc(n)}</span>`).join('');
    add('people', RED, `<div class="half"></div><h2>${P.list.length} bladers. One rival.</h2><span class="spin a">${pic(v.blade, lead(v.blade).kind)}</span><span class="spin b">${pic(v.theirs, lead(v.theirs).kind)}</span><div class="tape" aria-label="${esc(crowd.join(', '))}"><div>${tape}${tape}</div></div><b class="vs">VS</b><b class="nm a fit">${esc(s.name)}</b><b class="nm b fit">${esc(v.name)}</b><div class="foot"><p>${many(v.n, 'battle')} at ${many(v.ev, 'event')}. ${v.W === v.L ? `It stands at ${v.W}–${v.L}, so ${+o.year + 1} decides it.` : v.W > v.L ? `You lead ${v.W}–${v.L}.` : 'A rematch is due.'}</p></div>`,
      'The rival follows the Season Report rule: met at the most events, then the closest record. The blades are the ones each of you used most against the other. Everyone else you battled runs by on the yellow tape. If the player is behind, the record is not shown.');

    const solo = T.overlap < 0.2, rows = solo ? T.own : T.shared, top = Math.max(...rows.flatMap((x) => x.slice(1)));
    const line = (who, x, c) => `<p><i style="width:${(x / top * 27).toFixed(1)}cqw;background:${c}"></i>${pct(x)} <span>${esc(who)}</span></p>`;
    add('twin', WHT, `<h2>${solo ? 'Nobody plays like you.' : `${esc(T.name)} is your blader twin.`}</h2><div class="twin">${rows.map(([c, x, y], i) => `<div class="pair" style="--i:${i}">${combo(c)}<div><b>${name(c)}</b>${line('you', x, RED)}${solo ? '' : line('them', y, BLU)}</div></div>`).join('')}</div><div class="foot"><p class="big">${solo ? 'These combos are your own thing.' : `${count(0, parseInt(pct(T.overlap), 10))}% the same combos`}</p><p>${solo ? (T.overlap >= 0.005 ? `${esc(T.name)} came closest, with only ${pct(T.overlap)} in common.` : 'No other regular used a single one of your combos.') : T.met ? 'And yes, you two have already battled.' : 'You two never battled this year. Somebody should fix that.'}</p></div>`,
      'Compares how each player split their battles between full combos (blade, ratchet and bit), and finds the biggest overlap among everyone with 3 or more events. Below 20% it becomes "Nobody plays like you."');

    if (Y) { const bg = STYLE[Y.title] || BLU, why = { SURVIVOR: `${pct(Y.spin)} of your finishes were Spin. You outlasted them.`, 'COMBO KILLER': `${pct(Y.aggro)} of your finishes were an Over, Burst or Xtreme. You ended it early.`, TACTICIAN: `${pct(Y.spin)} Spin and ${pct(Y.aggro)} knockouts. You sat right in the league's middle ground, ready for either.`, LOYALIST: `You brought the same deck to ${Y.deck} of your ${B.matches} matches.`, 'MAD SCIENTIST': `${G.count} combos in ${s.events} events. You never stopped testing.` }[Y.title] || '';
      add('style', bg, `<p class="big">All year, you played like a</p><div class="stylebox"><span class="disc slow${spinsLeft(main.name) ? ' ccw' : ''}">${pic(main.name, main.kind)}</span></div><h2 class="fit huge">${esc(title(Y.title))}</h2><div class="foot"><p class="big">${esc(title(Y.sub))}</p><p>${why}</p></div>`,
        'The same five titles and rules as the printable card and the Season Report, but counted over the whole year. So someone can be one title for Season 7 and another for 2026.'); }

    const row = (l, x) => `<div><dt>${l}</dt><dd>${name(x)}</dd></div>`;
    add('share', INK, `<div class="sheet"><header><h2 class="fit">${esc(s.name)}</h2><img src="${esc(o.logo)}" alt="NCBL"></header>${trail(B, 43)}<span class="core">${pic(main.name, main.kind)}</span><dl>${row('Year', many(B.n, 'battle') + ', ' + many(s.events, 'event').replace(' ', '\u00a0'))}${row('Play style', Y ? title(Y.title) : '')}${row('Most used', G.answer)}${row('Signature', f.name)}${row('Best event', D.event)}${M ? row('Rarest moment', M.title) : ''}</dl><p class="tag">${esc(o.year)} NCBLAST Reshoot</p></div>`,
      'One picture that sums up the year, made to be saved and posted. The dot pattern is different for every player.');
    return list;
  }

  // Puts the cards on screen. onCard(card, index, count) runs whenever the card changes.
  function play(el, list, onCard) {
    let at = 0, timers = [];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.innerHTML = `<div class="bars" aria-hidden="true">${list.map(() => '<i></i>').join('')}</div>${list.map((c, i) => `<section class="card c-${c.id}" data-i="${i}" aria-label="Card ${i + 1} of ${list.length}" style="background:${c.bg};color:${c.ink};--ink:${c.ink};--bg:${c.bg}">${c.html}</section>`).join('')}${list.map((c, i) => (c.more ? `<section class="card more m-${c.id}" data-of="${i}" aria-label="Behind card ${i + 1}" style="background:${c.more.bg};color:${c.more.ink};--ink:${c.more.ink};--bg:${c.more.bg}">${c.more.html}<button class="shut" data-less aria-label="Back to the slide"></button></section>` : '')).join('')}`;
    const all = [...el.querySelectorAll('.card:not(.more)')], sheets = list.map((c, i) => el.querySelector(`.more[data-of="${i}"]`)), bars = [...el.querySelectorAll('.bars i')];
    const fit = (card) => {
      card.querySelectorAll('.fit').forEach((n) => { n.style.fontSize = ''; let s = parseFloat(getComputedStyle(n).fontSize); while (n.scrollWidth > n.clientWidth + 1 && s > 8) n.style.fontSize = (s -= 1) + 'px'; });
      card.querySelectorAll('.pile').forEach((n) => { let f = 1.15; const k = [...n.children], tall = () => Math.max(...k.map((c) => c.offsetTop + c.offsetHeight)) - Math.min(...k.map((c) => c.offsetTop)); do n.style.setProperty('--f', f -= 0.03); while (tall() > n.clientHeight && f > 0.4); });
      card.querySelectorAll('.fitbox').forEach((n) => { n.style.zoom = 1; let z = 1; while (n.scrollHeight > n.clientHeight + 1 && z > 0.5) n.style.zoom = (z -= 0.03); });
      // Long names and long fight-backs: the headline and the big score shrink until everything is on the card.
      card.querySelectorAll('h2:not(.fit)').forEach((n) => { n.style.fontSize = ''; const full = parseFloat(getComputedStyle(n).fontSize); let s = full; while ((card.scrollHeight > card.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1) && s > full * 0.55) n.style.fontSize = (s -= 1) + 'px'; });
    };
    let fire = null; const seen = new Set();   // what sets off the card on screen, and the cards that have been opened
    let up = false;   // is the sheet behind the card on screen open?
    const later = (f, ms) => timers.push(setTimeout(f, calm ? 0 : ms));
    // Nobody should miss an animation (Leaf, 2026-12-27). While a slide is still coming in, a click only speeds it up, and the page can't turn.
    // Timed steps are empty animations on the slide, so they are counted and sped up together with the real ones.
    let intro = [], ticks = [], back = false, held = false;   // back: this slide was reached by going back. held: a click is waiting for the slide to finish
    const tick = (el, f, ms) => { if (calm) return void later(f, 0); const a = el.animate([], { duration: ms }); a.onfinish = f; ticks.push(a); };
    const arrive = (el) => { held = false; intro = calm ? [] : el.getAnimations({ subtree: true }).filter((a) => a.effect.getComputedTiming().endTime !== Infinity); };
    const busy = () => { if (up) arrive(sheets[at]); return intro.some((a) => a.playState === 'running'); };   // an open sheet can start new ones along the way
    const hurry = () => intro.forEach((a) => { if (a.playState === 'running') a.updatePlaybackRate(3); });
    const quiet = () => { ticks.forEach((a) => a.cancel()); ticks = []; intro = []; held = false; };
    // Opens or closes the sheet behind the card on screen. x and y (hundredths of the card) are where it grows from.
    function open(yes, x = 50, y = 50) {
      const sheet = sheets[at], more = list[at].more; if (!sheet || up === yes) return;
      if (yes) { seen.add(at); fit(sheet); sheet.style.setProperty('--x', x + '%'); sheet.style.setProperty('--y', y + '%'); }   // measured before its animations start
      up = yes; sheet.classList.toggle('on', yes); sheet.inert = !yes; all[at].inert = yes; el.style.setProperty('--bar', yes ? more.ink : list[at].ink);
      quiet(); if (yes) { if (more.shown) more.shown(sheet, { later: (f, ms) => tick(sheet, f, ms), calm }); arrive(sheet); } else { ready(); fit(all[at]); }
      onCard(list[at], at, list.length, yes);
    }
    // Puts a card that opens up back to its starting state and connects whatever opens it.
    function ready() {
      const c = list[at], card = all[at]; fire = null; if (!c.more) return;
      card.classList.remove('go');
      if (c.id !== 'guess') card.innerHTML = c.html;
      fire = c.more.wire(card, sheets[at], { open, later, calm, fresh: !seen.has(at), fit: () => fit(card) });
    }
    function go(i) {
      timers.forEach(clearTimeout); timers = []; quiet(); up = false; back = i < at; sheets.forEach((x) => { if (x) { x.classList.remove('on'); x.inert = true; } });
      at = Math.max(0, Math.min(list.length - 1, i)); if (!back) seen.delete(at);   // going forward again plays it again
      all.forEach((c, n) => { c.classList.toggle('on', n === at); c.inert = n !== at; });
      bars.forEach((b, n) => b.classList.toggle('done', n <= at));
      el.style.setProperty('--bar', list[at].ink);
      const card = all[at]; ready(); fit(card);
      const score = card.querySelector('.score');
      if (score && !calm) {   // the match score counts up as each set ends
        const b = score.querySelectorAll('b'), now = [0, 0], show = () => { b[0].textContent = now[0]; b[1].textContent = now[1]; };
        show(); card.querySelectorAll('.lanes i').forEach((x, n) => { if (x.dataset.end) tick(card, () => { now[x.dataset.end === 'W' ? 0 : 1]++; show(); }, 900 + n * 420); });
      }
      el.querySelectorAll('[data-to]').forEach((n) => { n.textContent = n.dataset.to; });
      if (!calm) card.querySelectorAll('[data-to]').forEach((n) => {
        const a = +n.dataset.from, b = +n.dataset.to, steps = 32; n.textContent = a;
        for (let q = 1; q <= steps; q++) tick(card, () => { n.textContent = Math.round(b + (a - b) * (1 - q / steps) ** 3); }, 500 + q * 40);
      });
      arrive(card); onCard(list[at], at, list.length, false);
    }
    const launch = () => { const b = all[at].querySelector('[data-next]'); if (b.classList.contains('go')) return; b.classList.add('go'); timers.push(setTimeout(() => go(at + 1), calm ? 0 : 900)); };
    // Turning the page. A card that has not been opened yet plays its animation first, wherever the click landed, and nothing turns until it has finished.
    function turn(step) {
      if (up) return busy() ? hurry() : step < 0 ? open(false) : go(at + 1);
      if (all[at].querySelector('[data-next]')) return launch();
      if (back && step < 0) return go(at - 1);   // on the way back there is nothing left to miss
      const act = fire && !seen.has(at) ? fire : null;
      if (busy()) {
        hurry(); if (!act || held) return; held = true; const mine = intro;
        Promise.all(mine.map((a) => a.finished.catch(() => {}))).then(() => { if (mine === intro && held && !up) { held = false; act(); } }); return;
      }
      if (act) return act();
      go(at + step);
    }
    const side = (e) => { const r = el.getBoundingClientRect(); return e.clientX - r.left < r.width * 0.3 ? -1 : 1; };
    // The things on a slide that can be clicked wait for it to come in too.
    all.forEach((c) => c.addEventListener('click', (e) => { if (up || !busy() || e.target.closest('[data-pick],[data-next]')) return; e.stopPropagation(); turn(side(e)); }, true));
    let pressed = false;   // was the sheet open when the finger went down? Letting go after a long press must not turn the page
    el.onpointerdown = () => { pressed = up; };
    el.onclick = (e) => {
      const pick = e.target.closest('[data-pick]'), start = e.target.closest('[data-next]');
      if (pick) { const card = pick.closest('.card'); card.classList.add('told'); card.querySelector('.verdict').textContent = pick.dataset.pick === '1' ? 'You know yourself.' : 'Not quite. It was this one.'; fit(card); arrive(card); return; }
      if (e.target.closest('[data-less]')) return open(false);
      if (e.target.closest('[data-stay]')) return;   // something on the card that does its own thing
      if (start) return launch();
      if (pressed !== up) return;
      turn(side(e));   // from an open sheet, left goes back to its card
    };
    go(0);
    document.fonts.ready.then(() => fit(up ? sheets[at] : all[at]));
    const watch = new ResizeObserver(() => { if (el.clientWidth) fit(up ? sheets[at] : all[at]); });   // also runs when a hidden tab is shown again
    watch.observe(el);
    const stop = () => { watch.disconnect(); timers.forEach(clearTimeout); quiet(); el.onclick = el.onpointerdown = null; };
    return { stop, next: () => turn(1), back: () => (up ? open(false) : go(at - 1)), go, open };
  }

  const CSS = `
.wr{position:relative;aspect-ratio:9/16;container-type:size;overflow:hidden;font-family:"Archivo Variable",Archivo,sans-serif;user-select:none;-webkit-user-select:none;cursor:pointer;background:#15110F}
.wr *{box-sizing:border-box;margin:0;min-width:0}
.wr .bars{position:absolute;z-index:5;left:4cqw;right:4cqw;top:3cqw;display:flex;gap:1cqw}.wr .bars i{flex:1;height:.9cqw;border-radius:1cqw;background:var(--bar);opacity:.28}.wr .bars i.done{opacity:1}
.wr .card{position:absolute;inset:0;padding:11cqw 7cqw 8cqw;display:flex;flex-direction:column;gap:4cqw;visibility:hidden;font-size:4.5cqw;line-height:1.38;font-weight:500;overflow:hidden}
.wr .card.on{visibility:visible}.wr .card>*{position:relative}
.wr h2{font:400 10.6cqw/1.08 "Dela Gothic One",sans-serif;text-wrap:balance;letter-spacing:-.01em}
.wr .huge{font-size:19cqw;white-space:nowrap;line-height:1.1}.wr .fit{white-space:nowrap;overflow:hidden;padding-bottom:.08em}
.wr .big{font-size:6.2cqw;line-height:1.2;font-weight:750;text-wrap:balance}.wr .foot{margin-top:auto;display:grid;gap:1.6cqw}
.wr .rings{position:absolute!important;inset:0;width:100%;height:100%}
.wr img{display:block;width:100%;height:100%;object-fit:contain}.wr .nopic{display:grid;place-items:center;height:100%;border:.5cqw solid;border-radius:50%;font-size:3cqw;text-align:center;font-style:normal}
.wr button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}.wr button:focus-visible{outline:.9cqw solid var(--ink);outline-offset:1cqw;border-radius:2cqw}
.wr .disc{display:block;animation:wr-spin 5s linear infinite}.wr .disc.slow{animation-duration:14s}
.wr .burst{position:absolute!important;inset:0;background:#2A3CF5}.wr .chipface{position:absolute;inset:33%;border-radius:50%;background:#15110F;padding:3%}.wr .disc{position:relative}.wr .launch .disc{height:100%}.wr .launch{width:98cqw;height:98cqw;margin:4cqw 0 0 -6cqw;border-radius:50%}.wr .launch.go .disc{animation-duration:.28s}.wr .launch.go{transition:transform .9s cubic-bezier(.6,0,.9,.4);transform:scale(1.9)}
.wr .trail{width:86cqw;height:86cqw;flex:none}.wr .c-battles .wide{width:98cqw;height:98cqw;margin:-2cqw -6cqw}.wr .on .trail g{animation:wr-pop .35s backwards;animation-delay:calc(var(--i)*1.6s)}
.wr .key{display:grid;gap:1.4cqw;font-size:3.8cqw}.wr .key p,.wr .key .k{display:flex;gap:3.4cqw}.wr .key .o{background:none!important;border:.8cqw solid var(--c)}.wr .key span{display:flex;align-items:center;gap:1.6cqw}.wr .key i{flex:none;width:3cqw;height:3cqw;border-radius:50%}
.wr .opts{display:grid;gap:3cqw;margin-top:2cqw}.wr .opt{display:flex;align-items:center;gap:4cqw;background:#fff;border-radius:5cqw;padding:3cqw 5cqw 3cqw 3cqw;text-align:left;font-size:5cqw;line-height:1.2}.wr .opt .pics{width:27cqw;height:27cqw;flex:none}
.wr .answer{display:none;flex-direction:column;gap:3cqw;flex:1}.wr .told .answer{display:flex}.wr .told .opts,.wr .told h2{display:none}.wr .answer .verdict{font:400 10.6cqw/1.08 "Dela Gothic One",sans-serif}
.wr .combo{flex:1;display:grid;grid-template-columns:repeat(2,1fr);gap:0 2cqw;align-content:center;justify-items:center}.wr .combo .lead{grid-column:1/-1;width:66cqw;height:66cqw;animation:wr-in .6s backwards}.wr .combo .bit{width:27cqw;height:27cqw}.wr .combo .bit:last-child:nth-child(2n+4){grid-column:auto}
.wr .eras{list-style:none;padding:0;flex:1;display:flex;flex-direction:column;justify-content:center;gap:2.4cqw}.wr .eras li{display:flex;align-items:center;gap:4cqw;height:var(--h);line-height:1.25;font-size:4.1cqw}.wr .on .eras li{animation:wr-in .5s backwards;animation-delay:calc(var(--i)*.22s + .2s)}
.wr .chip{height:100%;aspect-ratio:1;border-radius:50%;background:#fff;padding:1cqw;flex:none}.wr .eras b{display:block;font-size:5.6cqw;line-height:1.15;font-weight:800}.wr .eras.two{display:grid;grid-template-rows:repeat(var(--n),auto);grid-auto-flow:column;grid-template-columns:1fr 1fr;align-content:center;gap:2.4cqw 3cqw}.wr .eras.two li{gap:2.4cqw;font-size:3.7cqw}.wr .eras.two b{font-size:4.2cqw}
.wr .balls{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:3cqw}.wr .balls>div{display:flex;justify-content:center;align-items:flex-end;gap:4cqw}.wr .ball{display:grid;justify-items:center;gap:1.4cqw;font-weight:700;font-size:4.2cqw}.wr .ball span{white-space:nowrap}.wr .ball i{display:grid;place-items:center;border-radius:50%;background:#fff;font:400 7cqw/1 "Dela Gothic One";}.wr .ball.on i{background:#FF3B2B;color:#fff;font-size:15cqw}.wr .on .ball i{animation:wr-grow .7s cubic-bezier(.2,1.5,.5,1) backwards}
.wr .dial{position:relative;width:86cqw;height:86cqw;flex:none;margin:auto 0}.wr .dial>div{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font-weight:700;font-size:4.6cqw}.wr .dial b{font:400 21cqw/1 "Dela Gothic One"}.wr .on .ticks line{animation:wr-pop .3s backwards;animation-delay:calc(var(--i)*1.4s)}
.wr .score{display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:2cqw;font:400 15cqw/1 "Dela Gothic One"}.wr .score b{font-weight:400}.wr .score b:nth-of-type(1){color:#2BE07F}.wr .score i{font-style:normal;font-size:9cqw}.wr .score span{font:750 4.4cqw/1.15 "Archivo Variable";overflow-wrap:anywhere;text-align:right}.wr .score span:last-child{text-align:left}
.wr .c-match{gap:3cqw}.wr .sets{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:2.4cqw}.wr .set{background:#2A2320;border-radius:3cqw;padding:1.5cqw 3cqw}.wr .set header{display:flex;justify-content:space-between;font-size:4.4cqw;line-height:1.2}
.wr .lanes{display:grid;grid-template-columns:repeat(var(--n),1fr);grid-template-rows:7.4cqw 7.4cqw;margin-top:.4cqw;background:linear-gradient(#5A504A,#5A504A) center/100% .4cqw no-repeat}.wr .nb{white-space:nowrap}.wr .lanes i{grid-row:2;grid-column:var(--col);justify-self:center;align-self:center;width:7cqw;height:7cqw;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:3.4cqw}.wr .lanes i.me{grid-row:1}
.wr .on .lanes i{animation:wr-grow .35s cubic-bezier(.2,1.5,.5,1) backwards;animation-delay:calc(.9s + var(--i)*.42s)}
.wr .mid{font-size:13.5cqw;margin-top:10cqw}.wr .lead2{font-size:5.4cqw;line-height:1.35;font-weight:600}.wr .giant{font:400 32cqw/.95 "Dela Gothic One"}
.wr .c-people>*{position:absolute}.wr .c-people h2{left:7cqw;right:7cqw;top:11cqw}.wr .half{inset:0;background:#2A3CF5;clip-path:polygon(0 60%,100% 45%,100% 100%,0 100%)}
.wr .c-people .spin{width:58cqw;height:58cqw}.wr .c-people .spin img{animation:wr-spin 3s linear infinite}.wr .spin.a{left:-11cqw;top:37cqw}.wr .spin.b{right:-11cqw;top:94cqw}.wr .disc.ccw,.wr .ccw{animation-direction:reverse!important}.wr .disc.ccw .ccw{animation:none}
.wr .on .spin.a{animation:wr-left .7s cubic-bezier(.5,0,.6,1.4) backwards}.wr .on .spin.b{animation:wr-right .7s cubic-bezier(.5,0,.6,1.4) backwards}
.wr .tape{left:-10cqw;width:120cqw;top:88.6cqw;background:#FFD02B;color:#15110F;transform:rotate(-14.8deg);padding:1.8cqw 0;overflow:hidden;font-weight:750;font-size:5cqw;line-height:1.2}.wr .tape div{display:flex;width:max-content;animation:wr-tape 40s linear infinite}.wr .tape span{padding:0 2.6cqw;white-space:nowrap}
.wr .vs{left:50%;top:93.3cqw;translate:-50% -50%;width:27cqw;height:27cqw;border-radius:50%;background:#15110F;color:#fff;display:grid;place-items:center;font:400 12cqw/1 "Dela Gothic One"}.wr .on .vs{animation:wr-slam .45s .55s cubic-bezier(.3,1.6,.6,1) backwards}
.wr .nm{font:400 7cqw/1.1 "Dela Gothic One";width:43cqw}.wr .nm.a{right:6cqw;top:56cqw;text-align:right}.wr .nm.b{left:7cqw;top:123cqw}.wr .c-people .foot{left:7cqw;right:7cqw;bottom:8cqw}
.wr .twin{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:4.5cqw}.wr .pair{display:grid;grid-template-columns:36cqw 1fr;gap:3cqw;align-items:center;font-size:4cqw;line-height:1.25}.wr .pair .combo{display:grid;grid-template-columns:24cqw 11cqw;gap:.5cqw 1cqw;align-content:center}.wr .pair .combo .lead{grid-column:1;grid-row:1/3;width:24cqw;height:24cqw;animation:none}.wr .pair .combo .bit{width:11cqw;height:11cqw}.wr .pair b{display:block;font-size:4.6cqw;line-height:1.15;margin-bottom:1cqw}.wr .pair p{display:flex;align-items:center;gap:1.4cqw;font-weight:750}.wr .pair p i{height:3.4cqw;border-radius:1cqw;flex:none}.wr .pair p span{font-weight:500}
.wr .stylebox{flex:1;min-height:0;display:grid;place-items:center}.wr .stylebox .disc{width:84cqw;height:84cqw}.wr .c-style .huge{font-size:17cqw}
.wr .c-share{padding:9cqw 6cqw 6cqw}.wr .sheet{flex:1;display:flex;flex-direction:column;gap:2cqw;position:relative}.wr .sheet header{display:flex;align-items:center;gap:3cqw}.wr .sheet h2{flex:1;font-size:12cqw}.wr .sheet header img{width:15cqw;height:15cqw;flex:none}
.wr .sheet .trail{width:79cqw;height:79cqw;margin:0 auto}.wr .sheet .core{position:absolute;width:29cqw;height:29cqw;left:29.5cqw;top:42cqw;background:#15110F;border-radius:50%;box-shadow:0 0 0 1.5cqw #15110F}
.wr dl{display:grid;grid-template-columns:1fr 1fr;gap:2cqw 4cqw;margin-top:auto}.wr dt{font-size:3.6cqw;color:#C9BFB9;line-height:1.2}.wr dd{font-weight:750;font-size:4.5cqw;line-height:1.15}.wr .tag{font:400 5cqw/1.1 "Dela Gothic One";color:#FFD02B;margin-top:2cqw}
.wr .c-target h2 .fit{display:block}.wr .bull{position:relative;flex:1;min-height:0;margin:2cqw 0}.wr .bull i,.wr .bull span{position:absolute;left:50%;top:50%;translate:-50% -50%;border-radius:50%}.wr .bull i{width:calc(82cqw - var(--k)*11cqw);height:calc(82cqw - var(--k)*11cqw);background:#FF3B2B}.wr .bull i:nth-of-type(2n){background:#fff}.wr .bull span{width:56cqw;height:56cqw;border-radius:0}.wr .on .bull span{animation:wr-slam .5s .4s cubic-bezier(.3,1.5,.6,1) backwards}.wr .c-target .foot,.wr .c-target h2{z-index:1}.wr .c-target .giant{font-size:30cqw}
.wr .pile{flex:1;min-height:0;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;margin:2cqw -1cqw 0}.wr .pile span{width:calc(var(--z)*var(--f,1));height:calc(var(--z)*var(--f,1));margin:-1.2cqw -.8cqw;rotate:var(--r);translate:0 var(--y)}.wr .on .pile span{animation:wr-drop .45s cubic-bezier(.4,0,.7,1.3) backwards;animation-delay:calc(var(--i)*.05s)}
.wr .trio{grid-template-columns:repeat(3,1fr);margin:0}.wr .trio dd{font:400 15cqw/1 "Dela Gothic One"}.wr .trio dt{font-size:4.6cqw;color:inherit;font-weight:650}.wr .trio div{display:grid}
/* Cards that used to stand still. */
.wr .on .opt{animation:wr-side .55s cubic-bezier(.2,1.2,.4,1) backwards;animation-delay:calc(.25s + var(--i)*.18s)}.wr .on .opt .pics img{animation:wr-spin 9s linear infinite}.wr .told .answer .bit{animation:wr-grow .45s cubic-bezier(.2,1.5,.5,1) .4s backwards}
.wr .c-moment.on h2{animation:wr-slam .5s cubic-bezier(.3,1.4,.6,1) backwards}.wr .c-moment.on .lead2{animation:wr-in .5s .45s backwards}.wr .c-moment.on .foot{animation:wr-in .5s .35s backwards}.wr .c-moment.on .rings circle{animation:wr-ripple 3.2s ease-in-out infinite;animation-delay:calc(var(--i)*.22s)}
.wr .c-twin.on .pair{animation:wr-side .55s cubic-bezier(.2,1.2,.4,1) backwards;animation-delay:calc(.2s + var(--i)*.25s)}.wr .c-twin.on .pair p i{transform-origin:left;animation:wr-bar .8s cubic-bezier(.2,.8,.3,1) backwards;animation-delay:calc(.6s + var(--i)*.25s)}.wr .c-twin.on .pair .lead img{animation:wr-spin 9s linear infinite}
.wr .c-target.on .bull i{animation:wr-grow .45s cubic-bezier(.2,1.3,.5,1) backwards;animation-delay:calc(var(--k)*.09s)}.wr .c-target.on .bull span img,.wr .c-share.on .core img{animation:wr-spin 9s linear infinite}
/* The dots turn against the blade in the middle, at half its speed (Leaf, 2026-12-27). */
.wr .c-share.on .trail{animation:wr-spin 18s linear infinite reverse;will-change:transform}.wr .c-share.on .sheet:has(.core .ccw) .trail{animation-direction:normal}
.wr .c-share.on dl>div{animation:wr-in .45s 1.2s backwards}
@keyframes wr-side{from{opacity:0;transform:translateX(40cqw)}}@keyframes wr-bar{from{transform:scaleX(0)}}@keyframes wr-ripple{50%{transform:scale(1.07);opacity:.5}}@keyframes wr-drop{from{opacity:0;transform:translateY(-40cqw)}}@keyframes wr-spin{to{transform:rotate(360deg)}}@keyframes wr-pop{from{opacity:0}}@keyframes wr-in{from{opacity:0;transform:translateY(5cqw)}}@keyframes wr-left{from{transform:translate(-70cqw,-20cqw)}}@keyframes wr-right{from{transform:translate(70cqw,20cqw)}}@keyframes wr-slam{from{opacity:0;transform:scale(3)}}@keyframes wr-tape{to{transform:translateX(-50%)}}@keyframes wr-grow{from{transform:scale(0)}}
@media(prefers-reduced-motion:reduce){.wr *{animation:none!important;transition:none!important}}`;
  root.NCBLWrapped = { cards, play, CSS, kit, help: { INK, RED, YEL, BLU, PNK, MNT, WHT, DOT, WIN, LOSS, STYLE, lightText, spinsLeft, esc, name, many, pct, title, month, word } };
})(typeof window !== 'undefined' ? window : globalThis);
