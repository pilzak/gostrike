// Kontrola modelů kolekce výstroje bez prohlížeče: node tools/test/kolekce.js
// Každý kus se musí spočítat, nesmí mít neplatné body ani přerůst rozumnou velikost.
const fs = require('fs'), vm = require('vm'), D = __dirname + '/../../hra/';
vm.runInThisContext(fs.readFileSync(D + 'kolekce.js', 'utf8') + '\n' + fs.readFileSync(D + 'sdf.js', 'utf8') + '\nglobalThis.M = Models;');
const N = M.KN, K = ['sos3', 'sos8', 'sos9'], CH = [];
for (let i = 0; i < 25; i++) K.push('helm' + (N.helm + i)); for (let i = 0; i < 20; i++) K.push('armor' + (N.armor + i), 'upK' + i, 'foreK' + i, 'boot' + (N.boots + i), ...['a', 'b', 'c'].map(p => 'pant' + (N.pants + i) + p));
let max = 0; for (const k of K) try { for (const l of [0, 1]) { const m = M.buildPart(k, l), t = m.i.length / 3; if (!t || t > 70000 || m.v.some(v => !Number.isFinite(v))) CH.push(k + '/' + l + ' ' + t); max = Math.max(max, t); } } catch (e) { CH.push(k + ' ' + e.message); }
console.log('dílů', K.length, 'nejvíc trojúhelníků', max, 'CHYBY', CH); process.exit(CH.length ? 1 : 0);
