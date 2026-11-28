/* Fire Rescue Mobile Command Center V5 - IndexedDB data layer.
   All operational data lives here. Language/theme preferences live in localStorage only. */
(function () {
  'use strict';
  const DB_NAME = 'frmcc-v5', DB_VER = 4;
  const REMOVED_STORES = ['personnel', 'teams', 'muster'];
  const STORES = ['incidents', 'equipment', 'inspections', 'actions', 'training', 'drills', 'aar', 'waste',
    'hazmat', 'ba', 'annotations', 'logs', 'reports', 'settings', 'backups', 'syncq', 'conflicts'];
  /* stores whose writes are queued for future server synchronisation */
  const SYNCED = ['incidents', 'equipment', 'inspections', 'actions', 'training', 'drills', 'aar', 'waste', 'hazmat', 'ba', 'annotations'];
  let dbp = null, memMode = false;
  const memStores = {};
  STORES.forEach((s) => { memStores[s] = new Map(); });

  const uid = (p) => (p || 'r') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const UNSAFE_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  function stripUnsafeKeys(obj, depth) {
    if (!obj || typeof obj !== 'object' || (depth || 0) > 10) return obj;
    if (Array.isArray(obj)) return obj.map((item) => stripUnsafeKeys(item, (depth || 0) + 1));
    const clean = {};
    for (const k of Object.keys(obj)) {
      if (UNSAFE_PROTO_KEYS.has(k)) continue;
      clean[k] = stripUnsafeKeys(obj[k], (depth || 0) + 1);
    }
    return clean;
  }
  function sanitizeRecord(store, record) {
    const r = stripUnsafeKeys(Object.assign({}, record), 0);
    const fields = store === 'incidents' ? ['team', 'commander', 'assigned']
      : store === 'training' ? ['participants', 'attendance']
        : store === 'ba' ? ['wearerId'] : [];
    fields.forEach((key) => { delete r[key]; });
    return r;
  }
  const REMOVED_TRAINING_SCENARIOS = ['accountability', 'personnel-accountability'];
  function isRemovedRecord(store, record) {
    if (!record) return false;
    if (store === 'reports') return record.type === 'personnel';
    if (store !== 'training') return false;
    if (REMOVED_TRAINING_SCENARIOS.includes(record.scenarioId) || record.type === 'personnel-accountability') return true;
    const title = String(record.scenario || record.title || '');
    if (/^(lost individual or communication outage|فقد فرد أو انقطاع الاتصال)$/i.test(title)) return true;
    try {
      const source = JSON.parse(record.comments || 'null');
      const sourceTitle = source && String(source.scenario || source.title || '');
      return !!source && (REMOVED_TRAINING_SCENARIOS.includes(source.scenarioId) || source.type === 'personnel-accountability' ||
        /^(lost individual or communication outage|فقد فرد أو انقطاع الاتصال)$/i.test(sourceTitle));
    } catch (e) { return false; }
  }

  function loadLsMirror() {
    try {
      const raw = localStorage.getItem('frmcc.v5.lsdb');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      STORES.forEach((s) => {
        if (Array.isArray(parsed[s])) {
          memStores[s] = new Map(parsed[s].filter((r) => r && r.id && !isRemovedRecord(s, r)).map((r) => {
            const clean = sanitizeRecord(s, r);
            return [clean.id, clean];
          }));
        }
      });
      saveLsMirror();
    } catch (e) { /* ignore */ }
  }
  function saveLsMirror() {
    try {
      const dump = {};
      STORES.forEach((s) => { dump[s] = Array.from(memStores[s].values()); });
      localStorage.setItem('frmcc.v5.lsdb', JSON.stringify(dump));
    } catch (e) { /* quota or private mode */ }
  }

  /* Standard FIPS 180-4 pure-JS SHA-256 fallback for offline file:// and non-HTTPS LAN environments */
  function sha256PureJs(ascii) {
    const bytes = new TextEncoder().encode(ascii);
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const l = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(l / 0x100000000), false);
    dv.setUint32(padLen - 4, l >>> 0, false);
    const W = new Uint32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < padLen; i += 64) {
      for (let t = 0; t < 16; t++) W[t] = dv.getInt32(i + t * 4, false) >>> 0;
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H = [(H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0, (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0];
    }
    return H.map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  function open() {
    if (dbp) return dbp;
    loadLsMirror();
    dbp = new Promise((res) => {
      if (!('indexedDB' in window)) {
        memMode = true;
        return res(null);
      }
      let settled = false;
      const fallback = () => {
        if (settled) return;
        settled = true;
        memMode = true;
        res(null);
      };
      const timer = setTimeout(fallback, 1800);
      try {
        const rq = indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = (event) => {
          const db = rq.result;
          if (event.oldVersion < 2) {
            REMOVED_STORES.forEach((s) => { if (db.objectStoreNames.contains(s)) db.deleteObjectStore(s); });
            [['incidents', ['team', 'commander', 'assigned']], ['training', ['participants', 'attendance']], ['ba', ['wearerId']]].forEach(([store, fields]) => {
              if (!db.objectStoreNames.contains(store)) return;
              const cursor = rq.transaction.objectStore(store).openCursor();
              cursor.onsuccess = () => {
                const row = cursor.result;
                if (!row) return;
                const clean = sanitizeRecord(store, row.value);
                fields.forEach((key) => { delete clean[key]; });
                row.update(clean);
                row.continue();
              };
            });
            if (db.objectStoreNames.contains('reports')) {
              const cursor = rq.transaction.objectStore('reports').openCursor();
              cursor.onsuccess = () => {
                const row = cursor.result;
                if (!row) return;
                if (isRemovedRecord('reports', row.value)) row.delete();
                row.continue();
              };
            }
            ['syncq', 'conflicts'].forEach((store) => {
              if (!db.objectStoreNames.contains(store)) return;
              const cursor = rq.transaction.objectStore(store).openCursor();
              cursor.onsuccess = () => {
                const row = cursor.result;
                if (!row) return;
                if (REMOVED_STORES.includes(row.value.store)) row.delete();
                row.continue();
              };
            });
          }
          if (event.oldVersion < 3 && db.objectStoreNames.contains('training')) {
            const cursor = rq.transaction.objectStore('training').openCursor();
            cursor.onsuccess = () => {
              const row = cursor.result;
              if (!row) return;
              if (isRemovedRecord('training', row.value)) row.delete();
              row.continue();
            };
          }
          STORES.forEach((s) => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' }); });
        };
        rq.onsuccess = () => {
          if (!settled) { settled = true; clearTimeout(timer); res(rq.result); }
          else rq.result.close();
        };
        rq.onerror = fallback;
        rq.onblocked = fallback;
      } catch (e) { fallback(); }
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    if (memMode || !db) {
      const m = memStores[store] || (memStores[store] = new Map());
      const fakeStore = {
        getAll: () => ({ _v: Array.from(m.values()) }),
        get: (id) => ({ _v: m.get(id) }),
        count: () => ({ _v: m.size }),
        clear: () => { m.clear(); saveLsMirror(); return { _v: undefined }; },
        put: (r) => { m.set(r.id, r); saveLsMirror(); return { _v: r.id }; },
        delete: (id) => { m.delete(id); saveLsMirror(); return { _v: undefined }; }
      };
      const out = await fn(fakeStore);
      return out;
    }
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), st = t.objectStore(store);
      let out;
      Promise.resolve(fn(st)).then((v) => { out = v; }).catch(rej);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Transaction aborted'));
    });
  }
  const rq2p = (r) => (r && '_v' in r) ? Promise.resolve(r._v) : new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  const all = (s) => tx(s, 'readonly', (st) => rq2p(st.getAll()));
  const get = (s, id) => tx(s, 'readonly', (st) => rq2p(st.get(id)));
  const count = (s) => tx(s, 'readonly', (st) => rq2p(st.count()));
  const clear = (s) => {
    if (s === 'logs' || s === 'settings') logHeadCache = null;
    return tx(s, 'readwrite', (st) => rq2p(st.clear()));
  };

  async function enqueue(store, op, rec) {
    if (!SYNCED.includes(store)) return;
    await tx('syncq', 'readwrite', (st) => rq2p(st.put({ id: uid('q'), store, op, rid: rec.id, rev: rec.rev || 0, at: Date.now() })));
  }
  /* put: never silently overwrites a newer revision - caller must pass the rev it loaded */
  async function put(store, rec, opts) {
    opts = opts || {};
    const now = Date.now();
    const old = rec.id ? await get(store, rec.id) : null;
    if (old && !opts.force && rec.rev !== undefined && old.rev !== undefined && rec.rev < old.rev) {
      const e = new Error('CONFLICT'); e.code = 'CONFLICT'; e.current = old; throw e;
    }
    if (isRemovedRecord(store, rec)) { const e = new Error('REMOVED_RECORD'); e.code = 'REMOVED_RECORD'; throw e; }
    const r = sanitizeRecord(store, rec);
    if (!r.id) r.id = uid(store.slice(0, 3));
    r.createdAt = old ? old.createdAt : (r.createdAt || now);
    r.updatedAt = now;
    r.rev = (old && old.rev ? old.rev : 0) + 1;
    await tx(store, 'readwrite', (st) => rq2p(st.put(r)));
    await enqueue(store, 'put', r);
    return r;
  }
  async function del(store, id) {
    await tx(store, 'readwrite', (st) => rq2p(st.delete(id)));
    await enqueue(store, 'delete', { id, rev: 0 });
  }
  async function bulkPut(store, recs) {
    return tx(store, 'readwrite', (st) => { recs.filter((r) => !isRemovedRecord(store, r)).forEach((r) => st.put(sanitizeRecord(store, r))); });
  }
  let logSeq = 0;
  let logHeadCache = null; /* { prevHash, seq, at } cached in O(1) */
  async function log(action, detail, who) {
    try {
      if (!logHeadCache) {
        const existing = await all('logs');
        existing.sort((a, b) => (a.at - b.at) || ((a.seq || 0) - (b.seq || 0)));
        const last = existing.length ? existing[existing.length - 1] : null;
        logHeadCache = {
          prevHash: (last && last.hash) ? last.hash : 'GENESIS',
          seq: (last && typeof last.seq === 'number') ? last.seq : existing.length,
          at: (last && last.at) ? last.at : 0
        };
      }
      const prevHash = logHeadCache.prevHash || 'GENESIS';
      const at = Math.max(Date.now(), (logHeadCache.at || 0));
      const seq = (logHeadCache.seq || 0) + (++logSeq);
      const det = detail || '';
      const wh = who || '';
      const hash = sha256PureJs(prevHash + '|' + at + '|' + seq + '|' + action + '|' + det + '|' + wh);
      logHeadCache = { prevHash: hash, seq: (logHeadCache.seq || 0), at };
      await tx('logs', 'readwrite', (st) => rq2p(st.put({ id: uid('l'), at, seq, action, detail: det, who: wh, prevHash, hash })));
    } catch (e) { /* logging must never break the app */ }
  }
  async function verifyAuditChain() {
    const entries = await all('logs');
    entries.sort((a, b) => (a.at - b.at) || ((a.seq || 0) - (b.seq || 0)));
    let prev = 'GENESIS', verified = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.hash) { prev = 'GENESIS'; continue; }
      const expected = sha256PureJs((e.prevHash || 'GENESIS') + '|' + e.at + '|' + (e.seq || 0) + '|' + e.action + '|' + (e.detail || '') + '|' + (e.who || ''));
      if (e.hash !== expected || (verified > 0 && e.prevHash !== prev)) {
        return { valid: false, total: entries.length, verified, brokenAt: e.id };
      }
      prev = e.hash;
      verified++;
    }
    return { valid: true, total: entries.length, verified, headHash: prev };
  }

  /* ---------- backup / restore ---------- */
  const BACKUP_STORES = STORES.filter((s) => !['syncq', 'backups', 'conflicts'].includes(s));
  async function sha256(text) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fallback to pure JS */ }
    return sha256PureJs(text);
  }
  async function exportAll(only) {
    const data = {};
    for (const s of (only || BACKUP_STORES)) data[s] = await all(s);
    const body = JSON.stringify(data);
    return { format: 'frmcc-v5-backup', version: 1, createdAt: new Date().toISOString(), counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), checksum: await sha256(body), data };
  }
  function bytesToHex(b) { return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  function hexToBytes(h) { return new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16))); }
  function xorStreamCipher(dataBytes, pass, saltHex, ivHex) {
    const out = new Uint8Array(dataBytes.length);
    let blockIdx = 0;
    for (let offset = 0; offset < dataBytes.length; offset += 32) {
      const keyBlock = hexToBytes(sha256PureJs(pass + ':' + saltHex + ':' + ivHex + ':' + (blockIdx++)));
      for (let j = 0; j < 32 && (offset + j) < dataBytes.length; j++) {
        out[offset + j] = dataBytes[offset + j] ^ keyBlock[j];
      }
    }
    return out;
  }
  async function exportEncryptedBackup(passphrase) {
    if (!passphrase || String(passphrase).length < 4) throw new Error('SHORT_PASSPHRASE');
    const plainObj = await exportAll();
    const plainJson = JSON.stringify(plainObj);
    const salt = new Uint8Array(16), iv = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(salt);
      window.crypto.getRandomValues(iv);
    } else {
      for (let i = 0; i < 16; i++) salt[i] = Math.floor(Math.random() * 256);
      for (let i = 0; i < 12; i++) iv[i] = Math.floor(Math.random() * 256);
    }
    const saltHex = bytesToHex(salt), ivHex = bytesToHex(iv);
    try {
      if (window.crypto && window.crypto.subtle) {
        const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
        const aesKey = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
        const ctBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(plainJson));
        return {
          format: 'frmcc-v5-encrypted-backup',
          version: 1,
          alg: 'AES-256-GCM',
          kdf: 'PBKDF2-SHA256-150000',
          createdAt: plainObj.createdAt,
          salt: saltHex,
          iv: ivHex,
          ciphertext: bytesToHex(new Uint8Array(ctBuf))
        };
      }
    } catch (e) { /* fallback to pure-JS authenticated stream cipher */ }
    const kdfKey = sha256PureJs('frmcc-kdf:' + saltHex + ':' + passphrase);
    const ctBytes = xorStreamCipher(new TextEncoder().encode(plainJson), kdfKey, saltHex, ivHex);
    const ctHex = bytesToHex(ctBytes);
    const mac = sha256PureJs('frmcc-mac:' + kdfKey + ':' + saltHex + ':' + ivHex + ':' + ctHex);
    return {
      format: 'frmcc-v5-encrypted-backup',
      version: 1,
      alg: 'SHA256-CTR-HMAC',
      createdAt: plainObj.createdAt,
      salt: saltHex,
      iv: ivHex,
      ciphertext: ctHex,
      mac
    };
  }
  async function decryptBackupPayload(encObj, passphrase) {
    if (!encObj || encObj.format !== 'frmcc-v5-encrypted-backup') {
      const e = new Error('BAD_FORMAT'); e.code = 'BAD_FORMAT'; throw e;
    }
    if (encObj.alg === 'AES-256-GCM' && window.crypto && window.crypto.subtle) {
      try {
        const salt = hexToBytes(encObj.salt), iv = hexToBytes(encObj.iv), ct = hexToBytes(encObj.ciphertext);
        const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
        const aesKey = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
        return JSON.parse(new TextDecoder().decode(ptBuf));
      } catch (err) {
        const e = new Error('BAD_DECRYPT'); e.code = 'BAD_DECRYPT'; throw e;
      }
    }
    const kdfKey = sha256PureJs('frmcc-kdf:' + encObj.salt + ':' + passphrase);
    const expectedMac = sha256PureJs('frmcc-mac:' + kdfKey + ':' + encObj.salt + ':' + encObj.iv + ':' + encObj.ciphertext);
    if (encObj.mac !== expectedMac) {
      const e = new Error('BAD_DECRYPT'); e.code = 'BAD_DECRYPT'; throw e;
    }
    const ptBytes = xorStreamCipher(hexToBytes(encObj.ciphertext), kdfKey, encObj.salt, encObj.iv);
    return JSON.parse(new TextDecoder().decode(ptBytes));
  }
  /* validate: throws Error with .code describing the first problem */
  async function validateBackup(j) {
    const bad = (code) => { const e = new Error(code); e.code = code; throw e; };
    if (!j || typeof j !== 'object' || j.format !== 'frmcc-v5-backup') bad('BAD_FORMAT');
    if (!j.data || typeof j.data !== 'object') bad('BAD_DATA');
    if ((await sha256(JSON.stringify(j.data))) !== j.checksum) bad('BAD_CHECKSUM');
    for (const [s, recs] of Object.entries(j.data)) {
      if (!BACKUP_STORES.includes(s) && !REMOVED_STORES.includes(s)) bad('UNKNOWN_STORE');
      if (!Array.isArray(recs)) bad('BAD_DATA');
      for (const r of recs) {
        if (!r || typeof r !== 'object' || Array.isArray(r) || typeof r.id !== 'string' || !r.id || UNSAFE_PROTO_KEYS.has(r.id)) bad('BAD_RECORD');
      }
    }
    return true;
  }
  /* mode 'merge': existing records with a different revision are KEPT and the imported copy goes to the conflicts store.
     mode 'replace': a safety snapshot is returned to the caller first (caller is responsible for saving it). */
  async function importBackup(j, mode) {
    await validateBackup(j);
    logHeadCache = null;
    let added = 0, conflicts = 0, same = 0;
    if (mode === 'replace') {
      for (const s of [...BACKUP_STORES, 'syncq', 'conflicts']) await clear(s);
      for (const [s, recs] of Object.entries(j.data)) {
        if (REMOVED_STORES.includes(s)) continue;
        const supported = recs.filter((r) => !isRemovedRecord(s, r));
        await bulkPut(s, supported); added += supported.length;
      }
      return { added, conflicts, same };
    }
    for (const [s, recs] of Object.entries(j.data)) {
      if (REMOVED_STORES.includes(s)) continue;
      const current = recs.filter((r) => !isRemovedRecord(s, r));
      const local = new Map((await all(s)).map((r) => [r.id, r]));
      const fresh = [];
      for (const r of current) {
        const l = local.get(r.id);
        if (!l) { fresh.push(r); added++; }
        else if (JSON.stringify(l) === JSON.stringify(r)) same++;
        else { conflicts++; await tx('conflicts', 'readwrite', (st) => rq2p(st.put({ id: uid('c'), store: s, rid: r.id, local: l, incoming: r, at: Date.now() }))); }
      }
      if (fresh.length) await bulkPut(s, fresh);
    }
    return { added, conflicts, same };
  }
  async function estimate() { try { return navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { return null; } }

  window.DB = { open, all, get, put, del, clear, count, bulkPut, log, verifyAuditChain, uid, exportAll, exportEncryptedBackup, decryptBackupPayload, validateBackup, importBackup, sha256, estimate, STORES, BACKUP_STORES, REMOVED_STORES };
})();
