// Scrive js/proprietario.js. La parola d'ordine arriva da tastiera, così non resta scritta da nessuna parte:
//   node test/attrezzi/parola.mjs [file]          tavolo nuovo: chi era seduto deve chiedere di nuovo il posto
//   node test/attrezzi/parola.mjs [file] cambia   stesso tavolo, parola nuova: prima riga la vecchia, seconda la nuova
import fs from 'node:fs'; import path from 'node:path';
import { identita } from '../../js/rete.js'; import { apriChiave, chiudiChiave, pulita } from '../../js/parola.js';
const file = path.resolve(process.argv[2] || 'js/proprietario.js'), cambia = process.argv[3] === 'cambia', righe = fs.readFileSync(0, 'utf8').split('\n').map(r => r.trim()).filter(Boolean), nuova = righe[cambia ? 1 : 0];
if (!nuova || pulita(nuova).length < 16) throw new Error('Serve una parola di almeno 16 caratteri: quattro parole scelte a caso.');
let segreto = null; if (cambia) { segreto = await apriChiave(righe[0], (await import(file)).CHIAVE); if (!segreto) throw new Error('La parola vecchia è sbagliata.'); }
const io = await identita(segreto), chiave = await chiudiChiave(nuova, io.segreto, +process.env.GIRI || 600000);
fs.writeFileSync(file, `// Il sito ha un solo tavolo, quello del proprietario. TAVOLO nasce dalla sua chiave pubblica; CHIAVE è quella privata, cifrata:
// senza la parola d'ordine non si apre. Per cambiare parola: test/attrezzi/parola.mjs.
// Con TAVOLO = '' e CHIAVE = null chiunque apra il sito può aprire un tavolo suo.
export const TAVOLO = '${io.codice}';
export const CHIAVE = ${JSON.stringify(chiave, null, 2)};
`);
console.log('tavolo', io.codice);
