/* LichenLens: authored line plates for the five growth forms (SVG strings).
   Technique: ink outline + translucent wash, hatching for substrate, stipple for powder. */
(function () {
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function f(n) { return Math.round(n * 10) / 10; }

  var W = 320, H = 240;
  var INK = 'var(--ink)';

  function hatch(id, angle, gap, op) {
    return '<pattern id="' + id + '" width="' + gap + '" height="' + gap + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + angle + ')">' +
      '<line x1="0" y1="0" x2="0" y2="' + gap + '" stroke="' + INK + '" stroke-width="0.9" opacity="' + op + '"/></pattern>';
  }

  function wrap(uid, defs, body) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" focusable="false" aria-hidden="true">' +
      '<defs>' + defs + '</defs>' + body + '</svg>';
  }

  /* smooth closed blob through polar points */
  function blob(cx, cy, r, r2, n, rnd, wob) {
    var pts = [], i, a, rr;
    for (i = 0; i < n; i++) {
      a = (i / n) * Math.PI * 2;
      rr = (1 + (rnd() - 0.5) * wob);
      pts.push([cx + Math.cos(a) * r * rr, cy + Math.sin(a) * r2 * rr]);
    }
    var d = 'M' + f((pts[0][0] + pts[n - 1][0]) / 2) + ' ' + f((pts[0][1] + pts[n - 1][1]) / 2);
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      d += ' Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f((p[0] + q[0]) / 2) + ' ' + f((p[1] + q[1]) / 2);
    }
    return d + 'Z';
  }

  function crustose(uid) {
    var r = rng(11), body = '', i, defs = hatch(uid + 'h', 62, 7, 0.28) + '<clipPath id="' + uid + 'c"><path d="' + blob(160, 122, 118, 82, 14, r, 0.28) + '"/></clipPath>';
    body += '<rect x="8" y="8" width="304" height="224" rx="10" fill="url(#' + uid + 'h)"/>';
    body += '<path d="' + blob(160, 122, 118, 82, 14, rng(11), 0.28) + '" fill="var(--wash-ash)" fill-opacity="0.7" stroke="' + INK + '" stroke-width="1.6"/>';
    /* areoles: a tiled field of small angular cells, the cracked-crust look */
    body += '<g clip-path="url(#' + uid + 'c)" fill="var(--wash-ash)" fill-opacity="0.9" stroke="' + INK + '" stroke-width="0.8" stroke-linejoin="round">';
    for (var gy = 30; gy < 215; gy += 12) {
      for (var gx = 30; gx < 300; gx += 12) {
        var ox = gx + (r() - 0.5) * 3, oy = gy + (r() - 0.5) * 3, q = 4.6 + r() * 1.6;
        body += '<path d="M' + f(ox - q + (r() - 0.5) * 2) + ' ' + f(oy - q + (r() - 0.5) * 2) + ' L' + f(ox + q + (r() - 0.5) * 2) + ' ' + f(oy - q + (r() - 0.5) * 2) +
          ' L' + f(ox + q + (r() - 0.5) * 2) + ' ' + f(oy + q + (r() - 0.5) * 2) + ' L' + f(ox - q + (r() - 0.5) * 2) + ' ' + f(oy + q + (r() - 0.5) * 2) + 'Z"/>';
      }
    }
    body += '</g>';
    for (i = 0; i < 14; i++) {
      var cx = 70 + r() * 180, cy = 70 + r() * 110;
      body += '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(3.2 + r() * 2) + '" fill="var(--wash-disc)" stroke="' + INK + '" stroke-width="1"/>' +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(1.4 + r()) + '" fill="' + INK + '"/>';
    }
    return wrap(uid, defs, body);
  }

  function foliose(uid) {
    var r = rng(5), body = '', defs = hatch(uid + 'h', 90, 6, 0.3), ring, i;
    body += '<rect x="8" y="8" width="304" height="224" rx="10" fill="url(#' + uid + 'h)"/>';
    var rings = [{ n: 9, R: 104, w: 0.5 }, { n: 8, R: 78, w: 0.55 }, { n: 7, R: 52, w: 0.6 }];
    for (ring = 0; ring < rings.length; ring++) {
      var c = rings[ring], off = r() * 1.2;
      for (i = 0; i < c.n; i++) {
        var a = (i / c.n) * Math.PI * 2 + off, half = (Math.PI / c.n) * 0.98;
        var cx = 160, cy = 122, ry = 0.76;
        var x1 = cx + Math.cos(a - half) * c.R * 0.35, y1 = cy + Math.sin(a - half) * c.R * 0.35 * ry;
        var x2 = cx + Math.cos(a + half) * c.R * 0.35, y2 = cy + Math.sin(a + half) * c.R * 0.35 * ry;
        var tx1 = cx + Math.cos(a - half * 0.8) * c.R * (0.95 + r() * 0.1), ty1 = cy + Math.sin(a - half * 0.8) * c.R * ry * (0.95 + r() * 0.1);
        var tx2 = cx + Math.cos(a + half * 0.8) * c.R * (0.95 + r() * 0.1), ty2 = cy + Math.sin(a + half * 0.8) * c.R * ry * (0.95 + r() * 0.1);
        var mx = cx + Math.cos(a) * c.R * 1.06, my = cy + Math.sin(a) * c.R * ry * 1.06;
        var d = 'M' + f(x1) + ' ' + f(y1) + ' L' + f(tx1) + ' ' + f(ty1) + ' Q' + f(mx) + ' ' + f(my) + ' ' + f(tx2) + ' ' + f(ty2) + ' L' + f(x2) + ' ' + f(y2) + 'Z';
        body += '<path d="' + d + '" fill="var(--wash-sage)" fill-opacity="' + (0.5 + ring * 0.12) + '" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/>';
        body += '<path d="M' + f(cx + Math.cos(a) * c.R * 0.3) + ' ' + f(cy + Math.sin(a) * c.R * 0.3 * ry) + ' L' + f(cx + Math.cos(a) * c.R * 0.9) + ' ' + f(cy + Math.sin(a) * c.R * 0.9 * ry) + '" stroke="' + INK + '" stroke-width="0.7" opacity="0.55" fill="none"/>';
      }
    }
    body += '<circle cx="160" cy="122" r="16" fill="var(--wash-disc)" stroke="' + INK + '" stroke-width="1.2"/><circle cx="160" cy="122" r="6" fill="' + INK + '"/>';
    return wrap(uid, defs, body);
  }

  function fruticose(uid) {
    var r = rng(21), body = '', defs = '', paths = [];
    function branch(x, y, ang, len, depth, w) {
      var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      var cx = (x + x2) / 2 + (r() - 0.5) * len * 0.35, cy = (y + y2) / 2 + (r() - 0.5) * len * 0.35;
      paths.push({ d: 'M' + f(x) + ' ' + f(y) + ' Q' + f(cx) + ' ' + f(cy) + ' ' + f(x2) + ' ' + f(y2), w: w });
      if (depth <= 0) return;
      var kids = depth > 2 ? 2 : (r() > 0.4 ? 2 : 1);
      for (var k = 0; k < kids; k++) {
        var da = (k === 0 ? -1 : 1) * (0.35 + r() * 0.45);
        branch(x2, y2, ang + da * (kids === 1 ? 0.5 : 1), len * (0.7 + r() * 0.12), depth - 1, Math.max(w * 0.7, 1.2));
      }
    }
    var tufts = [[78, 214, -1.57, 38], [130, 218, -1.62, 44], [190, 218, -1.5, 46], [244, 214, -1.6, 38]];
    for (var t = 0; t < tufts.length; t++) { var u = tufts[t]; branch(u[0], u[1], u[2], u[3] * 0.8, 5, 4.2); }
    var i, d;
    body += '<line x1="12" y1="220" x2="308" y2="220" stroke="' + INK + '" stroke-width="2"/>';
    for (i = 0; i < 30; i++) body += '<line x1="' + (14 + i * 10) + '" y1="222" x2="' + (8 + i * 10) + '" y2="234" stroke="' + INK + '" stroke-width="0.9" opacity="0.4"/>';
    for (i = 0; i < paths.length; i++) body += '<path d="' + paths[i].d + '" stroke="' + INK + '" stroke-width="' + f(paths[i].w + 1.8) + '" fill="none" stroke-linecap="round"/>';
    for (i = 0; i < paths.length; i++) body += '<path d="' + paths[i].d + '" stroke="var(--wash-lime)" stroke-width="' + f(paths[i].w) + '" fill="none" stroke-linecap="round"/>';
    return wrap(uid, defs, body);
  }

  function squamulose(uid) {
    var r = rng(33), body = '', defs = hatch(uid + 'h', 20, 5, 0.3), i;
    body += '<rect x="8" y="150" width="304" height="82" rx="8" fill="url(#' + uid + 'h)"/>';
    body += '<path d="M8 150 Q80 138 160 148 T312 148" stroke="' + INK + '" stroke-width="1.6" fill="none"/>';
    var list = [];
    for (i = 0; i < 70; i++) list.push({ x: 24 + r() * 272, y: 70 + r() * 92, s: 9 + r() * 11, a: r() * 180 });
    list.sort(function (p, q) { return p.y - q.y; });
    for (i = 0; i < list.length; i++) {
      var o = list[i];
      body += '<g transform="translate(' + f(o.x) + ' ' + f(o.y) + ') rotate(' + f(o.a) + ')">' +
        '<path d="M' + f(-o.s) + ' 0 Q' + f(-o.s * 0.6) + ' ' + f(-o.s * 0.9) + ' 0 ' + f(-o.s * 0.5) + ' Q' + f(o.s * 0.8) + ' ' + f(-o.s * 0.8) + ' ' + f(o.s) + ' ' + f(o.s * 0.1) + ' Q' + f(o.s * 0.4) + ' ' + f(o.s * 0.6) + ' ' + f(-o.s * 0.2) + ' ' + f(o.s * 0.5) + ' Q' + f(-o.s * 0.8) + ' ' + f(o.s * 0.5) + ' ' + f(-o.s) + ' 0Z" fill="var(--wash-sage)" fill-opacity="0.78" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<path d="M' + f(-o.s * 0.5) + ' ' + f(o.s * 0.1) + ' Q0 ' + f(o.s * 0.3) + ' ' + f(o.s * 0.6) + ' ' + f(o.s * 0.05) + '" stroke="' + INK + '" stroke-width="0.7" fill="none" opacity="0.6"/></g>';
    }
    for (i = 0; i < 9; i++) {
      var x = 30 + r() * 260, y = 66 + r() * 80;
      body += '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + (r() - 0.5) * 4) + '" y2="' + f(y - 14 - r() * 10) + '" stroke="' + INK + '" stroke-width="1.5"/><circle cx="' + f(x) + '" cy="' + f(y - 17 - r() * 8) + '" r="3.3" fill="var(--wash-red)" stroke="' + INK + '" stroke-width="1"/>';
    }
    return wrap(uid, defs, body);
  }

  function leprose(uid) {
    var r = rng(47), body = '', defs = hatch(uid + 'h', 90, 5, 0.34) + '<clipPath id="' + uid + 'c"><path d="' + blob(160, 120, 128, 88, 16, rng(47), 0.34) + '"/></clipPath>', i;
    body += '<rect x="8" y="8" width="304" height="224" rx="10" fill="url(#' + uid + 'h)"/>';
    body += '<path d="' + blob(160, 120, 128, 88, 16, rng(47), 0.34) + '" fill="var(--wash-sulphur)" fill-opacity="0.38"/>';
    for (i = 0; i < 1000; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()), x = 160 + Math.cos(a) * d * 122, y = 120 + Math.sin(a) * d * 82;
      var n = r(); var rad = n > 0.93 ? 2.1 : (n > 0.6 ? 1.4 : 0.8);
      body += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + rad + '" fill="' + (n > 0.5 ? INK : 'var(--wash-sulphur)') + '" opacity="' + (n > 0.5 ? 0.5 : 0.95) + '"/>';
    }
    return wrap(uid, defs, body);
  }

  var MAKERS = { crustose: crustose, foliose: foliose, fruticose: fruticose, squamulose: squamulose, leprose: leprose };
  var n = 0;

  window.LL_PLATE = function (form) {
    var m = MAKERS[form];
    if (!m) return '';
    n += 1;
    return m('p' + form.slice(0, 2) + n);
  };
})();
