/* Fire Rescue Mobile Command Center V5 — Code-Driven Facility Map Builder & Blueprint Studio (100% Offline) */
(() => {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const { $, esc, t, toast, modal, closeModal, download, lsGet, lsSet } = A;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const DEFAULT_BLUEPRINT = {
    name: 'Khor Samar LNG Terminal',
    hideBasePlant: false,
    blueprintImage: '',
    blueprintOpacity: 0.85,
    metersPer100px: 100,
    entities: []
  };

  const TEMPLATES = {
    default: () => JSON.parse(JSON.stringify(DEFAULT_BLUEPRINT)),
    blank: () => ({
      name: 'Custom Industrial Facility',
      hideBasePlant: true,
      blueprintImage: '',
      blueprintOpacity: 0.85,
      metersPer100px: 100,
      entities: [
        { id: 'u_fs', type: 'building', label: 'Fire Station', x: 140, y: 650, w: 120, h: 64, color: '#dc2626' },
        { id: 'u_m1', type: 'muster', label: 'Muster A', x: 140, y: 120, r: 22, color: '#16a34a' }
      ]
    }),
    refinery: () => ({
      name: 'Industrial Tank Farm & Process Plant (Code-Built)',
      hideBasePlant: true,
      blueprintImage: '',
      blueprintOpacity: 0.85,
      metersPer100px: 100,
      entities: [
        /* Paved Access Road Network */
        { id: 'rd_1', type: 'road', label: 'North Perimeter Rd', x: 60, y: 95, x2: 940, y2: 95, color: '#334155' },
        { id: 'rd_2', type: 'road', label: 'Central Fire Spine', x: 60, y: 410, x2: 940, y2: 410, color: '#334155' },
        { id: 'rd_3', type: 'road', label: 'South Access Rd', x: 60, y: 685, x2: 940, y2: 685, color: '#334155' },
        { id: 'rd_4', type: 'road', label: 'West Ring Rd', x: 90, y: 95, x2: 90, y2: 685, color: '#334155' },
        { id: 'rd_5', type: 'road', label: 'East Ring Rd', x: 910, y: 95, x2: 910, y2: 685, color: '#334155' },
        { id: 'rd_6', type: 'road', label: 'Cross Connector', x: 510, y: 95, x2: 510, y2: 685, color: '#334155' },
        /* Bunded Storage Tank Farm */
        { id: 'tk_1', type: 'tank', label: 'TK-101 LNG', x: 210, y: 245, r: 54, color: '#0284c7' },
        { id: 'tk_2', type: 'tank', label: 'TK-102 LNG', x: 375, y: 245, r: 54, color: '#0284c7' },
        { id: 'tk_3', type: 'tank', label: 'TK-201 Condensate', x: 210, y: 545, r: 46, color: '#d97706' },
        { id: 'tk_4', type: 'tank', label: 'TK-202 Diesel', x: 375, y: 545, r: 46, color: '#d97706' },
        /* Process Units & Buildings */
        { id: 'pu_1', type: 'unit', label: 'Process Train 1', x: 650, y: 245, w: 190, h: 115, color: '#ea580c' },
        { id: 'pu_2', type: 'unit', label: 'Compressor & Flare', x: 650, y: 540, w: 180, h: 95, color: '#e11d48' },
        { id: 'bl_1', type: 'building', label: 'Main Control Room', x: 830, y: 540, w: 105, h: 80, color: '#2563eb' },
        { id: 'bl_2', type: 'building', label: 'Fire Station #1', x: 830, y: 245, w: 110, h: 74, color: '#dc2626' },
        /* Firewater Hydrants */
        { id: 'hy_1', type: 'hydrant', label: 'FH-01', x: 120, y: 120, r: 12, color: '#06b6d4' },
        { id: 'hy_2', type: 'hydrant', label: 'FH-02', x: 485, y: 120, r: 12, color: '#06b6d4' },
        { id: 'hy_3', type: 'hydrant', label: 'FH-03', x: 485, y: 385, r: 12, color: '#06b6d4' },
        { id: 'hy_4', type: 'hydrant', label: 'FH-04', x: 120, y: 435, r: 12, color: '#06b6d4' },
        { id: 'hy_5', type: 'hydrant', label: 'FH-05', x: 535, y: 660, r: 12, color: '#06b6d4' },
        { id: 'hy_6', type: 'hydrant', label: 'FH-06', x: 880, y: 385, r: 12, color: '#06b6d4' },
        /* ESD Valves */
        { id: 'esd_1', type: 'esd', label: 'ESD-101', x: 470, y: 245, r: 13, color: '#ef4444' },
        { id: 'esd_2', type: 'esd', label: 'ESD-201', x: 550, y: 540, r: 13, color: '#ef4444' },
        /* Muster Points */
        { id: 'ms_1', type: 'muster', label: 'Muster North', x: 840, y: 50, r: 18, color: '#16a34a' },
        { id: 'ms_2', type: 'muster', label: 'Muster South', x: 145, y: 735, r: 18, color: '#16a34a' }
      ]
    })
  };

  function getBlueprint() {
    if (A.S.mapBlueprint && typeof A.S.mapBlueprint === 'object') return A.S.mapBlueprint;
    try {
      const raw = lsGet('frmcc.mapBlueprint', '');
      if (raw) {
        A.S.mapBlueprint = Object.assign({}, DEFAULT_BLUEPRINT, JSON.parse(raw));
        if (!Array.isArray(A.S.mapBlueprint.entities)) A.S.mapBlueprint.entities = [];
        return A.S.mapBlueprint;
      }
    } catch (e) { /* ignore */ }
    A.S.mapBlueprint = JSON.parse(JSON.stringify(DEFAULT_BLUEPRINT));
    return A.S.mapBlueprint;
  }

  async function saveBlueprint(bp) {
    const clean = Object.assign({}, DEFAULT_BLUEPRINT, bp);
    if (!Array.isArray(clean.entities)) clean.entities = [];
    A.S.mapBlueprint = clean;
    try { lsSet('frmcc.mapBlueprint', JSON.stringify(clean)); } catch (e) { /* quota fallback to IDB */ }
    try { await window.DB.put('settings', { id: 'custom_map_blueprint', data: clean }, { force: true }); } catch (e) { /* ignore */ }
    renderCustomMapLayer();
    syncBuilderBar();
  }

  async function loadBlueprintFromDb() {
    try {
      const rec = await window.DB.get('settings', 'custom_map_blueprint');
      if (rec && rec.data && typeof rec.data === 'object') {
        A.S.mapBlueprint = Object.assign({}, DEFAULT_BLUEPRINT, rec.data);
        if (!Array.isArray(A.S.mapBlueprint.entities)) A.S.mapBlueprint.entities = [];
        renderCustomMapLayer();
      }
    } catch (e) { /* ignore */ }
  }

  function svgEl(doc, tag, attrs, text) {
    const el = doc.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = String(text);
    return el;
  }

  function renderCustomMapLayer() {
    const d = A.getMapSvgDoc && A.getMapSvgDoc();
    if (!d) return;
    const svg = d.getElementById('m');
    if (!svg) return;
    const bp = getBlueprint();

    /* Toggle built-in Khor Samar base plant visibility */
    const anchor = svg.querySelector('#scn') || svg.querySelector('#wnd');
    Array.from(svg.children).forEach((ch) => {
      const id = ch.id || '';
      if (id === 'v5CustomBlueprintLayer' || id === 'v5CustomEntitiesLayer' ||
          id === 'scn' || id === 'wnd' || id === 'hfl' || id === 'pinl' || id === 'rtl' ||
          id.startsWith('v5') || ch.tagName === 'defs') return;
      if (bp.hideBasePlant) {
        if (ch.dataset.v5OrigDisp === undefined) ch.dataset.v5OrigDisp = ch.style.display || '';
        ch.style.display = 'none';
      } else if (ch.dataset.v5OrigDisp !== undefined) {
        ch.style.display = ch.dataset.v5OrigDisp;
      }
    });

    /* Remove old custom layers */
    const oldBg = svg.querySelector('#v5CustomBlueprintLayer');
    if (oldBg) oldBg.remove();
    const oldEnt = svg.querySelector('#v5CustomEntitiesLayer');
    if (oldEnt) oldEnt.remove();

    /* 1. Blueprint background / metric grid layer */
    const bgG = svgEl(d, 'g', { id: 'v5CustomBlueprintLayer', 'pointer-events': 'none' });
    if (bp.hideBasePlant) {
      bgG.appendChild(svgEl(d, 'rect', { x: 0, y: 0, width: 1000, height: 780, fill: '#081322' }));
      for (let gx = 0; gx <= 1000; gx += 50) {
        bgG.appendChild(svgEl(d, 'line', {
          x1: gx, y1: 0, x2: gx, y2: 780,
          stroke: gx % 100 === 0 ? 'rgba(56,152,236,0.22)' : 'rgba(56,152,236,0.08)',
          'stroke-width': gx % 100 === 0 ? 1 : 0.5
        }));
      }
      for (let gy = 0; gy <= 780; gy += 50) {
        bgG.appendChild(svgEl(d, 'line', {
          x1: 0, y1: gy, x2: 1000, y2: gy,
          stroke: gy % 100 === 0 ? 'rgba(56,152,236,0.22)' : 'rgba(56,152,236,0.08)',
          'stroke-width': gy % 100 === 0 ? 1 : 0.5
        }));
      }
      bgG.appendChild(svgEl(d, 'text', {
        x: 16, y: 24, fill: '#94a3b8', 'font-size': 12, 'font-weight': 700, 'font-family': 'system-ui,sans-serif'
      }, (bp.name || 'Custom Facility') + ' · Grid: ' + (bp.metersPer100px || 100) + 'm / 100px'));
    }
    if (bp.blueprintImage) {
      bgG.appendChild(svgEl(d, 'image', {
        href: bp.blueprintImage,
        x: 0, y: 0, width: 1000, height: 780,
        preserveAspectRatio: 'xMidYMid meet',
        opacity: Number(bp.blueprintOpacity) >= 0 ? bp.blueprintOpacity : 0.85
      }));
    }

    /* 2. Custom vector entities layer */
    const entG = svgEl(d, 'g', { id: 'v5CustomEntitiesLayer' });
    const roads = bp.entities.filter((e) => e.type === 'road');
    const others = bp.entities.filter((e) => e.type !== 'road');

    for (const rd of roads) {
      const g = svgEl(d, 'g', { 'data-mbid': rd.id, style: 'cursor:pointer' });
      g.appendChild(svgEl(d, 'line', {
        x1: rd.x, y1: rd.y, x2: rd.x2 || rd.x + 120, y2: rd.y2 || rd.y,
        stroke: rd.color || '#334155', 'stroke-width': 22, 'stroke-linecap': 'round'
      }));
      g.appendChild(svgEl(d, 'line', {
        x1: rd.x, y1: rd.y, x2: rd.x2 || rd.x + 120, y2: rd.y2 || rd.y,
        stroke: '#f8fafc', 'stroke-width': 1.5, 'stroke-dasharray': '10 8', opacity: 0.55
      }));
      const mx = (Number(rd.x) + Number(rd.x2 || rd.x + 120)) / 2;
      const my = (Number(rd.y) + Number(rd.y2 || rd.y)) / 2;
      if (rd.label) {
        g.appendChild(svgEl(d, 'text', {
          x: mx, y: my - 13, fill: '#cbd5e1', 'font-size': 10, 'font-weight': 700,
          'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif'
        }, rd.label));
      }
      entG.appendChild(g);
    }

    for (const item of others) {
      const g = svgEl(d, 'g', { 'data-mbid': item.id, style: 'cursor:pointer' });
      const col = item.color || '#3898ec';
      const x = Number(item.x) || 500, y = Number(item.y) || 390;

      if (item.type === 'tank') {
        const r = Number(item.r) || 44;
        /* Containment bund */
        g.appendChild(svgEl(d, 'rect', {
          x: x - r - 12, y: y - r - 12, width: (r + 12) * 2, height: (r + 12) * 2,
          rx: 10, fill: 'rgba(15,23,42,0.55)', stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '5 4'
        }));
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r: r, fill: col, 'fill-opacity': 0.28, stroke: col, 'stroke-width': 2.5 }));
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r: r * 0.65, fill: 'none', stroke: '#fff', 'stroke-width': 0.8, opacity: 0.4 }));
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#f8fafc', 'font-size': 11, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'Tank'));
      } else if (item.type === 'unit' || item.type === 'building') {
        const w = Number(item.w) || 130, h = Number(item.h) || 74;
        g.appendChild(svgEl(d, 'rect', {
          x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 8,
          fill: col, 'fill-opacity': 0.28, stroke: col, 'stroke-width': 2.4
        }));
        if (item.type === 'unit') {
          g.appendChild(svgEl(d, 'line', { x1: x - w / 2 + 8, y1: y - h / 2 + 14, x2: x + w / 2 - 8, y2: y - h / 2 + 14, stroke: col, 'stroke-width': 1.2, opacity: 0.7 }));
        }
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#f8fafc', 'font-size': 11, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'Unit'));
      } else if (item.type === 'hydrant') {
        const r = Number(item.r) || 12;
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r: r + 5, fill: 'rgba(6,182,212,0.18)', stroke: '#06b6d4', 'stroke-width': 1, 'stroke-dasharray': '3 2' }));
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r, fill: '#06b6d4', stroke: '#fff', 'stroke-width': 2 }));
        g.appendChild(svgEl(d, 'text', { x, y: y + 3.5, fill: '#082f49', 'font-size': 9, 'font-weight': 900, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, 'H'));
        if (item.label) g.appendChild(svgEl(d, 'text', { x, y: y + r + 13, fill: '#67e8f9', 'font-size': 9.5, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label));
      } else if (item.type === 'esd') {
        const r = Number(item.r) || 13;
        g.appendChild(svgEl(d, 'polygon', {
          points: `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`,
          fill: '#dc2626', stroke: '#fef08a', 'stroke-width': 2
        }));
        g.appendChild(svgEl(d, 'text', { x, y: y + r + 13, fill: '#fca5a5', 'font-size': 9.5, 'font-weight': 800, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label || 'ESD'));
      } else if (item.type === 'muster') {
        const r = Number(item.r) || 18;
        g.appendChild(svgEl(d, 'circle', { cx: x, cy: y, r, fill: '#16a34a', stroke: '#dcfce7', 'stroke-width': 2.2 }));
        g.appendChild(svgEl(d, 'text', { x, y: y + 4, fill: '#fff', 'font-size': 11, 'font-weight': 900, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, 'M'));
        if (item.label) g.appendChild(svgEl(d, 'text', { x, y: y + r + 13, fill: '#86efac', 'font-size': 10, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif' }, item.label));
      }
      entG.appendChild(g);
    }

    if (anchor) {
      svg.insertBefore(bgG, anchor);
      svg.insertBefore(entG, anchor);
    } else {
      svg.appendChild(bgG);
      svg.appendChild(entG);
    }
  }
  A.renderCustomMapLayer = renderCustomMapLayer;

  function openEntityEditModal(item) {
    const bp = getBlueprint();
    const isRoad = item.type === 'road';
    const isCircle = item.type === 'tank' || item.type === 'hydrant' || item.type === 'esd' || item.type === 'muster';
    const m = modal(
      '<h3>🛠️ ' + esc(t('mb_edit_entity')) + '</h3>' +
      '<form id="mbEntForm">' +
        '<div class="fgrid">' +
          '<div class="fl"><label>' + esc(t('f_name')) + '</label><input name="label" value="' + esc(item.label || '') + '" required maxlength="60"></div>' +
          '<div class="fl"><label>' + esc(t('f_type')) + '</label><select name="type">' +
            ['tank', 'unit', 'building', 'hydrant', 'esd', 'muster', 'road'].map((tp) => '<option value="' + tp + '"' + (item.type === tp ? ' selected' : '') + '>' + esc(t('mb_t_' + tp)) + '</option>').join('') +
          '</select></div>' +
          '<div class="fl"><label>X (0–1000)</label><input type="number" name="x" value="' + Math.round(item.x || 500) + '"></div>' +
          '<div class="fl"><label>Y (0–780)</label><input type="number" name="y" value="' + Math.round(item.y || 390) + '"></div>' +
          (isRoad
            ? '<div class="fl"><label>X2</label><input type="number" name="x2" value="' + Math.round(item.x2 || (item.x + 120)) + '"></div><div class="fl"><label>Y2</label><input type="number" name="y2" value="' + Math.round(item.y2 || item.y) + '"></div>'
            : (isCircle
              ? '<div class="fl"><label>Radius</label><input type="number" name="r" min="8" max="150" value="' + Math.round(item.r || 40) + '"></div>'
              : '<div class="fl"><label>Width</label><input type="number" name="w" min="24" max="400" value="' + Math.round(item.w || 130) + '"></div><div class="fl"><label>Height</label><input type="number" name="h" min="24" max="300" value="' + Math.round(item.h || 74) + '"></div>')) +
          '<div class="fl"><label>Color</label><input type="color" name="color" value="' + esc(item.color || '#3898ec') + '" style="height:38px;padding:2px"></div>' +
        '</div>' +
        '<div class="mact">' +
          '<button type="button" class="btn danger" id="mbDelEnt">' + esc(t('delete')) + '</button>' +
          '<div class="grow"></div>' +
          '<button type="button" class="btn" data-x="c">' + esc(t('cancel')) + '</button>' +
          '<button class="btn pri">' + esc(t('save')) + '</button>' +
        '</div>' +
      '</form>'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    $('#mbDelEnt').onclick = async () => {
      bp.entities = bp.entities.filter((x) => x.id !== item.id);
      await saveBlueprint(bp);
      closeModal();
      toast(t('deleted'), 'info');
    };
    $('#mbEntForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      item.label = String(fd.get('label') || '').trim();
      item.type = String(fd.get('type') || item.type);
      item.x = Number(fd.get('x')) || 500;
      item.y = Number(fd.get('y')) || 390;
      if (fd.has('x2')) item.x2 = Number(fd.get('x2')) || item.x + 120;
      if (fd.has('y2')) item.y2 = Number(fd.get('y2')) || item.y;
      if (fd.has('r')) item.r = Math.max(8, Number(fd.get('r')) || 40);
      if (fd.has('w')) item.w = Math.max(24, Number(fd.get('w')) || 130);
      if (fd.has('h')) item.h = Math.max(24, Number(fd.get('h')) || 74);
      item.color = String(fd.get('color') || '#3898ec');
      await saveBlueprint(bp);
      closeModal();
      toast(t('saved'), 'ok');
    };
  }

  function openMapCodeModal() {
    const bp = getBlueprint();
    const exportObj = Object.assign({}, bp);
    const jsonStr = JSON.stringify(exportObj, null, 2);
    const m = modal(
      '<h3>📐 ' + esc(t('mb_code_title')) + '</h3>' +
      '<p class="muted sm">' + esc(t('mb_code_desc')) + '</p>' +
      '<form id="mbCodeForm">' +
        '<div class="fl"><textarea id="mbCodeText" rows="13" style="font-family:monospace;font-size:12px">' + esc(jsonStr) + '</textarea></div>' +
        '<div class="row wrap" style="margin-top:8px">' +
          '<button type="button" class="btn sm" id="mbExportJson">⬇️ ' + esc(t('mb_export_json')) + '</button>' +
          '<label class="btn sm">⬆️ ' + esc(t('mb_import_json')) + '<input type="file" id="mbImportJson" accept=".json,application/json" hidden></label>' +
          '<div class="grow"></div>' +
          '<button type="button" class="btn" data-x="c">' + esc(t('close')) + '</button>' +
          '<button class="btn pri">' + esc(t('mb_apply_code')) + '</button>' +
        '</div>' +
      '</form>',
      'wide'
    );
    m.onclick = (e) => { if (e.target.closest('[data-x=c]')) closeModal(); };
    $('#mbExportJson').onclick = () => download('facility-map-blueprint-' + A.today() + '.json', $('#mbCodeText').value, 'application/json');
    $('#mbImportJson').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      $('#mbCodeText').value = await f.text();
    };
    $('#mbCodeForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const parsed = JSON.parse($('#mbCodeText').value);
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entities)) throw new Error('Invalid blueprint JSON (missing entities array)');
        await saveBlueprint(parsed);
        closeModal();
        toast(t('mb_saved_toast'), 'ok');
      } catch (err) {
        toast(err.message, 'bad');
      }
    };
  }
  A.openMapCodeModal = openMapCodeModal;

  let _roadStartPt = null;
  function handleMapBuilderClick(ev, pt) {
    const bp = getBlueprint();
    const targetEnt = ev.target && ev.target.closest ? ev.target.closest('[data-mbid]') : null;

    /* Normal ops mode: clicking custom tank/unit/building opens its Pre-Fire Plan */
    if (!A.S.mapBuilderOn) {
      if (targetEnt) {
        const item = bp.entities.find((x) => x.id === targetEnt.dataset.mbid);
        if (item && A.openUnitPfpByName) {
          ev.stopImmediatePropagation(); ev.preventDefault();
          A.openUnitPfpByName(item.label || item.type);
          return true;
        }
      }
      return false;
    }

    /* Builder mode is ON */
    ev.stopImmediatePropagation(); ev.preventDefault();
    const tool = A.S.mapBuilderTool || 'select';
    if (tool === 'select') {
      if (targetEnt) {
        const item = bp.entities.find((x) => x.id === targetEnt.dataset.mbid);
        if (item) openEntityEditModal(item);
      }
      return true;
    }

    const x = Math.round(pt.x), y = Math.round(pt.y);
    if (tool === 'road') {
      if (!_roadStartPt) {
        _roadStartPt = { x, y };
        toast(t('mb_road_pt2'), 'info');
        return true;
      }
      const newRoad = {
        id: 'rd_' + Date.now().toString(36),
        type: 'road',
        label: 'Road ' + (bp.entities.filter((e) => e.type === 'road').length + 1),
        x: _roadStartPt.x, y: _roadStartPt.y, x2: x, y2: y, color: '#334155'
      };
      _roadStartPt = null;
      bp.entities.push(newRoad);
      saveBlueprint(bp);
      toast(t('mb_added_toast', { n: newRoad.label }), 'ok');
      return true;
    }

    const defaults = {
      tank: { label: 'TK-' + (bp.entities.filter((e) => e.type === 'tank').length + 101), r: 46, color: '#0284c7' },
      unit: { label: 'Unit ' + (bp.entities.filter((e) => e.type === 'unit').length + 1), w: 150, h: 84, color: '#ea580c' },
      building: { label: 'Bldg ' + (bp.entities.filter((e) => e.type === 'building').length + 1), w: 115, h: 70, color: '#2563eb' },
      hydrant: { label: 'FH-' + (bp.entities.filter((e) => e.type === 'hydrant').length + 1), r: 12, color: '#06b6d4' },
      esd: { label: 'ESD-' + (bp.entities.filter((e) => e.type === 'esd').length + 1), r: 13, color: '#ef4444' },
      muster: { label: 'Muster ' + (bp.entities.filter((e) => e.type === 'muster').length + 1), r: 18, color: '#16a34a' }
    };
    const def = defaults[tool] || defaults.unit;
    const ent = Object.assign({ id: tool + '_' + Date.now().toString(36), type: tool, x, y }, def);
    bp.entities.push(ent);
    saveBlueprint(bp);
    toast(t('mb_added_toast', { n: ent.label }), 'ok');
    return true;
  }
  A.handleMapBuilderClick = handleMapBuilderClick;

  function buildBuilderBarHtml() {
    if (!A.S.mapBuilderOn) return '';
    const bp = getBlueprint();
    const cur = A.S.mapBuilderTool || 'select';
    const tools = [
      ['select', '👆 ' + t('mb_select')],
      ['tank', '🛢️ ' + t('mb_t_tank')],
      ['unit', '🏭 ' + t('mb_t_unit')],
      ['building', '🏢 ' + t('mb_t_building')],
      ['hydrant', '💧 ' + t('mb_t_hydrant')],
      ['esd', '🔴 ' + t('mb_t_esd')],
      ['muster', '🟢 ' + t('mb_t_muster')],
      ['road', '🛣️ ' + t('mb_t_road')]
    ];
    return '<div id="mapBuilderBar" class="card" style="margin:0 0 8px;padding:10px 12px;border:1.5px solid var(--blue);background:var(--navy)">' +
      '<div class="row between wrap" style="gap:8px;margin-bottom:8px">' +
        '<b>🛠️ ' + esc(t('mb_studio_title')) + ' <span class="muted sm">(' + bp.entities.length + ' ' + esc(t('mb_items')) + ')</span></b>' +
        '<div class="row wrap" style="gap:6px">' +
          '<select id="mbTplPick" aria-label="' + esc(t('mb_template')) + '" style="min-height:30px;padding:3px 7px;font-size:12px">' +
            '<option value="">' + esc(t('mb_tpl_pick')) + '</option>' +
            '<option value="refinery">' + esc(t('mb_tpl_refinery')) + '</option>' +
            '<option value="blank">' + esc(t('mb_tpl_blank')) + '</option>' +
            '<option value="default">' + esc(t('mb_tpl_default')) + '</option>' +
          '</select>' +
          '<label class="btn sm">🖼️ ' + esc(t('mb_load_img')) + '<input type="file" id="mbImgFile" accept="image/*,.svg" hidden></label>' +
          (bp.blueprintImage ? '<button type="button" class="btn sm" id="mbClearImg">✕ ' + esc(t('mb_clear_img')) + '</button>' : '') +
          '<button type="button" class="btn sm" id="mbCodeBtn">📐 ' + esc(t('mb_code_btn')) + '</button>' +
          '<button type="button" class="btn sm danger" id="mbCloseBtn">' + esc(t('close')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="row wrap" style="gap:6px;align-items:center">' +
        tools.map(([id, lbl]) => '<button type="button" class="btn sm' + (cur === id ? ' pri' : '') + '" data-mbtool="' + id + '">' + esc(lbl) + '</button>').join('') +
        '<label class="row" style="gap:5px;font-size:12px;margin-inline-start:6px"><input type="checkbox" id="mbHideBase"' + (bp.hideBasePlant ? ' checked' : '') + '> ' + esc(t('mb_hide_base')) + '</label>' +
        (bp.blueprintImage ? '<label class="row" style="gap:5px;font-size:12px">' + esc(t('mb_opacity')) + ' <input type="range" id="mbImgOp" min="10" max="100" value="' + Math.round((bp.blueprintOpacity || 0.85) * 100) + '" style="width:78px"></label>' : '') +
      '</div>' +
    '</div>';
  }
  A.buildBuilderBarHtml = buildBuilderBarHtml;

  function syncBuilderBar() {
    const slot = $('#mapBuilderSlot');
    if (!slot) return;
    slot.innerHTML = buildBuilderBarHtml();
    if (!A.S.mapBuilderOn) return;
    slot.querySelectorAll('[data-mbtool]').forEach((b) => {
      b.onclick = () => { _roadStartPt = null; A.S.mapBuilderTool = b.dataset.mbtool; syncBuilderBar(); };
    });
    const tpl = $('#mbTplPick');
    if (tpl) tpl.onchange = async () => {
      if (!tpl.value || !TEMPLATES[tpl.value]) return;
      await saveBlueprint(TEMPLATES[tpl.value]());
      toast(t('mb_tpl_applied'), 'ok');
    };
    const imgIn = $('#mbImgFile');
    if (imgIn) imgIn.onchange = () => {
      const f = imgIn.files && imgIn.files[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = async () => {
        const bp = getBlueprint();
        bp.blueprintImage = String(fr.result || '');
        bp.hideBasePlant = true;
        await saveBlueprint(bp);
        toast(t('mb_img_loaded'), 'ok');
      };
      fr.readAsDataURL(f);
    };
    const clrImg = $('#mbClearImg');
    if (clrImg) clrImg.onclick = async () => {
      const bp = getBlueprint();
      bp.blueprintImage = '';
      await saveBlueprint(bp);
    };
    const hideBase = $('#mbHideBase');
    if (hideBase) hideBase.onchange = async () => {
      const bp = getBlueprint();
      bp.hideBasePlant = hideBase.checked;
      await saveBlueprint(bp);
    };
    const op = $('#mbImgOp');
    if (op) op.oninput = async () => {
      const bp = getBlueprint();
      bp.blueprintOpacity = Math.max(0.1, Number(op.value) / 100);
      await saveBlueprint(bp);
    };
    const codeBtn = $('#mbCodeBtn');
    if (codeBtn) codeBtn.onclick = openMapCodeModal;
    const closeBtn = $('#mbCloseBtn');
    if (closeBtn) closeBtn.onclick = () => { A.S.mapBuilderOn = false; _roadStartPt = null; syncBuilderBar(); };
  }
  A.syncBuilderBar = syncBuilderBar;

  A.toggleMapBuilder = () => {
    A.S.mapBuilderOn = !A.S.mapBuilderOn;
    if (!A.S.mapBuilderTool) A.S.mapBuilderTool = 'select';
    _roadStartPt = null;
    syncBuilderBar();
    renderCustomMapLayer();
  };

  A.resetMapBlueprintToDefault = async () => {
    A.S.mapBuilderOn = false;
    A.S.mapBuilderTool = 'select';
    _roadStartPt = null;
    await saveBlueprint(TEMPLATES.default());
  };

  /* Auto-load saved blueprint once DB is ready */
  A.hooks.push((ev) => {
    if (ev === 'render' && (location.hash === '#/map' || location.hash === '#/simulation')) {
      setTimeout(() => { syncBuilderBar(); renderCustomMapLayer(); }, 80);
    }
  });
  window.addEventListener('load', () => { setTimeout(loadBlueprintFromDb, 450); });
})();
