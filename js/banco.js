// Il banco: l'unico che tiene i conti. Vive solo sullo schermo del proprietario; gli altri ricevono una copia firmata.
import { pulisci, totale, incasso, nuovoSeme, impronta, estrai, dado } from './regole.js';
import { valido } from './avatar.js';

export const POSTI_TAVOLO = 12, ULTIME = 5;
const testo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const nomeBuono = t => testo(t, 16);
const ora = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

// Stato pubblico. m mano · f fase (puntate, ultime, chiusa, gira, esito) · h impronta del seme · o ordine dei posti · A in attesa · b espulsi · z numeri usciti · ch chat · g ultimo giro
// Giocatore: n nome · a avatar · c colore · s fiches (puntate comprese) · r ricevute dal banco · p puntate · u [puntato, incassato] nell'ultima mano · l su questo schermo · on collegato · z chat silenziata · q richiesta · k ha finito di puntare
export const statoNuovo = () => ({ v: 1, m: 0, f: 'esito', h: '', G: {}, o: [], A: {}, b: [], z: [], ch: [], g: null });

export function creaBanco({ codice, salvato, cambia, attesa = ms => new Promise(r => setTimeout(r, ms)) }) {
  const S = salvato?.S?.v === 1 ? salvato.S : statoNuovo(); let seme = salvato?.seme || '', kc = Math.max(0, ...S.ch.map(x => x[0])), semi = {}, tutti = null, nl = 0; const chatViste = salvato?.viste || {}, cieco = !!salvato && !salvato.viste, /* ripreso da un altro dispositivo: i messaggi già in chat non si riscrivono */ richieste = salvato?.richieste || {};
  const ok = () => cambia(S), di = (id, nome, t) => { S.ch.push([++kc, id, nome, t, ora()]); if (S.ch.length > 30) S.ch.shift(); };
  const colore = () => { const u = new Set(Object.values(S.G).map(g => g.c)); for (let i = 0; i < POSTI_TAVOLO; i++) { const k = (i + 1) % POSTI_TAVOLO; if (!u.has(k)) return k; } return 0; };
  const siede = (id, n, a, l) => { S.G[id] = { n, a: valido(a) ? a : '1-1-0-0-0-0-0-0', c: colore(), s: 0, r: 0, p: {}, u: null, l: l ? 1 : 0, on: 1 }; S.o.push(id); di('', '', `${n} si siede al tavolo`); };
  const remoti = () => S.o.filter(id => !S.G[id].l && S.G[id].on);
  const unico = n => { const usati = new Set(Object.values(S.G).map(g => g.n.toLowerCase())); let x = n, i = 2; while (usati.has(x.toLowerCase())) x = n.slice(0, 13) + ' ' + i++; return x; };

  const B = {
    S, get seme() { return seme; }, salva: () => ({ S, seme, viste: chatViste, richieste }),
    /** Messaggio arrivato da un telefono: nome, avatar, puntate, seme, chat, richiesta di fiches. Mai un saldo: quello lo decide solo il banco. */
    ricevi(id, d) {
      if (S.b.includes(id) || !d || typeof d !== 'object') return; const g = S.G[id], n = nomeBuono(d.n) || 'Ospite', a = valido(d.a) ? d.a : null;
      if (d.via) { if (g) { g.on = 0; ok(); } else if (S.A[id]) { delete S.A[id]; ok(); } return; }
      if (!g) { if (Object.keys(S.A).length < 20 || S.A[id]) { const e = S.A[id]; if (!e || e.n !== n || e.a !== a) { S.A[id] = { n, a }; ok(); } } return; }
      let c = 0; if (!g.on) { g.on = 1; c = 1; } if (a && a !== g.a) { g.a = a; c = 1; }
      if ((S.f === 'puntate' || S.f === 'ultime') && d.m === S.m) { const p = pulisci(d.p, g.s); if (JSON.stringify(p) !== JSON.stringify(g.p)) { g.p = p; c = 1; } const k = d.k ? 1 : 0; if (k !== (g.k || 0)) { if (k) g.k = 1; else delete g.k; c = 1; } }
      if (S.f === 'chiusa' && d.m === S.m && /^[0-9a-f]{32}$/.test(d.x) && !semi[id]) { semi[id] = d.x; if (remoti().every(k => semi[k])) tutti?.(); }
      if (cieco && !(id in chatViste)) chatViste[id] = Math.max(0, ...(Array.isArray(d.c) ? d.c : []).map(x => +x?.[0] || 0));
      for (const [k, t] of Array.isArray(d.c) ? d.c.slice(-5) : []) if (Number.isSafeInteger(k) && k > (chatViste[id] || 0)) { chatViste[id] = k; const x = testo(t, 200); if (x && !g.z) { di(id, g.n, x); c = 1; } }
      if (Array.isArray(d.q) && Number.isSafeInteger(d.q[0]) && d.q[0] > (richieste[id] || 0) && Number.isInteger(d.q[1]) && d.q[1] > 0) { richieste[id] = d.q[0]; g.q = Math.min(100000, d.q[1]); c = 1; }
      if (c) ok();
    },
    presenti(vivo) { let c = 0; for (const id of S.o) { const g = S.G[id], v = g.l || vivo(id) ? 1 : 0; if (g.on !== v) { g.on = v; c = 1; } } for (const id of Object.keys(S.A)) if (!vivo(id)) { delete S.A[id]; c = 1; } if (c) ok(); },
    pieno: () => S.o.length >= POSTI_TAVOLO,
    ammetti(id) { const a = S.A[id]; if (!a || B.pieno()) return false; delete S.A[id]; siede(id, unico(a.n), a.a); ok(); return true; },
    rifiuta(id) { delete S.A[id]; if (!S.b.includes(id)) S.b.push(id); if (S.b.length > 60) S.b.shift(); ok(); },
    espelli(id) { const g = S.G[id]; if (!g) return; delete S.G[id]; S.o = S.o.filter(x => x !== id); if (!g.l) S.b.push(id); di('', '', `${g.n} lascia il tavolo`); ok(); },
    /** Chi torna da un altro telefono riprende il posto lasciato, con le sue fiches: lo decide solo il banco, e solo se quel posto è scollegato. */
    lasciato(id) { const n = S.A[id]?.n.toLowerCase(); return n ? S.o.find(k => !S.G[k].l && !S.G[k].on && S.G[k].n.toLowerCase() === n) || null : null; },
    ridai(id, era) { const a = S.A[id], g = S.G[era]; if (!a || !g || g.l || g.on) return false; delete S.A[id]; delete S.G[era]; S.G[id] = Object.assign(g, { on: 1, a: a.a }); S.o = S.o.map(k => k === era ? id : k); for (const m of S.ch) if (m[1] === era) m[1] = id; di('', '', `${g.n} riprende il suo posto`); ok(); return true; },
    perdona() { S.b = []; ok(); },
    aggiungi(n, a) { if (B.pieno()) return null; do nl++; while (S.G['l' + nl]); siede('l' + nl, unico(nomeBuono(n) || 'Ospite'), a, 1); ok(); return 'l' + nl; },
    /** Solo il banco carica o toglie fiches. Non si può togliere quello che è già sul tappeto. */
    carica(id, q) { const g = S.G[id]; q = Math.trunc(q); if (!g || !Number.isFinite(q) || !q) return 0; q = Math.max(-(g.s - totale(g.p)), Math.min(1e6, q)); if (!q) return 0; g.s += q; g.r += q; delete g.q; di('', '', q > 0 ? `Il banco dà ${q.toLocaleString('it-IT')} fiches a ${g.n}` : `Il banco ritira ${(-q).toLocaleString('it-IT')} fiches a ${g.n}`); ok(); return q; },
    ignora(id) { const g = S.G[id]; if (g?.q) { delete g.q; ok(); } },
    silenzia(id) { const g = S.G[id]; if (g) { g.z = g.z ? 0 : 1; ok(); } },
    punta(id, p) { const g = S.G[id]; if (!g?.l || (S.f !== 'puntate' && S.f !== 'ultime')) return; g.p = pulisci(p, g.s); ok(); },
    scrivi(t) { t = testo(t, 200); if (t) { di('B', 'Banco', t); ok(); } }, svuotaChat() { S.ch = []; ok(); },

    async nuovaMano() { if (S.f !== 'esito') return; S.f = 'prepara'; for (const g of Object.values(S.G)) { g.p = {}; delete g.k; } const s = nuovoSeme(), h = await impronta(codice, S.m + 1, s); seme = s; S.h = h; S.m++; S.f = 'puntate'; ok(); },
    /** Il tasto unico: ultime puntate, tappeto chiuso, sorteggio. */
    async gira() {
      if (S.f !== 'puntate') return; if (remoti().length) { S.f = 'ultime'; ok(); await attesa(ULTIME * 1000); }
      S.f = 'chiusa'; semi = {}; const r = remoti(); if (r.length) { ok(); await Promise.race([new Promise(k => { tutti = k; }), attesa(3500)]); tutti = null; }
      const y = { ...semi }; S.g = { m: S.m, n: await estrai(codice, S.m, seme, y), x: seme, y }; S.f = 'gira'; ok();
    },
    arrivata() {
      if (S.f !== 'gira') return; const n = S.g.n; for (const g of Object.values(S.G)) { const t = totale(g.p), w = incasso(g.p, n); g.s += w - t; g.u = t ? [t, w] : null; }
      S.z.unshift(n); if (S.z.length > 24) S.z.pop(); S.f = 'esito'; ok();
    },
  };
  if (salvato) { for (const g of Object.values(S.G)) if (!g.l) g.on = 0; S.A = {}; if (S.f === 'gira') B.arrivata(); else if (S.f === 'prepara') S.f = 'esito'; else if (S.f !== 'esito') S.f = seme ? 'puntate' : 'esito'; /* senza il seme promesso la mano non si può finire: se ne apre una nuova, le fiches puntate restano a chi le ha messe */ nl = S.o.filter(x => x[0] === 'l').length; }
  return B;
}

/** Controllo che ogni telefono fa da solo: il seme svelato è quello promesso prima delle puntate, e il numero esce da lì. */
export async function verifica(codice, g, promessa, mioId, mioSeme) {
  if (!g || !promessa) return null; if (await impronta(codice, g.m, g.x) !== promessa || await estrai(codice, g.m, g.x, g.y) !== g.n) return false;
  return !mioSeme || !g.y[mioId] || g.y[mioId] === mioSeme;
}
export { dado };
