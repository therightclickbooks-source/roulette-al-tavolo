import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/regole.js';
test('cilindro e colori', () => {
  assert.equal(new Set(R.CILINDRO).size, 37);
  assert.equal(R.CILINDRO.filter(n => R.colore(n) === 'rosso').length, 18);
  for (let i = 1; i < 36; i++) assert.notEqual(R.colore(R.CILINDRO[i]), R.colore(R.CILINDRO[i + 1])); // sul cilindro i colori si alternano
});
test('posti: quanti e quanto pagano', () => {
  const c = {}; for (const p of R.POSTI.values()) { c[p.numeri.length] = (c[p.numeri.length] || 0) + 1; assert.ok(Number.isInteger(p.paga)); }
  assert.deepEqual(c, { 1: 37, 2: 60, 3: 14, 4: 23, 6: 11, 12: 6, 18: 6 });
  assert.equal(R.POSTI.get('17').paga, 35); assert.equal(R.POSTI.get('17-20').paga, 17); assert.equal(R.POSTI.get('r').paga, 1);
});
test('ogni posto si ritrova toccando il suo centro', () => { for (const p of R.POSTI.values()) assert.equal(R.postoIn(p.u, p.v)?.id, p.id, p.id); });
test('ogni posto ha lo stesso vantaggio del banco, 1/37', () => {
  for (const p of R.POSTI.values()) { let s = 0; for (let n = 0; n < 37; n++) s += R.incasso({ [p.id]: 1 }, n); assert.equal(s, 36, p.id); }
});
test('incasso e pulizia', () => {
  assert.equal(R.incasso({ 17: 10, r: 20, '17-20': 5 }, 17), 360 + 90); assert.equal(R.incasso({ r: 20 }, 0), 0);
  assert.deepEqual(R.pulisci({ 17: 5, zz: 3, 18: -2, 19: 1.5, r: 100 }, 50), { 17: 5 });
});
test('sorteggio: ripetibile, uniforme e senza puntate', async () => {
  assert.equal(await R.estrai('T', 1, 'a', { x: '1', y: '2' }), await R.estrai('T', 1, 'a', { y: '2', x: '1' }));
  assert.ok(R.estrai.length <= 3 && !/puntat/.test(R.estrai.toString().split('\n').slice(1).join('\n').replace(/\/\/.*/g, '')));
  const N = 74000, c = Array(37).fill(0); for (let i = 0; i < N; i++) c[await R.estrai('T', i, 'seme')]++;
  const chi = c.reduce((s, x) => s + (x - N / 37) ** 2 / (N / 37), 0); console.log('chi quadro', chi.toFixed(1), '(36 gradi, soglia 99,9% = 68)'); assert.ok(chi < 68);
});
