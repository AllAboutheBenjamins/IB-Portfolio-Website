(function () {
  'use strict';

  if (window.__ibInteractionsInit) return;
  window.__ibInteractionsInit = true;

  var config = window.IBPortfolio || {
    prefersReducedMotion: Boolean(
      window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ),
    isCoarsePointer: Boolean(
      window.matchMedia && window.matchMedia('(pointer: coarse)').matches
    )
  };

  var cursorFollower = document.querySelector('.cursor-follower');
  var growthSection = document.getElementById('growth');
  var tiltScenes = document.querySelectorAll('.js-tilt-scene');
  var magneticItems = document.querySelectorAll('.js-magnetic');
  var bgDepthItems = document.querySelectorAll('.js-bg-depth');
  var faceIcon = document.querySelector('.hero-face-icon');
  var faceEyes = faceIcon ? faceIcon.querySelector('.js-face-eyes') : null;
  var macbookStages = document.querySelectorAll('.macbook-stage');

  function syncMacbookStageScale(el) {
    if (!el) return;
    var w = el.clientWidth || el.offsetWidth || el.getBoundingClientRect().width;
    if (w > 0) {
      el.style.setProperty('--stage-scale', (w / 1000).toFixed(6));
    }
  }

  if (macbookStages.length > 0) {
    for (var s = 0; s < macbookStages.length; s++) {
      syncMacbookStageScale(macbookStages[s]);
    }
    if (typeof window.ResizeObserver === 'function') {
      var stageRo = new window.ResizeObserver(function (entries) {
        for (var e = 0; e < entries.length; e++) {
          syncMacbookStageScale(entries[e].target);
        }
      });
      for (var r = 0; r < macbookStages.length; r++) {
        stageRo.observe(macbookStages[r]);
      }
    } else {
      window.addEventListener(
        'resize',
        function () {
          for (var u = 0; u < macbookStages.length; u++) {
            syncMacbookStageScale(macbookStages[u]);
          }
        },
        { passive: true }
      );
    }
  }

  if (config.prefersReducedMotion || config.isCoarsePointer) {
    if (cursorFollower) {
      cursorFollower.classList.remove('is-visible', 'is-hovering', 'is-growth');
      cursorFollower.style.display = 'none';
      cursorFollower.style.opacity = '0';
    }
    for (var i = 0; i < tiltScenes.length; i++) {
      var disabledStage = tiltScenes[i].querySelector('.js-tilt-stage');
      if (disabledStage) disabledStage.style.transform = '';
    }
    for (var j = 0; j < magneticItems.length; j++) magneticItems[j].style.transform = '';
    for (var k = 0; k < bgDepthItems.length; k++) bgDepthItems[k].style.transform = '';
    if (faceEyes) faceEyes.style.transform = '';
    return;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  var tiltStates = [];
  for (var t = 0; t < tiltScenes.length; t++) {
    var scene = tiltScenes[t];
    var stage = scene.querySelector('.js-tilt-stage');
    if (!stage) continue;
    var parsedTilt = parseFloat(scene.getAttribute('data-tilt-max') || '3.2');
    tiltStates.push({
      scene: scene,
      stage: stage,
      maxTilt: !isNaN(parsedTilt) && parsedTilt > 0 ? parsedTilt : 3.2,
      targetRx: 0,
      targetRy: 0,
      currentRx: 0,
      currentRy: 0
    });
  }

  var magneticStates = [];
  for (var m = 0; m < magneticItems.length; m++) {
    var magEl = magneticItems[m];
    var parsedMag = parseFloat(magEl.getAttribute('data-magnetic-max') || '6');
    magneticStates.push({
      el: magEl,
      maxOffset: !isNaN(parsedMag) && parsedMag > 0 ? Math.min(parsedMag, 6) : 6,
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0
    });
  }

  var bgDepthStates = [];
  for (var b = 0; b < bgDepthItems.length; b++) {
    var parsedDepth = parseFloat(bgDepthItems[b].getAttribute('data-depth') || '1');
    bgDepthStates.push({
      el: bgDepthItems[b],
      depth: !isNaN(parsedDepth) ? clamp(parsedDepth, -1, 1) : 1
    });
  }

  var bgTargetX = 0;
  var bgTargetY = 0;
  var bgCurrentX = 0;
  var bgCurrentY = 0;

  var cursorVisible = false;
  var isGrowthCursor = false;
  var cursorTargetX = 0;
  var cursorTargetY = 0;
  var cursorCurrentX = 0;
  var cursorCurrentY = 0;

  var faceTargetX = 0;
  var faceTargetY = 0;
  var faceCurrentX = 0;
  var faceCurrentY = 0;

  var rafId = null;

  function updateCursorSectionTheme() {
    if (!cursorFollower || !growthSection || !cursorVisible) return;
    var rect = growthSection.getBoundingClientRect();
    var inGrowth =
      cursorTargetY >= rect.top &&
      cursorTargetY <= rect.bottom &&
      cursorTargetX >= rect.left &&
      cursorTargetX <= rect.right;
    if (inGrowth !== isGrowthCursor) {
      isGrowthCursor = inGrowth;
      cursorFollower.classList.toggle('is-growth', inGrowth);
    }
  }

  function scheduleFrame() {
    if (rafId === null) rafId = window.requestAnimationFrame(tick);
  }

  function tick() {
    rafId = null;
    var needsNextFrame = false;

    for (var i = 0; i < tiltStates.length; i++) {
      var ts = tiltStates[i];
      ts.currentRx = lerp(ts.currentRx, ts.targetRx, 0.14);
      ts.currentRy = lerp(ts.currentRy, ts.targetRy, 0.14);
      if (
        Math.abs(ts.targetRx - ts.currentRx) > 0.01 ||
        Math.abs(ts.targetRy - ts.currentRy) > 0.01
      ) {
        needsNextFrame = true;
      } else {
        ts.currentRx = ts.targetRx;
        ts.currentRy = ts.targetRy;
      }
      ts.stage.style.transform =
        ts.currentRx === 0 && ts.currentRy === 0
          ? ''
          : 'rotateX(' + ts.currentRx.toFixed(2) + 'deg) rotateY(' + ts.currentRy.toFixed(2) + 'deg)';
    }

    for (var j = 0; j < magneticStates.length; j++) {
      var ms = magneticStates[j];
      ms.currentX = lerp(ms.currentX, ms.targetX, 0.18);
      ms.currentY = lerp(ms.currentY, ms.targetY, 0.18);
      if (
        Math.abs(ms.targetX - ms.currentX) > 0.02 ||
        Math.abs(ms.targetY - ms.currentY) > 0.02
      ) {
        needsNextFrame = true;
      } else {
        ms.currentX = ms.targetX;
        ms.currentY = ms.targetY;
      }
      ms.el.style.transform =
        ms.currentX === 0 && ms.currentY === 0
          ? ''
          : 'translate3d(' + ms.currentX.toFixed(2) + 'px, ' + ms.currentY.toFixed(2) + 'px, 0)';
    }

    if (bgDepthStates.length > 0) {
      bgCurrentX = lerp(bgCurrentX, bgTargetX, 0.08);
      bgCurrentY = lerp(bgCurrentY, bgTargetY, 0.08);
      if (Math.abs(bgTargetX - bgCurrentX) > 0.02 || Math.abs(bgTargetY - bgCurrentY) > 0.02) {
        needsNextFrame = true;
      } else {
        bgCurrentX = bgTargetX;
        bgCurrentY = bgTargetY;
      }
      for (var k = 0; k < bgDepthStates.length; k++) {
        var bs = bgDepthStates[k];
        bs.el.style.transform =
          bgCurrentX === 0 && bgCurrentY === 0
            ? ''
            : 'translate3d(' + (bgCurrentX * bs.depth).toFixed(2) + 'px, ' + (bgCurrentY * bs.depth).toFixed(2) + 'px, 0)';
      }
    }

    if (cursorFollower && cursorVisible) {
      cursorCurrentX = lerp(cursorCurrentX, cursorTargetX, 0.22);
      cursorCurrentY = lerp(cursorCurrentY, cursorTargetY, 0.22);
      if (
        Math.abs(cursorTargetX - cursorCurrentX) > 0.05 ||
        Math.abs(cursorTargetY - cursorCurrentY) > 0.05
      ) {
        needsNextFrame = true;
      } else {
        cursorCurrentX = cursorTargetX;
        cursorCurrentY = cursorTargetY;
      }
      cursorFollower.style.transform =
        'translate3d(' + cursorCurrentX.toFixed(2) + 'px, ' + cursorCurrentY.toFixed(2) + 'px, 0)';
    }

    if (faceEyes) {
      faceCurrentX = lerp(faceCurrentX, faceTargetX, 0.16);
      faceCurrentY = lerp(faceCurrentY, faceTargetY, 0.16);
      if (Math.abs(faceTargetX - faceCurrentX) > 0.01 || Math.abs(faceTargetY - faceCurrentY) > 0.01) {
        needsNextFrame = true;
      } else {
        faceCurrentX = faceTargetX;
        faceCurrentY = faceTargetY;
      }
      faceEyes.style.transform =
        faceCurrentX === 0 && faceCurrentY === 0
          ? ''
          : 'translate3d(' + faceCurrentX.toFixed(2) + 'px, ' + faceCurrentY.toFixed(2) + 'px, 0)';
    }

    if (needsNextFrame) scheduleFrame();
  }

  tiltStates.forEach(function (ts) {
    ts.scene.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var rect = ts.scene.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      var ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      ts.targetRx = -ny * ts.maxTilt;
      ts.targetRy = nx * ts.maxTilt;
      scheduleFrame();
    });
    ts.scene.addEventListener('pointerleave', function () {
      ts.targetRx = 0;
      ts.targetRy = 0;
      scheduleFrame();
    });
  });

  magneticStates.forEach(function (ms) {
    ms.el.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var rect = ms.el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      var ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      ms.targetX = nx * ms.maxOffset;
      ms.targetY = ny * ms.maxOffset;
      scheduleFrame();
    });
    ms.el.addEventListener('pointerleave', function () {
      ms.targetX = 0;
      ms.targetY = 0;
      scheduleFrame();
    });
  });

  window.addEventListener('pointermove', function (event) {
    if (event.pointerType === 'touch') return;

    if (bgDepthStates.length > 0 && window.innerWidth > 0 && window.innerHeight > 0) {
      bgTargetX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1) * 10;
      bgTargetY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1) * 10;
    }

    if (faceIcon && faceEyes) {
      var faceRect = faceIcon.getBoundingClientRect();
      if (faceRect.width > 0 && faceRect.height > 0) {
        var dx = event.clientX - (faceRect.left + faceRect.width / 2);
        var dy = event.clientY - (faceRect.top + faceRect.height / 2);
        faceTargetX = clamp(dx / 280, -1, 1) * 2.8;
        faceTargetY = clamp(dy / 280, -1, 1) * 1.3;
      }
    }

    if (cursorFollower) {
      cursorTargetX = event.clientX;
      cursorTargetY = event.clientY;
      if (!cursorVisible) {
        cursorVisible = true;
        cursorCurrentX = cursorTargetX;
        cursorCurrentY = cursorTargetY;
        cursorFollower.style.transform =
          'translate3d(' + cursorCurrentX.toFixed(2) + 'px, ' + cursorCurrentY.toFixed(2) + 'px, 0)';
        cursorFollower.classList.add('is-visible');
        cursorFollower.style.opacity = '1';
      }
      updateCursorSectionTheme();
      var hoverTarget =
        event.target && event.target.closest
          ? event.target.closest('a, button, [role="button"], .js-tilt-scene')
          : null;
      cursorFollower.classList.toggle('is-hovering', Boolean(hoverTarget));
    }

    scheduleFrame();
  });

  if (cursorFollower && growthSection) {
    window.addEventListener('scroll', updateCursorSectionTheme, { passive: true });
    window.addEventListener('resize', updateCursorSectionTheme, { passive: true });
  }

  document.addEventListener('mouseleave', function () {
    bgTargetX = 0;
    bgTargetY = 0;
    faceTargetX = 0;
    faceTargetY = 0;
    if (cursorFollower) {
      cursorVisible = false;
      isGrowthCursor = false;
      cursorFollower.classList.remove('is-visible', 'is-hovering', 'is-growth');
      cursorFollower.style.opacity = '0';
    }
    scheduleFrame();
  });
})();
