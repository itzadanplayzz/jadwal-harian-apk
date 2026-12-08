#!/usr/bin/env node
/* Patch AndroidManifest.xml setelah `npx cap add android`.
   Dipakai di GitHub Actions dan bisa dijalankan lokal:
     node scripts/patch-manifest.js [path-ke-AndroidManifest.xml]
   Default: android/app/src/main/AndroidManifest.xml
   Idempotent: izin yang sudah ada tidak ditambahkan dua kali.
*/
const fs = require('fs');
const path = require('path');

const manifestPath = process.argv[2] ||
  path.join(process.cwd(), 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

const PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml tidak ditemukan di: ' + manifestPath);
  console.error('Jalankan dulu: npx cap add android && npx cap sync');
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
let added = [];
for (const perm of PERMISSIONS) {
  const tag = '<uses-permission android:name="' + perm + '" />';
  if (!xml.includes(perm)) {
    // Sisipkan tepat setelah <manifest ...> (baris pembuka).
    xml = xml.replace(/(<manifest[^>]*>)/, '$1\n    ' + tag);
    added.push(perm);
  }
}
fs.writeFileSync(manifestPath, xml);
console.log('Patch selesai: ' + manifestPath);
console.log(added.length ? 'Ditambahkan: ' + added.join(', ') : 'Semua izin sudah ada, tidak ada yang ditambahkan.');
