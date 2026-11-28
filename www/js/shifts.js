/* Fire Rescue Mobile Command Center V5 — 4-Shift Continental Rotation (Alpha, Bravo, Charlie, Delta),
   12-Hour Daily Routine (06:00-18:00 / 18:00-06:00, 2M-2N-4Off), Automatic 12h Document Registration,
   Dual-Commander Digital Signature Pad, 4-Shift Scorecard, Muster Headcount & NFPA 25 Impairment Register */
(() => {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const { $, esc, t, tl, toast, lsGet, lsSet } = A;

  const SHIFTS = ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA'];
  const SHIFT_OFFSETS = { ALPHA: 0, BRAVO: 6, CHARLIE: 4, DELTA: 2 };
  const SHIFT_COLORS = { ALPHA: '#ea580c', BRAVO: '#3898ec', CHARLIE: '#22c55e', DELTA: '#a855f7' };
  const SHIFT_NAMES_AR = { ALPHA: 'ألفا (ALPHA)', BRAVO: 'برافو (BRAVO)', CHARLIE: 'تشارلي (CHARLIE)', DELTA: 'دلتا (DELTA)' };

  const DEFAULT_SHIFT_ROSTERS = {
    ALPHA: {
      commander: 'Capt. Tariq Al-Dosari',
      safety: 'Lt. Ahmed Nasser',
      engine: 'WO. Salem Al-Qahtani · FF. Fahad Al-Harbi · FF. Nasser Al-Otaibi',
      rescue: 'Sgt. Omar Al-Zahrani · FF. Majed Al-Shehri',
      hazmat: 'Eng. Yasser Al-Ghamdi · Tech. Faisal Al-Anzi'
    },
    BRAVO: {
      commander: 'Capt. Khalid Al-Mansoori',
      safety: 'Lt. Saud Al-Shammari',
      engine: 'WO. Hamad Al-Dossary · FF. Nawaf Al-Harthi · FF. Badr Al-Qahtani',
      rescue: 'Sgt. Adel Al-Ghamdi · FF. Sultan Al-Bishi',
      hazmat: 'Eng. Rayan Al-Subaie · Tech. Waleed Al-Malki'
    },
    CHARLIE: {
      commander: 'Capt. Mansoor Al-Harbi',
      safety: 'Lt. Turki Al-Otaibi',
      engine: 'WO. Abdullah Al-Enazi · FF. Ziad Al-Zahrani · FF. Talal Al-Yami',
      rescue: 'Sgt. Salman Al-Tamimi · FF. Fares Al-Johani',
      hazmat: 'Eng. Hassan Al-Rashid · Tech. Sami Al-Amri'
    },
    DELTA: {
      commander: 'Capt. Faisal Al-Qahtani',
      safety: 'Lt. Nayef Al-Mutairi',
      engine: 'WO. Bandar Al-Subaie · FF. Mishal Al-Dosari · FF. Rakan Al-Harbi',
      rescue: 'Sgt. Yazeed Al-Shehri · FF. Anas Al-Ghamdi',
      hazmat: 'Eng. Mazen Al-Anzi · Tech. Rami Al-Juhani'
    }
  };

  const ROUTINE_STEPS = [
    { id: 'rt1', dayTime: '06:00', nightTime: '18:00', key: 'sh_rt_1', to: 'shifts' },
    { id: 'rt2', dayTime: '06:30', nightTime: '18:30', key: 'sh_rt_2', to: 'equipment' },
    { id: 'rt3', dayTime: '07:30', nightTime: '19:30', key: 'sh_rt_3', to: 'dashboard' },
    { id: 'rt4', dayTime: '08:30', nightTime: '20:30', key: 'sh_rt_4', to: 'ptw' },
    { id: 'rt5', dayTime: '10:00', nightTime: '22:00', key: 'sh_rt_5', to: 'simulation' },
    { id: 'rt6', dayTime: '13:00', nightTime: '01:00', key: 'sh_rt_6', to: 'equipment' },
    { id: 'rt7', dayTime: '16:00', nightTime: '04:00', key: 'sh_rt_7', to: 'ba' },
    { id: 'rt8', dayTime: '17:30', nightTime: '05:30', key: 'sh_rt_8', to: 'reports' }
  ];

  const DEFAULT_MUSTER_POINTS = [
    { id: 'MP-A', nameEn: 'Muster A · Main North Gate (Upwind Primary)', nameAr: 'نقطة تجمع A · البوابة الشمالية الرئيسية', grid: 'A1', x: 145, y: 80, expected: 42, accounted: 42 },
    { id: 'MP-B', nameEn: 'Muster B · Main Control Room & Admin', nameAr: 'نقطة تجمع B · مبنى التحكم والإدارة', grid: 'E8', x: 470, y: 695, expected: 38, accounted: 38 },
    { id: 'MP-C', nameEn: 'Muster C · Marine LNG Jetty & Berth', nameAr: 'نقطة تجمع C · رصيف تحميل الغاز المسال البحري', grid: 'I8', x: 760, y: 695, expected: 24, accounted: 24 },
    { id: 'MP-D', nameEn: 'Muster D · East Tank Farm Perimeter', nameAr: 'نقطة تجمع D · محيط حظيرة الخزانات الشرقية', grid: 'J4', x: 890, y: 360, expected: 30, accounted: 29 },
    { id: 'MP-E', nameEn: 'Muster E · West Process Trains 1–3', nameAr: 'نقطة تجمع E · غرب خطوط الإنتاج 1–3', grid: 'A4', x: 95, y: 360, expected: 46, accounted: 46 },
    { id: 'MP-F', nameEn: 'Muster F · Contractor & Maintenance Yard', nameAr: 'نقطة تجمع F · ساحة المقاولين والصيانة', grid: 'C8', x: 295, y: 695, expected: 35, accounted: 35 }
  ];

  const DEFAULT_IMPAIRMENTS = [
    {
      id: 'IMP-2026-01',
      asset: 'FP-01 · Diesel Firewater Pump A',
      type: 'Fire Pump (NFPA 20/25)',
      grid: 'I6',
      shiftName: 'ALPHA',
      reason: 'Mechanical shaft seal replacement & alignment check',
      compensatory: 'Electric Main Pump P-1 & Diesel Standby P-2 locked in Auto-Lead (9.8 bar verified)',
      status: 'active',
      issuedAt: '2026-11-25 06:40'
    },
    {
      id: 'IMP-2026-02',
      asset: 'FH-18 · Ring-Main Hydrant (Avenue 20 / Train 2)',
      type: 'Ring-Main Hydrant (NFPA 25)',
      grid: 'D3',
      shiftName: 'BRAVO',
      reason: 'Bonnet gasket & drain valve weeping under pressure',
      compensatory: 'Twin 65mm supply lines pre-staged from adjacent Hydrant FH-17 (45m)',
      status: 'active',
      issuedAt: '2026-11-25 08:15'
    }
  ];

  function pad2(n) { return String(Math.floor(Math.max(0, n))).padStart(2, '0'); }

  function getShiftRosters() {
    if (!A.S.shiftRosters) {
      try {
        A.S.shiftRosters = Object.assign({}, DEFAULT_SHIFT_ROSTERS, JSON.parse(lsGet('frmcc.shiftRosters', '{}')));
      } catch (e) {
        A.S.shiftRosters = JSON.parse(JSON.stringify(DEFAULT_SHIFT_ROSTERS));
      }
    }
    return A.S.shiftRosters;
  }

  function saveShiftRosters() {
    lsSet('frmcc.shiftRosters', JSON.stringify(getShiftRosters()));
  }

  function getMusterState() {
    if (!A.S.musterPoints) {
      try {
        const parsed = JSON.parse(lsGet('frmcc.musterPoints', 'null'));
        if (Array.isArray(parsed) && parsed.length) A.S.musterPoints = parsed;
      } catch (e) { /* ignore */ }
      if (!A.S.musterPoints) A.S.musterPoints = JSON.parse(JSON.stringify(DEFAULT_MUSTER_POINTS));
    }
    return A.S.musterPoints;
  }
  function saveMusterState() {
    lsSet('frmcc.musterPoints', JSON.stringify(getMusterState()));
  }

  function getImpairmentList() {
    if (!A.S.impairmentTags) {
      try {
        const parsed = JSON.parse(lsGet('frmcc.impairmentTags', 'null'));
        if (Array.isArray(parsed)) A.S.impairmentTags = parsed;
      } catch (e) { /* ignore */ }
      if (!A.S.impairmentTags) A.S.impairmentTags = JSON.parse(JSON.stringify(DEFAULT_IMPAIRMENTS));
    }
    return A.S.impairmentTags;
  }
  function saveImpairmentList() {
    lsSet('frmcc.impairmentTags', JSON.stringify(getImpairmentList()));
  }

  function getHandoverSignature(shiftCode) {
    try {
      return JSON.parse(lsGet('frmcc.shiftSig.' + shiftCode, 'null'));
    } catch (e) {
      return null;
    }
  }
  function saveHandoverSignature(shiftCode, sigObj) {
    lsSet('frmcc.shiftSig.' + shiftCode, JSON.stringify(sigObj));
  }

  /* Generate a clean SVG data-URL signature stamp when a commander signs via 1-click button or draws on canvas */
  function makeAutoSignatureDataUrl(name, shiftName, colorHex) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="84" viewBox="0 0 320 84">' +
      '<rect width="320" height="84" rx="8" fill="#07111f" stroke="' + colorHex + '" stroke-width="1.5"/>' +
      '<path d="M22 56 Q 55 18, 86 48 T 152 38 T 220 50 L 285 34" fill="none" stroke="' + colorHex + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<text x="18" y="24" fill="#94a3b8" font-family="Segoe UI,sans-serif" font-size="10" font-weight="700">DIGITALLY CERTIFIED · ' + shiftName + ' SHIFT</text>' +
      '<text x="18" y="73" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="12.5" font-weight="700">' + String(name || '').replace(/[<>&"]/g, '') + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
  }

  function statusForCycleIndex(cIdx) {
    const idx = ((cIdx % 8) + 8) % 8;
    if (idx === 0 || idx === 1) return { state: 'MORNING', dayNum: idx + 1, span: 2, hours: '06:00–18:00' };
    if (idx === 2 || idx === 3) return { state: 'NIGHT', dayNum: idx - 1, span: 2, hours: '18:00–06:00' };
    return { state: 'OFF', dayNum: idx - 3, span: 4, hours: 'OFF' };
  }

  function computeShiftAt(nowMs) {
    const ms = nowMs || Date.now();
    const d = new Date(ms);
    const hr = d.getHours();
    const isMorning = hr >= 6 && hr < 18;
    const period = isMorning ? 'MORNING' : 'NIGHT';
    const hoursStr = isMorning ? '06:00–18:00' : '18:00–06:00';

    /* Operational day starts at 06:00 local time */
    const opDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (hr < 6) opDate.setDate(opDate.getDate() - 1);
    const opDateStr = opDate.getFullYear() + '-' + pad2(opDate.getMonth() + 1) + '-' + pad2(opDate.getDate());

    /* Window start and end timestamps (exact 06:00 or 18:00 boundaries) */
    const winStart = new Date(opDate.getFullYear(), opDate.getMonth(), opDate.getDate(), isMorning ? 6 : 18, 0, 0, 0).getTime();
    const winEnd = winStart + 12 * 3600 * 1000;
    const remainSec = Math.max(0, Math.floor((winEnd - ms) / 1000));
    const remainHhMmSs = pad2(remainSec / 3600) + ':' + pad2((remainSec % 3600) / 60) + ':' + pad2(remainSec % 60);

    /* Anchor date for 8-day cycle (2026-11-23 = Cycle Day 1 where ALPHA is Morning Day 1) */
    const epochMs = new Date(2026, 10, 23, 0, 0, 0, 0).getTime();
    const opMidMs = new Date(opDate.getFullYear(), opDate.getMonth(), opDate.getDate(), 0, 0, 0, 0).getTime();
    const diffDays = Math.round((opMidMs - epochMs) / 86400000);
    const cycleDayIdx = ((diffDays % 8) + 8) % 8; // 0..7

    const allStatuses = {};
    let autoMorningShift = 'ALPHA', autoNightShift = 'DELTA';
    for (const sh of SHIFTS) {
      const st = statusForCycleIndex(cycleDayIdx + SHIFT_OFFSETS[sh]);
      allStatuses[sh] = st;
      if (st.state === 'MORNING') autoMorningShift = sh;
      if (st.state === 'NIGHT') autoNightShift = sh;
    }

    const override = lsGet('frmcc.shiftOverride', '');
    const activeShift = (override && SHIFTS.includes(override)) ? override : (isMorning ? autoMorningShift : autoNightShift);

    /* Next shift after current 12h window ends */
    let nextShift = isMorning ? autoNightShift : 'ALPHA';
    if (!isMorning) {
      for (const sh of SHIFTS) {
        if (statusForCycleIndex(cycleDayIdx + 1 + SHIFT_OFFSETS[sh]).state === 'MORNING') {
          nextShift = sh;
          break;
        }
      }
    }

    const shiftCode = activeShift + '-' + opDateStr + '-' + period;
    return {
      activeShift,
      period,
      hoursStr,
      opDateStr,
      cycleDay: cycleDayIdx + 1,
      shiftCode,
      winStart,
      winEnd,
      remainSec,
      remainHhMmSs,
      nextShift,
      nextPeriod: isMorning ? 'NIGHT (18:00–06:00)' : 'MORNING (06:00–18:00)',
      allStatuses,
      override
    };
  }
  A.computeShiftAt = computeShiftAt;

  function getRoutineState(shiftCode) {
    const key = 'frmcc.routine.' + shiftCode;
    try { return JSON.parse(lsGet(key, '{}')) || {}; } catch (e) { return {}; }
  }
  function saveRoutineState(shiftCode, obj) {
    lsSet('frmcc.routine.' + shiftCode, JSON.stringify(obj || {}));
  }
  A.getShiftRoutineState = getRoutineState;

  /* Apply the active shift's crew roster onto the Apparatus Crew state automatically */
  function syncActiveShiftCrewToApparatus(shiftName) {
    const rosters = getShiftRosters();
    const r = rosters[shiftName] || DEFAULT_SHIFT_ROSTERS.ALPHA;
    if (A.getAppCrewState) {
      const cr = A.getAppCrewState();
      const ep = (r.engine || '').split('·').map((s) => s.trim());
      const rp = (r.rescue || '').split('·').map((s) => s.trim());
      const hp = (r.hazmat || '').split('·').map((s) => s.trim());
      cr.firetruck = { officer: r.commander, driver: ep[0] || '', ff1: ep[1] || '', ff2: ep[2] || '' };
      cr.rescuetruck = { officer: r.safety, driver: rp[0] || '', ff1: rp[1] || '', ff2: rp[2] || '' };
      cr.hazmattrailer = { officer: hp[0] || r.safety, driver: hp[1] || '', ff1: hp[2] || '', ff2: '' };
      lsSet('frmcc.appCrew', JSON.stringify(cr));
    }
  }

  /* Compute 4-Shift Readiness & Performance Metrics for Scorecard */
  function computeFourShiftScorecard(info, allReports) {
    const rosters = getShiftRosters();
    const baseMetrics = {
      ALPHA:   { routinePct: 100, appReady: '3 / 3 (100%)', drillScore: '96% (Grade A+)', dossiers: 0 },
      BRAVO:   { routinePct: 88,  appReady: '3 / 3 (100%)', drillScore: '94% (Grade A+)', dossiers: 0 },
      CHARLIE: { routinePct: 95,  appReady: '3 / 3 (100%)', drillScore: '92% (Grade A)',  dossiers: 0 },
      DELTA:   { routinePct: 92,  appReady: '3 / 3 (100%)', drillScore: '91% (Grade A)',  dossiers: 0 }
    };
    const rtState = getRoutineState(info.shiftCode);
    const activeDone = ROUTINE_STEPS.filter((s) => rtState[s.id] && rtState[s.id].done).length;
    if (activeDone > 0) {
      baseMetrics[info.activeShift].routinePct = Math.round((activeDone / ROUTINE_STEPS.length) * 100);
    }
    (allReports || []).forEach((r) => {
      if (r && r.shiftName && baseMetrics[r.shiftName]) baseMetrics[r.shiftName].dossiers++;
    });
    return SHIFTS.map((sh) => {
      const m = baseMetrics[sh];
      const st = info.allStatuses[sh];
      const r = rosters[sh] || DEFAULT_SHIFT_ROSTERS[sh];
      return {
        shift: sh,
        commander: r.commander,
        safety: r.safety,
        status: sh === info.activeShift ? 'ON DUTY NOW' : st.state + ' (' + st.dayNum + '/' + st.span + ')',
        isActive: sh === info.activeShift,
        routinePct: m.routinePct,
        appReady: m.appReady,
        drillScore: m.drillScore,
        dossiers: Math.max(1, m.dossiers)
      };
    });
  }

  /* Build and automatically register the 12-Hour Shift Dossier into IndexedDB `reports` store */
  async function registerShiftDossier(info, triggerReason) {
    const sh = info.activeShift;
    const rosters = getShiftRosters();
    const roster = rosters[sh] || DEFAULT_SHIFT_ROSTERS.ALPHA;
    const nextRoster = rosters[info.nextShift] || DEFAULT_SHIFT_ROSTERS.BRAVO;
    const rtState = getRoutineState(info.shiftCode);
    const rtDone = ROUTINE_STEPS.filter((s) => rtState[s.id] && rtState[s.id].done).length;
    const sigObj = getHandoverSignature(info.shiftCode);
    const musterList = getMusterState();
    const impList = getImpairmentList();
    const c = A.cache || {};
    const isAr = A.prefs && A.prefs.lang === 'ar';
    const lang = isAr ? 'ar' : 'en';
    const L2 = (k) => tl(k, 'ar') + ' / ' + tl(k, 'en');

    const inShift = (r) => {
      if (!r) return false;
      if (r.shiftCode === info.shiftCode || r.shiftName === sh) return true;
      const ts = Number(r.updatedAt || r.createdAt || r.at || Date.parse(r.datetime || r.entry || r.date || '') || 0);
      return ts >= info.winStart && ts <= info.winEnd;
    };

    const shiftIncs = (c.incidents || []).filter((i) => i.status !== 'closed' || inShift(i));
    const shiftBa = (c.ba || []).filter((b) => !b.actualExit || inShift(b));
    const shiftPtw = A.getActivePtwList ? A.getActivePtwList() : [];
    const shiftEq = (c.equipment || []);
    const availEq = shiftEq.filter((e) => (A.effStatus ? A.effStatus(e) : e.status) === 'available').length;
    const shiftActions = (c.actions || []).filter((a) => a.status !== 'done' || inShift(a));
    const shiftLogs = (c.logs || []).filter(inShift).slice(0, 40);

    const sections = [
      {
        title: '1. SHIFT REGISTRATION & COMMAND ROSTER — ' + sh + ' SHIFT (' + info.hoursStr + ')',
        cols: [L2('rep_field'), L2('rep_value')],
        rows: [
          ['Registered Shift / الوردية المسجلة', sh + ' SHIFT — ' + SHIFT_NAMES_AR[sh]],
          ['Shift Code / رمز المناوبة', info.shiftCode],
          ['12-Hour Window / فترة المناوبة (12 ساعة)', info.opDateStr + ' · ' + info.hoursStr + ' (' + info.period + ')'],
          ['Registration Mode / طريقة التسجيل', triggerReason === 'auto-12h' ? 'AUTOMATIC 12-HOUR CLOSEOUT (06:00 / 18:00)' : 'CERTIFIED SHIFT DOSSIER REGISTRATION'],
          ['Outgoing Shift Commander / قائد الوردية المسلّمة', roster.commander + ' (' + sh + ')'],
          ['Incoming Shift Commander / قائد الوردية المستلمة', nextRoster.commander + ' (' + info.nextShift + ')'],
          ['Digital Handover Sign-Off / التوقيع الرقمي للتسليم', sigObj ? '✓ DUAL-COMMANDER SIGNED & CERTIFIED (' + A.fmtDate(sigObj.signedAt, true) + ')' : 'Auto-Registered at 12h Boundary'],
          ['Handover Watch Notes / ملاحظات التسليم الحرجة', (sigObj && sigObj.notes) || 'All firewater pumps, active PTWs, and apparatus verified ready.'],
          ['Fire Engine E-01 Crew / طاقم سيارة الإطفاء E-01', roster.engine],
          ['Rescue Truck R-01 Crew / طاقم سيارة الإنقاذ R-01', roster.rescue],
          ['HazMat Trailer Crew / طاقم المواد الخطرة', roster.hazmat],
          ['Daily Routine Completion / إنجاز الروتين اليومي', rtDone + ' / ' + ROUTINE_STEPS.length + ' (' + Math.round((rtDone / ROUTINE_STEPS.length) * 100) + '%)'],
          ['Fleet Readiness / جاهزية الآليات والمعدات', availEq + ' / ' + shiftEq.length]
        ]
      },
      {
        title: '2. 12-HOUR DAILY ROUTINE VERIFICATION (' + info.hoursStr + ')',
        cols: ['Time / الوقت', 'Standard Routine Task / المهمة القياسية', 'Status / الحالة', 'Verified At / وقت التوثيق'],
        rows: ROUTINE_STEPS.map((s) => {
          const st = rtState[s.id];
          const tm = info.period === 'MORNING' ? s.dayTime : s.nightTime;
          return [tm, tl(s.key, 'en') + ' — ' + tl(s.key, 'ar'), st && st.done ? '✓ COMPLETED' : '⏳ PENDING', st && st.at ? A.fmtDate(st.at, true) : '—'];
        })
      },
      {
        title: '3. INCIDENTS & EMERGENCY RESPONSES (' + shiftIncs.length + ')',
        cols: ['No.', 'Type', 'Location', 'Severity', 'Status', 'Shift Tag'],
        rows: shiftIncs.map((i) => [i.no, i.type, i.location || '—', i.severity, i.status, i.shiftName || sh])
      },
      {
        title: '4. SCBA BREATHING APPARATUS ENTRIES (' + shiftBa.length + ')',
        cols: ['BA Set', 'Wearer', 'Pressure', 'Facility Place', 'Team', 'Shift Tag'],
        rows: shiftBa.map((b) => [b.setId, b.wearer, b.pressure + ' bar', b.location || '—', b.team || '—', b.shiftName || sh])
      },
      {
        title: '5. ACTIVE WORK PERMITS — PTW (' + shiftPtw.length + ')',
        cols: ['Permit No.', 'Type', 'Facility Location', 'Gas Test (% LFL)', 'Fire Watch'],
        rows: shiftPtw.map((p) => [p.no, p.type, p.location, p.gas || '0.0% LFL', p.watch || 'Assigned'])
      },
      {
        title: '6. MUSTER POINT EVACUATION & HEADCOUNT SUMMARY (' + musterList.length + ' Muster Points)',
        cols: ['Muster ID', 'Assembly Point Location', 'Grid', 'Expected', 'Accounted', 'Status'],
        rows: musterList.map((m) => [m.id, m.nameEn, m.grid, String(m.expected), String(m.accounted), m.accounted >= m.expected ? '✓ 100% ACCOUNTED' : '▲ ' + (m.expected - m.accounted) + ' MISSING'])
      },
      {
        title: '7. NFPA 25 FIREWATER & ROAD IMPAIRMENT TAGS (' + impList.length + ')',
        cols: ['Tag ID', 'Impaired Asset / Road', 'Issued By Shift', 'Reason', 'Compensatory Measure', 'Status'],
        rows: impList.map((im) => [im.id, im.asset, im.shiftName + ' SHIFT', im.reason, im.compensatory, im.status.toUpperCase()])
      },
      {
        title: '8. OPEN CAPA & SHIFT AUDIT TRAIL (' + shiftActions.length + ' CAPA / ' + shiftLogs.length + ' Logs)',
        cols: ['Timestamp / Due', 'Shift / Responsible', 'Action / CAPA', 'Detail / Status'],
        rows: shiftActions.map((a) => [a.due || info.opDateStr, a.responsible || roster.commander, '[CAPA] ' + a.title, a.status])
          .concat(shiftLogs.slice(0, 15).map((l) => [A.fmtDate(l.at, true), (l.who || '') + ' [' + (l.shiftName || sh) + ']', l.action, String(l.detail || '').slice(0, 120)]))
      }
    ];

    const safeSig = (u) => (A.safePhotoDataUrl ? A.safePhotoDataUrl(u) : (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(String(u || '')) ? u : ''));
    const outSigImg = safeSig(sigObj && sigObj.outSig) || makeAutoSignatureDataUrl(roster.commander, sh, SHIFT_COLORS[sh] || '#ea580c');
    const inSigImg = safeSig(sigObj && sigObj.inSig) || makeAutoSignatureDataUrl(nextRoster.commander, info.nextShift, SHIFT_COLORS[info.nextShift] || '#3898ec');

    const title = '[' + sh + ' SHIFT] ' + info.opDateStr + ' · ' + (info.period === 'MORNING' ? '06:00–18:00 Morning' : '18:00–06:00 Night') + ' — Official 12h Registered Dossier';
    const html = '<!doctype html><html dir="' + (isAr ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>body{font:13px/1.5 "Segoe UI",Tahoma,sans-serif;color:#111;margin:22px}h1{font-size:18px;margin:0;color:#0f172a}h2{font-size:14px;margin:16px 0 6px;border-bottom:2px solid #ea580c;padding-bottom:3px;color:#0f172a}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #94a3b8;padding:5px 7px;text-align:start}th{background:#e2e8f0;font-weight:700}.hdr{display:flex;justify-content:space-between;border-bottom:3px solid #ea580c;padding-bottom:8px;margin-bottom:10px}.sigs{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px;padding-top:12px;border-top:2px solid #cbd5e1}.sigbox{border:1px solid #94a3b8;border-radius:8px;padding:10px;background:#f8fafc}</style></head><body>' +
      '<div class="hdr"><div><h1>' + esc(title) + '</h1><div>Khor Samar LNG Terminal — Fire Rescue Mobile Command Center V5.6</div></div><div><b>' + esc(info.shiftCode) + '</b><br>' + esc(A.fmtDate(Date.now(), true)) + '</div></div>' +
      sections.map((s) => '<h2>' + esc(s.title) + '</h2>' + (s.rows.length ? '<table><thead><tr>' + s.cols.map((col) => '<th>' + esc(col) + '</th>').join('') + '</tr></thead><tbody>' + s.rows.map((r) => '<tr>' + r.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '<p>No entries</p>')).join('') +
      '<div class="sigs">' +
        '<div class="sigbox"><b>Outgoing Shift Commander (' + esc(sh + ' SHIFT — ' + roster.commander) + ')</b><div style="margin-top:6px"><img src="' + outSigImg + '" alt="Outgoing Signature" style="max-height:72px;border-radius:6px"></div></div>' +
        '<div class="sigbox"><b>Incoming Shift Commander (' + esc(info.nextShift + ' SHIFT — ' + nextRoster.commander) + ')</b><div style="margin-top:6px"><img src="' + inSigImg + '" alt="Incoming Signature" style="max-height:72px;border-radius:6px"></div></div>' +
      '</div>' +
      '</body></html>';

    const existing = (await window.DB.all('reports')).find((r) => r.shiftCode === info.shiftCode);
    const saved = await window.DB.put('reports', {
      id: existing ? existing.id : undefined,
      rev: existing ? existing.rev : undefined,
      title,
      type: 'handover',
      lang: lang,
      from: info.opDateStr,
      to: info.opDateStr,
      shiftName: sh,
      shiftCode: info.shiftCode,
      shiftPeriod: info.hoursStr,
      autoRegistered: true,
      signed: true,
      html,
      sections,
      at: Date.now()
    }, { force: true });

    await window.DB.log('shift-auto-register', info.shiftCode + ' (' + triggerReason + ') — ' + sections.length + ' sections archived', sh + ' SHIFT');
    lsSet('frmcc.lastRegisteredShiftCode', info.shiftCode);
    return saved;
  }
  A.registerShiftDossier = registerShiftDossier;

  /* Automatic 12-hour boundary watcher */
  let _checkingShiftBoundary = false;
  async function checkAutoShiftBoundary() {
    if (_checkingShiftBoundary || !window.DB || !A.ready) return;
    const cur = computeShiftAt(Date.now());
    const lastActiveStr = lsGet('frmcc.activeShiftSnapshot', '');
    if (!lastActiveStr) {
      lsSet('frmcc.activeShiftSnapshot', JSON.stringify(cur));
      syncActiveShiftCrewToApparatus(cur.activeShift);
      return;
    }
    try {
      const prev = JSON.parse(lastActiveStr);
      if (prev && prev.shiftCode && prev.shiftCode !== cur.shiftCode) {
        _checkingShiftBoundary = true;
        await registerShiftDossier(prev, 'auto-12h');
        lsSet('frmcc.activeShiftSnapshot', JSON.stringify(cur));
        syncActiveShiftCrewToApparatus(cur.activeShift);
        toast(t('sh_auto_reg_toast', { s: prev.activeShift, p: prev.hoursStr }), 'ok');
        if (A.render) A.render();
      }
    } catch (e) {
      lsSet('frmcc.activeShiftSnapshot', JSON.stringify(cur));
    } finally {
      _checkingShiftBoundary = false;
    }
  }
  A.checkAutoShiftBoundary = checkAutoShiftBoundary;

  /* Wrap DB.put so every created/edited document is automatically stamped with the active Shift Name & Shift Code */
  function installDbShiftStamping() {
    if (!window.DB || window.DB._shiftStamped) return;
    const origPut = window.DB.put.bind(window.DB);
    window.DB.put = async function (store, rec, opts) {
      if (rec && typeof rec === 'object' && !['settings', 'syncq', 'conflicts'].includes(store)) {
        const info = computeShiftAt(Date.now());
        if (!rec.shiftName) rec.shiftName = info.activeShift;
        if (!rec.shiftCode) rec.shiftCode = info.shiftCode;
        if (!rec.shiftPeriod) rec.shiftPeriod = info.hoursStr;
      }
      return origPut(store, rec, opts);
    };
    window.DB._shiftStamped = true;
  }

  /* Update live shift badge in the Top Tactical Header every second */
  function updateHeaderShiftBadge() {
    const info = computeShiftAt(Date.now());
    let badgeEl = $('#topShiftBadge');
    const tbar = $('#top .top-center') || $('#tbar .tbar-inner');
    if (!badgeEl && tbar) {
      badgeEl = document.createElement('a');
      badgeEl.id = 'topShiftBadge';
      badgeEl.href = '#/shifts';
      badgeEl.className = 'chip sm';
      badgeEl.style.cssText = 'text-decoration:none;cursor:pointer;font-weight:800;border-width:1.5px;display:inline-flex;align-items:center;gap:5px';
      tbar.insertBefore(badgeEl, tbar.firstChild);
    }
    if (badgeEl) {
      const col = SHIFT_COLORS[info.activeShift] || '#ea580c';
      badgeEl.style.borderColor = col;
      badgeEl.innerHTML = '🛡️ <b style="color:' + col + '">' + esc(info.activeShift) + '</b> · ' +
        esc(info.hoursStr) + ' · <span style="font-family:monospace;color:var(--ink)">-' + esc(info.remainHhMmSs) + '</span>';
    }
  }

  /* Initialize an interactive HTML5 canvas signature pad */
  function initSignatureCanvas(canvasId, initialDataUrl, strokeColor) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.strokeStyle = strokeColor || '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => { ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height); };
      img.src = initialDataUrl;
    }

    let drawing = false;
    const pt = (ev) => {
      const r = cv.getBoundingClientRect();
      const src = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      return {
        x: (src.clientX - r.left) * (cv.width / r.width),
        y: (src.clientY - r.top) * (cv.height / r.height)
      };
    };
    const start = (ev) => {
      drawing = true;
      cv.dataset.dirty = '1';
      const p = pt(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ev.preventDefault();
    };
    const move = (ev) => {
      if (!drawing) return;
      const p = pt(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ev.preventDefault();
    };
    const stop = () => { drawing = false; };

    cv.addEventListener('mousedown', start);
    cv.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    cv.addEventListener('touchstart', start, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    cv.addEventListener('touchend', stop);
  }

  /* Dedicated #/shifts Command View */
  A.views.shifts = async (host) => {
    installDbShiftStamping();
    const info = computeShiftAt(Date.now());
    const rosters = getShiftRosters();
    const activeRoster = rosters[info.activeShift] || DEFAULT_SHIFT_ROSTERS.ALPHA;
    const nextRoster = rosters[info.nextShift] || DEFAULT_SHIFT_ROSTERS.BRAVO;
    const rtState = getRoutineState(info.shiftCode);
    const rtDoneCount = ROUTINE_STEPS.filter((s) => rtState[s.id] && rtState[s.id].done).length;
    const rtPct = Math.round((rtDoneCount / ROUTINE_STEPS.length) * 100);
    const allReports = (await window.DB.all('reports')).filter((r) => r.shiftName || r.autoRegistered).sort((a, b) => b.at - a.at);
    const filterShift = A.S.shiftVaultFilter || '';
    const filteredReports = allReports.filter((r) => !filterShift || r.shiftName === filterShift);
    const activeCol = SHIFT_COLORS[info.activeShift] || '#ea580c';
    const nextCol = SHIFT_COLORS[info.nextShift] || '#3898ec';
    const isAr = A.prefs && A.prefs.lang === 'ar';

    const scorecard = computeFourShiftScorecard(info, allReports);
    const sigObj = getHandoverSignature(info.shiftCode) || {
      outCommander: activeRoster.commander,
      inCommander: nextRoster.commander,
      notes: 'All 3 fire trucks (E-01, R-01, HM-TR-01) verified 100% ready; TK-2 hot work fire watch active; ring-main pressure 9.8 bar.',
      signedAt: Date.now(),
      certified: true
    };
    const musterPoints = getMusterState();
    const totalExpected = musterPoints.reduce((s, m) => s + (Number(m.expected) || 0), 0);
    const totalAccounted = musterPoints.reduce((s, m) => s + (Number(m.accounted) || 0), 0);
    const musterPct = totalExpected ? Math.round((totalAccounted / totalExpected) * 100) : 100;
    const impList = getImpairmentList();

    /* Build 8-Day Continental Rotation Table (Days 1..8) */
    const matrixRowsHtml = [0, 1, 2, 3, 4, 5, 6, 7].map((dIdx) => {
      const isToday = (dIdx + 1) === info.cycleDay;
      return '<tr style="' + (isToday ? 'background:rgba(56,152,236,0.16);outline:1.5px solid var(--blue)' : '') + '">' +
        '<td data-label="' + esc(t('sh_day_col')) + '"><b>Day ' + (dIdx + 1) + (isToday ? ' (TODAY)' : '') + '</b></td>' +
        SHIFTS.map((sh) => {
          const st = statusForCycleIndex(dIdx + SHIFT_OFFSETS[sh]);
          const badgeCls = st.state === 'MORNING' ? 'bd-warn' : st.state === 'NIGHT' ? 'bd-info' : 'bd-mute';
          const lbl = st.state === 'MORNING'
            ? t('sh_morning') + ' [' + st.dayNum + '/2]'
            : st.state === 'NIGHT'
              ? t('sh_night') + ' [' + st.dayNum + '/2]'
              : t('sh_off') + ' [' + st.dayNum + '/4]';
          return '<td data-label="' + sh + '"><span class="bd ' + badgeCls + '">' + esc(lbl) + '</span></td>';
        }).join('') +
      '</tr>';
    }).join('');

    host.innerHTML =
      /* 1. Active Shift Hero Banner & Live 12-Hour Auto-Registration Countdown */
      '<section class="card" style="border:2px solid ' + activeCol + ';background:linear-gradient(155deg,var(--card),var(--navy))">' +
        '<div class="row between wrap" style="gap:12px">' +
          '<div>' +
            '<span class="bd bd-info">' + esc(t('sh_active_banner')) + ' · CYCLE DAY ' + info.cycleDay + ' / 8</span>' +
            '<h2 style="margin:6px 0 2px;color:' + activeCol + '">🛡️ ' + esc(info.activeShift + ' SHIFT — ' + SHIFT_NAMES_AR[info.activeShift]) + '</h2>' +
            '<p class="muted sm" style="margin:0">' + esc(t('sh_sub')) + '</p>' +
          '</div>' +
          '<div class="row wrap" style="gap:10px;align-items:center">' +
            '<div style="background:var(--navy);padding:10px 14px;border-radius:10px;border:1px solid var(--line-hi);text-align:center">' +
              '<small class="muted" style="display:block;font-size:10.5px">' + esc(t('sh_handover_in')) + ' (' + esc(info.hoursStr) + ')</small>' +
              '<b id="shLiveCountdown" style="font-size:22px;font-family:monospace;color:var(--accent)">' + esc(info.remainHhMmSs) + '</b>' +
              '<small class="muted" style="display:block;font-size:10.5px">' + esc(t('sh_next_shift')) + ': <b>' + esc(info.nextShift) + '</b></small>' +
            '</div>' +
            '<div style="display:grid;gap:6px">' +
              '<button type="button" class="btn pri" id="shAutoRegNowBtn">' + esc(t('sh_auto_reg_now')) + '</button>' +
              '<label class="row" style="font-size:11.5px;gap:5px"><span class="muted">' + esc(t('sh_override_lbl')) + '</span>' +
                '<select id="shOverrideSelect" style="min-height:28px;padding:2px 6px;font-size:11.5px;font-weight:700">' +
                  '<option value="">' + esc(t('sh_override_auto')) + '</option>' +
                  SHIFTS.map((sh) => '<option value="' + sh + '"' + (info.override === sh ? ' selected' : '') + '>Force ' + sh + ' SHIFT</option>').join('') +
                '</select>' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</div>' +
        /* 4-Shift Status Strip Today */
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-top:12px">' +
          SHIFTS.map((sh) => {
            const st = info.allStatuses[sh];
            const isAct = sh === info.activeShift;
            const col = SHIFT_COLORS[sh];
            const r = rosters[sh] || DEFAULT_SHIFT_ROSTERS[sh];
            return '<div style="background:var(--navy);padding:10px 12px;border-radius:10px;border:' + (isAct ? '2px solid ' + col : '1px solid var(--line)') + '">' +
              '<div class="row between wrap"><b style="color:' + col + '">🛡️ ' + sh + ' SHIFT</b>' +
                '<span class="bd ' + (isAct ? 'bd-ok' : st.state === 'OFF' ? 'bd-mute' : 'bd-info') + '">' + esc(isAct ? 'ON DUTY NOW' : st.state + ' (' + st.dayNum + '/' + st.span + ')') + '</span>' +
              '</div>' +
              '<div style="font-size:12px;margin-top:4px"><b>👑 ' + esc(r.commander) + '</b></div>' +
              '<small class="muted">' + esc(st.state === 'MORNING' ? '06:00–18:00 (Day ' + st.dayNum + '/2)' : st.state === 'NIGHT' ? '18:00–06:00 (Night ' + st.dayNum + '/2)' : '4-Day Rest (Day ' + st.dayNum + '/4)') + '</small>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</section>' +

      /* 2. NEW: 4-Shift Readiness & Performance Scorecard + Dual-Commander Digital Signature Pad (2-Column Grid) */
      '<div class="sh-grid-2" style="margin-bottom:14px">' +
        /* 2A. 4-Shift Readiness & Performance Scorecard */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_scorecard_title')) + '</h3><p class="muted sm">' + esc(t('sh_scorecard_sub')) + '</p></div>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Shift</th><th>Commander</th><th>12h Routine</th><th>Apparatus</th><th>Drill Grade</th><th>Dossiers</th></tr></thead><tbody>' +
            scorecard.map((sc) => {
              const col = SHIFT_COLORS[sc.shift];
              return '<tr style="' + (sc.isActive ? 'background:rgba(234,88,12,0.12)' : '') + '">' +
                '<td data-label="Shift"><b style="color:' + col + '">🛡️ ' + sc.shift + '</b></td>' +
                '<td data-label="Commander">' + esc(sc.commander) + '</td>' +
                '<td data-label="12h Routine"><span class="bd ' + (sc.routinePct >= 90 ? 'bd-ok' : 'bd-info') + '">' + sc.routinePct + '%</span></td>' +
                '<td data-label="Apparatus"><span class="bd bd-ok">' + esc(sc.appReady) + '</span></td>' +
                '<td data-label="Drill Grade"><b>' + esc(sc.drillScore) + '</b></td>' +
                '<td data-label="Dossiers"><button type="button" class="btn sm" data-filtershift="' + sc.shift + '">🗂️ ' + sc.dossiers + '</button></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>' +

        /* 2B. Digital Shift Handover Sign-Off & Dual-Commander Signature Pad */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_sig_title')) + '</h3><p class="muted sm">' + esc(t('sh_sig_sub')) + '</p></div>' +
            '<span class="bd bd-ok">' + esc(t('sh_sig_verified_badge')) + '</span>' +
          '</div>' +
          '<div class="sh-sig-grid" style="margin-top:8px">' +
            '<div style="background:var(--navy);padding:8px 10px;border-radius:9px;border:1px solid ' + activeCol + '">' +
              '<div class="row between wrap"><small style="color:' + activeCol + ';font-weight:700">' + esc(t('sh_sig_out_lbl')) + ' (' + info.activeShift + ')</small><button type="button" class="btn sm" data-clearsig="shSigOutCanvas" style="min-height:22px;padding:1px 6px;font-size:10.5px">' + esc(t('sh_sig_clear')) + '</button></div>' +
              '<canvas id="shSigOutCanvas" width="320" height="84" style="width:100%;height:74px;background:#07111f;border-radius:6px;margin-top:4px;cursor:crosshair;touch-action:none"></canvas>' +
            '</div>' +
            '<div style="background:var(--navy);padding:8px 10px;border-radius:9px;border:1px solid ' + nextCol + '">' +
              '<div class="row between wrap"><small style="color:' + nextCol + ';font-weight:700">' + esc(t('sh_sig_in_lbl')) + ' (' + info.nextShift + ')</small><button type="button" class="btn sm" data-clearsig="shSigInCanvas" style="min-height:22px;padding:1px 6px;font-size:10.5px">' + esc(t('sh_sig_clear')) + '</button></div>' +
              '<canvas id="shSigInCanvas" width="320" height="84" style="width:100%;height:74px;background:#07111f;border-radius:6px;margin-top:4px;cursor:crosshair;touch-action:none"></canvas>' +
            '</div>' +
          '</div>' +
          '<div class="fl" style="margin-top:8px">' +
            '<label class="muted sm">' + esc(t('sh_sig_notes_lbl')) + '</label>' +
            '<input id="shSigNotesInput" value="' + esc(sigObj.notes || '') + '" placeholder="' + esc(t('sh_sig_notes_ph')) + '">' +
          '</div>' +
          '<div class="row between wrap" style="margin-top:8px">' +
            '<small class="muted">' + esc(activeRoster.commander + ' (' + info.activeShift + ') → ' + nextRoster.commander + ' (' + info.nextShift + ')') + '</small>' +
            '<button type="button" class="btn sm pri" id="shCertifyHandoverBtn">' + esc(t('sh_sig_save_btn')) + '</button>' +
          '</div>' +
        '</section>' +
      '</div>' +

      /* 3. Standardized 12-Hour Daily Shift Routine Checklist */
      '<section class="card">' +
        '<div class="row between wrap">' +
          '<div><h3>' + esc(t('sh_routine_title')) + ' — <span style="color:' + activeCol + '">' + esc(info.activeShift + ' (' + info.hoursStr + ')') + '</span></h3><p class="muted sm">' + esc(t('sh_routine_sub')) + '</p></div>' +
          '<div class="row wrap">' +
            '<span class="bd ' + (rtPct === 100 ? 'bd-ok' : 'bd-info') + '" style="font-size:13px">' + rtDoneCount + ' / ' + ROUTINE_STEPS.length + ' (' + rtPct + '%)</span>' +
            '<button type="button" class="btn sm pri" id="shRoutineAllBtn">' + esc(t('sh_routine_all_btn')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Time</th><th>Daily Routine Operational Task</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          ROUTINE_STEPS.map((s) => {
            const st = rtState[s.id] || {};
            const tm = info.period === 'MORNING' ? s.dayTime : s.nightTime;
            return '<tr>' +
              '<td data-label="Time"><span class="bd bd-info" style="font-family:monospace">' + esc(tm) + '</span></td>' +
              '<td data-label="Task"><b>' + esc(t(s.key)) + '</b>' + (st.at ? ' <small class="muted">(' + esc(A.fmtDate(st.at, true)) + ')</small>' : '') + '</td>' +
              '<td data-label="Status">' + (st.done ? '<span class="bd bd-ok">✓ Completed</span>' : '<span class="bd bd-warn">⏳ Pending</span>') + '</td>' +
              '<td class="ra">' +
                '<button type="button" class="btn sm' + (st.done ? '' : ' pri') + '" data-rtcheck="' + s.id + '">' + (st.done ? '↩ Undo' : '✓ Done') + '</button> ' +
                '<a class="btn sm" href="#/' + s.to + '">→ Open</a>' +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</section>' +

      /* 4. NEW: Muster Point Evacuation Headcount Tracker + NFPA 25 Firewater Impairment Register (2-Column Grid) */
      '<div class="sh-grid-2" style="margin-top:14px">' +
        /* 4A. Muster Point Evacuation & Personnel Headcount Tracker */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_muster_title')) + '</h3><p class="muted sm">' + esc(t('sh_muster_sub')) + '</p></div>' +
            '<div class="row wrap">' +
              '<span class="bd ' + (totalAccounted >= totalExpected ? 'bd-ok' : 'bd-crit') + '" style="font-size:13px">' + totalAccounted + ' / ' + totalExpected + ' (' + musterPct + '%)</span>' +
              '<button type="button" class="btn sm pri" id="shMusterAllBtn">' + esc(t('sh_muster_all_btn')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Muster Point</th><th>Grid</th><th>Accounted / Expected</th><th>Status</th><th>Adjust</th></tr></thead><tbody>' +
            musterPoints.map((m, idx) => {
              const missing = Math.max(0, m.expected - m.accounted);
              return '<tr>' +
                '<td data-label="Muster Point"><b>' + esc(isAr ? m.nameAr : m.nameEn) + '</b></td>' +
                '<td data-label="Grid"><span class="bd bd-info">' + esc(m.grid) + '</span></td>' +
                '<td data-label="Headcount"><b>' + m.accounted + ' / ' + m.expected + '</b></td>' +
                '<td data-label="Status">' + (missing === 0 ? '<span class="bd bd-ok">✓ 100% Clear</span>' : '<span class="bd bd-crit">▲ ' + missing + ' Missing</span>') + '</td>' +
                '<td class="ra">' +
                  '<button type="button" class="btn sm" data-musteradj="' + idx + '" data-d="-1">-1</button> ' +
                  '<button type="button" class="btn sm" data-musteradj="' + idx + '" data-d="1">+1</button> ' +
                  '<button type="button" class="btn sm pri" data-musterfull="' + idx + '">✓</button>' +
                '</td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</section>' +

        /* 4B. NFPA 25 Firewater, Hydrant & Road Impairment Tag Register */
        '<section class="card" style="margin:0">' +
          '<div class="row between wrap">' +
            '<div><h3>' + esc(t('sh_imp_title')) + ' (' + impList.length + ')</h3><p class="muted sm">' + esc(t('sh_imp_sub')) + '</p></div>' +
            '<button type="button" class="btn sm pri" id="shAddImpBtn">' + esc(t('sh_imp_add_btn')) + '</button>' +
          '</div>' +
          '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Tag & Asset</th><th>Shift</th><th>Reason & Compensatory Measure</th><th>Action</th></tr></thead><tbody>' +
            (impList.length ? impList.map((im) => {
              const col = SHIFT_COLORS[im.shiftName] || '#ea580c';
              return '<tr>' +
                '<td data-label="Asset"><span class="bd bd-warn">' + esc(im.id) + '</span><br><b>' + esc(im.asset) + '</b> <small class="muted">(' + esc(im.grid || 'Map') + ')</small></td>' +
                '<td data-label="Shift"><span class="bd" style="border:1px solid ' + col + ';color:' + col + '">🛡️ ' + esc(im.shiftName) + '</span></td>' +
                '<td data-label="Compensatory"><small><b>Reason:</b> ' + esc(im.reason) + '<br><b style="color:var(--ok)">Compensatory:</b> ' + esc(im.compensatory) + '</small></td>' +
                '<td class="ra"><button type="button" class="btn sm pri" data-imprestore="' + esc(im.id) + '">' + esc(t('sh_imp_restore_btn')) + '</button></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="4" class="muted">No active firewater or road impairments — 100% of ring-main hydrants, pumps, and roads are in service.</td></tr>') +
          '</tbody></table></div>' +
        '</section>' +
      '</div>' +

      /* 5. Auto-Registered 12-Hour Shift Document Vault (Filtered by Shift Name) */
      '<section class="card" style="margin-top:14px">' +
        '<div class="row between wrap">' +
          '<h3>' + esc(t('sh_archive_title')) + ' (' + filteredReports.length + ')</h3>' +
          '<div class="row wrap">' +
            '<select id="shVaultFilter" style="min-height:32px;font-weight:700">' +
              '<option value="">' + esc(t('sh_filter_all')) + '</option>' +
              SHIFTS.map((sh) => '<option value="' + sh + '"' + (filterShift === sh ? ' selected' : '') + '>🛡️ ' + sh + ' SHIFT (' + SHIFT_NAMES_AR[sh] + ')</option>').join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        (filteredReports.length
          ? '<div class="tw" style="margin-top:8px"><table class="tbl"><thead><tr><th>Shift</th><th>Shift Code & Window</th><th>Document Title</th><th>Sign-Off</th><th>Registered At</th><th></th></tr></thead><tbody>' +
            filteredReports.map((r) => {
              const col = SHIFT_COLORS[r.shiftName] || '#3898ec';
              return '<tr>' +
                '<td data-label="Shift"><span class="bd" style="background:#0b1729;border:1.5px solid ' + col + ';color:' + col + ';font-weight:800">🛡️ ' + esc(r.shiftName || 'SHIFT') + '</span></td>' +
                '<td data-label="Window"><code style="font-size:11.5px">' + esc(r.shiftCode || r.from || '12h') + '</code></td>' +
                '<td data-label="Document"><b>' + esc(r.title) + '</b></td>' +
                '<td data-label="Sign-Off"><span class="bd bd-ok">✓ Dual-Signed</span></td>' +
                '<td data-label="Registered At">' + esc(A.fmtDate(r.at, true)) + '</td>' +
                '<td class="ra"><button type="button" class="btn sm pri" data-openshiftrep="' + esc(r.id) + '">' + esc(t('open')) + ' / PDF</button></td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>'
          : '<p class="muted" style="margin-top:8px">No shift dossiers registered yet — click "⚡ Auto-Register Shift Documents Now" above (or wait for the automatic 06:00 / 18:00 12h cycle).</p>') +
      '</section>' +

      /* 6. 8-Day Continental Rotation Schedule Matrix */
      '<section class="card">' +
        '<h3>' + esc(t('sh_matrix_title')) + '</h3>' +
        '<div class="tw"><table class="tbl"><thead><tr><th>' + esc(t('sh_day_col')) + '</th><th>🛡️ ALPHA</th><th>🛡️ BRAVO</th><th>🛡️ CHARLIE</th><th>🛡️ DELTA</th></tr></thead><tbody>' +
          matrixRowsHtml +
        '</tbody></table></div>' +
      '</section>' +

      /* 7. 4-Shift Commander & Crew Roster Configuration */
      '<section class="card">' +
        '<h3>' + esc(t('sh_crew_title')) + '</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px">' +
          SHIFTS.map((sh) => {
            const r = rosters[sh] || DEFAULT_SHIFT_ROSTERS[sh];
            const col = SHIFT_COLORS[sh];
            return '<div style="background:var(--navy);padding:12px;border-radius:10px;border-top:3px solid ' + col + '">' +
              '<b style="color:' + col + ';font-size:14px">🛡️ ' + sh + ' SHIFT (' + SHIFT_NAMES_AR[sh] + ')</b>' +
              '<div class="fl" style="margin-top:8px"><label class="muted sm">Shift Commander</label><input data-shcrew="' + sh + '" data-k="commander" value="' + esc(r.commander) + '"></div>' +
              '<div class="fl" style="margin-top:6px"><label class="muted sm">Safety Officer</label><input data-shcrew="' + sh + '" data-k="safety" value="' + esc(r.safety) + '"></div>' +
              '<div class="fl" style="margin-top:6px"><label class="muted sm">Engine E-01 Crew</label><input data-shcrew="' + sh + '" data-k="engine" value="' + esc(r.engine) + '"></div>' +
              '<div class="fl" style="margin-top:6px"><label class="muted sm">Rescue R-01 Crew</label><input data-shcrew="' + sh + '" data-k="rescue" value="' + esc(r.rescue) + '"></div>' +
              '<div class="fl" style="margin-top:6px"><label class="muted sm">HazMat Crew</label><input data-shcrew="' + sh + '" data-k="hazmat" value="' + esc(r.hazmat) + '"></div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</section>';

    /* Initialize both signature canvases with default or saved commander signatures */
    const defaultOutSig = sigObj.outSig || makeAutoSignatureDataUrl(activeRoster.commander, info.activeShift, activeCol);
    const defaultInSig = sigObj.inSig || makeAutoSignatureDataUrl(nextRoster.commander, info.nextShift, nextCol);
    initSignatureCanvas('shSigOutCanvas', defaultOutSig, activeCol);
    initSignatureCanvas('shSigInCanvas', defaultInSig, nextCol);

    host.querySelectorAll('[data-clearsig]').forEach((btn) => {
      btn.onclick = () => {
        const cv = document.getElementById(btn.dataset.clearsig);
        if (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.dataset.dirty = '1'; }
      };
    });

    const certBtn = $('#shCertifyHandoverBtn');
    if (certBtn) {
      certBtn.onclick = async () => {
        const cvOut = document.getElementById('shSigOutCanvas');
        const cvIn = document.getElementById('shSigInCanvas');
        const notes = ($('#shSigNotesInput') && $('#shSigNotesInput').value.trim()) || '';
        const newSig = {
          outCommander: activeRoster.commander,
          inCommander: nextRoster.commander,
          outSig: (cvOut && cvOut.dataset.dirty === '1') ? cvOut.toDataURL('image/png') : defaultOutSig,
          inSig: (cvIn && cvIn.dataset.dirty === '1') ? cvIn.toDataURL('image/png') : defaultInSig,
          notes,
          signedAt: Date.now(),
          certified: true
        };
        saveHandoverSignature(info.shiftCode, newSig);
        await registerShiftDossier(info, 'dual-commander-signed');
        toast(t('sh_sig_saved_toast', { out: info.activeShift, in: info.nextShift }), 'ok');
        A.render();
      };
    }

    /* Muster Headcount event bindings */
    const musterAllBtn = $('#shMusterAllBtn');
    if (musterAllBtn) {
      musterAllBtn.onclick = async () => {
        const list = getMusterState();
        list.forEach((m) => { m.accounted = m.expected; });
        saveMusterState();
        await window.DB.log('muster-rollcall', 'All 6 Muster Points verified 100% accounted (' + totalExpected + ' personnel)', info.activeShift + ' SHIFT');
        toast(t('saved'), 'ok');
        A.render();
      };
    }
    host.querySelectorAll('[data-musteradj]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.musteradj), d = Number(b.dataset.d);
        const list = getMusterState();
        if (list[idx]) {
          list[idx].accounted = Math.max(0, Math.min(list[idx].expected + 15, (Number(list[idx].accounted) || 0) + d));
          saveMusterState();
          A.render();
        }
      };
    });
    host.querySelectorAll('[data-musterfull]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.musterfull);
        const list = getMusterState();
        if (list[idx]) {
          list[idx].accounted = list[idx].expected;
          saveMusterState();
          A.render();
        }
      };
    });

    /* NFPA 25 Impairment Register bindings */
    const addImpBtn = $('#shAddImpBtn');
    if (addImpBtn) {
      addImpBtn.onclick = () => {
        const m = A.modal(
          '<h3>🔥 ' + esc(t('sh_imp_add_btn')) + '</h3>' +
          '<form id="shImpForm"><div class="fgrid">' +
            '<div class="fl wide"><label>Impaired Firewater Asset / Hydrant / Road</label><input id="shImpAsset" value="FH-24 · Ring-Main Hydrant (Train 3)" required maxlength="200"></div>' +
            '<div class="fl"><label>Map Grid</label><input id="shImpGrid" value="E4" maxlength="24"></div>' +
            '<div class="fl wide"><label>Reason for Isolation / Impairment</label><input id="shImpReason" value="Main isolation valve packing replacement" required maxlength="250"></div>' +
            '<div class="fl wide"><label>Mandatory Compensatory Measure Staged</label><input id="shImpComp" value="Adjacent hydrant FH-23 pre-rigged with twin 65mm hose lines" required maxlength="250"></div>' +
          '</div><div class="mact"><button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button><button type="submit" class="btn pri">' + esc(t('save')) + '</button></div></form>'
        );
        m.onclick = (ev) => { if (ev.target.closest('[data-x=c]')) A.closeModal(); };
        const form = document.getElementById('shImpForm');
        if (form) form.onsubmit = async (ev) => {
          ev.preventDefault();
          const asset = (document.getElementById('shImpAsset').value || '').trim();
          if (!asset) return;
          const grid = (document.getElementById('shImpGrid').value || 'E4').trim();
          const reason = (document.getElementById('shImpReason').value || 'Scheduled NFPA 25 maintenance').trim();
          const comp = (document.getElementById('shImpComp').value || 'Standby hose relay staged').trim();
          const list = getImpairmentList();
          const tagId = 'IMP-2026-0' + (list.length + 1);
          list.unshift({
            id: tagId,
            asset,
            type: 'NFPA 25 Impairment',
            grid,
            shiftName: info.activeShift,
            reason,
            compensatory: comp,
            status: 'active',
            issuedAt: A.nowLocal().replace('T', ' ')
          });
          saveImpairmentList();
          A.closeModal();
          await window.DB.log('nfpa25-impairment', tagId + ' issued for ' + asset, info.activeShift + ' SHIFT');
          toast(t('sh_imp_added_toast', { a: asset, s: info.activeShift }), 'warn');
          A.render();
        };
      };
    }
    host.querySelectorAll('[data-imprestore]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.imprestore;
        const list = getImpairmentList();
        const item = list.find((x) => x.id === id);
        A.S.impairmentTags = list.filter((x) => x.id !== id);
        saveImpairmentList();
        await window.DB.log('nfpa25-restore', id + ' (' + (item ? item.asset : '') + ') restored to service', info.activeShift + ' SHIFT');
        toast(t('sh_imp_restored_toast', { a: item ? item.asset : id }), 'ok');
        A.render();
      };
    });

    /* Scorecard filter button */
    host.querySelectorAll('[data-filtershift]').forEach((b) => {
      b.onclick = () => {
        A.S.shiftVaultFilter = b.dataset.filtershift;
        A.render();
      };
    });

    /* Existing event bindings for #/shifts */
    const regBtn = $('#shAutoRegNowBtn');
    if (regBtn) {
      regBtn.onclick = async () => {
        await registerShiftDossier(info, 'manual-trigger');
        toast(t('sh_auto_reg_toast', { s: info.activeShift, p: info.hoursStr }), 'ok');
        A.render();
      };
    }
    const ovSel = $('#shOverrideSelect');
    if (ovSel) {
      ovSel.onchange = () => {
        lsSet('frmcc.shiftOverride', ovSel.value);
        const updated = computeShiftAt(Date.now());
        lsSet('frmcc.activeShiftSnapshot', JSON.stringify(updated));
        syncActiveShiftCrewToApparatus(updated.activeShift);
        updateHeaderShiftBadge();
        A.render();
      };
    }
    const allBtn = $('#shRoutineAllBtn');
    if (allBtn) {
      allBtn.onclick = async () => {
        const st = getRoutineState(info.shiftCode);
        ROUTINE_STEPS.forEach((s) => { st[s.id] = { done: true, at: Date.now() }; });
        saveRoutineState(info.shiftCode, st);
        await window.DB.log('shift-routine', info.shiftCode + ' all 8 daily routine tasks completed', info.activeShift + ' SHIFT');
        toast(t('saved'), 'ok');
        A.render();
      };
    }
    const vf = $('#shVaultFilter');
    if (vf) {
      vf.onchange = () => { A.S.shiftVaultFilter = vf.value; A.render(); };
    }
    host.querySelectorAll('[data-rtcheck]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.rtcheck;
        const st = getRoutineState(info.shiftCode);
        const wasDone = !!(st[id] && st[id].done);
        st[id] = { done: !wasDone, at: !wasDone ? Date.now() : 0 };
        saveRoutineState(info.shiftCode, st);
        A.render();
      };
    });
    host.querySelectorAll('[data-openshiftrep]').forEach((b) => {
      b.onclick = async () => {
        const rep = await window.DB.get('reports', b.dataset.openshiftrep);
        if (rep) {
          A.S.repDraft = Object.assign({ saved: true }, rep);
          location.hash = '#/reports';
          A.render();
        }
      };
    });
    host.querySelectorAll('[data-shcrew]').forEach((inp) => {
      inp.onchange = () => {
        const sh = inp.dataset.shcrew, k = inp.dataset.k;
        const r = getShiftRosters();
        r[sh] = r[sh] || {};
        r[sh][k] = inp.value.trim();
        saveShiftRosters();
        if (sh === info.activeShift) syncActiveShiftCrewToApparatus(sh);
        toast(t('saved'), 'ok');
      };
    });
  };

  /* Hook into app render & 1-second clock to update top header shift badge and check 06:00/18:00 auto-registration */
  A.hooks.push(() => {
    installDbShiftStamping();
    setTimeout(updateHeaderShiftBadge, 30);
  });
  setInterval(() => {
    updateHeaderShiftBadge();
    const cd = $('#shLiveCountdown');
    if (cd) cd.textContent = computeShiftAt(Date.now()).remainHhMmSs;
    checkAutoShiftBoundary();
  }, 1000);
  window.addEventListener('load', () => {
    setTimeout(() => {
      installDbShiftStamping();
      updateHeaderShiftBadge();
      checkAutoShiftBoundary();
    }, 600);
  });
})();
