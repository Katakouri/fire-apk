/* V5 reporting centre: bilingual (ar / en / ar+en) reports from stored data, saved snapshots, print/PDF, CSV, Excel(HTML), JSON. */
(function () {
  'use strict';
  const A = window.APP, { $, esc, t, tl } = A;
  const TYPES = ['supbrief', 'handover', 'incident', 'ics214', 'daily', 'equipment', 'maintenance', 'training', 'ba', 'aar'];
  const inRange = (v, from, to) => { if (!from && !to) return true; if (!v) return false; const d = String(v).slice(0, 10); return (!from || d >= from) && (!to || d <= to); };

  /* label helpers: lang 'ar' | 'en' | 'bi' */
  const L2 = (lang, key, vars) => (lang === 'bi' ? tl(key, 'ar', vars) + ' / ' + tl(key, 'en', vars) : tl(key, lang, vars));
  function fieldVal(lang, mod, f, r) {
    const v = r[f.k];
    if (f.type === 'enum') return v ? L2(lang, 'e_' + f.en + '_' + v) : '';
    if (f.type === 'ref') return A.nameOf(f.ref, v);
    if (f.type === 'multiref') return (v || []).map((i) => A.nameOf(f.ref, i)).join('; ');
    if (f.type === 'linkref') return A.nameOf(r.linkKind === 'training' ? 'training' : 'incidents', v);
    if (f.type === 'date') return v ? A.fmtDate(v) : '';
    if (f.type === 'datetime') return v ? A.fmtDate(v, true) : '';
    return v == null ? '' : v;
  }
  function modSection(lang, key, titleKey, keys, rows) {
    const mod = A.MODS[key], fs = keys.map((k) => mod.fields.find((f) => f.k === k));
    return { title: L2(lang, titleKey), cols: fs.map((f) => L2(lang, 'f_' + f.k)), rows: rows.map((r) => fs.map((f) => (f.k === 'status' && key === 'equipment') ? L2(lang, 'e_eqStatus_' + A.effStatus(r)) : fieldVal(lang, mod, f, r) + (r.demo && f === fs[0] ? ' [' + L2(lang, 'demo') + ']' : ''))) };
  }

  function build(type, o) {
    const lang = o.lang, c = A.cache, from = o.from, to = o.to, S = [];
    const td = A.today();
    if (type === 'incident') {
      const i = o.id ? A.rec('incidents', o.id) : null;
      if (i) {
        const mod = A.MODS.incidents;
        S.push({ title: L2(lang, 'rep_overview') + ' — ' + i.no, cols: [L2(lang, 'rep_field'), L2(lang, 'rep_value')], rows: mod.fields.filter((f) => !['no'].includes(f.k)).map((f) => [L2(lang, 'f_' + f.k), fieldVal(lang, mod, f, i)]).concat([[L2(lang, 'closure'), i.closure || '']]) });
        if (i.icsOrg) {
          const org = i.icsOrg;
          S.push({
            title: L2(lang, 'ics_org_title'),
            cols: [L2(lang, 'role'), L2(lang, 'rep_value')],
            rows: ['ic', 'safety', 'ops', 'ba_eco', 'hazmat', 'staging'].map((k) => [L2(lang, 'ics_' + k), org[k] || '—'])
          });
        }
        S.push({ title: L2(lang, 'timeline'), cols: [L2(lang, 'time'), L2(lang, 'detail'), L2(lang, 'role')], rows: (i.timeline || []).map((x) => [A.fmtDate(x.at, true), x.note || (x.status ? L2(lang, 'tl_status', { s: tl('e_incStatus_' + x.status, lang === 'bi' ? 'en' : lang) }) : L2(lang, 'tl_' + x.what)) + (x.person ? ' · ' + x.person : '') + (x.res ? ' · ' + x.res : ''), x.who || '']) });
      } else S.push(modSection(lang, 'incidents', 'm_incidents', ['no', 'type', 'location', 'datetime', 'severity', 'status'], c.incidents.filter((r) => inRange(r.datetime, from, to))));
    } else if (type === 'ics214') {
      const inc = o.id ? A.rec('incidents', o.id) : ((c.incidents || []).find((r) => r.status !== 'closed') || (c.incidents || [])[0] || null);
      const wxTxt = A.wxText ? A.wxText() : 'NW 315° · 18 kt · 34°C';
      const periodStr = (from || td) + ' → ' + (to || td);
      S.push({
        title: L2(lang, 'ics214_header') + (inc ? ' — ' + inc.no : ''),
        cols: [L2(lang, 'rep_field'), L2(lang, 'rep_value')],
        rows: [
          [L2(lang, 'f_no'), inc ? inc.no + ' (' + L2(lang, 'e_incType_' + inc.type) + ')' : L2(lang, 'op_normal')],
          [L2(lang, 'f_location'), inc ? inc.location : L2(lang, 'rep_facility_val')],
          [L2(lang, 'ics214_op_period'), periodStr],
          [L2(lang, 'ics214_unit_name'), L2(lang, 'e_role_' + A.prefs.role)],
          [L2(lang, 'ics214_weather'), wxTxt]
        ]
      });
      if (inc && inc.icsOrg) {
        S.push({
          title: L2(lang, 'ics_org_title'),
          cols: [L2(lang, 'role'), L2(lang, 'rep_value')],
          rows: ['ic', 'safety', 'ops', 'ba_eco', 'hazmat', 'staging'].map((k) => [L2(lang, 'ics_' + k), inc.icsOrg[k] || '—'])
        });
      }
      const assignedEq = (c.equipment || []).filter((e) => (inc && Array.isArray(inc.assignedEq) && inc.assignedEq.includes(e.id)) || A.effStatus(e) === 'inuse');
      S.push({
        title: L2(lang, 'ics214_resources'),
        cols: [L2(lang, 'f_eqId'), L2(lang, 'f_name'), L2(lang, 'f_category'), L2(lang, 'f_location'), L2(lang, 'f_status')],
        rows: assignedEq.map((e) => [e.eqId, e.name, L2(lang, 'e_eqCat_' + e.category), e.location || '—', L2(lang, 'e_eqStatus_' + A.effStatus(e))])
      });
      const events = [];
      if (inc && Array.isArray(inc.timeline)) {
        inc.timeline.forEach((x) => {
          events.push({
            at: x.at || Date.now(),
            who: x.who || '',
            act: inc.no,
            det: x.note || (x.status ? L2(lang, 'tl_status', { s: tl('e_incStatus_' + x.status, lang === 'bi' ? 'en' : lang) }) : L2(lang, 'tl_' + x.what)) + (x.res ? ' · ' + x.res : '')
          });
        });
      } else {
        (c.incidents || []).filter((r) => inRange(r.datetime, from, to)).forEach((r) => {
          (r.timeline || []).forEach((x) => {
            events.push({
              at: x.at || Date.now(),
              who: x.who || '',
              act: r.no,
              det: x.note || (x.status ? L2(lang, 'tl_status', { s: tl('e_incStatus_' + x.status, lang === 'bi' ? 'en' : lang) }) : L2(lang, 'tl_' + x.what)) + (x.res ? ' · ' + x.res : '')
            });
          });
        });
      }
      (c.logs || []).filter((l) => inRange(new Date(l.at || Date.now()).toISOString().slice(0, 10), from, to)).slice(0, 80).forEach((l) => {
        events.push({ at: l.at, who: l.who || '', act: l.action, det: String(l.detail || '').slice(0, 160) });
      });
      events.sort((a, b) => a.at - b.at);
      S.push({
        title: L2(lang, 'ics214_events'),
        cols: [L2(lang, 'time'), L2(lang, 'role'), L2(lang, 'action'), L2(lang, 'detail')],
        rows: events.map((ev) => [A.fmtDate(ev.at, true), ev.who, ev.act, ev.det])
      });
    } else if (type === 'handover' || type === 'supbrief') {
      const actInc = (c.incidents || []).filter((r) => r.status !== 'closed');
      const eqs = c.equipment || [];
      const availEq = eqs.filter((e) => A.effStatus(e) === 'available').length;
      const impEq = eqs.filter((e) => A.effStatus(e) !== 'available');
      const actBa = (c.ba || []).filter((b) => !b.actualExit);
      const openActions = (c.actions || []).filter((a) => a.status !== 'done');
      const snap = A.getMapStateSnapshot ? A.getMapStateSnapshot() : null;
      const closedRds = snap && Array.isArray(snap.closedRoads) ? snap.closedRoads.length : 0;
      const impHyds = snap && Array.isArray(snap.impairedHydrants) ? snap.impairedHydrants.length : 0;
      const wxTxt = A.wxText ? A.wxText() : 'NW 315° · 18 kt · 34°C';
      S.push({
        title: L2(lang, 'ho_sec_summary'),
        cols: [L2(lang, 'rep_field'), L2(lang, 'rep_value')],
        rows: [
          [L2(lang, 'rep_generated'), A.fmtDate(Date.now(), true)],
          [L2(lang, 'ho_outgoing_role'), L2(lang, 'e_role_' + A.prefs.role)],
          [L2(lang, 'ics214_weather'), wxTxt],
          [L2(lang, 'k_active_inc'), String(actInc.length)],
          [L2(lang, 'k_readiness'), availEq + ' / ' + eqs.length],
          [L2(lang, 'ho_active_ba'), String(actBa.length)],
          [L2(lang, 'ho_road_hyd_imp'), closedRds + ' Roads / ' + impHyds + ' Hydrants'],
          [L2(lang, 'k_out_insp'), String(openActions.length)]
        ]
      });
      S.push(modSection(lang, 'incidents', 'm_incidents', ['no', 'type', 'location', 'datetime', 'severity', 'status'], actInc));
      S.push({
        title: L2(lang, 'n_ba'),
        cols: ['ba_set', 'ba_wearer', 'ba_entry', 'ba_pressure', 'ba_loc', 'f_team', 'ba_safety', 'ba_exp'].map((k) => L2(lang, k)),
        rows: actBa.map((r) => [r.setId, r.wearer, A.fmtDate(r.entry, true), r.pressure + ' bar', r.location || '', r.team || '', r.safety || '', A.fmtDate(r.expectedExit, true)])
      });
      if (A.getAppCrewState) {
        const cr = A.getAppCrewState();
        S.push({
          title: L2(lang, 'crew_roster_title'),
          cols: ['Apparatus', L2(lang, 'crew_officer'), L2(lang, 'crew_driver'), L2(lang, 'crew_ff1'), L2(lang, 'crew_ff2')],
          rows: [
            ['Fire Engine E-01', (cr.firetruck || {}).officer || '—', (cr.firetruck || {}).driver || '—', (cr.firetruck || {}).ff1 || '—', (cr.firetruck || {}).ff2 || '—'],
            ['Rescue Truck R-01', (cr.rescuetruck || {}).officer || '—', (cr.rescuetruck || {}).driver || '—', (cr.rescuetruck || {}).ff1 || '—', (cr.rescuetruck || {}).ff2 || '—'],
            ['HazMat Trailer HM-TR-01', (cr.hazmattrailer || {}).officer || '—', (cr.hazmattrailer || {}).driver || '—', (cr.hazmattrailer || {}).ff1 || '—', (cr.hazmattrailer || {}).ff2 || '—']
          ]
        });
      }
      if (type === 'supbrief' && A.getActivePtwList) {
        const ptws = A.getActivePtwList();
        S.push({
          title: L2(lang, 'ptw_modal_title'),
          cols: [L2(lang, 'ptw_no'), L2(lang, 'ptw_type'), L2(lang, 'f_location'), L2(lang, 'ptw_gas_test'), L2(lang, 'ptw_firewatch')],
          rows: ptws.map((p) => [p.no, p.type, p.location, p.gas || '0.0% LFL', p.watch || 'Assigned'])
        });
      }
      S.push(modSection(lang, 'equipment', 'ho_sec_impairments', ['eqId', 'name', 'category', 'location', 'status', 'nextInsp', 'maintenance'], impEq));
      S.push(modSection(lang, 'actions', 'm_actions', ['title', 'kind', 'source', 'responsible', 'due', 'status'], openActions));
      const recentLogs = (c.logs || []).slice().sort((a, b) => b.at - a.at).slice(0, 25);
      S.push({
        title: L2(lang, 'ho_sec_log'),
        cols: [L2(lang, 'time'), L2(lang, 'role'), L2(lang, 'action'), L2(lang, 'detail')],
        rows: recentLogs.map((l) => [A.fmtDate(l.at, true), l.who || '', l.action, String(l.detail || '').slice(0, 140)])
      });
    } else if (type === 'daily') {
      const day = to || from || td, inc = c.incidents.filter((r) => String(r.datetime || '').slice(0, 10) === day);
      S.push({ title: L2(lang, 'rep_summary') + ' — ' + A.fmtDate(day), cols: [L2(lang, 'rep_field'), L2(lang, 'rep_value')], rows: [[L2(lang, 'k_active_inc'), c.incidents.filter((r) => r.status !== 'closed').length], [L2(lang, 'rep_inc_day'), inc.length], [L2(lang, 'k_readiness'), c.equipment.filter((e) => A.effStatus(e) === 'available').length + ' / ' + c.equipment.length], [L2(lang, 'k_out_insp'), c.actions.filter((a) => a.status !== 'done').length]] });
      S.push(modSection(lang, 'incidents', 'm_incidents', ['no', 'type', 'location', 'severity', 'status'], inc));
    } else if (type === 'equipment') S.push(modSection(lang, 'equipment', 'm_equipment', ['eqId', 'name', 'category', 'location', 'qty', 'status', 'lastInsp', 'nextInsp', 'responsible'], c.equipment));
    else if (type === 'maintenance') {
      S.push(modSection(lang, 'equipment', 'm_equipment', ['eqId', 'name', 'category', 'status', 'nextInsp', 'maintenance', 'responsible'], c.equipment.filter((e) => ['maintenance', 'out', 'inspdue'].includes(A.effStatus(e)))));
      S.push(modSection(lang, 'actions', 'm_actions', ['title', 'kind', 'responsible', 'due', 'status'], c.actions.filter((r) => inRange(r.due, from, to))));
    } else if (type === 'training') S.push(modSection(lang, 'training', 'm_training', ['title', 'type', 'date', 'instructor', 'status', 'result', 'score', 'comments'], c.training.filter((r) => inRange(r.date, from, to))));
    else if (type === 'ba') {
      const rows = c.ba.filter((r) => inRange(r.entry, from, to));
      S.push({ title: L2(lang, 'n_ba'), cols: ['ba_set', 'ba_wearer', 'ba_entry', 'ba_pressure', 'ba_loc', 'f_team', 'ba_safety', 'ba_exp', 'ba_act'].map((k) => L2(lang, k)), rows: rows.map((r) => [r.setId, r.wearer, A.fmtDate(r.entry, true), r.pressure, r.location || '', r.team || '', r.safety || '', A.fmtDate(r.expectedExit, true), r.actualExit ? A.fmtDate(r.actualExit, true) : '—']) });
    } else if (type === 'aar') S.push(modSection(lang, 'aar', 'm_aar', ['title', 'linkKind', 'linkId', 'date', 'summary', 'wentWell', 'wentWrong', 'lessons', 'correctiveActions', 'responsible', 'deadline'], c.aar.filter((r) => inRange(r.date, from, to))));
    return S;
  }

  function toHtml(title, lang, sections, standalone, type) {
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    const docRef = 'FRMCC-V5-' + A.today().replace(/-/g, '') + '-' + String(Date.now()).slice(-4);
    const css = 'body{font:13px/1.5 "Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;color:#111;margin:24px}' +
      '.rhdr{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;border-bottom:3px solid #ea580c;padding-bottom:10px;margin-bottom:10px}' +
      '.rbrand{display:flex;align-items:center;gap:10px}.rbrand svg{width:40px;height:40px;flex:none}' +
      'h1{font-size:19px;margin:0 0 2px;color:#0f172a}h2{font-size:14.5px;margin:18px 0 6px;border-bottom:2px solid #ea580c;padding-bottom:3px;color:#0f172a}' +
      '.rmeta{border-collapse:collapse;font-size:11px;width:100%;margin-bottom:10px}.rmeta td{border:1px solid #cbd5e1;padding:4px 8px;background:#f8fafc}' +
      'table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #94a3b8;padding:5px 7px;text-align:start;vertical-align:top}th{background:#e2e8f0;color:#0f172a;font-weight:700}' +
      '.m{color:#475569;font-size:11px}.w{border:1px solid #dc2626;background:#fef2f2;color:#7f1d1d;padding:7px 10px;margin:10px 0;font-size:11px;border-radius:4px}' +
      '.rsigs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:16px;margin-top:26px;padding-top:12px;border-top:1px solid #cbd5e1;font-size:11.5px}' +
      '.rsig{border:1px dashed #94a3b8;padding:10px 12px;border-radius:6px;background:#f8fafc}.rsig b{display:block;margin-bottom:22px;color:#0f172a}';
    const sig1 = type === 'handover' ? 'ho_sig_out' : 'rep_sig_ic';
    const sig2 = type === 'handover' ? 'ho_sig_in' : 'rep_sig_hse';
    const body = '<div dir="' + dir + '" lang="' + (lang === 'en' ? 'en' : 'ar') + '">' +
      '<div class="rhdr"><div class="rbrand"><svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#ea580c"/><path d="M24 7c2 7 10 9 10 19a10 10 0 0 1-20 0c0-4 2-6 4-8 0 4 2 6 4 6-1-8-2-11 2-17z" fill="#fff"/></svg>' +
      '<div><h1>' + esc(title) + '</h1><div class="m">' + esc(L2(lang, 'rep_facility_val')) + '</div></div></div>' +
      '<div class="m" style="text-align:end"><b>' + esc(docRef) + '</b><br>' + esc(L2(lang, 'rep_generated')) + ': ' + esc(A.fmtDate(Date.now(), true)) + '</div></div>' +
      '<table class="rmeta"><tr><td><b>' + esc(L2(lang, 'rep_doc_ref')) + ':</b> ' + esc(docRef) + '</td><td><b>' + esc(L2(lang, 'role')) + ':</b> ' + esc(L2(lang, 'e_role_' + A.prefs.role)) + '</td><td><b>' + esc(L2(lang, 'rep_class')) + ':</b> ' + esc(L2(lang, 'rep_class_val')) + '</td></tr></table>' +
      '<div class="w">' + esc(L2(lang, 'disclaimer_full')) + '</div>' +
      sections.map((s) => '<h2>' + esc(s.title) + '</h2>' + (s.rows.length ? '<table><thead><tr>' + s.cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + s.rows.map((r) => '<tr>' + r.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '<p class="m">' + esc(L2(lang, 'no_data')) + '</p>')).join('') +
      '<div class="rsigs"><div class="rsig"><b>' + esc(L2(lang, sig1)) + '</b><span class="m">' + esc(L2(lang, 'rep_sig_date')) + ': ______________________</span></div>' +
      '<div class="rsig"><b>' + esc(L2(lang, sig2)) + '</b><span class="m">' + esc(L2(lang, 'rep_sig_date')) + ': ______________________</span></div></div>' +
      '</div>';
    return standalone ? '<!doctype html><html dir="' + dir + '"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + css + '@media print{body{margin:10mm}}</style></head><body>' + body + '</body></html>' : '<style>' + css.replace(/body\{[^}]*\}/, '') + '</style>' + body;
  }
  function toExcel(title, lang, sections) {
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="' + dir + '"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Report</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body><h3>' + esc(title) + '</h3>' + sections.map((s) => '<table border="1"><tr><th colspan="' + s.cols.length + '">' + esc(s.title) + '</th></tr><tr>' + s.cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr>' + s.rows.map((r) => '<tr>' + r.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</table><br>').join('') + '</body></html>';
  }
  function toCsv(sections) {
    const q = (v) => { const s = String(v == null ? '' : v); const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return '"' + safe.replace(/"/g, '""') + '"'; };
    return '\ufeff' + sections.map((s) => [q(s.title)].concat([s.cols.map(q).join(',')], s.rows.map((r) => r.map(q).join(','))).join('\r\n')).join('\r\n\r\n');
  }
  function printHtml(html) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0';
    document.body.appendChild(f); f.srcdoc = html;
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { A.toast(t('print_fail'), 'bad'); } setTimeout(() => f.remove(), 60000); };
  }

  async function generate(o) {
    const secs = build(o.type, o), title = L2(o.lang, 'rep_' + o.type) + (o.from || o.to ? ' (' + (o.from || '…') + ' → ' + (o.to || '…') + ')' : '');
    const r = { title, type: o.type, lang: o.lang, from: o.from || '', to: o.to || '', html: toHtml(title, o.lang, secs, true, o.type), sections: secs, at: Date.now() };
    return r;
  }
  A.reportFor = async (type, id) => { A.S.repDraft = await generate({ type, id, lang: A.prefs.lang === 'ar' ? 'ar' : 'en' }); A.S.repDraft.saved = false; location.hash = '#/reports'; A.render(); };

  A.views.reports = async (host) => {
    const st = A.S.rep = A.S.rep || { type: 'daily', lang: 'bi', from: '', to: '', q: '', cat: '', shift: '', df: '', dt: '' };
    const saved = (await DB.all('reports')).sort((a, b) => b.at - a.at).filter((r) => (!st.q || (r.title + r.type + (r.shiftName || '')).toLowerCase().includes(st.q.toLowerCase())) && (!st.cat || r.type === st.cat) && (!st.shift || r.shiftName === st.shift) && (!st.df || new Date(r.at).toISOString().slice(0, 10) >= st.df) && (!st.dt || new Date(r.at).toISOString().slice(0, 10) <= st.dt));
    const d = A.S.repDraft;
    host.innerHTML = '<section class="card"><h3>' + esc(t('rep_new')) + '</h3><form id="rg" class="fgrid"><div class="fl"><label>' + esc(t('rep_type')) + '</label><select name="type">' + TYPES.map((x) => '<option value="' + x + '"' + (st.type === x ? ' selected' : '') + '>' + esc(t('rep_' + x)) + '</option>').join('') + '</select></div><div class="fl"><label>' + esc(t('rep_lang')) + '</label><select name="lang"><option value="ar"' + (st.lang === 'ar' ? ' selected' : '') + '>العربية</option><option value="en"' + (st.lang === 'en' ? ' selected' : '') + '>English</option><option value="bi"' + (st.lang === 'bi' ? ' selected' : '') + '>العربية + English</option></select></div><div class="fl"><label>' + esc(t('rep_from')) + '</label><input type="date" name="from" value="' + esc(st.from) + '"></div><div class="fl"><label>' + esc(t('rep_to')) + '</label><input type="date" name="to" value="' + esc(st.to) + '"></div><div class="fl wide"><button class="btn pri">' + esc(t('rep_generate')) + '</button></div></form></section>' +
      (d ? '<section class="card"><div class="row between wrap"><h3>' + esc(d.title) + '</h3><div class="row wrap"><button class="btn sm" data-r="print">' + esc(t('print')) + '</button><button class="btn sm" data-r="pdf">PDF</button><button class="btn sm" data-r="xls">Excel</button><button class="btn sm" data-r="csv">CSV</button><button class="btn sm" data-r="json">JSON</button>' + (d.saved ? '' : '<button class="btn sm pri" data-r="save">' + esc(t('save')) + '</button>') + '</div></div><p class="muted sm">' + esc(t('rep_pdf_note')) + '</p><div class="repbox">' + toHtml(d.title, d.lang, d.sections, false, d.type) + '</div></section>' : '') +
      '<section class="card"><h3>' + esc(t('rep_saved')) + '</h3><div class="toolbar"><div class="grow"><input type="search" id="rq" value="' + esc(st.q) + '" placeholder="' + esc(t('search_here')) + '" aria-label="' + esc(t('search_here')) + '"></div><select id="rshift" aria-label="' + esc(t('sh_filter_lbl')) + '"><option value="">' + esc(t('sh_all_shifts')) + '</option>' + ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA'].map((sh) => '<option value="' + sh + '"' + (st.shift === sh ? ' selected' : '') + '>🛡️ ' + sh + '</option>').join('') + '</select><select id="rcat" aria-label="' + esc(t('filter_cat')) + '"><option value="">' + esc(t('all_cat')) + '</option>' + TYPES.map((x) => '<option value="' + x + '"' + (st.cat === x ? ' selected' : '') + '>' + esc(t('rep_' + x)) + '</option>').join('') + '</select><input type="date" id="rdf" value="' + esc(st.df) + '" aria-label="' + esc(t('rep_from')) + '"><input type="date" id="rdt" value="' + esc(st.dt) + '" aria-label="' + esc(t('rep_to')) + '"></div>' +
      (saved.length ? '<ul class="alist big">' + saved.map((r) => '<li>' + (r.shiftName ? '<span class="bd bd-info">🛡️ ' + esc(r.shiftName) + '</span> ' : '') + '<b>' + esc(r.title) + '</b> <small>' + esc(A.fmtDate(r.at, true)) + '</small> <button class="btn sm" data-ro="' + esc(r.id) + '">' + esc(t('open')) + '</button> ' + (A.can('*') || A.prefs.role === 'admin' ? '<button class="btn sm danger" data-rd="' + esc(r.id) + '">' + esc(t('delete')) + '</button>' : '') + '</li>').join('') + '</ul>' : '<p class="muted">' + esc(t('rep_none')) + '</p>') + '</section>';
    $('#rg').onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(e.target); Object.assign(st, { type: fd.get('type'), lang: fd.get('lang'), from: fd.get('from'), to: fd.get('to') }); if (st.from && st.to && st.from > st.to) return A.toast(t('err_range'), 'bad'); A.S.repDraft = await generate(st); A.S.repDraft.saved = false; A.render(); };
    const upd = (k) => (e) => { st[k] = e.target.value; A.render(); };
    $('#rq').oninput = (e) => { st.q = e.target.value; clearTimeout(A.rqt); A.rqt = setTimeout(async () => { await A.render(); const n = $('#rq'); if (n) { n.focus(); n.setSelectionRange(st.q.length, st.q.length); } }, 200); };
    $('#rshift').onchange = upd('shift'); $('#rcat').onchange = upd('cat'); $('#rdf').onchange = upd('df'); $('#rdt').onchange = upd('dt');
    host.onclick = async (e) => {
      const b = e.target.closest('[data-r],[data-ro],[data-rd]'); if (!b) return;
      const dd = A.S.repDraft;
      if (b.dataset.ro) { const r = await DB.get('reports', b.dataset.ro); if (r && Array.isArray(r.sections)) A.S.repDraft = Object.assign({ saved: true }, r); return A.render(); }
      if (b.dataset.rd) { if (A.prefs.role !== 'admin') return A.toast(t('err_denied'), 'bad'); if (await A.confirm(t('confirm_delete'))) { await DB.del('reports', b.dataset.rd); if (dd && dd.id === b.dataset.rd) A.S.repDraft = null; await A.logAct('delete', 'report'); A.render(); } return; }
      if (!dd || !Array.isArray(dd.sections)) return;
      const fn = (ext) => 'report-' + dd.type + '-' + A.today() + '.' + ext;
      switch (b.dataset.r) {
        case 'print': case 'pdf': printHtml(dd.html); break;
        case 'csv': A.download(fn('csv'), toCsv(dd.sections), 'text/csv;charset=utf-8'); break;
        case 'xls': A.download(fn('xls'), '\ufeff' + toExcel(dd.title, dd.lang, dd.sections), 'application/vnd.ms-excel;charset=utf-8'); break;
        case 'json': A.download(fn('json'), JSON.stringify({ title: dd.title, type: dd.type, lang: dd.lang, generated: new Date(dd.at).toISOString(), sections: dd.sections }, null, 1), 'application/json'); break;
        case 'save': { const s = await DB.put('reports', { title: dd.title, type: dd.type, lang: dd.lang, from: dd.from, to: dd.to, html: dd.html, sections: dd.sections, at: dd.at }); dd.saved = true; dd.id = s.id; await A.logAct('report', dd.title); A.toast(t('saved'), 'ok'); A.render(); break; }
        default: break;
      }
    };
  };
  A.REPORT_TEST = { build, toCsv, toExcel };
})();
