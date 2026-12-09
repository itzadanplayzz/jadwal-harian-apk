#!/usr/bin/env node
/* Samakan versionCode/versionName di android/app/build.gradle dengan version di package.json.
   Dipakai di GitHub Actions setelah `npx cap add android` (build.gradle dibuat baru tiap run,
   jadi versinya harus di-patch tiap build agar update APK berikutnya bisa terinstal).
   versionCode = major*10000 + minor*100 + patch (1.1.1 -> 10101). */
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const parts = String(pkg.version).split('.').map(Number);
if (parts.length !== 3 || parts.some(isNaN)) {
  console.error('version di package.json tidak valid: ' + pkg.version);
  process.exit(1);
}
const versionCode = parts[0] * 10000 + parts[1] * 100 + parts[2];
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
if (!fs.existsSync(gradlePath)) {
  console.error('build.gradle tidak ditemukan: ' + gradlePath);
  process.exit(1);
}
let g = fs.readFileSync(gradlePath, 'utf8');
const before = g;
g = g.replace(/versionCode \d+/, 'versionCode ' + versionCode);
g = g.replace(/versionName "[^"]*"/, 'versionName "' + pkg.version + '"');
if (g === before) {
  console.error('Tidak ada baris versionCode/versionName yang ter-patch di build.gradle');
  process.exit(1);
}
fs.writeFileSync(gradlePath, g);
console.log('Versi diset: versionCode ' + versionCode + ', versionName ' + pkg.version);
