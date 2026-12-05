/* Site-wide motion: text reveals, counters, list stagger, reading progress */
(function () {
  var root = document.documentElement;
  root.classList.add('anim');

  // ---- Split headings into words that rise into place ----
  function split(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.textContent = p;
            inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
      });
    })(el);
    el.classList.add('split');
  }
  var heads = document.querySelectorAll('.hero.entry h1, .hero .eyebrow, h2, .band .lede, blockquote.pull, .foot-big');
  heads.forEach(function (el) { if (!el.closest('.reveal')) split(el); });

  // ---- Count-up numbers in stat boxes ----
  function countUp(el) {
    var src = el.textContent, nums = [], re = /\d+(?:\.\d+)?/g, m;
    while ((m = re.exec(src))) nums.push({ v: parseFloat(m[0]), d: (m[0].split('.')[1] || '').length });
    if (!nums.length) return;
    var t0 = null, dur = 1300;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), j = 0;
      el.textContent = src.replace(re, function () { var n = nums[j++]; return (n.v * e).toFixed(n.d); });
      if (k < 1) requestAnimationFrame(step); else el.textContent = src;
    }
    requestAnimationFrame(step);
  }

  // ---- Reveal on scroll ----
  var targets = document.querySelectorAll('.split, .works, .stats, .steps, .callouts, .title-block');
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.classList.contains('stats')) el.querySelectorAll('.stat b').forEach(countUp);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else targets.forEach(show);

  // ---- Reading progress (entry pages) ----
  var bar = document.querySelector('.progress');
  if (bar) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
