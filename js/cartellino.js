// Il cartellino di una puntata: quali numeri la fanno vincere, per quanto si moltiplica e quante fiches tornano.
import { colore, casella } from './regole.js';
const it = n => n.toLocaleString('it-IT'), NOMI = { 1: 'Un numero', 2: 'Due numeri', 3: 'Tre numeri', 4: 'Quattro numeri', 6: 'Sei numeri' };
const SEMPLICI = { r: 'Rouge, il rosso', n: 'Noir, il nero', p: 'Pair, i pari', d: 'Impair, i dispari', m: 'Manque, da 1 a 18', q: 'Passe, da 19 a 36', d1: 'Prima dozzina', d2: 'Seconda dozzina', d3: 'Terza dozzina', c1: 'Fila dell’1', c2: 'Fila del 2', c3: 'Fila del 3' };
export const volte = p => 36 / p.numeri.length; // quello che torna, posta compresa
export const nomePuntata = p => SEMPLICI[p.id] || NOMI[p.numeri.length];
const SIGLE = { r: 'Rosso', n: 'Nero', p: 'Pari', d: 'Dispari', m: '1–18', q: '19–36', d1: '1ª dozzina', d2: '2ª dozzina', d3: '3ª dozzina', c1: 'Fila dell’1', c2: 'Fila del 2', c3: 'Fila del 3' };
export const sigla = p => SIGLE[p.id] || (p.numeri.length > 4 ? `${p.numeri[0]}–${p.numeri.at(-1)}` : p.numeri.join('·'));
const tessera = n => `<i class="n ${colore(n)}">${n}</i>`;
/** Il tappeto in miniatura: accesi i numeri che vincono, spenti gli altri. */
export function mappa(p) {
  const s = new Set(p.numeri), L = 20, H = 22; let o = '';
  for (let n = 0; n <= 36; n++) { const k = casella(n), si = s.has(n), x = (k.u + .5) * L + (n ? 0 : 1), y = n ? (k.v - .5) * H : 0; o += `<g class="${colore(n)}${si ? ' si' : ''}"><rect x="${x + 1}" y="${y + 1}" width="${L - 2}" height="${(n ? H : 3 * H) - 2}" rx="4"/><text x="${x + L / 2}" y="${y + (n ? H : 3 * H) / 2 + 4}">${n}</text></g>`; }
  return `<svg class="mappa" viewBox="0 0 ${13 * L + 1} ${3 * H}" role="img" aria-label="Vince con ${p.numeri.join(', ')}">${o}<circle cx="${(p.u + 1) * L}" cy="${Math.min(3, p.v) * H}" r="${p.v > 3.1 || p.u > 12 ? 0 : 5.5}"/></svg>`;
}
export function cartellino(p, posta, gia = 0) {
  const n = p.numeri.length, tot = posta + gia, x = volte(p), quali = n <= 6 ? `<span>Vince se esce</span>${p.numeri.map((k, i) => (i && i === n - 1 ? '<span>o</span>' : '') + tessera(k)).join('')}` : `Vince se esce uno di questi ${n} numeri`;
  return `<div class="cart"><header><b>${nomePuntata(p)}</b><strong>×${x}</strong></header>${mappa(p)}<p class="quali">${quali}</p><p class="conto"><span>${gia ? `Ne hai già ${it(gia)}, diventano <b>${it(tot)}</b>` : `Punti <b>${it(posta)}</b>`}</span><span>ti tornano <b class="tanto">${it(tot * x)}</b></span></p></div>`;
}
/** La fila delle puntate fatte: per ognuna posta, moltiplicatore e quanto torna se esce. */
export const miePuntate = (P, POSTI) => Object.entries(P).map(([k, q]) => { const p = POSTI.get(k); return `<div class="mia"><span class="chi">${sigla(p)}</span><span>${it(q)} <em>×${volte(p)}</em></span><b>${it(q * volte(p))}</b></div>`; }).join('');
