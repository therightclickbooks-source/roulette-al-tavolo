import test from 'node:test'; import assert from 'node:assert/strict';
import { creaBanco } from '../js/banco.js'; import { guida, richieste, pronti } from '../js/guida.js';
const vista = (T, o) => guida({ T, banco: true, id: null, puntato: 0, resta: 0, gettone: 5, occupata: false, ...o }), attesa = () => Promise.resolve();
test('al banco: invita, fai entrare, dai le fiches, gira', async () => {
  const b = creaBanco({ codice: 'X', cambia() {}, attesa }); await b.nuovaMano(); let v = vista(b.S); assert.equal(v.ora, 0); assert.ok(v.invita); assert.equal(v.tasto, undefined);
  b.ricevi('a', { n: 'Anna' }); v = vista(b.S); assert.equal(v.ora, 1); assert.equal(richieste(b.S)[0].tipo, 'bussa');
  b.ammetti('a'); v = vista(b.S); assert.equal(v.ora, 2); assert.equal(richieste(b.S)[0].tipo, 'nuovo'); assert.equal(v.tasto, undefined);
  b.ricevi('a', { n: 'Anna', q: [1, 200] }); assert.deepEqual([richieste(b.S)[0].tipo, richieste(b.S)[0].q, richieste(b.S).length], ['chiede', 200, 1]);
  b.carica('a', 200); v = vista(b.S); assert.equal(richieste(b.S).length, 0); assert.equal(v.tasto.nome, 'Gira'); assert.ok(v.tasto.quieto); assert.match(v.testo, /0 su 1/);
  b.ricevi('a', { n: 'Anna', m: b.S.m, p: { 17: 5 }, k: 1 }); v = vista(b.S); assert.deepEqual(pronti(b.S), [1, 1]); assert.equal(v.titolo, 'Tutti pronti'); assert.ok(v.tasto.forte);
  b.ricevi('a', { n: 'Anna', m: b.S.m, p: { 17: 10 } }); assert.deepEqual(pronti(b.S), [0, 1]);
  b.ricevi('a', { n: 'Anna', m: b.S.m, p: { 17: 10 }, k: 1 }); await b.gira(); v = vista(b.S); assert.equal(v.ora, 1); assert.equal(v.tasto, undefined); b.arrivata(); v = vista(b.S); assert.equal(v.tasto.nome, 'Nuova mano'); await b.nuovaMano(); assert.deepEqual(pronti(b.S), [0, 1]); // ogni mano riparte da capo
});
test('a chi gioca: una cosa sola da fare in ogni momento', async () => {
  const b = creaBanco({ codice: 'X', cambia() {}, attesa }); await b.nuovaMano(); b.ricevi('a', { n: 'Anna' }); b.ammetti('a'); const io = o => vista(b.S, { banco: false, id: 'a', ...o });
  assert.ok(io().quante); assert.equal(io().passi.length, 4); assert.ok(io({ richiesta: 200 }).aspetta); assert.equal(io({ richiesta: 200 }).quante, undefined); b.carica('a', 200);
  assert.equal(io().titolo, 'Tocca il tappeto'); assert.equal(io().tasto, undefined); assert.ok(io().salta); assert.equal(io({ puntato: 5 }).tasto.f, 'pronto'); assert.ok(io({ puntato: 5, pronto: true }).cambia); assert.ok(io({ chiede: true }).indietro);
  b.ricevi('a', { n: 'Anna', m: 1, p: { r: 200 } }); await b.gira(); b.arrivata(); const u = b.S.G.a.u, v = io(); assert.equal(v.titolo, u[1] ? 'Hai vinto 200 fiches' : /* perso tutto: il risultato resta, poi le fiches */ v.titolo); if (!u[1]) { assert.ok(v.quante); assert.equal(v.titolo, 'Hai finito le fiches'); assert.equal(v.passi.length, 3); }
});
