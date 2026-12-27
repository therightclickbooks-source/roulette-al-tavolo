// Il telefono si gira: i numeri del tappeto devono restare dritti. node test/gira.mjs [cartella per le foto]
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import { sito } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), s = await sito(0), out = process.argv[2];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errori = []; p.on('pageerror', e => errori.push(e.message));
try {
  await p.goto(`http://localhost:${s.address().port}/?server=ws://localhost:1`); await p.waitForSelector('#scelte:not([hidden])', { timeout: 60000 }); await p.evaluate(() => ROULETTE.S3.ferma());
  for (const [w, h, atteso] of [[390, 844, 'verticale'], [844, 390, 'orizzontale'], [390, 844, 'verticale'], [1280, 720, 'orizzontale']]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => ROULETTE.S3.stampato), atteso, `${w}x${h}`); console.log('ok', w + 'x' + h, atteso);
    if (out) { await p.evaluate(() => { const S = ROULETTE.S3; document.getElementById('ingresso').hidden = true; document.getElementById('velo').hidden = true; S.inquadra('tavolo', .01); for (let i = 0; i < 40; i++) S.passo(.05); S.disegna(); }); await p.screenshot({ path: `${out}-${w}x${h}.png` }); }
  }
  assert.deepEqual(errori, []); console.log('tutto a posto');
} catch (e) { console.log('NON OK', e.message.split('\n')[0]); process.exitCode = 1; } finally { await b.close(); process.exit(); }
