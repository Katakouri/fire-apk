#!/usr/bin/env node
'use strict';
/**
 * Copies the latest 100% offline web assets from ../app/ into ./www/,
 * injects the UI/UX Pro Max native Android layer (pro-ux/apk-pro-ux.css & .js),
 * and prepares ./www for Capacitor Android sync & APK build.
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

/* Inject UI/UX Pro Max native Android CSS & JS */
if (fs.existsSync(PRO)) {
  fs.copyFileSync(path.join(PRO, 'apk-pro-ux.css'), path.join(DST, 'apk-pro-ux.css'));
  fs.copyFileSync(path.join(PRO, 'apk-pro-ux.js'), path.join(DST, 'apk-pro-ux.js'));
  const idxPath = path.join(DST, 'index.html');
  let html = fs.readFileSync(idxPath, 'utf8');
  if (!html.includes('apk-pro-ux.css')) {
    html = html.replace('</head>', '<link rel="stylesheet" href="apk-pro-ux.css">\n</head>');
  }
  if (!html.includes('apk-pro-ux.js')) {
    html = html.replace('</body>', '<script src="apk-pro-ux.js"></script>\n</body>');
  }
  fs.writeFileSync(idxPath, html, 'utf8');
}

console.log('[apk:sync-web] Synced ../app + pro-ux (UI/UX Pro Max Android Layer) -> ./www successfully.');
