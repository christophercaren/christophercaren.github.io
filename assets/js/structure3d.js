/* Interactive 3D line model of the CIV312 two-storey steel office building.
   Geometry from the CIV312 frame workbooks: grid 1-5 @ 7.5 m (x), A-D @ 8 m (y),
   storeys 4.0 m + 3.5 m, south wing (C-D) one storey with trusses @ 2.5 m.
   No dependencies: perspective projection + painter's sort on a 2D canvas. */
(function () {
  var root = document.getElementById('model3d');
  if (!root) return;
  var canvas = root.querySelector('canvas');
  var tip = root.querySelector('.m3-tip');
  var ctx = canvas.getContext('2d');
  var reduce = false; // animations play on every device, by request

  var SYS = {
    gravity: { name: 'Gravity frame', color: '#b4babf' },
    mrf:     { name: 'Moment-resisting frame', color: '#1f5fae' },
    cbf:     { name: 'Braced frame', color: '#d1462f' },
    truss:   { name: 'South-wing truss', color: '#1f9a83' }
  };
  var on = { gravity: true, mrf: true, cbf: true, truss: true, floors: true };
  var C = {};
  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    function v(n, d) { return (cs.getPropertyValue(n) || '').trim() || d; }
    SYS.gravity.color = v('--m3-gravity', '#b4babf');
    SYS.mrf.color = v('--m3-mrf', '#1f5fae');
    SYS.cbf.color = v('--m3-cbf', '#d1462f');
    SYS.truss.color = v('--m3-truss', '#1f9a83');
    if (SYS.equip) SYS.equip.color = v('--m3-equip', '#6e767d');
    C.grid = v('--m3-grid', '#d3d6d8'); C.floor = v('--m3-floor', 'rgba(110,118,125,0.07)');
    C.hot = v('--m3-hot', '#111417'); C.bubble = v('--m3-bubble', '#ffffff'); C.label = v('--m3-label', '#6e767d');
  }

  var X = [0, 7.5, 15, 22.5, 30], NUM = ['1', '2', '3', '4', '5'];
  var Y = { A: 0, B: 8, C: 16, D: 24 };
  var L2 = 4.0, RF = 7.5;
  var M = [];   // members
  var P = [];   // planes

  function add(a, b, sys, w, label) { M.push({ a: a, b: b, sys: sys, w: w, label: label }); }

  // Columns
  ['A', 'B', 'C', 'D'].forEach(function (g) {
    X.forEach(function (x, i) {
      var sys = (g === 'A' || g === 'C') ? 'mrf' : ((i === 0 || i === 4) ? 'cbf' : 'gravity');
      var name = 'Column ' + g + '-' + NUM[i];
      add([x, Y[g], 0], [x, Y[g], L2], sys, 3, name + ', storey 1');
      if (g !== 'D') add([x, Y[g], L2], [x, Y[g], RF], sys, 3, name + ', storey 2');
    });
  });

  // East-west beams on lines A, B, C (both levels) and D (level 2)
  [['A', [L2, RF]], ['B', [L2, RF]], ['C', [L2, RF]], ['D', [L2]]].forEach(function (row) {
    var g = row[0];
    row[1].forEach(function (z) {
      for (var i = 0; i < 4; i++) {
        var sys = (g === 'A' || g === 'C') ? 'mrf' : 'gravity';
        var kind = sys === 'mrf' ? 'Moment frame beam ' : 'Beam ';
        add([X[i], Y[g], z], [X[i + 1], Y[g], z], sys, sys === 'mrf' ? 2.8 : 2,
          kind + g + '/' + NUM[i] + '-' + NUM[i + 1] + (z === RF ? ', roof' : ', level 2'));
      }
    });
  });

  // North-south girders on numbered lines (A-B, B-C at both levels; C-D at level 2 on lines 1 and 5)
  X.forEach(function (x, i) {
    var edge = (i === 0 || i === 4);
    [L2, RF].forEach(function (z) {
      [['A', 'B'], ['B', 'C']].forEach(function (s) {
        add([x, Y[s[0]], z], [x, Y[s[1]], z], edge ? 'cbf' : 'gravity', edge ? 2.4 : 2.4,
          (edge ? 'Braced frame beam ' : 'Girder ') + NUM[i] + '/' + s[0] + '-' + s[1] + (z === RF ? ', roof' : ', level 2'));
      });
    });
    if (edge) add([x, Y.C, L2], [x, Y.D, L2], 'cbf', 2.4, 'Braced frame beam ' + NUM[i] + '/C-D, level 2');
  });

  // Joists at 2.0 m between gridlines, office wings, both levels
  [2, 4, 6, 10, 12, 14].forEach(function (y) {
    [L2, RF].forEach(function (z) {
      for (var i = 0; i < 4; i++) add([X[i], y, z], [X[i + 1], y, z], 'gravity', 0.9, 'Joist, ' + (z === RF ? 'roof' : 'level 2'));
    });
  });

  // Braces on lines 1 and 5: storey 1 in D-C and C-B, storey 2 in C-B
  [0, 4].forEach(function (i) {
    var x = X[i], n = NUM[i];
    add([x, Y.D, 0], [x, Y.C, L2], 'cbf', 3.4, 'Brace ' + n + '/D-C, storey 1');
    add([x, Y.C, 0], [x, Y.B, L2], 'cbf', 3.4, 'Brace ' + n + '/C-B, storey 1');
    add([x, Y.C, L2], [x, Y.B, RF], 'cbf', 3.4, 'Brace ' + n + '/C-B, storey 2');
  });

  // South-wing trusses (C-D, 8 m, 1.2 m deep) at 2.5 m spacing between lines 1 and 5
  var top = [0, 1.15, 2.3, 3.15, 4.0, 4.85, 5.7, 6.85, 8];
  var bot = [1.15, 2.3, 3.15, 4.0, 4.85, 5.7, 6.85];
  var ZB = L2 - 1.2;
  for (var tx = 2.5; tx < 30; tx += 2.5) {
    var bay = Math.floor(tx / 7.5);
    var where = (tx <= 7.5) ? 'mechanical roof' : 'patio';
    var lab = 'Truss at ' + tx.toFixed(1) + ' m (' + where + ')';
    var yy = function (t) { return Y.D - t; };
    for (var k = 0; k < top.length - 1; k++) add([tx, yy(top[k]), L2], [tx, yy(top[k + 1]), L2], 'truss', 1.5, lab + ', top chord');
    for (k = 0; k < bot.length - 1; k++) add([tx, yy(bot[k]), ZB], [tx, yy(bot[k + 1]), ZB], 'truss', 1.5, lab + ', bottom chord');
    bot.forEach(function (b) { add([tx, yy(b), ZB], [tx, yy(b), L2], 'truss', 0.9, lab + ', vertical'); });
    add([tx, yy(0), L2], [tx, yy(bot[0]), ZB], 'truss', 1.1, lab + ', end diagonal');
    add([tx, yy(8), L2], [tx, yy(bot[bot.length - 1]), ZB], 'truss', 1.1, lab + ', end diagonal');
    for (k = 0; k < bot.length - 1; k++) {
      if (bot[k] < 4) add([tx, yy(bot[k]), L2], [tx, yy(bot[k + 1]), ZB], 'truss', 0.9, lab + ', diagonal');
    }
    for (k = bot.length - 1; k > 0; k--) {
      if (bot[k] > 4) add([tx, yy(bot[k]), L2], [tx, yy(bot[k - 1]), ZB], 'truss', 0.9, lab + ', diagonal');
    }
  }

  // Floor and roof planes
  P.push({ pts: [[0, 0, RF], [30, 0, RF], [30, 16, RF], [0, 16, RF]], label: 'Roof' });
  P.push({ pts: [[0, 0, L2], [30, 0, L2], [30, 16, L2], [0, 16, L2]], label: 'Level 2 office floor' });
  P.push({ pts: [[7.5, 16, L2], [30, 16, L2], [30, 24, L2], [7.5, 24, L2]], label: 'Rooftop patio' });
  P.push({ pts: [[0, 16, L2], [7.5, 16, L2], [7.5, 24, L2], [0, 24, L2]], label: 'Mechanical roof' });

  // Mechanical unit (60 kN) on the trusses at 2.5 and 5.0 m (bay 1-2), 2.25-5.75 m from C
  var ex0 = 2.1, ex1 = 5.4, ey0 = Y.C + 2.25, ey1 = Y.C + 5.75, ez0 = L2, ez1 = L2 + 1.6;
  var box = [[ex0, ey0, ez0], [ex1, ey0, ez0], [ex1, ey1, ez0], [ex0, ey1, ez0], [ex0, ey0, ez1], [ex1, ey0, ez1], [ex1, ey1, ez1], [ex0, ey1, ez1]];
  [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) {
    M.push({ a: box[e[0]], b: box[e[1]], sys: 'equip', w: 1, label: 'Mechanical unit, 60 kN' });
  });
  SYS.equip = { name: 'Equipment load', color: '#6e767d' };
  readTheme();

  // ---------- Camera ----------
  var target = [15, 12, 3.2];
  var cam = { yaw: 2.25, pitch: 0.52, dist: 60 };
  var home = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
  var W = 0, H = 0, F = 0, dpr = 1, eye, R, U, Fw;

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }

  function setupCamera() {
    var cp = Math.cos(cam.pitch);
    eye = [target[0] + cam.dist * cp * Math.cos(cam.yaw), target[1] + cam.dist * cp * Math.sin(cam.yaw), target[2] + cam.dist * Math.sin(cam.pitch)];
    Fw = norm(sub(target, eye));
    R = norm(cross(Fw, [0, 0, 1]));
    U = cross(R, Fw);
  }
  function proj(p) {
    var d = sub(p, eye), zc = dot(d, Fw);
    return [W / 2 + F * dot(d, R) / zc, H / 2 - F * dot(d, U) / zc, zc];
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    F = Math.min(W * 1.3, H * 1.6) * 0.95;
    draw();
  }

  var hover = null, projected = [];

  function visible(m) { return m.sys === 'equip' ? on.truss : on[m.sys]; }

  function draw() {
    if (!W) return;
    setupCamera();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // grid bubbles on the ground
    ctx.font = '500 12px Archivo, Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    X.forEach(function (x, i) { gridLine([x, -1.5, 0], [x, 25.5, 0], NUM[i], [x, -3.2, 0]); });
    Object.keys(Y).forEach(function (g) { gridLine([-1.5, Y[g], 0], [31.5, Y[g], 0], g, [-3.2, Y[g], 0]); });

    var items = [];
    if (on.floors) P.forEach(function (pl) {
      var pts = pl.pts.map(proj), z = 0;
      pts.forEach(function (q) { z += q[2]; });
      items.push({ t: 'p', pts: pts, z: z / pts.length, pl: pl });
    });
    projected = [];
    M.forEach(function (m) {
      if (!visible(m)) return;
      var a = proj(m.a), b = proj(m.b);
      if (a[2] <= 0.5 || b[2] <= 0.5) return;
      var it = { t: 'm', a: a, b: b, z: (a[2] + b[2]) / 2, m: m };
      items.push(it); projected.push(it);
    });
    items.sort(function (p, q) { return q.z - p.z; });

    var ref = cam.dist;
    items.forEach(function (it) {
      if (it.t === 'p') {
        ctx.beginPath();
        it.pts.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
        ctx.closePath();
        ctx.fillStyle = C.floor;
        ctx.fill();
        return;
      }
      var m = it.m, s = SYS[m.sys];
      var depth = Math.max(0.45, Math.min(1.6, ref / it.z)) * Math.max(0.6, Math.min(1, F / 800));
      var hot = hover && hover.m === m;
      var same = hover && hover.m.label === m.label;
      ctx.strokeStyle = hot || same ? C.hot : s.color;
      ctx.globalAlpha = hover && !same ? 0.55 : 1;
      ctx.lineWidth = (m.w * depth) * (hot || same ? 1.7 : 1);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(it.a[0], it.a[1]); ctx.lineTo(it.b[0], it.b[1]); ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  function gridLine(a, b, label, at) {
    var p = proj(a), q = proj(b), c = proj(at);
    if (p[2] <= 0 || q[2] <= 0 || c[2] <= 0) return;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = C.grid;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.bubble;
    ctx.beginPath(); ctx.arc(c[0], c[1], 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.label; ctx.fillText(label, c[0], c[1] + 0.5);
  }

  // ---------- Interaction ----------
  // Spins slowly on its own. A click, drag, key press or zoom hands control to the visitor;
  // once they let go (or move off the model) it eases back into spinning.
  var dragging = false, lastX = 0, lastY = 0, moved = 0, raf = null;
  var SPIN = 0.0022, spin = reduce ? 0 : SPIN, auto = !reduce, inside = false, onScreen = true, idle = null;
  var RESUME_OUT = 2500, RESUME_IN = 6000;

  function frame() {
    raf = null;
    var goal = auto ? SPIN : 0;
    spin += (goal - spin) * 0.04;
    if (Math.abs(goal - spin) < 0.00002) spin = goal;
    if (spin > 0.00001) { cam.yaw += spin; draw(); }
    if (onScreen && (auto || spin > 0.00001)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && onScreen) raf = requestAnimationFrame(frame); }
  function takeControl() {
    auto = false; spin = 0; clearTimeout(idle);
    root.classList.add('manual');
  }
  function release(delay) {
    if (reduce) return;
    clearTimeout(idle);
    idle = setTimeout(function () {
      if (dragging) return;
      auto = true; hover = null; tip.hidden = true;
      root.classList.remove('manual'); kick();
    }, delay);
  }
  function interacted() { takeControl(); release(inside ? RESUME_IN : RESUME_OUT); }

  function pick(mx, my) {
    var best = null, bd = 9;
    projected.forEach(function (it) {
      var ax = it.a[0], ay = it.a[1], bx = it.b[0], by = it.b[1];
      var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      var t = L ? Math.max(0, Math.min(1, ((mx - ax) * dx + (my - ay) * dy) / L)) : 0;
      var d = Math.hypot(ax + t * dx - mx, ay + t * dy - my);
      if (d < bd || (best && Math.abs(d - bd) < 2 && it.z < best.z)) { bd = Math.min(d, bd); best = it; }
    });
    return best;
  }

  function showTip(it, mx, my) {
    if (!it) { tip.hidden = true; return; }
    tip.innerHTML = '<b>' + it.m.label + '</b><span>' + SYS[it.m.sys].name + '</span>';
    tip.hidden = false;
    var x = Math.min(mx + 14, W - tip.offsetWidth - 8), y = Math.max(8, my - tip.offsetHeight - 10);
    tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }

  canvas.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') inside = true; });
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; takeControl();
    canvas.setPointerCapture(e.pointerId); root.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    if (dragging) {
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      cam.yaw -= dx * 0.008;
      cam.pitch = Math.max(0.05, Math.min(1.45, cam.pitch + dy * 0.006));
      lastX = e.clientX; lastY = e.clientY;
      hover = null; tip.hidden = true; draw();
      return;
    }
    if (e.pointerType !== 'mouse' || auto) return;   // no labels while it spins on its own
    release(RESUME_IN);                               // still looking: keep it paused
    var h = pick(mx, my);
    if ((h && h.m) !== (hover && hover.m)) { hover = h; draw(); }
    showTip(hover, mx, my);
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false; root.classList.remove('grabbing');
    if (moved < 6) {
      var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      hover = pick(mx, my); draw(); showTip(hover, mx, my);
    }
    release(e.pointerType === 'mouse' && inside ? RESUME_IN : RESUME_OUT);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', function () { dragging = false; root.classList.remove('grabbing'); release(RESUME_OUT); });
  canvas.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'mouse') return;
    inside = false;
    if (!dragging) { hover = null; tip.hidden = true; draw(); if (!auto) release(RESUME_OUT); }
  });
  canvas.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey || document.activeElement === canvas)) return;
    e.preventDefault(); interacted(); zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08);
  }, { passive: false });
  canvas.addEventListener('keydown', function (e) {
    var k = e.key, used = true;
    if (k === 'ArrowLeft') cam.yaw += 0.08;
    else if (k === 'ArrowRight') cam.yaw -= 0.08;
    else if (k === 'ArrowUp') cam.pitch = Math.min(1.45, cam.pitch + 0.06);
    else if (k === 'ArrowDown') cam.pitch = Math.max(0.05, cam.pitch - 0.06);
    else if (k === '+' || k === '=') { e.preventDefault(); interacted(); return zoom(1 / 1.1); }
    else if (k === '-') { e.preventDefault(); interacted(); return zoom(1.1); }
    else used = false;
    if (used) { e.preventDefault(); interacted(); draw(); }
  });

  function zoom(f) { cam.dist = Math.max(18, Math.min(110, cam.dist * f)); draw(); }

  root.querySelectorAll('[data-layer]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var k = btn.getAttribute('data-layer');
      on[k] = !on[k];
      btn.setAttribute('aria-pressed', on[k] ? 'true' : 'false');
      hover = null; tip.hidden = true; draw();
    });
  });
  root.querySelector('[data-act="in"]').addEventListener('click', function () { interacted(); zoom(1 / 1.15); });
  root.querySelector('[data-act="out"]').addEventListener('click', function () { interacted(); zoom(1.15); });
  root.querySelector('[data-act="reset"]').addEventListener('click', function () {
    cam.yaw = home.yaw; cam.pitch = home.pitch; cam.dist = home.dist; hover = null; tip.hidden = true; draw();
    release(RESUME_OUT);
  });

  // Pause the animation while the model is off screen
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { onScreen = en.isIntersecting; if (onScreen) kick(); });
    }).observe(canvas);
  }
  window.addEventListener('resize', resize);
  resize();
  kick();
})();
