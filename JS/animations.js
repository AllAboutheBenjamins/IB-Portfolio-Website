(function () {
  'use strict';

  if (window.__ibAnimationsInit) return;
  window.__ibAnimationsInit = true;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  var prefersReducedMotion = Boolean(
    (window.IBPortfolio && window.IBPortfolio.prefersReducedMotion) ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );

  var streamPath = document.getElementById('purple-stream-path');
  var veinTrigger = document.getElementById('purple-vein-trigger');
  var innerGuide = document.getElementById('big-o-inner-guide');
  var innerLine = document.getElementById('big-o-inner-line');

  var vein = {
    totalLen: 0,
    whiteLen: 0,
    sTop: 0,
    sBot: 0,
    scrollProgress: 0
  };

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function parseLen(el, attr, fallback) {
    if (!el) return fallback;
    var v = parseFloat(el.getAttribute(attr));
    return isNaN(v) ? fallback : v;
  }

  function lengthAtY(pathEl, total, y) {
    if (!pathEl || total <= 0) return null;
    var a = pathEl.getPointAtLength(0);
    var z = pathEl.getPointAtLength(total);
    if (y < a.y || y > z.y) return null;
    var lo = 0;
    var hi = total;
    for (var i = 0; i < 28; i++) {
      var mid = (lo + hi) * 0.5;
      if (pathEl.getPointAtLength(mid).y < y) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }

  function smoothPath(pts) {
    var d = 'M ' + pts[0].x.toFixed(2) + ' ' + pts[0].y.toFixed(2);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) * 0.5;
      var my = (pts[i].y + pts[i + 1].y) * 0.5;
      d += ' Q ' + pts[i].x.toFixed(2) + ' ' + pts[i].y.toFixed(2) + ' ' + mx.toFixed(2) + ' ' + my.toFixed(2);
    }
    var last = pts[pts.length - 1];
    return d + ' L ' + last.x.toFixed(2) + ' ' + last.y.toFixed(2);
  }

  /* One drawn length drives BOTH lines, so purple and white are always in sync. */
  function render() {
    if (!streamPath || vein.totalLen <= 0) return;
    var p = clamp(vein.scrollProgress, 0, 1);
    var drawn = p * vein.totalLen;
    streamPath.style.strokeDashoffset = (vein.totalLen - drawn).toFixed(2);

    if (innerLine && vein.whiteLen > 0) {
      var span = Math.max(vein.sBot - vein.sTop, 1);
      var w = clamp((drawn - vein.sTop) / span, 0, 1);
      innerLine.style.strokeDashoffset = (vein.whiteLen * (1 - w)).toFixed(2);
    }
  }

  function syncBigO() {
    var svg = document.getElementById('purple-vein-svg');
    var bigO = document.querySelector('.lockup-big-o');
    if (!svg || !bigO) return;

    var sr = svg.getBoundingClientRect();
    var br = bigO.getBoundingClientRect();
    if (sr.width <= 0 || sr.height <= 0 || br.width <= 0 || br.height <= 0) return;

    var vb = svg.viewBox.baseVal;
    var scaleX = (vb.width || 1280) / sr.width;
    var scaleY = (vb.height || 5400) / sr.height;

    var ovb = bigO.viewBox.baseVal;
    var ow = ovb.width || 132;
    var oh = ovb.height || 192;
    var k = Math.min(br.width / ow, br.height / oh);
    var offX = (br.width - ow * k) * 0.5;
    var offY = (br.height - oh * k) * 0.5;

    var frame = document.getElementById('big-o-frame');
    var fx = parseLen(frame, 'x', 9);
    var fy = parseLen(frame, 'y', 9);
    var fw = parseLen(frame, 'width', 114);
    var fh = parseLen(frame, 'height', 174);
    var frx = parseLen(frame, 'rx', 42);

    var cutout = document.getElementById('big-o-vein-cutout');
    if (cutout) {
      cutout.setAttribute('x', ((br.left + offX + fx * k - sr.left) * scaleX).toFixed(2));
      cutout.setAttribute('y', ((br.top + offY + fy * k - sr.top) * scaleY).toFixed(2));
      cutout.setAttribute('width', (fw * k * scaleX).toFixed(2));
      cutout.setAttribute('height', (fh * k * scaleY).toFixed(2));
      cutout.setAttribute('rx', (frx * k * scaleX).toFixed(2));
      cutout.setAttribute('ry', (frx * k * scaleY).toFixed(2));
    }

    /* Mask out the purple line strictly inside transparent cards so cards remain transparent while line disappears behind them */
    var cardCutoutsGroup = document.getElementById('card-vein-cutouts');
    if (cardCutoutsGroup && veinTrigger) {
      var transparentCards = veinTrigger.querySelectorAll(
        '.process-card, .mini-wireframe-card, .stack-glass-card, .motion-track-card'
      );
      while (cardCutoutsGroup.children.length > transparentCards.length) {
        cardCutoutsGroup.removeChild(cardCutoutsGroup.lastChild);
      }
      while (cardCutoutsGroup.children.length < transparentCards.length) {
        cardCutoutsGroup.appendChild(
          document.createElementNS('http://www.w3.org/2000/svg', 'rect')
        );
      }
      for (var c = 0; c < transparentCards.length; c++) {
        var cardEl = transparentCards[c];
        var cr = cardEl.getBoundingClientRect();
        var cs = window.getComputedStyle(cardEl);
        var tx = 0;
        var ty = 0;
        if (cs.transform && cs.transform !== 'none') {
          var m2d = cs.transform.match(/^matrix\((.+)\)$/);
          if (m2d) {
            var mParts = m2d[1].split(',');
            tx = parseFloat(mParts[4]) || 0;
            ty = parseFloat(mParts[5]) || 0;
          } else {
            var m3d = cs.transform.match(/^matrix3d\((.+)\)$/);
            if (m3d) {
              var m3Parts = m3d[1].split(',');
              tx = parseFloat(m3Parts[12]) || 0;
              ty = parseFloat(m3Parts[13]) || 0;
            }
          }
        }
        var cleanLeft = cr.left - tx;
        var cleanTop = cr.top - ty;
        var rad = parseFloat(cs.borderTopLeftRadius) || 16;
        var rectNode = cardCutoutsGroup.children[c];
        rectNode.setAttribute('x', ((cleanLeft - sr.left) * scaleX).toFixed(2));
        rectNode.setAttribute('y', ((cleanTop - sr.top) * scaleY).toFixed(2));
        rectNode.setAttribute('width', Math.max(0, cr.width * scaleX).toFixed(2));
        rectNode.setAttribute('height', Math.max(0, cr.height * scaleY).toFixed(2));
        rectNode.setAttribute('rx', (rad * scaleX).toFixed(2));
        rectNode.setAttribute('ry', (rad * scaleY).toFixed(2));
      }
    }

    var pts = [];
    if (streamPath) {
      var total = streamPath.getTotalLength();
      vein.totalLen = total;
      var yTop = (br.top + offY + (fy + 8.5) * k - sr.top) * scaleY;
      var yBot = (br.top + offY + (fy + fh - 8.5) * k - sr.top) * scaleY;
      var sTop = lengthAtY(streamPath, total, yTop);
      var sBot = lengthAtY(streamPath, total, yBot);
      if (sTop !== null && sBot !== null && sBot > sTop) {
        vein.sTop = sTop;
        vein.sBot = sBot;
        for (var i = 0; i <= 24; i++) {
          var s = sTop + ((sBot - sTop) * i) / 24;
          var pt = streamPath.getPointAtLength(s);
          var px = sr.left + pt.x / scaleX;
          var py = sr.top + pt.y / scaleY;
          var ox = (px - (br.left + offX)) / k;
          var oy = (py - (br.top + offY)) / k;
          if (isFinite(ox) && isFinite(oy)) {
            pts.push({ x: ox, y: oy });
          }
        }
      }
    }
    if (pts.length < 3) {
      pts = [
        { x: 75, y: fy },
        { x: 66, y: fy + fh * 0.5 },
        { x: 57, y: fy + fh }
      ];
    }

    var d = smoothPath(pts);
    if (innerGuide) innerGuide.setAttribute('d', d);
    if (innerLine) {
      innerLine.setAttribute('d', d);
      vein.whiteLen = innerLine.getTotalLength();
      innerLine.style.strokeDasharray = String(vein.whiteLen);
    }

    /* Arrows float apart from the line, like a </> code icon. */
    var mid = pts[Math.floor(pts.length / 2)];
    var cx = clamp(mid.x, 48, 84);
    var cy = mid.y;
    var gap = 17;
    var depth = 9.5;
    var half = 9.5;
    var left = document.getElementById('big-o-arrow-left');
    var right = document.getElementById('big-o-arrow-right');
    if (left) {
      var lx = cx - gap;
      left.setAttribute(
        'd',
        'M ' + lx.toFixed(2) + ' ' + (cy - half).toFixed(2) +
          ' L ' + (lx - depth).toFixed(2) + ' ' + cy.toFixed(2) +
          ' L ' + lx.toFixed(2) + ' ' + (cy + half).toFixed(2)
      );
    }
    if (right) {
      var rx = cx + gap;
      right.setAttribute(
        'd',
        'M ' + rx.toFixed(2) + ' ' + (cy - half).toFixed(2) +
          ' L ' + (rx + depth).toFixed(2) + ' ' + cy.toFixed(2) +
          ' L ' + rx.toFixed(2) + ' ' + (cy + half).toFixed(2)
      );
    }

    if (streamPath) streamPath.style.strokeDasharray = String(vein.totalLen);
    if (prefersReducedMotion) {
      vein.scrollProgress = 1;
    }
    render();
  }

  syncBigO();

  var stage = document.querySelector('.hero-lockup-stage');
  if (typeof window.ResizeObserver === 'function') {
    var ro = new window.ResizeObserver(syncBigO);
    if (stage) ro.observe(stage);
    if (veinTrigger) ro.observe(veinTrigger);
    var vs = document.getElementById('purple-vein-svg');
    if (vs) ro.observe(vs);
  }
  ScrollTrigger.addEventListener('refresh', syncBigO);
  window.addEventListener('resize', syncBigO, { passive: true });
  window.addEventListener('load', syncBigO, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncBigO);

  /* Purple & Big O white lines draw strictly in sync with actual scroll from y = 0, reverse on scroll up, stop when scrolling stops. */
  if (!prefersReducedMotion && streamPath && veinTrigger) {
    vein.scrollProgress = 0;
    render();

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: veinTrigger,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.14,
        invalidateOnRefresh: true
      }
    });
    tl.to(vein, { scrollProgress: 0.085, duration: 0.04, ease: 'power1.out', onUpdate: render }).to(vein, {
      scrollProgress: 1,
      duration: 0.96,
      ease: 'none',
      onUpdate: render
    });
  }

  var revealItems = document.querySelectorAll('.reveal-item');
  var growthSection = document.getElementById('growth');
  var growthPlants = growthSection ? growthSection.querySelectorAll('.js-growth-plant') : [];
  var growthLeaves = growthSection ? growthSection.querySelectorAll('.js-growth-leaf') : [];

  if (prefersReducedMotion) {
    for (var i = 0; i < revealItems.length; i++) revealItems[i].classList.add('is-visible');
    if (growthPlants.length) gsap.set(growthPlants, { scaleY: 1, opacity: 1 });
    if (growthLeaves.length) gsap.set(growthLeaves, { scale: 1, opacity: 1 });
    return;
  }

  revealItems.forEach(function (el) {
    var rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
      return;
    }
    gsap.from(el, {
      opacity: 0,
      y: 18,
      duration: 0.55,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      onComplete: function () {
        el.classList.add('is-visible');
      },
      scrollTrigger: {
        trigger: el,
        start: 'top 96%',
        once: true,
        invalidateOnRefresh: true
      }
    });
  });

  if (growthSection && growthPlants.length > 0) {
    gsap.set(growthPlants, { scaleY: 0.06, opacity: 0.15, transformOrigin: '50% 100%' });
    if (growthLeaves.length) gsap.set(growthLeaves, { scale: 0.25, opacity: 0, transformOrigin: '50% 85%' });

    var ordered = Array.prototype.slice
      .call(growthPlants)
      .map(function (el, index) {
        var tier = parseInt(el.getAttribute('data-growth-tier') || '2', 10);
        return { el: el, tier: isNaN(tier) ? 2 : tier, index: index };
      })
      .sort(function (a, b) {
        return a.tier !== b.tier ? a.tier - b.tier : a.index - b.index;
      })
      .map(function (o) {
        return o.el;
      });

    var gt = gsap.timeline({
      scrollTrigger: {
        trigger: growthSection,
        start: 'top 92%',
        end: 'center 45%',
        scrub: 0.5,
        invalidateOnRefresh: true
      }
    });
    gt.to(ordered, {
      scaleY: 1,
      opacity: 1,
      duration: 0.9,
      stagger: { amount: 0.35, from: 'start' },
      ease: 'power1.out'
    });
    if (growthLeaves.length) {
      gt.to(
        growthLeaves,
        { scale: 1, opacity: 1, duration: 0.75, stagger: { amount: 0.35, from: 'start' }, ease: 'power1.out' },
        0.22
      );
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      ScrollTrigger.refresh();
    });
  }
})();
