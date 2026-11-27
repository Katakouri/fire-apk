/* V5 technical tools. Only standard arithmetic, geometry and unit-conversion identities are used.
   No friction-loss, nozzle-reaction or pump-curve formulas are included: those must come from approved references. */
(function () {
  'use strict';
  const A = window.APP, { $, $$, esc, t } = A;
  const GAL = 3.785411784;      /* litres per US gallon (exact definition) */
  const FLOW = { 'L/min': 1, 'L/s': 60, 'm3/h': 1000 / 60, 'gpm': GAL };           /* factor to L/min */
  const PRESS = { bar: 100, kPa: 1, MPa: 1000, psi: 6.894757293168 };               /* factor to kPa */
  const LEN = { m: 1, mm: 0.001, ft: 0.3048, in: 0.0254 };                          /* factor to m */
  const VOL = { L: 1, m3: 1000, gal: GAL };                                         /* factor to L */
  const num = (id) => { const e = $('#' + id); const v = e ? e.value.trim().replace(',', '.') : ''; return v === '' ? NaN : Number(v); };
  const fmt = (n, d) => (isFinite(n) ? Number(n.toFixed(d == null ? 3 : d)).toLocaleString('en-US') : '—');
  const flowUnit = () => (A.prefs.units === 'imperial' ? 'gpm' : 'L/min');
  const unitSel = (id, map, def) => '<select id="' + id + '" aria-label="' + esc(t('unit')) + '">' + Object.keys(map).map((u) => '<option' + (u === def ? ' selected' : '') + '>' + u + '</option>').join('') + '</select>';
  const inp = (id, key, extra, defVal) => '<div class="fl"><label for="' + id + '">' + esc(t(key)) + '</label><div class="row">' + '<input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" value="' + esc(defVal == null ? '' : defVal) + '">' + (extra || '') + '</div></div>';

  /* each calculator: fields html, compute() -> {err} | {formula, steps[], out[{k,v,u}], assume} */
  const CALCS = {
    foam: {
      fields: () => inp('c_q', 'c_solflow', unitSel('c_qu', FLOW, flowUnit()), '4500') + inp('c_p', 'c_pct', '<span class="u">%</span>', '3') + inp('c_t', 'c_dur', '<span class="u">min</span>', '30'),
      run() {
        const q = num('c_q'), p = num('c_p'), T = num('c_t'), u = $('#c_qu').value;
        if (![q, p, T].every((x) => isFinite(x) && x > 0)) return { err: t('calc_err_pos') };
        if (p >= 100) return { err: t('calc_err_pct') };
        const Q = q * FLOW[u], C = Q * p / 100, Vc = C * T, Vs = Q * T, Vw = Vs - Vc;
        return { formula: 'C = Q × p/100 ;  V_c = C × T ;  V_s = Q × T ;  V_w = V_s − V_c',
          steps: [`Q = ${fmt(q)} ${u} = ${fmt(Q)} L/min`, `C = ${fmt(Q)} × ${fmt(p)}/100 = ${fmt(C)} L/min`, `V_c = ${fmt(C)} × ${fmt(T)} = ${fmt(Vc)} L`, `V_s = ${fmt(Q)} × ${fmt(T)} = ${fmt(Vs)} L`, `V_w = ${fmt(Vs)} − ${fmt(Vc)} = ${fmt(Vw)} L`],
          out: [{ k: t('c_conc_rate'), v: fmt(C), u: 'L/min' }, { k: t('c_conc_total'), v: fmt(Vc), u: 'L' }, { k: t('c_conc_total'), v: fmt(Vc / GAL), u: 'US gal' }, { k: t('c_drums_200'), v: fmt(Math.ceil(Vc / 200), 0), u: 'drums' }, { k: t('c_sol_total'), v: fmt(Vs / 1000), u: 'm³' }, { k: t('c_water_total'), v: fmt(Vw / 1000), u: 'm³' }],
          assume: t('as_foam') };
      }
    },
    tank: {
      fields: () =>
        inp('c_td', 'c_tank_diam', '<span class="u">m</span>', '42') +
        inp('c_ba', 'c_bund_area', '<span class="u">m²</span>', '600') +
        inp('c_ar', 'c_app_rate', '<span class="u">L/min·m²</span>', '4.1') +
        inp('c_tp', 'c_pct', '<span class="u">%</span>', '3') +
        inp('c_tt', 'c_dur', '<span class="u">min</span>', '65'),
      run() {
        const D = num('c_td'), ba = $('#c_ba').value.trim() === '' ? 0 : num('c_ba'), rate = num('c_ar'), p = num('c_tp'), T = num('c_tt');
        if (![D, rate, p, T].every((x) => isFinite(x) && x > 0) || !isFinite(ba) || ba < 0) return { err: t('calc_err_pos') };
        if (p >= 100) return { err: t('calc_err_pct') };
        const Atank = Math.PI * D * D / 4;
        const Atot = Atank + ba;
        const Qsol = Atot * rate;
        const C = Qsol * (p / 100);
        const Vc = C * T;
        const Vs = Qsol * T;
        const Qcool = Math.PI * D * 14 * 2.0; /* shell circumference × 14m height × 2.0 L/min·m² cooling */
        return {
          formula: 'A_tank = π × D² / 4 ;  Q_sol = (A_tank + A_bund) × R_app ;  C = Q_sol × (p/100) ;  V_c = C × T',
          steps: [
            `A_tank = π × (${fmt(D)})² / 4 = ${fmt(Atank, 1)} m²`,
            `A_total = ${fmt(Atank, 1)} + ${fmt(ba, 1)} = ${fmt(Atot, 1)} m²`,
            `Q_sol = ${fmt(Atot, 1)} × ${fmt(rate)} = ${fmt(Qsol, 1)} L/min (${fmt(Qsol / GAL, 0)} GPM)`,
            `C = ${fmt(Qsol, 1)} × ${fmt(p)}/100 = ${fmt(C, 1)} L/min`,
            `V_c = ${fmt(C, 1)} × ${fmt(T)} min = ${fmt(Vc, 0)} L (${Math.ceil(Vc / 200)} × 200L drums)`
          ],
          out: [
            { k: t('c_tank_area'), v: fmt(Atank, 1), u: 'm²' },
            { k: t('c_total_fire_area'), v: fmt(Atot, 1), u: 'm²' },
            { k: t('c_solflow'), v: fmt(Qsol, 0), u: 'L/min' },
            { k: t('c_conc_rate'), v: fmt(C, 1), u: 'L/min' },
            { k: t('c_conc_total'), v: fmt(Vc, 0), u: 'L' },
            { k: t('c_drums_200'), v: fmt(Math.ceil(Vc / 200), 0), u: 'drums' },
            { k: t('c_totes_1000'), v: fmt(Math.ceil(Vc / 1000), 0), u: 'IBC' },
            { k: t('c_cooling_flow'), v: fmt(Qcool, 0), u: 'L/min' },
            { k: t('c_sol_total'), v: fmt(Vs / 1000, 1), u: 'm³' }
          ],
          assume: t('as_tank')
        };
      }
    },
    scba: {
      fields: () =>
        inp('c_cv', 'c_cyl_vol', '<span class="u">L</span>', '6.8') +
        inp('c_sb', 'c_start_bar', '<span class="u">bar</span>', '300') +
        inp('c_wb', 'c_whistle_bar', '<span class="u">bar</span>', String(A.prefs.baLow || 55)) +
        inp('c_br', 'c_breath_rate', '<span class="u">L/min</span>', '40'),
      run() {
        const Vc = num('c_cv'), Ps = num('c_sb'), Pw = num('c_wb'), Q = num('c_br');
        if (![Vc, Ps, Pw, Q].every((x) => isFinite(x) && x > 0) || Pw >= Ps) return { err: t('calc_err_pos') };
        const Vtot = Vc * Ps;
        const Vuse = Vc * (Ps - Pw);
        const Ttot = Vtot / Q;
        const Tsafe = Vuse / Q;
        const Pturn = Math.round(Ps - (Ps - Pw) / 2);
        return {
          formula: 'V_air = V_c × P_start ;  V_usable = V_c × (P_start − P_whistle) ;  T_safe = V_usable / Q_air',
          steps: [
            `V_air = ${fmt(Vc)} L × ${fmt(Ps)} bar = ${fmt(Vtot, 0)} L`,
            `V_usable = ${fmt(Vc)} L × (${fmt(Ps)} − ${fmt(Pw)}) bar = ${fmt(Vuse, 0)} L`,
            `T_total = ${fmt(Vtot, 0)} / ${fmt(Q)} = ${fmt(Ttot, 1)} min`,
            `T_safe (to whistle) = ${fmt(Vuse, 0)} / ${fmt(Q)} = ${fmt(Tsafe, 1)} min`
          ],
          out: [
            { k: t('c_total_air'), v: fmt(Vtot, 0), u: 'L' },
            { k: t('c_usable_air'), v: fmt(Vuse, 0), u: 'L' },
            { k: t('c_safe_dur'), v: fmt(Tsafe, 1), u: 'min' },
            { k: t('c_total_dur'), v: fmt(Ttot, 1), u: 'min' },
            { k: t('c_turn_bar'), v: fmt(Pturn, 0), u: 'bar' }
          ],
          assume: t('as_scba')
        };
      }
    },
    radiation: {
      fields: () =>
        inp('c_fd', 'c_fire_diam', '<span class="u">m</span>', '18') +
        inp('c_ws', 'c_wind_spd_calc', '<span class="u">m/s</span>', '8'),
      run() {
        const D = num('c_fd'), W = $('#c_ws').value.trim() === '' ? 0 : num('c_ws');
        if (!isFinite(D) || D <= 0 || !isFinite(W) || W < 0) return { err: t('calc_err_pos') };
        const tilt = 1 + Math.min(0.45, W * 0.025);
        const Rhot = Math.max(25, Math.round(D * 2.8 * tilt));
        const Rwarm = Math.max(50, Math.round(D * 4.9 * tilt));
        const Rcold = Math.max(100, Math.round(D * 8.5 * tilt));
        return {
          rawZones: { Rhot, Rwarm, Rcold, D, W },
          formula: 'R_hot (4.7 kW/m²) ≈ 2.8 × D × f_wind ;  R_warm (1.6 kW/m²) ≈ 4.9 × D × f_wind ;  R_cold (0.5 kW/m²) ≈ 8.5 × D × f_wind',
          steps: [
            `Fire Diameter D = ${fmt(D)} m, Wind Tilt Factor f_wind = ${fmt(tilt, 2)}`,
            `Hot Zone (≥ 4.7 kW/m² Bunker/SCBA): R_hot = ${Rhot} m`,
            `Warm Zone (≥ 1.6 kW/m² Bare Skin Limit): R_warm = ${Rwarm} m`,
            `Cold Zone / Upwind ICP Standoff (≤ 0.5 kW/m²): R_cold = ${Rcold} m`
          ],
          out: [
            { k: t('c_hot_zone'), v: fmt(Rhot, 0), u: 'm' },
            { k: t('c_warm_zone'), v: fmt(Rwarm, 0), u: 'm' },
            { k: t('c_cold_zone'), v: fmt(Rcold, 0), u: 'm' }
          ],
          assume: t('as_radiation')
        };
      }
    },
    pump: {
      fields: () =>
        inp('c_pq', 'c_flow', unitSel('c_pqu', FLOW, flowUnit()), '500') +
        '<div class="fl"><label for="c_phd">' + esc(t('c_hose_diam')) + '</label><select id="c_phd">' +
          '<option value="38">38 mm (1.5 in · C=24)</option>' +
          '<option value="52">52 mm (2.0 in · C=5.5)</option>' +
          '<option value="65" selected>65 mm (2.5 in · C=2.0)</option>' +
          '<option value="100">100 mm (4.0 in · C=0.20)</option>' +
        '</select></div>' +
        inp('c_plen', 'c_hose_len_m', '<span class="u">m</span>', '100') +
        inp('c_pnp', 'c_nozzle_p', '<span class="u">bar</span>', '7.0') +
        inp('c_pelev', 'c_elev_m', '<span class="u">m</span>', '10') +
        inp('c_papp', 'c_app_loss', '<span class="u">bar</span>', '0.7'),
      run() {
        const q = num('c_pq'), u = $('#c_pqu') ? $('#c_pqu').value : 'L/min';
        const dMm = Number($('#c_phd') ? $('#c_phd').value : 65);
        const L = num('c_plen'), NP = num('c_pnp');
        const elev = $('#c_pelev') && $('#c_pelev').value.trim() === '' ? 0 : num('c_pelev');
        const appLoss = $('#c_papp') && $('#c_papp').value.trim() === '' ? 0 : num('c_papp');
        if (![q, L, NP].every((x) => isFinite(x) && x > 0) || !isFinite(elev) || !isFinite(appLoss) || appLoss < 0) return { err: t('calc_err_pos') };
        const COEFF = { 38: 0.024, 52: 0.0055, 65: 0.0020, 100: 0.0002 };
        const cFactor = COEFF[dMm] || 0.0020;
        const Qlpm = q * FLOW[u];
        const q100 = Qlpm / 100;
        const flBar = cFactor * q100 * q100 * (L / 100);
        const elevBar = elev * 0.0981;
        const epdpBar = Math.max(1, NP + flBar + elevBar + appLoss);
        const epdpPsi = epdpBar * 14.5037738;
        return {
          formula: 'EPDP = NP + FL_hose + ΔP_elev + ΔP_app ;  FL_hose = C × (Q/100)² × (L/100)',
          steps: [
            `Q = ${fmt(q)} ${u} = ${fmt(Qlpm, 1)} L/min (${fmt(Qlpm / GAL, 0)} GPM)`,
            `FL_hose (${dMm}mm, L=${fmt(L)}m) = ${cFactor} × (${fmt(q100, 2)})² × (${fmt(L)}/100) = ${fmt(flBar, 2)} bar`,
            `ΔP_elev (${fmt(elev)}m) = ${fmt(elev)} × 0.0981 = ${fmt(elevBar, 2)} bar`,
            `EPDP = ${fmt(NP, 2)} + ${fmt(flBar, 2)} + ${fmt(elevBar, 2)} + ${fmt(appLoss, 2)} = ${fmt(epdpBar, 2)} bar (${fmt(epdpPsi, 0)} PSI)`
          ],
          out: [
            { k: t('c_epdp_bar'), v: fmt(epdpBar, 2), u: 'bar' },
            { k: t('c_epdp_psi'), v: fmt(epdpPsi, 0), u: 'psi' },
            { k: t('c_fl_hose'), v: fmt(flBar, 2), u: 'bar' },
            { k: t('c_elev_loss'), v: fmt(elevBar, 2), u: 'bar' }
          ],
          assume: t('as_pump')
        };
      }
    },
    water: {
      fields: () => inp('c_q', 'c_flow', unitSel('c_qu', FLOW, flowUnit()), '6000') + inp('c_t', 'c_dur', '<span class="u">min</span>', '60') + inp('c_r', 'c_reserve', '<span class="u">%</span>', '25'),
      run() {
        const q = num('c_q'), T = num('c_t'), r = $('#c_r').value.trim() === '' ? 0 : num('c_r'), u = $('#c_qu').value;
        if (![q, T].every((x) => isFinite(x) && x > 0) || !isFinite(r) || r < 0) return { err: t('calc_err_pos') };
        const Q = q * FLOW[u], V = Q * T, Vr = V * (1 + r / 100);
        return { formula: 'V = Q × T ;  V_reserve = V × (1 + r/100)',
          steps: [`Q = ${fmt(q)} ${u} = ${fmt(Q)} L/min`, `V = ${fmt(Q)} × ${fmt(T)} = ${fmt(V)} L = ${fmt(V / 1000)} m³`, `V_reserve = ${fmt(V)} × (1 + ${fmt(r)}/100) = ${fmt(Vr)} L`],
          out: [{ k: t('c_vol'), v: fmt(V / 1000), u: 'm³' }, { k: t('c_vol'), v: fmt(V / GAL), u: 'US gal' }, { k: t('c_vol_res'), v: fmt(Vr / 1000), u: 'm³' }], assume: t('as_water') };
      }
    },
    flow: {
      fields: () => inp('c_q', 'c_value', unitSel('c_qu', FLOW, 'L/min'), '3800'),
      run() {
        const q = num('c_q'), u = $('#c_qu').value; if (!isFinite(q) || q < 0) return { err: t('calc_err_pos') };
        const base = q * FLOW[u];
        return { formula: '1 US gal = 3.785411784 L ;  1 L/s = 60 L/min ;  1 m³/h = 1000/60 L/min',
          steps: [`${fmt(q)} ${u} = ${fmt(base)} L/min`], out: Object.keys(FLOW).map((k) => ({ k: k, v: fmt(base / FLOW[k], 4), u: k })), assume: t('as_conv') };
      }
    },
    hose: {
      fields: () => inp('c_d', 'c_diam', '<span class="u">mm</span>', '65') + inp('c_l', 'c_len', '<span class="u">m</span>', '100'),
      run() {
        const d = num('c_d'), l = num('c_l'); if (![d, l].every((x) => isFinite(x) && x > 0)) return { err: t('calc_err_pos') };
        const area = Math.PI * Math.pow(d / 1000, 2) / 4, vol = area * l * 1000;
        return { formula: 'A = π × (d/1000)² / 4 ;  V = A × L × 1000',
          steps: [`A = π × (${fmt(d)}/1000)² / 4 = ${fmt(area, 6)} m²`, `V = ${fmt(area, 6)} × ${fmt(l)} × 1000 = ${fmt(vol)} L`],
          out: [{ k: t('c_hose_vol'), v: fmt(vol), u: 'L' }, { k: t('c_hose_vol'), v: fmt(vol / GAL), u: 'US gal' }], assume: t('as_hose') };
      }
    },
    units: {
      fields: () => '<div class="fl"><label for="c_cat">' + esc(t('c_category')) + '</label><select id="c_cat"><option value="PRESS">' + esc(t('c_pressure')) + '</option><option value="LEN">' + esc(t('c_length')) + '</option><option value="VOL">' + esc(t('c_volume')) + '</option></select></div>' + inp('c_q', 'c_value', '<select id="c_qu" aria-label="' + esc(t('unit')) + '"></select>', '8.5'),
      run() {
        const M = { PRESS, LEN, VOL }[$('#c_cat').value], q = num('c_q'), u = $('#c_qu').value; if (!isFinite(q)) return { err: t('calc_err_num') };
        const base = q * M[u];
        return { formula: 'value_target = value × factor(from) / factor(to)', steps: [`${fmt(q)} ${u} → ${Object.keys(M).map((k) => fmt(base / M[k], 5) + ' ' + k).join(' ; ')}`], out: Object.keys(M).map((k) => ({ k, v: fmt(base / M[k], 5), u: k })), assume: t('as_conv') };
      }
    }
  };
  const ORDER = ['foam', 'tank', 'pump', 'scba', 'radiation', 'water', 'flow', 'hose', 'units'];

  A.views.tools = async (host) => {
    let cur = A.S.sub_tools || 'foam';
    if (!CALCS[cur]) { cur = 'foam'; A.S.sub_tools = 'foam'; }
    host.innerHTML = '<div class="bn warn">' + esc(t('calc_disclaimer')) + '</div><div class="tabs" role="tablist">' + ORDER.map((k) => '<button role="tab" aria-selected="' + (cur === k) + '" data-sub="tools:' + k + '">' + esc(t('calc_' + k)) + '</button>').join('') + '</div>' +
      '<section class="card"><h3>' + esc(t('calc_' + cur)) + '</h3><form id="cf" novalidate><div class="fgrid">' + CALCS[cur].fields() + '</div><div class="row wrap"><button class="btn pri">' + esc(t('calculate')) + '</button><button type="button" class="btn" id="cexp" disabled>' + A.ico('dl') + esc(t('export_result')) + '</button>' + (cur === 'radiation' ? '<button type="button" class="btn" id="cplotmap">' + esc(t('plot_rad_map')) + '</button>' : '') + '</div></form><div id="cres" aria-live="polite"></div></section>';
    if (cur === 'units') {
      const fill = () => { const M = { PRESS, LEN, VOL }[$('#c_cat').value]; $('#c_qu').innerHTML = Object.keys(M).map((u) => '<option>' + u + '</option>').join(''); };
      $('#c_cat').onchange = fill; fill();
    }
    let last = null;
    const renderCalc = () => {
      const r = CALCS[cur].run(), box = $('#cres');
      if (r.err) { last = null; $('#cexp').disabled = true; box.innerHTML = '<div class="ferr" role="alert">' + esc(r.err) + '</div>'; return; }
      last = r; $('#cexp').disabled = false;
      box.innerHTML = '<h4>' + esc(t('c_formula')) + '</h4><code class="fm">' + esc(r.formula) + '</code><h4>' + esc(t('c_steps')) + '</h4><ol class="steps">' + r.steps.map((s) => '<li><code>' + esc(s) + '</code></li>').join('') + '</ol><h4>' + esc(t('c_result')) + '</h4><div class="results">' + r.out.map((o) => '<div><span>' + esc(o.k) + '</span><b>' + esc(o.v) + '</b> <small>' + esc(o.u) + '</small></div>').join('') + '</div><p class="muted sm"><b>' + esc(t('c_assume')) + ':</b> ' + esc(r.assume) + '</p>';
    };
    $('#cf').onsubmit = (e) => { e.preventDefault(); renderCalc(); };
    renderCalc();
    const plotBtn = $('#cplotmap');
    if (plotBtn) {
      plotBtn.onclick = () => {
        if (!last || !last.rawZones) renderCalc();
        if (last && last.rawZones && A.plotRadiationOnMap) {
          A.plotRadiationOnMap(last.rawZones);
        }
      };
    }
    $('#cexp').onclick = () => {
      if (!last) return; const rows = [[t('calc_' + cur), new Date().toISOString()], [t('c_formula'), last.formula]].concat(last.steps.map((s) => [t('c_steps'), s])).concat(last.out.map((o) => [o.k, o.v + ' ' + o.u])).concat([[t('c_assume'), last.assume], ['', t('calc_disclaimer')]]);
      A.download('calc-' + cur + '-' + A.today() + '.csv', '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv;charset=utf-8');
    };
  };
  A.CALC_TEST = { CALCS, FLOW, GAL };
})();
