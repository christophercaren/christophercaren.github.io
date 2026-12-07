/* Site-wide motion.
   - Page titles play once on load.
   - Everything below is tied to scroll: words rise, list items slide in and numbers count
     as an element travels up the screen, and reverse when you scroll back. */
(function () {
  var root = document.documentElement;
  root.classList.add('anim');

  // ---- Split text into word spans ----
  function split(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.textContent = p;
            inner.style.setProperty('--i', words.length);
            w.appendChild(inner); frag.appendChild(w); words.push(inner);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
      });
    })(el);
    el.classList.add('split');
    return words;
  }

  // Load-time titles (play once)
  document.querySelectorAll('.hero.entry h1, .hero .eyebrow').forEach(function (el) {
    split(el); el.classList.add('onload');
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
  });
  document.querySelectorAll('.hero .title-block').forEach(function (el) {
    el.classList.add('onload');
    setTimeout(function () { el.classList.add('in'); }, 250);
  });

  // Scroll-linked pieces
  var items = [];
  document.querySelectorAll('h2, h3, .band .lede, blockquote.pull, .foot-big').forEach(function (el) {
    if (el.closest('.reveal') || el.closest('.hero')) return;
    items.push({ el: el, kind: 'words', parts: split(el) });
  });
  document.querySelectorAll('.works, .steps, .callouts').forEach(function (el) {
    el.classList.add('scrolled');
    items.push({ el: el, kind: 'list', parts: Array.prototype.slice.call(el.children) });
  });
  document.querySelectorAll('.stat b').forEach(function (el) {
    var src = el.textContent, nums = [], re = /\d+(?:\.\d+)?/g, m;
    while ((m = re.exec(src))) nums.push({ v: parseFloat(m[0]), d: (m[0].split('.')[1] || '').length });
    if (nums.length) items.push({ el: el, kind: 'count', src: src, nums: nums, last: -1 });
  });

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }

  // progress: 0 when the element's top reaches the bottom of the screen,
  // 1 once it is three quarters of the way up the screen
  function progress(el, vh) {
    var r = el.getBoundingClientRect();
    return clamp((vh - r.top) / (vh * 0.75));
  }

  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var maxS = document.documentElement.scrollHeight - vh;
    var tail = maxS > 0 ? clamp(1 - (maxS - window.scrollY) / (vh * 0.3)) : 1;  // last stretch of the page
    items.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;     // off screen: leave as is
      var p = Math.max(progress(it.el, vh), r.top < vh ? tail : 0);   // anything still on screen finishes at the bottom of the page
      if (it.kind === 'words') {
        var n = it.parts.length, span = 0.55;               // each word animates over 55% of the range
        it.parts.forEach(function (w, i) {
          var start = n > 1 ? (1 - span) * i / (n - 1) : 0;
          var k = ease(clamp((p - start) / span));
          w.style.transform = 'translate3d(0,' + ((1 - k) * 110).toFixed(1) + '%,0)';
        });
      } else if (it.kind === 'list') {
        var m = it.parts.length;
        it.parts.forEach(function (li, i) {
          var start = m > 1 ? 0.45 * i / (m - 1) : 0;
          var k = ease(clamp((p - start) / 0.55));
          li.style.opacity = k.toFixed(3);
          li.style.transform = 'translate3d(0,' + ((1 - k) * 18).toFixed(1) + 'px,0)';
        });
      } else if (it.kind === 'count') {
        var k2 = ease(clamp(p * 1.15));
        if (Math.abs(k2 - it.last) < 0.002) return;
        it.last = k2;
        var j = 0;
        it.el.textContent = k2 >= 0.999 ? it.src : it.src.replace(/\d+(?:\.\d+)?/g, function () {
          var nn = it.nums[j++]; return (nn.v * k2).toFixed(nn.d);
        });
      }
    });

    // Reading progress line on entry pages
    if (bar) {
      var h = document.documentElement.scrollHeight - vh;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    }
  }

  // ---- YouTube: show a thumbnail; load the player only when clicked ----
  document.querySelectorAll('a.yt[data-id]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-id') + '?autoplay=1&rel=0';
      f.title = a.getAttribute('aria-label').replace('Play video: ', '');
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      var holder = document.createElement('div'); holder.className = 'yt';
      holder.appendChild(f); a.replaceWith(holder);
    });
  });
  var bar = document.querySelector('.progress');
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
