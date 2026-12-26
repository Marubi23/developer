(function () {
  var PHONE = '254712683708';
  var wa = function (text) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text); };
  var $ = function (id) { return document.getElementById(id); };

  // The old site left a service worker and caches behind. Clear them once so returning visitors see this one.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.getRegistrations().then(function (r) { r.forEach(function (x) { x.unregister(); }); }).catch(function () {});

  var menu = $('menu'), nav = $('nav');
  function toggle(open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; }
  menu.addEventListener('click', function () { toggle(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });

  // Hero basket. The still picture stays if WebGL is missing.
  var hero = $('basket');
  if (hero && window.Weave) {
    var w = Weave(hero, { ms: 3000 });
    if (w) { w.set({ palette: ['#1B1F5E', '#EBDDBF', '#D4145A', '#0C7A4B', '#F6A400'], seed: 80, points: 11, rings: 34 }); document.documentElement.classList.add('has-gl'); }
  }

  // Tool wall: pick a strip, read where it was used.
  var strips = document.querySelectorAll('.strip'), tn = document.getElementById('tn'), tw = document.getElementById('tw');
  strips.forEach(function (b) {
    b.addEventListener('click', function () {
      strips.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      tn.textContent = b.dataset.t; tw.textContent = b.dataset.w;
    });
  });

  // Project films: play once when a card comes into view, then rest on the last frame.
  var films = document.querySelectorAll('.film'), net = navigator.connection || {};
  if (films.length && 'IntersectionObserver' in window && !net.saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var watch = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (!e.isIntersecting) { v.pause(); return; }
        if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', function () { v.classList.add('on'); }); }
        if (v.ended) v.currentTime = 0;
        var p = v.play(); if (p) p.catch(function () {});
      });
    }, { threshold: .35 });
    films.forEach(function (v) { v.muted = true; watch.observe(v); });
  }

  // Weave your business name
  var loom = $('loom'), name = $('biz');
  if (loom && name && window.Weave) {
    var l = Weave(loom, { ms: 1500 }), go = $('loomgo'), save = $('loomsave'), t;
    if (!l) { loom.hidden = true; save.hidden = true; }
    var update = function (anim) {
      var n = name.value.trim();
      go.href = wa(n ? 'Hi Felix, I run ' + n + '. I would like to talk about a website or software for it.' : 'Hi Felix, I would like to talk about a website or software for my business.');
      if (l) { var o = Weave.fromName(n || 'Your business'); o.rings = 30; l.set(o, anim); }
    };
    name.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { update(true); }, 260); });
    update(false);
    save.addEventListener('click', function () {
      l.options.grow = 1; l.draw(0);
      loom.toBlob(function (b) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = ((name.value.trim() || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'business') + '-weave.png';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
    });
  }

  // The enquiry opens WhatsApp with the message already written, so nothing can get lost on a server.
  var form = $('enquiry');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, msg = 'Hi Felix, my name is ' + f.name.value.trim() + (f.business.value.trim() ? ' from ' + f.business.value.trim() : '') + '.\nI need: ' + f.need.value + '\n\n' + f.message.value.trim();
    window.open(wa(msg), '_blank', 'noopener');
  });
  var print = $('print');
  if (print) print.addEventListener('click', function () { window.print(); });
})();
