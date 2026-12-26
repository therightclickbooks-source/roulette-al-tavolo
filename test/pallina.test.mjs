import test from 'node:test'; import assert from 'node:assert/strict'; import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:new URL('../vendor/three.module.min.js','${import.meta.url}').href,shortCircuit:true}:n(s,c)}`));
const { traiettoria } = await import('../js/cilindro.js'); const { CILINDRO } = await import('../js/regole.js');
test('la pallina finisce sempre nella casella del numero sorteggiato, senza scatti', () => {
  for (let k = 0; k < 740; k++) {
    const n = k % 37, c = traiettoria(n, 's' + k, 1.1, k * .37, .32), z = c.leggi(c.fine), P = 2 * Math.PI / 37;
    const rel = (((z.a - z.rot) / -P) % 37 + 37) % 37; assert.equal(CILINDRO[Math.round(rel) % 37], n);
    assert.ok(Math.abs((((c.leggi(0).a - 1.1) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) < 1e-6, 'parte dalla mano');
    let p = c.leggi(0); for (let t = 1 / 120; t < c.fine; t += 1 / 120) { const q = c.leggi(t); assert.ok(Math.hypot(q.r * Math.sin(q.a) - p.r * Math.sin(p.a), q.y - p.y, q.r * Math.cos(q.a) - p.r * Math.cos(p.a)) < .62, `scatto a ${t} in ${k}`); assert.ok(q.a - p.a < .35); p = q; }
  }
});
