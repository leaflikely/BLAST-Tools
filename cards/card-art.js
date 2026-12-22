/* Makes the player card artwork in the browser, in the same style as the approved samples.
   It follows make_art.py from the approved card template step by step (same dot size, same paper edge).
   NCBLCardArt.dots(img, light, dark)   blade picture -> two-color print dots (canvas)
   NCBLCardArt.shape(img, color)        blade picture -> its solid shape, the layer behind the dots (canvas)
   NCBLCardArt.readPhoto(img)           checks a player photo: { problem } or { box, edged }
   NCBLCardArt.photo(img, info, edgeColor, frame)   player photo -> framed, with the cut-paper edge (canvas) */
(function (root) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const clip = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function draw(img, w, h) {
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  }
  const size = (img) => [img.naturalWidth || img.width, img.naturalHeight || img.height];

  // Soft blur of one layer (same as a Gaussian blur with the given spread).
  function blur(src, w, h, sigma) {
    const r = Math.ceil(sigma * 3), k = [];
    let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sigma * sigma)); k.push(v); sum += v; }
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) { const q = x + i; v += k[i + r] * src[y * w + (q < 0 ? 0 : q >= w ? w - 1 : q)]; }
      tmp[y * w + x] = v / sum;
    }
    for (let i = -r; i <= r; i++) {
      const f = k[i + r] / sum;
      for (let y = 0; y < h; y++) {
        const q = y + i, from = (q < 0 ? 0 : q >= h ? h - 1 : q) * w, to = y * w;
        for (let x = 0; x < w; x++) out[to + x] += f * tmp[from + x];
      }
    }
    return out;
  }

  function dots(img, light, dark) {
    const w = 2300, p = 26, [iw, ih] = size(img), h = Math.floor(ih * w / iw), n = w * h;
    const d = draw(img, w, h), L0 = new Float32Array(n);
    for (let i = 0; i < n; i++) L0[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
    const L = blur(L0, w, h, 3);
    const seen = [];
    for (let i = 0; i < n; i += 7) if (d[i * 4 + 3] > 128) seen.push(L[i]);
    seen.sort((a, b) => a - b);
    const lo = seen[Math.floor(seen.length * 0.03)] || 0, hi = seen[Math.floor(seen.length * 0.97)] || 1;
    // the dot pattern: a wavy grid turned 45 degrees; the darker (or lighter) the picture, the bigger the dot
    const step = Math.SQRT1_2 / p, two = 2 * Math.PI;
    const wave = (x, y, o) => (Math.cos(two * ((x + y) * step + o)) + Math.cos(two * ((y - x) * step + o))) / 4 + 0.5;
    const cut = (o) => {
      const s = [];
      for (let y = 0; y < h; y += 7) for (let x = 0; x < w; x += 7) s.push(wave(x, y, o));
      s.sort((a, b) => a - b);
      return Float32Array.from({ length: 256 }, (_, i) => s[Math.round(i / 255 * (s.length - 1))]);
    };
    const qd = cut(0.5), ql = cut(0), at = (q, t) => { const f = (1 - t) * 255, i = Math.floor(f); return i >= 255 ? q[255] : q[i] + (q[i + 1] - q[i]) * (f - i); };
    const D = rgb(dark), W = rgb(light), c = canvas(w, h), g = c.getContext('2d'), out = g.createImageData(w, h), o = out.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const al = d[i * 4 + 3] / 255;
      if (!al) continue;
      const v = clip((L[i] - lo) / (hi - lo || 1));
      const td = Math.pow(clip((0.55 - v) / 0.5), 0.8), tl = Math.pow(clip((v - 0.42) / 0.52), 0.9);
      const a = td > 0.02 ? clip((wave(x, y, 0.5) - at(qd, td)) * p * 0.9 + 0.5) * al : 0;
      const b = tl > 0.02 ? clip((wave(x, y, 0) - at(ql, tl)) * p * 0.9 + 0.5) * al : 0;
      const t = b + a * (1 - b);
      if (!t) continue;
      for (let k = 0; k < 3; k++) o[i * 4 + k] = (W[k] * b + D[k] * a * (1 - b)) / t;
      o[i * 4 + 3] = t * 255;
    }
    g.putImageData(out, 0, 0);
    return c;
  }

  function shape(img, color) {
    const w = 1500, [iw, ih] = size(img), h = Math.floor(ih * w / iw), d = draw(img, w, h), C = rgb(color);
    const c = canvas(w, h), g = c.getContext('2d'), out = g.createImageData(w, h), o = out.data;
    for (let i = 0; i < w * h; i++) { o[i * 4] = C[0]; o[i * 4 + 1] = C[1]; o[i * 4 + 2] = C[2]; o[i * 4 + 3] = Math.max(0, Math.min(255, (d[i * 4 + 3] - 110) * 8)); }
    g.putImageData(out, 0, 0);
    return c;
  }

  /* ---------- player photo ---------- */
  // The card shows this 1062.5 wide at x -52, y -48: wide enough to run behind the part pictures to the card's right edge and
  // over the top edge (it used to stop at x 830, which cut the photo off on the right). 0.625 card pixels per photo pixel.
  const OUT_W = 1700, OUT_H = 1705, EDGE = 24.5, MARGIN = 70;

  function readPhoto(img) {
    const [iw, ih] = size(img), k = Math.min(1, 900 / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
    const d = draw(img, w, h), solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
    let clear = 0, x0 = w, x1 = -1, y0 = h, y1 = -1;
    const widths = new Array(h).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y)) { clear++; continue; }
      widths[y]++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (clear < w * h * 0.01) return { problem: 'This photo still has its background. Remove the background first, then choose it again.' };
    if (x1 < 0) return { problem: 'This picture is empty.' };
    // Does it already have a paper edge? Then nearly every pixel just inside the outline is the same paper white or gold.
    const near = { '#F4F5F1': 0, '#D6A53A': 0 }; let ring = 0;
    for (let y = y0 + 1; y < y1 - 2; y++) for (let x = Math.max(4, x0); x < Math.min(w - 4, x1 + 1); x++) {
      const side = !solid(x - 1, y) ? 1 : !solid(x + 1, y) ? -1 : 0;
      if (!side || !solid(x + side * 3, y)) continue;
      ring++;
      const i = (y * w + x + side * 3) * 4;
      for (const c in near) { const q = rgb(c); if (Math.abs(d[i] - q[0]) + Math.abs(d[i + 1] - q[1]) + Math.abs(d[i + 2] - q[2]) < 60) near[c]++; }
    }
    const edged = Object.keys(near).find((c) => ring > 20 && near[c] > ring * 0.85) || '';
    // How wide the person is around the shoulders and chest, to choose a starting size.
    const from = y0 + Math.round((x1 - x0) * 0.6), rows = widths.slice(Math.min(from, y1), Math.min(y1 + 1, from + Math.round((x1 - x0) * 0.8))).sort((a, b) => a - b);
    return { edged, box: { x0: x0 / k, x1: (x1 + 1) / k, y0: y0 / k, y1: (y1 + 1) / k, body: (rows[Math.floor(rows.length / 2)] || x1 - x0) / k } };
  }

  // Grow a yes/no mask by r pixels in every direction (exact distances).
  function grow(mask, w, h, r) {
    const INF = 1e9, f = new Float64Array(w * h);
    for (let x = 0; x < w; x++) {
      let q = INF;
      for (let y = 0; y < h; y++) { q = mask[y * w + x] ? 0 : q + 1; f[y * w + x] = q; }
      q = INF;
      for (let y = h - 1; y >= 0; y--) { q = mask[y * w + x] ? 0 : q + 1; if (q < f[y * w + x]) f[y * w + x] = q; }
    }
    const out = new Uint8Array(w * h), R = Math.floor(r), r2 = r * r;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = f[y * w + x];
      if (v > r) continue;
      const reach = Math.min(R, Math.floor(Math.sqrt(r2 - v * v)));
      out.fill(1, y * w + Math.max(0, x - reach), y * w + Math.min(w, x + reach + 1));
    }
    return out;
  }
  // Outer outlines of every solid area in the mask, as lists of points.
  function outlines(mask, w, h) {
    const seen = new Uint8Array(w * h), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x], list = [];
    const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let s = 0; s < w * h; s++) {
      if (!mask[s] || seen[s]) continue;
      const stack = [s]; seen[s] = 1; let area = 0;
      while (stack.length) {
        const i = stack.pop(), x = i % w, y = (i - x) / w; area++;
        for (const [a, b] of D) if (on(x + a, y + b) && !seen[i + a + b * w]) { seen[i + a + b * w] = 1; stack.push(i + a + b * w); }
      }
      if (area <= 5000) continue;
      // walk along the pixel edges, keeping the solid area on the right
      const sx = s % w, sy = (s - sx) / w, pts = []; let x = sx, y = sy, dir = 0;
      do {
        pts.push([x, y]);
        x += D[dir][0]; y += D[dir][1];
        const ahead = [[0, 0, 0, -1], [-1, 0, 0, 0], [-1, -1, -1, 0], [0, -1, -1, -1]][dir];   // right pixel, left pixel in front of us
        const right = on(x + ahead[0], y + ahead[1]), left = on(x + ahead[2], y + ahead[3]);
        if (left) dir = (dir + 3) % 4; else if (!right) dir = (dir + 1) % 4;
      } while (x !== sx || y !== sy);
      list.push(pts);
    }
    return list;
  }
  // Straight cuts, like scissors: drop every point that is within eps of the line between its neighbors.
  function straighten(pts, eps) {
    let far = 0, best = -1;
    pts.forEach((p, i) => { const q = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (q > best) { best = q; far = i; } });
    const part = (a) => {
      const keep = new Uint8Array(a.length), todo = [[0, a.length - 1]]; keep[0] = keep[a.length - 1] = 1;
      while (todo.length) {
        const [i, j] = todo.pop(), [ax, ay] = a[i], dx = a[j][0] - ax, dy = a[j][1] - ay, len = Math.hypot(dx, dy) || 1;
        let m = eps, at = -1;
        for (let k = i + 1; k < j; k++) { const v = Math.abs((a[k][0] - ax) * dy - (a[k][1] - ay) * dx) / len; if (v > m) { m = v; at = k; } }
        if (at > 0) { keep[at] = 1; todo.push([i, at], [at, j]); }
      }
      return a.filter((_, k) => keep[k]);
    };
    return part(pts.slice(0, far + 1)).concat(part(pts.slice(far).concat([pts[0]])).slice(1, -1));
  }

  /* frame: { zoom: 1, x: 0, y: 0 }. x and y move the player, in card pixels. */
  function photo(img, info, edgeColor, frame) {
    const b = info.box, w = OUT_W + 2 * MARGIN, h = OUT_H + 2 * MARGIN;
    const top = 237, low = OUT_H - 20;                                  // where the head starts, and how far down the picture must reach
    let s = Math.max(960 / b.body, (low - top) / (b.y1 - b.y0)) * (frame.zoom || 1);
    const cx = 731 + (frame.x || 0) * 1.6;                              // the player's middle, at card x 405
    const y = Math.max(top + (frame.y || 0) * 1.6, low - (b.y1 - b.y0) * s);   // never leave a gap above the toothed rail
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, MARGIN + cx - (b.x0 + b.x1) / 2 * s, MARGIN + y - b.y0 * s, size(img)[0] * s, size(img)[1] * s);
    const out = canvas(OUT_W, OUT_H), og = out.getContext('2d');
    if (info.edged) { og.drawImage(c, -MARGIN, -MARGIN); return out; }
    const pic = g.getImageData(0, 0, w, h), d = pic.data, n = w * h, mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) mask[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    for (let k = 0; k < 3; k++) {                                       // a little sharper, for print
      const one = new Float32Array(n);
      for (let i = 0; i < n; i++) one[i] = d[i * 4 + k];
      const soft = blur(one, w, h, 2.5);
      for (let i = 0; i < n; i++) d[i * 4 + k] = one[i] + 0.5 * (one[i] - soft[i]);
    }
    const sharp = canvas(w, h); sharp.getContext('2d').putImageData(pic, 0, 0);
    og.fillStyle = edgeColor;
    outlines(grow(mask, w, h, EDGE), w, h).forEach((pts) => {
      og.beginPath();
      straighten(pts, 8).forEach(([x, q], i) => og[i ? 'lineTo' : 'moveTo'](x - MARGIN, q - MARGIN));
      og.closePath(); og.fill();
    });
    og.drawImage(sharp, -MARGIN, -MARGIN);
    return out;
  }

  root.NCBLCardArt = { dots, shape, readPhoto, photo, PAPER_EDGE: '#F4F5F1', GOLD_EDGE: '#D6A53A' };
})(window);
