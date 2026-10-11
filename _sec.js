const fs = require('fs');
const src = fs.readFileSync('app.js', 'utf8');
const lines = src.split('\n');

console.log('=== form alani okumalari (kullanici girisi -> durum) ===\n');
lines.forEach((l, i) => {
  if (/\.value\b/.test(l) && /(suName|suSurname|suEmail|suPhone|liEmail|liPass|friendCode|tNote|tTo|rename|edit|Name|Surname|Email|Phone)/.test(l)) {
    console.log('  L' + (i + 1) + '  ' + l.trim().slice(0, 120));
  }
});

console.log('\n=== S.<alan> yazmalari ===\n');
lines.forEach((l, i) => {
  if (/S\.(name|surname|email|phone|selfie|note|bio|friendCode|username)\s*=\s*[^=]/.test(l)) {
    console.log('  L' + (i + 1) + '  ' + l.trim().slice(0, 120));
  }
});

console.log('\n=== profil render (u.* kullanan sablonlar) ===\n');
lines.forEach((l, i) => {
  if (/\$\{u\.(name|surname|email|phone|selfie)\}/.test(l)) console.log('  L' + (i + 1) + '  ' + l.trim().slice(0, 130));
});

console.log('\n=== return ` sablonlarinin sayisi ===');
console.log((src.match(/return\s*`/g) || []).length);
