import test from 'node:test'; import assert from 'node:assert/strict';
import { creaBanco, verifica } from '../js/banco.js'; import { incasso, totale } from '../js/regole.js'; import { identita, idDi } from '../js/rete.js';
const crea = o => { let n = 0; const B = creaBanco({ codice: 'TAVOLO', cambia: () => n++, attesa: async () => {}, ...o }); return B; };
test('nessuno entra, scrive o punta senza essere ammesso; solo il banco dà fiches', async () => {
  const B = crea(); await B.nuovaMano(); B.ricevi('x', { n: 'Ugo', a: '1-1-0-0-0-0-0-0', m: 1, p: { 17: 5 }, s: 9999, c: [[1, 'ciao']] });
  assert.equal(B.S.o.length, 0); assert.ok(B.S.A.x); assert.equal(B.S.ch.length, 0);
  B.ammetti('x'); B.ricevi('x', { n: 'Ugo', m: 1, p: { 17: 5 }, s: 9999 }); assert.equal(B.S.G.x.s, 0); assert.deepEqual(B.S.G.x.p, {}, 'senza fiches non si punta');
  B.carica('x', 100); B.ricevi('x', { n: 'Ugo', m: 1, p: { 17: 60, r: 60 } }); assert.deepEqual(B.S.G.x.p, { 17: 60 }, 'non oltre il saldo');
  assert.equal(B.carica('x', -500), -40, 'non ritira le fiches già puntate'); B.espelli('x'); B.ricevi('x', { n: 'Ugo' }); assert.ok(!B.S.G.x && !B.S.A.x, 'espulso resta fuori');
});
test('mano completa: conti giusti, puntate tardive ignorate, sorteggio verificabile', async () => {
  for (let k = 0; k < 60; k++) {
    const B = crea(); await B.nuovaMano(); for (const id of ['a', 'b']) { B.ricevi(id, { n: id, m: 1 }); B.ammetti(id); B.carica(id, 200); } const l = B.aggiungi('Qui'); B.carica(l, 50); B.punta(l, { r: 50 });
    const P = { a: { 17: 10, r: 40, '1-2': 5 }, b: { d1: 60, n: 60, 0: 5 } }; for (const id in P) B.ricevi(id, { n: id, m: 1, p: P[id] }); const promessa = B.S.h, g = B.gira(); await Promise.resolve();
    while (B.S.f !== 'chiusa') await new Promise(r => setImmediate(r)); B.ricevi('a', { n: 'a', m: 1, p: { 0: 200 }, x: 'ab'.repeat(16) }); await g;
    assert.equal(B.S.f, 'gira'); assert.equal(await verifica('TAVOLO', B.S.g, promessa, 'a', 'ab'.repeat(16)), true); assert.equal(await verifica('TAVOLO', { ...B.S.g, n: (B.S.g.n + 1) % 37 }, promessa), false);
    B.arrivata(); for (const id in P) assert.equal(B.S.G[id].s, 200 - totale(P[id]) + incasso(P[id], B.S.g.n)); assert.equal(B.S.G[l].s, incasso({ r: 50 }, B.S.g.n)); await B.nuovaMano(); assert.equal(B.S.m, 2); assert.deepEqual(B.S.G.a.p, {});
  }
});
test('stesse condizioni, puntate diverse: il numero non cambia', async () => {
  const S0 = crea(); await S0.nuovaMano(); const base = JSON.stringify(S0.salva()), esce = async p => { const B = crea({ salvato: JSON.parse(base) }), l = B.aggiungi('Q'); B.carica(l, 1000); B.punta(l, p); await B.gira(); return B.S.g.n; };
  const n = await esce({}); for (const p of [{ [n]: 1000 }, { r: 500 }, { n: 500 }, { 0: 1 }]) assert.equal(await esce(p), n);
});
test('chat: doppioni scartati, silenziati muti, richiesta di fiches', async () => {
  const B = crea(); B.ricevi('x', { n: 'Ugo' }); B.ammetti('x'); const c = () => B.S.ch.filter(m => m[1] === 'x').length; B.ricevi('x', { n: 'Ugo', c: [[5, ' ciao\u202e ']] }); B.ricevi('x', { n: 'Ugo', c: [[5, 'ciao'], [6, 'due']] }); assert.equal(c(), 2); assert.equal(B.S.ch.find(m => m[1] === 'x')[3], 'ciao');
  B.silenzia('x'); B.ricevi('x', { n: 'Ugo', c: [[7, 'tre']] }); assert.equal(c(), 2); B.ricevi('x', { n: 'Ugo', q: [1, 200] }); assert.equal(B.S.G.x.q, 200); assert.equal(B.S.G.x.s, 0); B.carica('x', 200); assert.equal(B.S.G.x.q, undefined);
});
test('identità: il codice del tavolo dipende dalla chiave e si ritrova', async () => { const a = await identita(), b = await identita(a.segreto), c = await identita(); assert.equal(a.codice, b.codice); assert.notEqual(a.codice, c.codice); assert.equal(await idDi(a.pub), a.id); assert.match(a.codice, /^[A-Z2-9]{8}$/); });
test('chi torna da un altro telefono riprende posto e fiches solo se il banco vuole e il posto è libero', async () => {
  const b = creaBanco({ codice: 'TAVOLO22', cambia() {}, attesa: () => Promise.resolve() }); await b.nuovaMano(); const io = (n, x = {}) => ({ n, a: '1-1-0-0-0-0-0-0', m: b.S.m, p: {}, c: [], ...x });
  b.ricevi('vecchio', io('Giulia')); b.ammetti('vecchio'); b.carica('vecchio', 300); b.ricevi('nuovo', io('giulia')); assert.equal(b.lasciato('nuovo'), null); assert.equal(b.ridai('nuovo', 'vecchio'), false);
  b.ricevi('vecchio', { via: 1 }); assert.equal(b.S.G.vecchio.s, 300); assert.equal(b.lasciato('nuovo'), 'vecchio'); assert.equal(b.ridai('nuovo', 'vecchio'), true); assert.equal(b.S.G.nuovo.s, 300); assert.deepEqual(b.S.o, ['nuovo']); assert.equal(b.S.G.vecchio, undefined);
  b.espelli('nuovo'); b.ricevi('nuovo', io('Giulia')); assert.equal(b.S.A.nuovo, undefined); b.perdona(); b.ricevi('nuovo', io('Giulia')); assert.ok(b.S.A.nuovo);
});
