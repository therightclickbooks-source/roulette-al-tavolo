// Regole della roulette europea (un solo zero). Tutto puro: niente schermo, niente rete.

export const CILINDRO = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const ROSSI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colore = n => n === 0 ? 'verde' : ROSSI.has(n) ? 'rosso' : 'nero';
export const GETTONI = [1, 5, 10, 25, 100, 500];

const uno36 = [...Array(36)].map((_, i) => i + 1);
const ESTERNE = {
  r: ['Rosso', n => ROSSI.has(n)], n: ['Nero', n => !ROSSI.has(n)],
  p: ['Pari (pair)', n => n % 2 === 0], d: ['Dispari (impair)', n => n % 2 === 1],
  m: ['1–18 (manque)', n => n < 19], q: ['19–36 (passe)', n => n > 18],
  d1: ['Prima dozzina', n => n < 13], d2: ['Seconda dozzina', n => n > 12 && n < 25], d3: ['Terza dozzina', n => n > 24],
  c1: ['Prima colonna', n => n % 3 === 1], c2: ['Seconda colonna', n => n % 3 === 2], c3: ['Terza colonna', n => n % 3 === 0],
};

// ── Il tappeto, in caselle: u va dallo zero verso il fondo (0–12), v dalla riga del 3 a quella dell'1 (0–3) ──
export const casella = n => n === 0 ? { u: -.5, v: 1.5 } : { u: Math.ceil(n / 3) - .5, v: 2.5 - (n - 1) % 3 };
const DOZ = 3.38, SEMPLICI = 4.14; // centro delle due fasce esterne; ognuna è alta 0,76 caselle
export const FASCIA = .76;

/** Tutti i posti dove si può mettere una fiche: id → { nomi, numeri, paga, u, v } */
export const POSTI = new Map();
const metti = (id, nome, numeri, u, v) => POSTI.set(id, { id, nome, numeri, paga: 36 / numeri.length - 1, u, v });
for (let n = 0; n <= 36; n++) { const c = casella(n); metti(String(n), n ? `Pieno ${n}` : 'Zero', [n], c.u, c.v); }
for (const n of uno36) {
  const c = casella(n);
  if (n % 3) metti(`${n}-${n + 1}`, `Cavallo ${n}–${n + 1}`, [n, n + 1], c.u, c.v - .5);
  if (n <= 33) metti(`${n}-${n + 3}`, `Cavallo ${n}–${n + 3}`, [n, n + 3], c.u + .5, c.v);
  if (n % 3 && n <= 32) metti(`${n}-${n + 1}-${n + 3}-${n + 4}`, `Carré ${n}–${n + 4}`, [n, n + 1, n + 3, n + 4], c.u + .5, c.v - .5);
  if (n % 3 === 1) metti(`${n}-${n + 1}-${n + 2}`, `Terzina ${n}–${n + 2}`, [n, n + 1, n + 2], c.u, 3);
  if (n % 3 === 1 && n <= 31) metti([0, 1, 2, 3, 4, 5].map(k => n + k).join('-'), `Sestina ${n}–${n + 5}`, [0, 1, 2, 3, 4, 5].map(k => n + k), c.u + .5, 3);
}
for (const n of [1, 2, 3]) metti(`0-${n}`, `Cavallo 0–${n}`, [0, n], 0, casella(n).v);
metti('0-1-2', 'Terzina 0–1–2', [0, 1, 2], 0, 2); metti('0-2-3', 'Terzina 0–2–3', [0, 2, 3], 0, 1);
metti('0-1-2-3', 'Primi quattro 0–3', [0, 1, 2, 3], 0, 3);
['d1', 'd2', 'd3'].forEach((k, i) => metti(k, ESTERNE[k][0], uno36.filter(ESTERNE[k][1]), 2 + 4 * i, DOZ));
['c3', 'c2', 'c1'].forEach((k, i) => metti(k, ESTERNE[k][0], uno36.filter(ESTERNE[k][1]), 12.5, .5 + i));
['m', 'p', 'r', 'n', 'd', 'q'].forEach((k, i) => metti(k, ESTERNE[k][0], uno36.filter(ESTERNE[k][1]), 1 + 2 * i, SEMPLICI));

