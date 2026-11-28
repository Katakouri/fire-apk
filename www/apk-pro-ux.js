/* Fire Rescue Mobile Command Center V5.6 — Native Android Pro UX Layer
   Adds: Mobile Tactical Telemetry Ribbon, Tactile Haptics (navigator.vibrate),
         Slide-Up Bottom Sheet Scrim, and Android Hardware Back-Button Guard */
(() => {
  'use strict';

  function haptic(pattern) {
    try {
      if (navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern || 12);
      }
    } catch (e) { /* ignore */ }
  }

  function renderMobileTelemetryRibbon() {
    const A = window.APP;
    if (!A || !A.ready) return;
    const topEl = document.getElementById('top');
    if (!topEl || !topEl.parentNode) return;

    let strip = document.getElementById('mobStatusStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'mobStatusStrip';
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', 'Mobile Command Telemetry');
      topEl.parentNode.insertBefore(strip, topEl.nextSibling);
    }

    const info = A.computeShiftAt ? A.computeShiftAt(Date.now()) : { activeShift: 'BRAVO', hoursStr: '06:00–18:00', remainHhMmSs: '--:--:--' };
    const wx = A.wxText ? A.wxText() : 'NW 315° · 18 kt';
    const ar = A.prefs && A.prefs.lang === 'ar';

    strip.innerHTML =
      '<a class="mob-pill shift-pill" href="#/shifts" aria-label="Active Shift">' +
        '<span>🛡️</span><b>' + A.esc(info.activeShift) + '</b>' +
        '<span style="font-family:var(--mono);font-size:11px;opacity:.9">-' + A.esc(info.remainHhMmSs) + '</span>' +
      '</a>' +
      '<button type="button" class="mob-pill" data-act="wxmodal" aria-label="Weather Vector">➤ ' + A.esc(wx) + '</button>' +
      '<button type="button" class="mob-pill tour-pill" data-act="livetour" aria-label="60s Live Tour">' + A.esc(ar ? '🎯 جولة 60ث' : '🎯 60s Tour') + '</button>' +
      '<button type="button" class="mob-pill siren-pill" data-act="testsiren" aria-label="Alert Siren">' + A.esc(ar ? '🚨 صافرة' : '🚨 Siren') + '</button>' +
      '<a class="mob-pill" href="#/ptw" aria-label="Work Permits">' + A.esc(ar ? '🔥 تصاريح PTW' : '🔥 PTW') + '</a>';
  }

  /* Tactile haptic feedback on interactive controls */
  document.addEventListener('click', (ev) => {
    const target = ev.target.closest('button, a.nl, #bnav a, #more a, .kpi, .mob-pill');
    if (!target) return;
    if (target.dataset && (target.dataset.act === 'testsiren' || target.dataset.act === 'bamayday')) {
      haptic([35, 25, 55]);
    } else {
      haptic(10);
    }
  }, { passive: true });

  /* Android hardware Back button / ESC closes open modals or bottom sheet first */
  document.addEventListener('backbutton', (ev) => {
    const modal = document.getElementById('modal');
    const more = document.getElementById('more');
    if (modal && !modal.hidden && window.APP && window.APP.closeModal) {
      ev.preventDefault();
      window.APP.closeModal();
      return;
    }
    if (more && !more.hidden) {
      ev.preventDefault();
      more.hidden = true;
    }
  });

  function hookIntoApp() {
    const A = window.APP;
    if (!A || !A.hooks) {
      setTimeout(hookIntoApp, 120);
      return;
    }
    A.hooks.push(() => setTimeout(renderMobileTelemetryRibbon, 25));
    setTimeout(renderMobileTelemetryRibbon, 200);
    setInterval(() => {
      const strip = document.getElementById('mobStatusStrip');
      if (strip && window.innerWidth <= 900) renderMobileTelemetryRibbon();
    }, 1000);
  }

  window.addEventListener('load', hookIntoApp);
})();
