/* Fire Rescue Mobile Command Center V5.7.2 — UI/UX Pro Max Mobile & Android APK Layer
   Includes:
   1. Mobile Tactical Telemetry Ribbon (SVG icons, zero DOM thrashing)
   2. Floating Tactical Quick-Action FAB (56x56dp) + 3-Item Speed-Dial + Scrim
   3. Hold-to-Trigger Safety Guard (1.1s press-and-hold) on Critical Alarm Buttons
   4. Tactile Haptics (navigator.vibrate) & Android Hardware Back-Button Guard */
(() => {
  'use strict';
  if (window.__FRMCC_PRO_UX_INIT__) return;
  window.__FRMCC_PRO_UX_INIT__ = true;

  const SVG = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    scan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    wind: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>',
    siren: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
  };

  function haptic(pattern) {
    try {
      if (navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern || 12);
      }
    } catch (e) { /* ignore */ }
  }

  /* 1. Mobile Tactical Telemetry Ribbon (diff-updated timer, crisp SVG icons) */
  let _lastKey = '';
  function renderMobileTelemetryRibbon(force) {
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
      _lastKey = '';
    }

    const info = A.computeShiftAt ? A.computeShiftAt(Date.now()) : { activeShift: 'BRAVO', hoursStr: '06:00–18:00', remainHhMmSs: '--:--:--' };
    const wx = A.wxText ? A.wxText() : 'NW 315° · 18 kt';
    const ar = A.prefs && A.prefs.lang === 'ar';
    const key = [info.activeShift, wx, ar ? 'ar' : 'en'].join('|');

    if (!force && key === _lastKey) {
      const tm = document.getElementById('mobShiftTimer');
      if (tm) { tm.textContent = '-' + info.remainHhMmSs; return; }
    }
    _lastKey = key;

    strip.innerHTML =
      '<a class="mob-pill shift-pill" href="#/shifts" aria-label="' + A.esc(ar ? 'الوردية النشطة' : 'Active Shift') + '">' +
        SVG.shield.replace('<svg ', '<svg style="width:15px;height:15px;stroke:var(--accent);fill:none;stroke-width:2" ') +
        '<b>' + A.esc(info.activeShift) + '</b>' +
        '<span id="mobShiftTimer" style="font-family:var(--mono);font-size:11px;opacity:.9">-' + A.esc(info.remainHhMmSs) + '</span>' +
      '</a>' +
      '<button type="button" class="mob-pill" data-act="wxmodal" aria-label="' + A.esc(ar ? 'حالة الطقس والرياح' : 'Weather Vector') + '">' + SVG.wind + '<span>' + A.esc(wx) + '</span></button>' +
      '<button type="button" class="mob-pill tour-pill" data-act="livetour" aria-label="' + A.esc(ar ? 'جولة تنفيذية 60 ثانية' : '60s Live Tour') + '">' + SVG.play + '<span>' + A.esc(ar ? 'جولة 60ث' : '60s Tour') + '</span></button>' +
      '<button type="button" class="mob-pill siren-pill pro-hold-armed" data-act="testsiren" aria-label="' + A.esc(ar ? 'صافرة الإنذار — اضغط مطولاً' : 'Alert Siren — Hold to Trigger') + '">' + SVG.siren + '<span>' + A.esc(ar ? 'صافرة (اضغط مطولاً)' : 'Siren (Hold)') + '</span></button>' +
      '<a class="mob-pill" href="#/ptw" aria-label="' + A.esc(ar ? 'تصاريح العمل PTW' : 'Work Permits') + '">' + SVG.file + '<span>' + A.esc(ar ? 'تصاريح PTW' : 'PTW') + '</span></a>';
  }

  /* 2. Floating Tactical Quick-Action FAB (56x56dp) + 3-Item Speed-Dial + Scrim */
  let _fabLang = '';
  function closeFab() {
    const wrap = document.getElementById('proFabWrap');
    const scrim = document.getElementById('proFabScrim');
    const btn = document.getElementById('proFabBtn');
    if (wrap) wrap.classList.remove('open');
    if (scrim) scrim.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  function toggleFab() {
    const wrap = document.getElementById('proFabWrap');
    const scrim = document.getElementById('proFabScrim');
    const btn = document.getElementById('proFabBtn');
    if (!wrap) return;
    const willOpen = !wrap.classList.contains('open');
    wrap.classList.toggle('open', willOpen);
    if (scrim) scrim.classList.toggle('open', willOpen);
    if (btn) btn.setAttribute('aria-expanded', String(willOpen));
    haptic(willOpen ? 16 : 8);
  }
  function ensureFab() {
    const A = window.APP;
    if (!A || !A.ready) return;
    const ar = A.prefs && A.prefs.lang === 'ar';
    const langTag = ar ? 'ar' : 'en';
    let scrim = document.getElementById('proFabScrim');
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.id = 'proFabScrim';
      scrim.setAttribute('aria-hidden', 'true');
      scrim.addEventListener('click', closeFab);
      document.body.appendChild(scrim);
    }
    let wrap = document.getElementById('proFabWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'proFabWrap';
      document.body.appendChild(wrap);
      _fabLang = '';
    }
    if (_fabLang === langTag) return;
    _fabLang = langTag;
    wrap.innerHTML =
      '<div id="proFabMenu" role="menu" aria-label="' + A.esc(ar ? 'إجراءات الطوارئ السريعة' : 'Quick Emergency Actions') + '">' +
        '<button type="button" class="pro-fab-item fab-crit" role="menuitem" data-profab="incident">' + SVG.alert + '<span>' + A.esc(ar ? 'تسجيل حادث جديد' : 'Log Incident') + '</span></button>' +
        '<button type="button" class="pro-fab-item fab-info" role="menuitem" data-profab="scanba">' + SVG.scan + '<span>' + A.esc(ar ? 'مسح باركود SCBA' : 'Scan SCBA Barcode') + '</span></button>' +
        '<button type="button" class="pro-fab-item fab-warn" role="menuitem" data-profab="shifts">' + SVG.shield + '<span>' + A.esc(ar ? 'روتين الوردية النشطة' : 'Active Shift Routine') + '</span></button>' +
      '</div>' +
      '<button type="button" id="proFabBtn" aria-expanded="false" aria-controls="proFabMenu" aria-label="' + A.esc(ar ? 'إجراءات الطوارئ السريعة' : 'Quick Tactical Actions') + '">' + SVG.plus + '</button>';

    const fabBtn = document.getElementById('proFabBtn');
    if (fabBtn) fabBtn.onclick = toggleFab;
    wrap.querySelectorAll('[data-profab]').forEach((item) => {
      item.onclick = () => {
        const act = item.dataset.profab;
        closeFab();
        haptic(14);
        if (act === 'incident' && A.openForm) {
          A.openForm('incidents');
        } else if (act === 'scanba') {
          if (A.S) A.S.sub_ba = 'scan';
          location.hash = '#/ba';
          if (A.render) A.render();
          setTimeout(() => {
            const camBtn = document.getElementById('baConCamBtn');
            if (camBtn) camBtn.click();
          }, 260);
        } else if (act === 'shifts') {
          location.hash = '#/shifts';
        }
      };
    });
  }

  /* 3. Hold-to-Trigger Safety Ring (1.1s hold) on Critical Alarm Buttons (mobile touch) */
  let _holdTimer = null;
  let _holdTarget = null;
  let _holdBypassOnce = null;

  function isHoldProtected(el) {
    if (!el || !el.dataset) return false;
    const act = el.dataset.act;
    if (act !== 'testsiren' && act !== 'bamayday') return false;
    return window.innerWidth <= 900 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function clearHold() {
    if (_holdTimer) { clearTimeout(_holdTimer); _holdTimer = null; }
    if (_holdTarget) { _holdTarget.classList.remove('is-holding'); _holdTarget = null; }
  }

  document.addEventListener('pointerdown', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act="testsiren"],[data-act="bamayday"]') : null;
    if (!btn || !isHoldProtected(btn)) return;
    clearHold();
    btn.classList.add('pro-hold-armed', 'is-holding');
    _holdTarget = btn;
    haptic(12);
    _holdTimer = setTimeout(() => {
      const targetBtn = _holdTarget;
      clearHold();
      if (!targetBtn) return;
      haptic([40, 30, 80]);
      _holdBypassOnce = targetBtn;
      targetBtn.click();
    }, 1100);
  }, { passive: true });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
    document.addEventListener(evt, clearHold, { passive: true });
  });

  document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act="testsiren"],[data-act="bamayday"]') : null;
    if (!btn || !isHoldProtected(btn)) return;
    /* Allow keyboard activation (detail === 0) or completed hold */
    if (ev.detail === 0 || _holdBypassOnce === btn) {
      _holdBypassOnce = null;
      return;
    }
    ev.preventDefault();
    ev.stopImmediatePropagation();
    haptic(15);
    const A = window.APP;
    if (A && A.toast) {
      const ar = A.prefs && A.prefs.lang === 'ar';
      A.toast(ar ? 'للأمان: اضغط مع الاستمرار لمدة ثانية واحدة لتفعيل الإنذار' : 'Safety guard: Press and hold 1.1s to trigger alarm', 'info');
    }
  }, true);

  /* 4. Tactile haptic feedback on interactive controls */
  document.addEventListener('click', (ev) => {
    const target = ev.target && ev.target.closest ? ev.target.closest('button, a.nl, #bnav a, #more a, .kpi, .mob-pill') : null;
    if (!target) return;
    if (target.dataset && (target.dataset.act === 'testsiren' || target.dataset.act === 'bamayday')) {
      haptic([35, 25, 55]);
    } else {
      haptic(10);
    }
  }, { passive: true });

  /* 5. Android Hardware Back button & Escape close Speed-Dial / Modals / Drawer cleanly */
  function handleDismiss(ev) {
    const wrap = document.getElementById('proFabWrap');
    if (wrap && wrap.classList.contains('open')) {
      if (ev && ev.preventDefault) ev.preventDefault();
      closeFab();
      return;
    }
    const modal = document.getElementById('modal');
    const more = document.getElementById('more');
    if (modal && !modal.hidden && window.APP && window.APP.closeModal) {
      if (ev && ev.preventDefault) ev.preventDefault();
      window.APP.closeModal();
      return;
    }
    if (more && !more.hidden) {
      if (ev && ev.preventDefault) ev.preventDefault();
      more.hidden = true;
    }
  }
  document.addEventListener('backbutton', handleDismiss);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') handleDismiss(ev); });
  window.addEventListener('hashchange', closeFab);

  function hookIntoApp() {
    const A = window.APP;
    if (!A || !A.hooks) {
      setTimeout(hookIntoApp, 120);
      return;
    }
    A.hooks.push(() => setTimeout(() => { renderMobileTelemetryRibbon(false); ensureFab(); }, 25));
    setTimeout(() => { renderMobileTelemetryRibbon(true); ensureFab(); }, 200);
    setInterval(() => {
      const strip = document.getElementById('mobStatusStrip');
      if (strip && window.innerWidth <= 900) renderMobileTelemetryRibbon(false);
    }, 1000);
  }

  window.addEventListener('load', hookIntoApp);
})();
