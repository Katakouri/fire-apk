#!/usr/bin/env node
'use strict';
/**
 * Copies the latest 100% offline web assets from ../app/ into ./www/
 * before running Capacitor sync / Android APK build.
 */
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', 'app');
const DST = path.resolve(__dirname, 'www');

function copyDir(src, dst) {
  if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === '.nojekyll') continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

if (fs.existsSync(DST)) fs.rmSync(DST, { recursive: true, force: true });
copyDir(SRC, DST);
console.log('[apk:sync-web] Synced ../app -> ./www successfully.');
