/* NCBL player cards. The one source of truth for the card design.
   Works in a plain page or inside React (put the string in dangerouslySetInnerHTML, then call fitCard(element)).
   Design size is 960 x 1344 px (2.5 x 3.5 in at 4x). Do not scale by changing numbers: use CSS transform on the wrapper. */
(function (root) {
  const DISPLAY = "font-family: 'Card Gasoek', 'Arial Black', sans-serif";
  const PAPER = '#F4F5F1', NAVY = '#0B1230', RED = '#E2331D', GOLD = '#D6A53A', BLACK = '#141414', YELLOW = '#FFC20E';
  const LOGO_GOLD = '#E9C883', LOGO_BLUE = '#466596', LOGO_BLUE_DARK = '#34507C', LOGO_BLUE_TEXT = '#3C5A8A';

  /* Front color themes. Add one per blade. */
  const THEMES = {
    cobalt: { bg: '#1D43C8', panel: RED, name: PAPER, nameShadow: NAVY, shadowOffset: 9, footer: PAPER, labelInk: NAVY, labelAccent: '#C42411', labelBack: RED },
    winner: { bg: BLACK, panel: GOLD, name: BLACK, nameShadow: PAPER, shadowOffset: 7, footer: BLACK, labelInk: BLACK, labelAccent: '#75591F', labelBack: GOLD },
    wizard: { bg: YELLOW, panel: BLACK, name: YELLOW, nameShadow: RED, shadowOffset: 9, footer: PAPER, labelInk: BLACK, labelAccent: '#A8480A', labelBack: RED },
    /* Color sets for the other blades. dotLight and dotDark are the print dots, back is the solid blade shape behind them (see card-art.js). */
    red: { bg: '#D92B1C', panel: NAVY, name: PAPER, nameShadow: RED, shadowOffset: 9, footer: PAPER, labelInk: NAVY, labelAccent: '#C42411', labelBack: NAVY, dotLight: PAPER, dotDark: '#3A0A0A', back: YELLOW },
    orange: { bg: '#F07A12', panel: '#1D3FA8', name: PAPER, nameShadow: NAVY, shadowOffset: 9, footer: PAPER, labelInk: NAVY, labelAccent: '#A8480A', labelBack: '#1D3FA8', dotLight: PAPER, dotDark: '#2B1206', back: '#1D3FA8' },
    green: { bg: '#0F8A48', panel: YELLOW, name: BLACK, nameShadow: PAPER, shadowOffset: 7, footer: BLACK, labelInk: BLACK, labelAccent: '#0B6B37', labelBack: YELLOW, dotLight: PAPER, dotDark: '#06291A', back: YELLOW },
    teal: { bg: '#0A8F96', panel: '#F2602B', name: PAPER, nameShadow: NAVY, shadowOffset: 9, footer: BLACK, labelInk: NAVY, labelAccent: '#08666B', labelBack: '#F2602B', dotLight: PAPER, dotDark: '#06262E', back: '#F2602B' },
    purple: { bg: '#5A2DB4', panel: YELLOW, name: '#24104F', nameShadow: PAPER, shadowOffset: 7, footer: '#24104F', labelInk: '#24104F', labelAccent: '#5A2DB4', labelBack: YELLOW, dotLight: PAPER, dotDark: '#1A0B3A', back: '#E8427C' },
    pink: { bg: '#E23D78', panel: NAVY, name: PAPER, nameShadow: '#E23D78', shadowOffset: 9, footer: PAPER, labelInk: NAVY, labelAccent: '#B3234F', labelBack: NAVY, dotLight: PAPER, dotDark: '#3B0A22', back: YELLOW },
    silver: { bg: '#8C98A8', panel: RED, name: PAPER, nameShadow: BLACK, shadowOffset: 9, footer: PAPER, labelInk: BLACK, labelAccent: '#C42411', labelBack: RED, dotLight: PAPER, dotDark: '#1B2028', back: RED },
    dark: { bg: '#262A33', panel: '#5A2DB4', name: PAPER, nameShadow: BLACK, shadowOffset: 9, footer: PAPER, labelInk: BLACK, labelAccent: '#5A2DB4', labelBack: '#5A2DB4', dotLight: PAPER, dotDark: '#07080B', back: '#5A2DB4' }
  };

  /* Letter widths of Gasoek One, in thousandths of the font size. */
  const ADV = {"A": 808, "B": 753, "C": 772, "D": 756, "E": 659, "F": 653, "G": 774, "H": 778, "I": 364, "J": 530, "K": 776, "L": 663, "M": 945, "N": 765, "O": 774, "P": 740, "Q": 808, "R": 753, "S": 729, "T": 752, "U": 742, "V": 774, "W": 1030, "X": 799, "Y": 756, "Z": 707, "0": 720, "1": 720, "2": 720, "3": 720, "4": 720, "5": 720, "6": 720, "7": 720, "8": 720, "9": 720, " ": 261, ".": 297, "-": 396, "_": 540, "'": 270, "!": 351, "&": 810};

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function img(src, alt, x, y, w, rot) {
    return `<img src="${esc(src)}" alt="${esc(alt)}" style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: auto; max-width: none${rot ? `; transform: rotate(${rot}deg)` : ''}">`;
  }

  /* NAME RULE: always one line, always the same height. Only the letter WIDTH changes to fill the space.
     Short names stop stretching at 1.6 and sit on the left. */
  function nameArt(name, o) {
    const text = String(name).toUpperCase();
    let units = 0;
    for (const ch of text) units += ADV[ch] || 760;
    const sx = Math.min(o.width / Math.max(units * 0.12, 1), 1.6).toFixed(4);
    const sy = (o.capHeight / (0.771 * 120)).toFixed(4);
    const layer = (d, color) => `<g transform="translate(${o.x + d} ${o.y + d}) skewY(${o.skew})"><g transform="scale(${sx} ${sy})"><text fill="${color}" font-size="120" style="font-kerning: none">${esc(text)}</text></g></g>`;
    return `<h1 style="position: absolute; left: 0; top: 0; margin: 0; width: 960px; height: 1344px; font-weight: 400; pointer-events: none"><svg role="img" aria-label="${esc(text)}" viewBox="0 0 960 1344" style="display: block; width: 960px; height: 1344px; overflow: visible; ${DISPLAY}">${o.shadow ? layer(o.shadowOffset, o.shadow) : ''}${layer(0, o.color)}</svg></h1>`;
  }

  /* The toothed gear rail (the stadium's Xtreme Line). curve(x) gives its height across the card. */
  function rail(curve, panel, teeth) {
    const pitch = 43, height = 24, band = 22, pts = [], len = [0];
    for (let x = -70; x <= 1030; x++) pts.push([x, curve(x)]);
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[len.length - 1], top = [];
    for (let s = 0; s < total - pitch; s += pitch) {
      for (const [part, h] of [[0, 0], [0.2, height], [0.5, height], [0.7, 0]]) {
        const at = s + part * pitch;
        let i = len.findIndex((v) => v >= at);
        i = Math.min(Math.max(i, 1), pts.length - 2);
        const t = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]);
        top.push([pts[i][0] + Math.sin(t) * h, pts[i][1] - Math.cos(t) * h]);
      }
    }
    const path = (list) => 'M' + list.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join(' L') + 'Z';
    const low = pts.slice().reverse().filter((_, i) => i % 25 === 0).map(([x, y]) => [x, y + band]);
    const fill = pts.filter((_, i) => i % 25 === 0).map(([x, y]) => [x, y + band - 6]).concat([[1030, 1420], [-70, 1420]]);
    return `<svg aria-hidden="true" viewBox="0 0 960 1344" style="position: absolute; left: 0; top: 0; width: 960px; height: 1344px; overflow: visible"><path fill="${panel}" d="${path(fill)}"/><path fill="${teeth}" d="${path(top.concat(low))}"/></svg>`;
  }
  const frontCurve = (x) => 978 - 150 * Math.pow(Math.max(0, x / 960), 1.9);
  const backCurve = (x) => 262 - 66 * Math.pow(Math.max(0, x / 960), 2.1);

  function shell(bg, ink, body) {
    return `<div class="ncbl-card" style="position: relative; width: 960px; height: 1344px; overflow: hidden; background: ${bg}; font-family: 'Card Plex', 'Arial Narrow', sans-serif; color: ${ink}">${body}</div>`;
  }

  /* The tilted paper label, top right. */
  /* l.isBadge: the big text is a badge name in its medal color (l.color). l.line2 may be left out. */
  function label(l, t) {
    /* A badge name longer than about 9 letters goes on two lines, split where the two halves are most even. */
    let names = [l.big];
    if (l.isBadge && l.big.length > 9 && l.big.includes(' ')) {
      const w = l.big.split(' ');
      names = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).sort((x, y) => Math.max(x[0].length, x[1].length) - Math.max(y[0].length, y[1].length))[0];
    }
    const backH = (l.isBadge ? 126 + names.length * 62 : 226) - (l.line2 ? 0 : 60);
    const big = l.isBadge ? names.map((n) => `<p data-fit="346" style="margin: 0; ${DISPLAY}; font-size: 64px; line-height: 62px; letter-spacing: -1px; white-space: nowrap; color: ${l.color}">${esc(n)}</p>`).join('')
      : `<p data-fit="360" style="margin: 0; ${DISPLAY}; font-size: ${l.isPlace ? 140 : 110}px; line-height: ${l.isPlace ? 116 : 100}px; letter-spacing: -2px; white-space: nowrap">${esc(l.big)}</p>`;
    return `<div style="position: absolute; right: 34px; top: 74px; width: 386px; height: ${backH}px; background: ${t.labelBack}; transform: rotate(6.5deg); clip-path: polygon(0 4%, 99% 0, 100% 96%, 2% 100%)"></div>
<div style="position: absolute; right: 44px; top: 62px; width: 386px; box-sizing: border-box; background: ${PAPER}; color: ${t.labelInk}; padding: 14px 20px 18px; transform: rotate(4deg); clip-path: polygon(0.8% 0, 100% 2%, 98.6% 100%, 0 97%)">
${big}
<p data-fit="346" style="margin: 4px 0 0; font-size: 44px; line-height: 46px; font-weight: 700; white-space: nowrap">${esc(l.line1)}</p>
${l.line2 ? `<p data-fit="346" style="margin: 0; font-size: 37px; line-height: 43px; font-weight: 700; color: ${t.labelAccent}; white-space: nowrap">${esc(l.line2)}</p>` : ''}</div>`;
  }

  /* card.type: 'base' | 'winner' | 'nophoto'. See the samples in preview.html for every field. */
  function renderFront(card) {
    const t = THEMES[card.theme], a = card.art, p = [];
    if (card.type === 'nophoto') {
      p.push(img(a.bladeBack, '', -52, 62, 1060, 6), img(a.bladeDots, card.combo.blade, -60, 40, 1060));
      p.push(`<div style="position: absolute; left: 298px; top: 334px; width: 380px; height: 380px; background: ${PAPER}; clip-path: polygon(50% 0, 64% 2%, 78% 9%, 90% 21%, 98% 36%, 100% 51%, 97% 67%, 89% 81%, 77% 92%, 62% 98%, 48% 100%, 33% 97%, 19% 90%, 9% 78%, 2% 63%, 0 48%, 3% 33%, 11% 19%, 23% 8%, 36% 2%)"></div>
<div style="position: absolute; left: 313px; top: 349px; width: 350px; height: 350px; border-radius: 50%; overflow: hidden; background: #2A2A2E; color: ${PAPER}; font-size: 36px; line-height: 42px; font-weight: 600; display: flex; align-items: center; justify-content: center; text-align: center">${a.avatar ? `<img src="${esc(a.avatar)}" alt="${esc(card.name)}" style="width: 100%; height: 100%; object-fit: cover">` : 'Discord picture'}</div>`);
      p.push(rail(frontCurve, t.panel, PAPER));
    } else {
      if (a.bladeBack) p.push(img(a.bladeBack, '', -52, -20, 1080, 7));
      p.push(img(a.bladeDots, '', -72, -52, 1080), img(a.photo, card.name, ...(a.photoBox || [-20, 80, 850])));   /* photoBox: [x, y, width] of a photo made by card-art.js */
      p.push(rail(frontCurve, t.panel, PAPER), frontParts(partList(card)));
    }
    if (card.type === 'winner') p.push(`<div style="position: absolute; left: 46px; top: 60px; width: 164px; height: 82px; box-sizing: border-box; background: ${PAPER}; color: ${BLACK}; padding: 0 18px; display: flex; align-items: center; justify-content: flex-end; transform: rotate(-3deg); clip-path: polygon(0 3%, 99% 0, 100% 97%, 1.4% 100%)"><span style="font-size: 40px; font-weight: 700">/ ${esc(card.printRun)}</span></div>`);
    /* Play style title (card.playstyle: { title, sub }): a paper tag top left, under the print-run tag on a winner card. */
    if (card.playstyle) p.push(`<div style="position: absolute; left: 42px; top: ${card.type === 'winner' ? 160 : 58}px; box-sizing: border-box; background: ${PAPER}; color: ${BLACK}; padding: 10px 20px 12px; transform: rotate(-3deg); clip-path: polygon(0 3%, 99% 0, 100% 97%, 1.4% 100%)"><p style="margin: 0; ${DISPLAY}; font-size: 46px; line-height: 50px; white-space: nowrap">${esc(card.playstyle.title)}</p><p style="margin: 2px 0 0; font-size: 28px; line-height: 32px; font-weight: 700; white-space: nowrap">${esc(card.playstyle.sub)}</p></div>`);
    p.push(label(card.label, t));
    p.push(nameArt(card.name, { x: 46, y: 1226, skew: -4, width: 866, capHeight: 184, color: t.name, shadow: t.nameShadow, shadowOffset: t.shadowOffset }));
    p.push(`<p style="position: absolute; left: 50px; top: 1259px; margin: 0; font-size: 36px; line-height: 42px; font-weight: 700; color: ${t.footer}">NCBL ${esc(card.season)}</p>
<div style="position: absolute; right: 48px; top: 1216px; width: 520px; text-align: right; color: ${t.footer}">
<p data-fit="520" style="margin: 0; font-size: 40px; line-height: 44px; font-weight: 700; white-space: nowrap">${esc(card.combo.blade)} ${esc(card.combo.ratchet)} ${esc(card.combo.bit)}</p>
<p style="margin: 0; font-size: 36px; line-height: 42px; font-weight: 600">${card.combo.battles ? esc(card.combo.battles) + ' battles' : esc(card.combo.ppb) + ' PPB'}</p></div>`);
    return shell(t.bg, PAPER, p.join('\n'));
  }

  /* PART PICTURES. Sizes follow real life: blade biggest, ratchet a bit smaller, bit smaller (Leaf, 2026-12-22).
     Size = the picture's longest side on the back, in card pixels. part: { src, name, kind, ratio } where ratio is
     width / height of the picture with its see-through margins cut off (1 when unknown). */
  /* Leaf's order, largest first: blade > CXE main blade > CXE over blade > ratchet > bit > lock chip. The main blade of a plain CX
     combo is sized like a CXE main blade, and an assist blade sits between the over blade and the ratchet. */
  const PART_SIZE = { blade: 172, main: 158, over: 144, assist: 134, ratchet: 124, bit: 108, chip: 84 };
  const BLADE_KINDS = ['chip', 'blade', 'main', 'over', 'assist'];
  function partList(card) {
    return card.parts || [{ src: card.art.blade, name: card.combo.blade, kind: 'blade' }, { src: card.art.ratchet, name: card.combo.ratchet, kind: 'ratchet' }, { src: card.art.bit, name: card.combo.bit, kind: 'bit' }];
  }
  /* The size of every picture in one row, scaled so the row is never wider than maxW. Same gap between every picture. */
  function measure(parts, scale, maxW, gap) {
    let sizes = parts.map((q) => { const s = (PART_SIZE[q.kind] || 120) * scale, r = q.ratio || 1; return r >= 1 ? { w: s, h: s / r } : { w: s * r, h: s }; });
    const gaps = gap * Math.max(0, parts.length - 1), wide = sizes.reduce((n, z) => n + z.w, 0);
    if (wide + gaps > maxW) { const f = (maxW - gaps) / wide; sizes = sizes.map((z) => ({ w: z.w * f, h: z.h * f })); }
    return { parts, sizes, gap, w: sizes.reduce((n, z) => n + z.w, 0) + gaps, h: Math.max(0, ...sizes.map((z) => z.h)) };
  }
  /* A measured row, centered on (cx, cy). */
  function place(m, cx, cy) {
    let x = cx - m.w / 2;
    return m.parts.map((q, i) => {
      const z = m.sizes[i], out = `<img src="${esc(q.src)}" alt="${esc(q.name)}" style="position: absolute; left: ${x.toFixed(1)}px; top: ${(cy - z.h / 2).toFixed(1)}px; width: ${z.w.toFixed(1)}px; height: ${z.h.toFixed(1)}px; max-width: none; object-fit: contain${q.kind === 'blade' || q.kind === 'main' ? '; transform: rotate(-14deg)' : ''}">`;
      x += z.w + m.gap;
      return out;
    }).join('');
  }
  /* Back: one row in the combo strip, kept inside the gold lines (strip inside: 976 to 1170). */
  function partRow(parts) {
    let m = measure(parts, 1, 566, 22);
    if (m.h > 172) m = measure(parts, 172 / m.h, 566, 22);
    return place(m, 34 + 566 / 2, 1073);
  }
  /* Front: the blade pieces on top, ratchet and bit underneath, on the right side above the name. */
  function frontParts(parts) {
    const top = parts.filter((q) => BLADE_KINDS.includes(q.kind)), low = parts.filter((q) => !BLADE_KINDS.includes(q.kind));
    const areaW = 420, areaH = 600, gapY = 16, both = top.length && low.length;
    let scale = 1.75, a, b, h;
    for (let n = 0; n < 4; n++) {
      a = measure(top, scale, areaW, 14); b = measure(low, scale, areaW, 24);
      h = a.h + b.h + (both ? gapY : 0);
      if (h <= areaH) break;
      scale *= areaH / h;
    }
    const y = 300 + (areaH - h) / 2;
    return place(a, 742, y + a.h / 2) + place(b, 742, y + a.h + (both ? gapY : 0) + b.h / 2);
  }

  /* The back has the same league colors for every player. */
  function renderBack(card) {
    const a = card.art, p = [];
    p.push(`<div style="position: absolute; left: -48px; top: -48px; width: 1056px; height: 420px; background: #000000"></div>`);
    p.push(`<svg aria-hidden="true" viewBox="0 0 960 1344" style="position: absolute; left: 0; top: 0; width: 960px; height: 1344px; overflow: visible">${[[172, 44, LOGO_BLUE], [236, 34, LOGO_BLUE_DARK], [296, 28, '#263C5F'], [352, 22, '#1A2A44'], [404, 16, '#111C2E']].map(([r, w, c]) => `<circle cx="794" cy="166" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}</svg>`);
    p.push(rail(backCurve, PAPER, LOGO_GOLD));
    p.push(nameArt(card.name, { x: 46, y: 140, skew: 0, width: 592, capHeight: 86, color: PAPER }));
    p.push(`<p style="position: absolute; left: 48px; top: 154px; margin: 0; font-size: 42px; line-height: 50px; font-weight: 700; color: ${PAPER}">${esc(card.season)}, ${esc(card.record)} match record</p>`);
    p.push(img(a.logo, 'NorCal Beyblade League', 664, 36, 260));

    p.push('<div style="position: absolute; left: 48px; top: 334px; width: 864px; display: flex; justify-content: space-between; gap: 16px">' + card.stats.map((s) => {
      const best = s.key === card.bestStat, c = best ? '#000000' : LOGO_BLUE_TEXT;
      return `<div${best ? ` style="background: ${LOGO_GOLD}; margin: -14px -14px -12px; padding: 14px 14px 12px; clip-path: polygon(0 2%, 99% 0, 100% 97%, 1.5% 100%)"` : ''}>
<p style="margin: 0; ${DISPLAY}; font-size: 63px; line-height: 64px; letter-spacing: -1.5px; color: ${c}">${esc(s.value)}</p>
<p style="margin: 2px 0 0; font-size: 31px; line-height: 36px; font-weight: 600; white-space: nowrap">${esc(s.label)}</p>
${s.topPercent == null ? '' : `<p style="margin: 2px 0 0; font-size: 31px; line-height: 36px; font-weight: 700; color: ${c}">Top ${esc(s.topPercent)}%</p>`}</div>`;
    }).join('') + '</div>');

    /* Table: up to 4 events use the full row size. More events shrink the rows so it never reaches the combo strip. */
    const rowH = Math.min(69, 345 / (card.events.length + 1)), fs = Math.min(36, rowH * 0.7), lh = Math.min(44, rowH * 0.8), pad = Math.max(0, rowH - 2 - lh);
    const cell = `padding-top: ${pad * 11 / 23}px; padding-bottom: ${pad * 12 / 23}px; font-size: ${fs}px; line-height: ${lh}px`;
    const align = ['left', 'left', 'left', 'right', 'right'], widths = [31, 15, 20, 17, 17];
    const td = (v, i, extra) => i === 0 ? `<th scope="row" style="text-align: left; ${cell}; font-weight: 700${extra}">${esc(v)}</th>` : `<td style="text-align: ${align[i]}; ${cell}${extra}">${esc(v)}</td>`;
    p.push(`<table class="ncbl-log" style="position: absolute; left: 34px; top: 524px; width: 892px"><thead><tr>${['Event', 'Date', 'Finish', 'Battles won', 'PPB'].map((h, i) => `<th scope="col" style="width: ${widths[i]}%; text-align: ${align[i]}">${h}</th>`).join('')}</tr></thead><tbody>${card.events.map((e) => {
      const x = e.won ? `; background: ${LOGO_GOLD}; font-weight: 700` : '';
      return '<tr>' + [e.event, e.date, e.finish, e.battlesWon, e.ppb].map((v, i) => td(v, i, x)).join('') + '</tr>';
    }).join('')}</tbody><tfoot><tr>${[card.season, '', '', card.seasonTotals.battlesWon, card.seasonTotals.ppb].map((v, i) => td(v, i, '; font-weight: 700')).join('')}</tr></tfoot></table>`);

    p.push(`<div style="position: absolute; left: -48px; top: 968px; width: 1056px; height: 210px; background: ${LOGO_BLUE_DARK}; border-top: 8px solid ${LOGO_GOLD}; border-bottom: 8px solid ${LOGO_GOLD}; box-sizing: border-box"></div>`);
    /* card.parts (optional) lists the combo's pictures when it is not simply blade + ratchet + bit: two-part combos and CX blades. */
    /* Every picture is fitted inside the strip's gold lines, whatever its shape (Leaf, 2026-12-22). */
    p.push(partRow(partList(card)));
    p.push(`<div style="position: absolute; left: 618px; top: 992px; width: 296px; color: ${PAPER}">
<p style="margin: 0; font-size: 31px; line-height: 38px; font-weight: 600">Top combo</p>
<p data-fit="294" style="margin: 0; font-size: 40px; line-height: 42px; font-weight: 700; white-space: nowrap">${esc(card.combo.blade)}</p>
<p data-fit="294" style="margin: 0; font-size: 40px; line-height: 42px; font-weight: 700; white-space: nowrap">${esc(card.combo.ratchet)} ${esc(card.combo.bit)}</p>
<p style="margin: 2px 0 0; font-size: 31px; line-height: 38px; font-weight: 600; white-space: nowrap; letter-spacing: -0.2px">${esc(card.combo.ppb)} PPB</p></div>
<div style="position: absolute; left: 48px; top: 1216px; width: 864px; display: flex; justify-content: flex-end; align-items: flex-end; font-size: 28px; line-height: 35px; font-weight: 500">
<p style="margin: 0; font-weight: 700; white-space: nowrap">Card ${esc(card.cardNumber)}</p></div>`);
    return shell(PAPER, '#000000', p.join('\n'));
  }

  /* Best stat = lowest "top %". On a tie, the first one in the list wins, so keep the order: sets, ppb, matches, battles. */
  function pickBestStat(stats) {
    return stats.reduce((best, s) => (s.topPercent < best.topPercent ? s : best)).key;
  }

  /* Call after the card is on the page AND fonts are loaded. Shrinks only text that is too long for its spot. */
  function fitCard(el) {
    el.querySelectorAll('[data-fit]').forEach((n) => {
      const max = Number(n.dataset.fit);
      let size = parseFloat(getComputedStyle(n).fontSize);
      const width = () => n.scrollWidth > n.clientWidth ? n.scrollWidth : 0;
      while (width() > max && size > 20) { size -= 1; n.style.fontSize = size + 'px'; }
    });
  }

  root.NCBLCards = { renderFront, renderBack, pickBestStat, fitCard, THEMES };
})(typeof window !== 'undefined' ? window : globalThis);
