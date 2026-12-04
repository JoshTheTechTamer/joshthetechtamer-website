/* App home pages, rev 1. GSAP core only (no ScrollTrigger): IntersectionObserver starts each moment once.
   Everything below runs only when the visitor has not asked for reduced motion; otherwise the page stays in its finished state. */
(function () {
  'use strict';
  var g = window.gsap;
  if (!g) return;
  var root = document.documentElement;
  g.defaults({ ease: 'power4.out' }); /* close to cubic-bezier(.23,1,.32,1) */
  var mm = g.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    root.classList.add('mo');
    window.__ahReady = 1;
    var cleanups = [];
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function once(el, threshold, fn, margin) {
      if (!el || !('IntersectionObserver' in window)) { fn(); return; }
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); fn(); }
      }, { threshold: threshold, rootMargin: margin || '0px' });
      io.observe(el);
      cleanups.push(function () { io.disconnect(); });
    }

    /* 1. Hero: brand row, buttons and the visual settle in. The headline and lead stay put so the first paint is the real page. */
    var heroVisual = $('[data-hero-visual]');
    var intro = g.timeline({ defaults: { duration: 0.55 } });
    intro.fromTo('.ah-brand', { opacity: 0, y: 10, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, clearProps: 'transform' }, 0)
         .to(heroVisual, { y: 0, duration: 0.7, clearProps: 'transform' }, 0.05)
         .to('.app-hero-actions', { opacity: 1, duration: 0.4 }, 0.25);
    var lines = $$('.ah-callcard [data-line]');
    if (lines.length) {
      intro.to(lines, { opacity: 1, y: 0, duration: 0.45, stagger: 0.12, clearProps: 'transform' }, 0.35);
    }

    /* 2. Scroll reveals, once. Siblings stagger by 70 ms. */
    $$('[data-rv]').forEach(function (el) {
      var sibs = $$('[data-rv]', el.parentNode).filter(function (n) { return n.parentNode === el.parentNode; });
      var i = Math.min(sibs.indexOf(el), 5);
      once(el, 0.18, function () {
        g.to(el, { opacity: 1, y: 0, duration: 0.6, delay: i * 0.07, clearProps: 'transform' });
      }, '0px 0px -6% 0px');
    });

    /* 3. Before / after reveal: sweeps once when it is mostly on screen, then the slider is the visitor's. */
    var ba = $('[data-ba]');
    if (ba && $('input[type=range]', ba)) { /* pages with the orb slider ([data-ba-orb]) handle it in their own script */
      var stage = $('.ah-ba__stage', ba), range = $('input[type=range]', ba), st = { p: 0 }, sweep;
      var setP = function (p) { stage.style.setProperty('--p', p + '%'); range.value = Math.round(p); };
      setP(0);
      var handle = $('.ah-ba__sweep', ba);
      range.addEventListener('input', function () { if (sweep) sweep.kill(); st.p = +range.value; stage.style.setProperty('--p', st.p + '%'); g.to(handle, { opacity: st.p > 1 && st.p < 99 ? 1 : 0, duration: 0.15, overwrite: true }); });
      once(stage, 0.5, function () {
        sweep = g.timeline({ delay: 0.5 })
          .to(handle, { opacity: 1, duration: 0.2 })
          .to(st, { p: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: function () { setP(st.p); } }, 0.1)
          .to(handle, { opacity: 0, duration: 0.3 }, '>-0.15');
      });
      cleanups.push(function () { if (sweep) sweep.kill(); });
    }

    /* 4. The flow: call, then booked, then on the calendar. One token travels the track. Starts at 45% visible. Watch again replays it. */
    var track = $('[data-flow]');
    if (track) {
      var nodes = $$('.ah-node', track), links = $$('.ah-link i', track), token = $('.ah-token', track),
          dots = $$('.ah-node__dot', track), chips = $$('.ah-chip--ex', track), tl;
      var vertical = function () { return window.matchMedia('(max-width: 760px)').matches; };
      var center = function (el) {
        var t = track.getBoundingClientRect(), r = el.getBoundingClientRect();
        return { x: r.left - t.left + r.width / 2 - 11, y: r.top - t.top + r.height / 2 - 11 };
      };
      var build = function () {
        if (tl) tl.kill();
        g.set(nodes, { opacity: 0.4 });
        g.set(dots, { scale: 0.88 });
        g.set(chips, { opacity: 0, y: 8 });
        g.set(token, { opacity: 0 });
        var v = vertical();
        g.set(links, v ? { scaleY: 0, scaleX: 1 } : { scaleX: 0, scaleY: 1 });
        tl = g.timeline({ paused: true, defaults: { ease: 'power4.out' } });
        var lightUp = function (i, at) {
          tl.to(nodes[i], { opacity: 1, duration: 0.4 }, at)
            .to(dots[i], { scale: 1, duration: 0.55, ease: 'back.out(1.8)' }, at)
            .to(chips[i], { opacity: 1, y: 0, duration: 0.45 }, at + 0.15);
        };
        lightUp(0, 0);
        for (var i = 0; i < nodes.length - 1; i++) {
          var a = center(dots[i]), b = center(dots[i + 1]), start = '>+0.3';
          tl.set(token, { x: a.x, y: a.y, opacity: 1 }, start)
            .to(token, { x: b.x, y: b.y, duration: 0.95, ease: 'power2.inOut' }, '>')
            .to(links[i], v ? { scaleY: 1, duration: 0.95, ease: 'power2.inOut' } : { scaleX: 1, duration: 0.95, ease: 'power2.inOut' }, '<');
          lightUp(i + 1, '>-0.1');
        }
        tl.to(token, { opacity: 0, scale: 0.4, duration: 0.3 }, '>-0.05');
        return tl;
      };
      var played = false;
      once(track, 0.45, function () { played = true; build().play(); });
      var replay = $('.ah-replay', track.parentNode);
      if (replay) {
        var onReplay = function () { build().play(0); };
        replay.addEventListener('click', onReplay);
        cleanups.push(function () { replay.removeEventListener('click', onReplay); });
      }
      cleanups.push(function () { if (tl) tl.kill(); });
    }

    return function () {
      cleanups.forEach(function (f) { f(); });
      root.classList.remove('mo');
    };
  });
})();
