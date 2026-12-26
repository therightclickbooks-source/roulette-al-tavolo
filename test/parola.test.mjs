import test from 'node:test'; import assert from 'node:assert/strict';
import { apriChiave, chiudiChiave, pulita } from '../js/parola.js'; import { identita } from '../js/rete.js';
import * as vero from '../js/proprietario.js'; import * as finto from './proprietario-prova.js';
test('la parola giusta apre la chiave, anche scritta con maiuscole, spazi o accenti', async () => {
  const io = await identita(), k = await chiudiChiave('uno-due-tre-perche', io.segreto, 1000); for (const p of ['uno-due-tre-perche', ' Uno due TRE  perché ', 'UNO_DUE_TRE_PERCHE']) assert.deepEqual(await apriChiave(p, k), io.segreto);
  for (const p of ['', 'uno-due-tre', 'uno-due-perche-tre', 'uno-due-tre-perche-x']) assert.equal(await apriChiave(p, k), null); assert.equal(pulita('  Città--Vecchia! '), 'citta-vecchia');
});
test('la parola di prova apre il tavolo di prova', async () => { assert.equal((await identita(await apriChiave('prova sedia lampada fiume', finto.CHIAVE))).codice, finto.TAVOLO); });
test('nel sito vero la chiave del banco è solo cifrata, e la parola di prova non la apre', async () => {
  assert.match(vero.TAVOLO, /^[A-Z2-9]{8}$/); assert.deepEqual(Object.keys(vero.CHIAVE).sort(), ['chiusa', 'giri', 'iv', 'sale']); assert.ok(vero.CHIAVE.giri >= 600000); assert.equal(await apriChiave('prova-sedia-lampada-fiume', vero.CHIAVE), null); assert.notEqual(vero.TAVOLO, finto.TAVOLO);
});
