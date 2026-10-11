const fs = require('fs');
const src = fs.readFileSync('web.js', 'utf8');
const lines = src.split('\n');

console.log('=== BUTUN DOSYA ~ 5 satirda bir ornek ===');
for (let i = 0; i < lines.length; i += Math.ceil(lines.length / 12)) {
  const l = lines[i].trim();
  if (l) console.log('  L' + (i + 1) + '  ' + l.slice(0, 90));
}

console.log('\n=== FONKSIYON ADLARI (top 50) ===');
const fns = [...src.matchAll(/(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>))/g)]
  .map(m => m[1] || m[2]).filter(Boolean);
console.log(fns.slice(0, 60).join(', '));

console.log('\n=== BOYLE KULLANILAN YERLER ===\n