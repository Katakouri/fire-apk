#!/usr/bin/env node
'use strict';
/**
 * Copies the latest 100% offline web assets from ../app/ into ./www/,
 * keeps ./pro-ux/ mirrored from ../app/css/pro-ux.css & ../app/js/pro-ux.js
 * WITHOUT double-injecting duplicate CSS/JS tags (app/index.html already loads pro-ux).
 */
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', 'app');
const PRO = path.resolve(__dirname, 'pro-ux');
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

/* Keep apk/pro-ux/ mirror in sync with single source of truth in ../app/ */
if (fs.existsSync(PRO)) {
  const appProCss = path.join(SRC, 'css', 'pro-ux.css');
  const appProJs = path.join(SRC, 'js', 'pro-ux.js');
  if (fs.existsSync(appProCss)) fs.copyFileSync(appProCss, path.join(PRO, 'apk-pro-ux.css'));
  if (fs.existsSync(appProJs)) fs.copyFileSync(appProJs, path.join(PRO, 'apk-pro-ux.js'));
}

console.log('[apk:sync-web] Synced ../app -> ./www cleanly (single-load pro-ux, zero duplicates).');
