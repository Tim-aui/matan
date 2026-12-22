// Рисунки: числовая прямая, графики, суммы рядов. Все рисуются в SVG шириной 560.
window.FIG = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const FW = 560;
  const fmt = v => { const r = Math.round(v * 100) / 100; return (Object.is(r, -0) ? '0' : String(r)).replace('.', ',').replace('-', '−'); };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const piL = v => {
    const k = Math.round(v * 4 / Math.PI);
    if (Math.abs(k * Math.PI / 4 - v) > 1e-9) return fmt(v);
    if (k === 0) return '0';
    let n = k, d = 4; const g = gcd(Math.abs(n), d); n /= g; d /= g;
    return (n < 0 ? '−' : '') + (Math.abs(n) === 1 ? '' : Math.abs(n)) + 'π' + (d === 1 ? '' : '/' + d);
  };

  function frame(svg, o) {
    const W = FW, H = o.H || 260;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.replaceChildren();
    const X = x => (x - o.x0) / (o.x1 - o.x0) * W, Y = y => H - (y - o.y0) / (o.y1 - o.y0) * H;
    const el = (tag, a, par) => {
      const e = document.createElementNS(NS, tag);
      for (const k in a) { if (k === 'fill' || k === 'stroke') e.style[k] = a[k]; else e.setAttribute(k, a[k]); }
      (par || svg).appendChild(e); return e;
    };
    const P = { W, H, X, Y, el };
    P.txt = (x, y, t, a = {}) => {
      const e = el('text', { x, y, 'text-anchor': a.a || 'middle', 'font-size': a.s || 14, 'font-weight': a.w || 400, fill: a.c || 'var(--ink)' });
      e.style.paintOrder = 'stroke'; e.style.stroke = 'var(--card)'; e.style.strokeWidth = '4px'; e.style.strokeLinejoin = 'round';
      e.textContent = t; return e;
    };
    P.band = (xa, xb, c, op) => el('rect', { x: X(xa), y: 0, width: Math.max(0, X(xb) - X(xa)), height: H, fill: c, opacity: op });
    P.vline = (x, c, dash) => el('line', { x1: X(x), x2: X(x), y1: 0, y2: H, stroke: c || 'var(--ink)', 'stroke-dasharray': dash || '', 'stroke-width': 1.5 });
    P.hline = (y, c, dash, w) => el('line', { x1: 0, x2: W, y1: Y(y), y2: Y(y), stroke: c || 'var(--ink)', 'stroke-dasharray': dash || '', 'stroke-width': w || 1.5 });
    P.dot = (x, y, a = {}) => el('circle', { cx: X(x), cy: Y(y), r: a.r || 6, fill: a.f || a.c || 'var(--blue)', stroke: a.c || 'var(--card)', 'stroke-width': a.sw || 2 });
    P.pts = (arr, a = {}) => {
      let d = '', pen = false; const lim = (o.y1 - o.y0) * 3;
      for (const [x, y] of arr) {
        if (!isFinite(y) || y > o.y1 + lim || y < o.y0 - lim) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); pen = true;
      }
      return el('path', { d, fill: 'none', stroke: a.c || 'var(--blue)', 'stroke-width': a.w || 3, opacity: a.op || 1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    };
    P.curve = (f, a = {}) => {
      const xa = a.a ?? o.x0, xb = a.b ?? o.x1;
      const br = [xa, ...(a.br || []).filter(t => t > xa && t < xb).sort((p, q) => p - q), xb];
      for (let i = 0; i + 1 < br.length; i++) {
        const u = br[i] + 1e-6, v = br[i + 1] - 1e-6, m = Math.max(30, Math.round(500 * (v - u) / (xb - xa))), arr = [];
        for (let j = 0; j <= m; j++) { const x = u + (v - u) * j / m; arr.push([x, f(x)]); }
        P.pts(arr, a);
      }
    };
    (o.xt || []).forEach(t => el('line', { x1: X(t), x2: X(t), y1: 0, y2: H, stroke: 'var(--line)', 'stroke-width': 1 }));
    (o.yt || []).forEach(t => el('line', { x1: 0, x2: W, y1: Y(t), y2: Y(t), stroke: 'var(--line)', 'stroke-width': 1 }));
    const hasX = o.y0 < 0 && o.y1 > 0, hasY = o.x0 < 0 && o.x1 > 0 && !o.noY;
    if (hasX) el('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: 'var(--ink)', 'stroke-width': 1.5 });
    if (hasY) el('line', { x1: X(0), x2: X(0), y1: 0, y2: H, stroke: 'var(--ink)', 'stroke-width': 1.5 });
    const xl = o.xl || fmt, ty = hasX ? Y(0) + 17 : H - 5;
    (o.xt || []).forEach(t => { if (t === 0 && hasY) { P.txt(X(0) - 8, ty, '0', { s: 13, c: 'var(--mut)' }); return; } P.txt(X(t), ty, xl(t), { s: 13, c: 'var(--mut)' }); });
    const tx = hasY ? X(0) - 6 : 4;
    (o.yt || []).forEach(t => { if (t === 0 && hasX) return; P.txt(tx, Y(t) + 4, fmt(t), { s: 13, c: 'var(--mut)', a: hasY ? 'end' : 'start' }); });
    return P;
  }

  // Числовая прямая с промежутком
  function line(svg, d) {
    const B = d.B === Infinity ? d.A + 4 : d.B, w = B - d.A;
    const P = frame(svg, { H: 140, x0: d.A - w * .45, x1: B + w * .45, y0: -1.15, y1: 1, noY: true });
    P.el('line', { x1: 0, x2: P.W, y1: P.Y(0), y2: P.Y(0), stroke: 'var(--ink)', 'stroke-width': 2 });
    (d.ticks || []).forEach(t => { P.el('line', { x1: P.X(t), x2: P.X(t), y1: P.Y(.1), y2: P.Y(-.1), stroke: 'var(--ink)', 'stroke-width': 2 }); P.txt(P.X(t), P.Y(-.45), fmt(t), { s: 13, c: 'var(--mut)' }); });
    const x1 = d.B === Infinity ? P.W : P.X(B);
    P.el('rect', { x: P.X(d.A), y: P.Y(.2), width: x1 - P.X(d.A), height: P.Y(-.2) - P.Y(.2), fill: 'var(--blue)', opacity: .3 });
    if (d.B === Infinity) P.txt(P.W - 14, P.Y(0) + 6, '→', { s: 22, w: 800, c: 'var(--blue)' });
    const end = (x, inc, lab, ver) => {
      if (inc === null) P.dot(x, 0, { f: 'var(--card)', c: 'var(--ink)', r: 8, sw: 3 });
      else P.dot(x, 0, inc ? { f: 'var(--grn)', c: 'var(--grn)', r: 9 } : { f: 'var(--card)', c: 'var(--red)', r: 9, sw: 3 });
      P.txt(P.X(x), P.Y(-.5), lab, { s: 15, w: 700 });
      if (ver) P.txt(P.X(x), P.Y(-.9), ver, { s: 13, c: inc ? 'var(--grn)' : 'var(--red)', w: 600 });
    };
    end(d.A, d.inA, d.lA, d.la);
    if (d.B !== Infinity) end(B, d.inB, d.lB, d.lb);
    if (d.ans) P.txt((P.X(d.A) + x1) / 2, P.Y(.55), d.ans, { s: 16, w: 800 });
  }

  // Функция на (0,l) и её продолжение
  function four(svg, d) {
    const l = d.l, mode = d.mode || 'given', ev = mode === 'even';
    const per = x => {
      if (mode === 'given') return (x > 0 && x < l) ? d.f0(x) : NaN;
      const t = ((x + l) % (2 * l) + 2 * l) % (2 * l) - l;
      if (t > 0) return d.f0(t); if (t < 0) return ev ? d.f0(-t) : -d.f0(-t); return NaN;
    };
    const pts = d.pts || [];
    let R0, R1;
    if (mode === 'given') { R0 = -0.35 * l; R1 = 1.3 * l; }
    else { const R = Math.max(d.copies ? 1.75 * l : 1.3 * l, ...pts.map(a => Math.abs(a) + 0.3 * l)); R0 = -R; R1 = R; }
    let lo = 0, hi = 0;
    for (let i = 0; i <= 400; i++) { const v = per((mode === 'given' ? 0 : -l) + (mode === 'given' ? l : 2 * l) * i / 400 + 1e-7); if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    const top = pts.length && d.showS !== false ? (hi - lo) * .7 + .8 : (hi - lo) * .3 + .4;
    const xt = []; const step = d.pi ? Math.PI / 2 : (d.step || 1);
    for (let k = Math.ceil(R0 / step); k * step <= R1 + 1e-9; k++) xt.push(k * step);
    const yt = []; for (let y = Math.ceil(lo - .3); y <= Math.floor(hi + .3); y++) yt.push(y);
    const P = frame(svg, { H: d.H || 280, x0: R0, x1: R1, y0: lo - (hi - lo) * .25 - .4, y1: hi + top, xt, yt, xl: d.pi ? piL : fmt });
    const br = []; for (let k = -3; k <= 3; k++) [0, l, -l, ...(d.br || []), ...(d.br || []).map(b => -b)].forEach(b => br.push(b + 2 * k * l));
    if (mode !== 'given') {
      if (d.copies !== false) P.curve(per, { c: 'var(--mut)', w: 4, op: .4, br });
      P.curve(per, { c: 'var(--red)', w: 4, a: -l, b: 0, br });
      [-l, l].forEach(e => P.vline(e, 'var(--mut)', '5 4'));
    }
    P.curve(per, { c: 'var(--blue)', w: 4, a: 0, b: l, br });
    // концы кусков: пустые кружки
    if (mode === 'given') {
      [0, ...(d.br || []), l].forEach(b => { const L = per(b - 1e-7), Rr = per(b + 1e-7); if (isFinite(L)) P.dot(b, L, { f: 'var(--card)', c: 'var(--blue)', r: 4.5, sw: 2 }); if (isFinite(Rr)) P.dot(b, Rr, { f: 'var(--card)', c: 'var(--blue)', r: 4.5, sw: 2 }); });
    }
    if (mode !== 'given' && d.tags !== false) {
      P.txt(P.X(l / 2), 16, 'дали в условии', { s: 13, c: 'var(--blue)', w: 700 });
      P.txt(P.X(-l / 2), 16, ev ? 'дорисовали зеркалом' : 'зеркалом и вниз', { s: 13, c: 'var(--red)', w: 700 });
    }
    (d.vals || []).forEach(([x, lab]) => { const v = per(x); P.dot(x, v, { f: 'var(--ink)', r: 5 }); P.txt(P.X(x), P.Y(v) - 12, lab, { s: 13, w: 700 }); });
    pts.forEach((a, i) => {
      const L = per(a - 1e-7), Rr = per(a + 1e-7), S = (L + Rr) / 2;
      const jump = Math.abs(L - Rr) > 1e-6;
      if (jump || d.lr) {
        P.el('line', { x1: P.X(a), x2: P.X(a), y1: P.Y(L), y2: P.Y(Rr), stroke: 'var(--ink)', 'stroke-dasharray': '3 3', 'stroke-width': 1.5 });
        P.dot(a, L, { f: 'var(--card)', c: 'var(--blue)', r: 6, sw: 3 }); P.dot(a, Rr, { f: 'var(--card)', c: 'var(--red)', r: 6, sw: 3 });
      }
      if (d.lr) {
        P.txt(P.X(a) - 10, P.Y(L) + 5, 'слева ' + fmt(L), { s: 14, w: 700, c: 'var(--blue)', a: 'end' });
        P.txt(P.X(a) + 10, P.Y(Rr) + 5, 'справа ' + fmt(Rr), { s: 14, w: 700, c: 'var(--red)', a: 'start' });
      }
      if (d.showS !== false) {
        P.dot(a, S, { f: '#f2b705', c: 'var(--ink)', r: 7, sw: 1.5 });
        const ly = i % 2 === 0 ? 40 : 60;
        P.el('line', { x1: P.X(a), x2: P.X(a), y1: ly + 5, y2: P.Y(S) - 8, stroke: '#d9a300', 'stroke-dasharray': '2 3', 'stroke-width': 1.5 });
        P.txt(P.X(a), ly, 'S(' + (d.pi ? piL(a) : fmt(a)) + ') = ' + (d.sLab && d.sLab[i] ? d.sLab[i] : fmt(S)), { s: 14, w: 800 });
      }
    });
  }

  // Столбики частичных сумм
  function psum(svg, d) {
    const N = d.N || 12; let s = 0; const S = [];
    for (let n = 1; n <= N; n++) { s += d.a(n); S.push(s); }
    const hi = Math.max(d.lim ?? 0, ...S) * 1.15 + .1, lo = Math.min(0, ...S);
    const P = frame(svg, { H: 230, x0: 0.3, x1: N + .7, y0: lo - .05, y1: hi, yt: d.yt || [], noY: true });
    S.forEach((v, i) => {
      const n = i + 1;
      P.el('rect', { x: P.X(n - .32), width: P.X(n + .32) - P.X(n - .32), y: P.Y(Math.max(v, 0)), height: Math.abs(P.Y(v) - P.Y(0)), fill: 'var(--blue)', opacity: .85 });
      if (n <= (d.lab || 4)) P.txt(P.X(n), P.Y(Math.max(v, 0)) - 6, fmt(v), { s: 12, w: 700 });
      P.txt(P.X(n), P.H - 4, String(n), { s: 12, c: 'var(--mut)' });
    });
    if (d.lim !== undefined) { P.hline(d.lim, 'var(--red)', '6 4', 2); P.txt(P.W - 6, P.Y(d.lim) - 7, d.limLab || ('предел ' + fmt(d.lim)), { a: 'end', s: 14, w: 800, c: 'var(--red)' }); }
    P.txt(8, 18, d.title || 'сумма первых n членов', { a: 'start', s: 13, w: 700, c: 'var(--mut)' });
  }

  // Члены ряда и потолки
  function weier(svg, d) {
    const COL = ['var(--blue)', 'var(--red)', 'var(--grn)'];
    const P = frame(svg, { H: 270, x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 + (d.y1 - d.y0) * .32, xt: d.xt, yt: d.yt || [], noY: d.noY, xl: d.pi ? piL : fmt });
    if (d.E && d.E[0] > d.x0) { P.band(d.x0, d.E[0], 'var(--mut)', .15); P.txt(P.X((d.x0 + d.E[0]) / 2), P.H - 8, 'не в E', { s: 13, c: 'var(--mut)' }); }
    d.ns.forEach((n, i) => {
      const c = d.c(n), col = COL[i];
      P.hline(c, col, '6 4'); if (d.y0 < 0) P.hline(-c, col, '6 4');
      P.curve(x => d.u(x, n), { c: col, w: 2.5, a: d.E ? d.E[0] : d.x0 });
      if (d.dotAt !== undefined) P.dot(d.dotAt, c, { f: col, r: 6 });
      P.txt(P.W - 6, 18 + i * 18, 'n = ' + n + ': потолок = ' + (d.cl ? d.cl(n) : fmt(c)), { a: 'end', s: 14, w: 700, c: col });
    });
  }

  // Функция и её ряд Тейлора
  function tay(svg, d) {
    const P = frame(svg, Object.assign({ H: 260 }, d.v));
    P.band(d.I[0], d.I[1], '#f2b705', .28);
    P.curve(d.f, { c: 'var(--ink)', w: 4.5, br: d.br || [] });
    d.Ns.forEach((N, i) => P.curve(x => d.s(x, N), { c: i ? 'var(--blue)' : 'var(--red)', w: 2.5 }));
    P.txt((P.X(d.I[0]) + P.X(d.I[1])) / 2, 18, 'сходится ' + d.lab, { s: 14, w: 800 });
  }

  // Функция и сумма ряда Фурье
  function fsum(svg, d) {
    const P = frame(svg, { H: 240, x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1, xt: d.xt, yt: d.yt || [], xl: d.pi ? piL : fmt });
    P.curve(d.fv, { c: 'var(--mut)', w: 6, op: .45, br: d.br });
    P.curve(d.SN, { c: 'var(--blue)', w: 2.5 });
    (d.mid || []).forEach(([x, y]) => P.dot(x, y, { f: '#f2b705', c: 'var(--ink)', r: 7, sw: 1.5 }));
  }

  // Произвольные кривые
  function curves(svg, d) {
    const P = frame(svg, Object.assign({ H: 240 }, d.v));
    (d.bands || []).forEach(([a, b]) => P.el('rect', { x: 0, y: P.Y(b), width: P.W, height: P.Y(a) - P.Y(b), fill: '#f2b705', opacity: .3 }));
    (d.hl || []).forEach(([y, c, lab]) => { P.hline(y, c, '6 4'); if (lab) P.txt(P.W - 6, P.Y(y) - 6, lab, { a: 'end', s: 14, w: 700, c }); });
    d.fs.forEach(f => P.curve(f.f, { c: f.c || 'var(--blue)', w: f.w || 3, br: f.br || [] }));
    (d.dots || []).forEach(([x, y, lab, c]) => { P.dot(x, y, { f: c || 'var(--red)', r: 6 }); if (lab) P.txt(P.X(x) + 10, P.Y(y) - 8, lab, { a: 'start', s: 14, w: 700 }); });
  }

  function rk2(F, y0, v0, a, b, h = 0.004) {
    const out = [];
    for (const dir of [-1, 1]) {
      const end = dir < 0 ? a : b; let x = 0, y = y0, v = v0; const arr = [[0, y0]]; const hh = h * dir;
      while (dir * (end - x) > 1e-9 && Math.abs(y) < 1e4) {
        const k1 = F(x, y, v), k2 = F(x + hh / 2, y + hh / 2 * k1[0], v + hh / 2 * k1[1]), k3 = F(x + hh / 2, y + hh / 2 * k2[0], v + hh / 2 * k2[1]), k4 = F(x + hh, y + hh * k3[0], v + hh * k3[1]);
        y += hh / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += hh / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); x += hh; arr.push([x, y]);
      }
      if (dir < 0) out.unshift(...arr.reverse()); else out.push(...arr.slice(1));
    }
    return out;
  }
  function de(svg, d) {
    const P = frame(svg, { H: 250, x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1, xt: d.xt, yt: d.yt });
    P.pts(d.sol(), { c: 'var(--ink)', w: 4.5 });
    P.curve(x => d.c.reduce((s, c, j) => s + c * x ** j, 0), { c: 'var(--blue)', w: 2.5 });
    P.dot(0, d.c[0], { f: 'var(--red)', r: 6 });
  }

  const T = { line, four, psum, weier, tay, fsum, curves, de };
  return {
    draw(svg, spec) { try { T[spec.t](svg, spec); } catch (e) { console.error('fig', e); } },
    rk2, fmt
  };
})();