/** Dal punto toccato sul tappeto al posto più vicino. Vicino a una riga = cavallo, vicino a un incrocio = carré. */
export function postoIn(u, v) {
  if (v > -.1 && v < 3.02 + .2 && u > -1 && u < 12.02) {
    const S = .2; // quanto è larga la zona delle righe, in caselle
    if (u < -S) return POSTI.get('0');
    v = Math.max(0, v); let best = null, d = 9;
    if (v < 3 - S || u < S || v < 3 + S) {
      const cu = Math.max(0, Math.min(11, Math.floor(u))), fu = u - cu, cv = Math.min(2, Math.floor(v)), fv = v - cv;
      const x = fu < S && cu >= 0 ? cu : fu > 1 - S && cu < 11 ? cu + 1 : cu + .5;
      const y = fv < S && cv > 0 ? cv : fv > 1 - S ? cv + 1 : cv + .5;
      for (const p of POSTI.values()) { const e = Math.abs(p.u - x) + Math.abs(p.v - y); if (e < d) { d = e; best = p; } }
      return d < .01 ? best : null;
    }
  }
  if (u >= 0 && u < 12 && v >= 3 && v < 3 + FASCIA) return POSTI.get('d' + (1 + Math.floor(u / 4)));
  if (u >= 0 && u < 12 && v >= 3 + FASCIA && v < 3 + 2 * FASCIA) return POSTI.get(['m', 'p', 'r', 'n', 'd', 'q'][Math.floor(u / 2)]);
  if (u >= 12 && u < 13 && v >= 0 && v < 3) return POSTI.get(['c3', 'c2', 'c1'][Math.floor(v)]);
  return null;
}

// ── Conti ──
export const totale = p => Object.values(p || {}).reduce((a, b) => a + b, 0);
/** Tiene solo puntate vere: posto esistente, importo intero positivo. */
export function pulisci(p, massimo = Infinity) {
  const o = {}; let s = 0;
  for (const [k, q] of Object.entries(p && typeof p === 'object' ? p : {})) {
    if (!POSTI.has(k) || !Number.isInteger(q) || q <= 0 || s + q > massimo) continue;
    o[k] = q; s += q;
  }
  return o;
}
/** Quanto torna al giocatore: posta più vincita su ogni posto che contiene il numero uscito. */
export function incasso(puntate, numero) {
  let s = 0;
  for (const [k, q] of Object.entries(puntate)) { const p = POSTI.get(k); if (p?.numeri.includes(numero)) s += q * (p.paga + 1); }
  return s;
}

// ── Il sorteggio ──
// Il banco sceglie un seme segreto e ne pubblica l'impronta PRIMA che si punti. A puntate chiuse ogni telefono aggiunge il suo seme.
// Il numero nasce solo dai semi: le puntate non entrano nella formula, e queste funzioni non le ricevono nemmeno.
const enc = new TextEncoder();
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const esa = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
export const nuovoSeme = () => esa(crypto.getRandomValues(new Uint8Array(16)));
export const impronta = async (tavolo, mano, seme) => esa(await sha(`impronta|${tavolo}|${mano}|${seme}`));
export async function estrai(tavolo, mano, seme, altri = {}) {
  const base = `numero|${tavolo}|${mano}|${seme}|${Object.keys(altri).sort().map(k => k + ':' + altri[k]).join(',')}`;
  const LIMITE = Math.floor(2 ** 32 / 37) * 37; // sopra questo valore si scarta: così i 37 numeri hanno identica probabilità
  for (let giro = 0; ; giro++) {
    const h = new DataView((await sha(`${base}|${giro}`)).buffer);
    for (let i = 0; i < 32; i += 4) { const x = h.getUint32(i); if (x < LIMITE) return x % 37; }
  }
}
/** Casualità ripetibile: serve solo a far rimbalzare la pallina allo stesso modo su tutti gli schermi. */
export function dado(testo) {
  let h = 2166136261; for (const c of testo) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const annuncio = n => n === 0 ? 'Zero' : [colore(n) === 'rosso' ? 'Rosso' : 'Nero', n % 2 ? 'dispari' : 'pari', n < 19 ? 'manque' : 'passe'].join(', ');
export const annuncioFr = n => n === 0 ? 'Zéro' : `${colore(n) === 'rosso' ? 'Rouge' : 'Noir'}, ${n % 2 ? 'impair' : 'pair'} et ${n < 19 ? 'manque' : 'passe'}`;
