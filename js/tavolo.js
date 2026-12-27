// Il tavolo: tappeto stampato, bordo in pelle, fiches, segnaposto dei giocatori, segnale sul numero vincente.
import * as T from 'three';
import { POSTI, casella, colore, FASCIA, postoIn, GETTONI } from './regole.js';
import { STILE } from './stili.js';

export const X0 = -.35, CU = 1.05, Z0 = -3.15, CV = 1.2;
export const inX = u => X0 + u * CU, inZ = v => Z0 + v * CV;
export const TAPPETO = { x0: inX(-1), x1: inX(13), z0: inZ(0), z1: inZ(3 + 2 * FASCIA) };
const TX = 1.25, LX = 12.65, LZ = 4.65; // centro e mezze misure del piano
export const COLORI = [
  ['Bianco', '#e8edf2', '#1f3346'], ['Rosso', '#c21f2c', '#fff'], ['Blu', '#1f55b5', '#fff'], ['Giallo', '#eebb1c', '#3b2a00'], ['Viola', '#7b35a8', '#fff'], ['Arancio', '#ea6a16', '#fff'],
  ['Celeste', '#59b7e6', '#06283a'], ['Nero', '#26242a', '#fff'], ['Rosa', '#ee86b0', '#4a0d28'], ['Marrone', '#7c4a2a', '#fff'], ['Turchese', '#12a39a', '#fff'], ['Grigio', '#8f959d', '#111'],
];
export const RF = .275, HF = .066;

/** Il punto dove si posa la fiche per coprire più numeri. */
function segno(c, p, inPiedi) {
  const n = p.numeri.length; c.beginPath();
  if (n === 2) { const [a, b] = inPiedi ? [.1, .25] : [.25, .1]; c.moveTo(-a, 0); c.lineTo(0, -b); c.lineTo(a, 0); c.lineTo(0, b); c.closePath(); c.fillStyle = STILE.oro; }
  else if (n === 4) { c.arc(0, 0, .125, 0, 7); c.fillStyle = STILE.quattro; }
  else if (n === 3) { c.moveTo(-.12, .02); c.lineTo(.12, .02); c.lineTo(0, -.15); c.closePath(); c.fillStyle = STILE.oro; }
  else { c.moveTo(-.2, .02); c.lineTo(0, .02); c.lineTo(-.1, -.14); c.closePath(); c.moveTo(0, .02); c.lineTo(.2, .02); c.lineTo(.1, -.14); c.closePath(); c.fillStyle = STILE.oro; }
  c.fill(); c.lineWidth = .02; c.strokeStyle = '#07301f'; c.stroke();
}
/** Stampa una zona del panno, larga `lato` pixel. Il riquadro dei numeri ha una stampa sua, molto più fitta di quella del resto. */
function stampa(verticale, [x0, x1, z0, z1], lato) {
  const K = lato / (x1 - x0), cv = document.createElement('canvas'); cv.width = lato; cv.height = Math.round((z1 - z0) * K); const c = cv.getContext('2d'), P = STILE;
  c.scale(K, K); c.translate(-x0, -z0);
  const s = c.createRadialGradient(2, -1, 1, 2, -1, 14); P.panno.forEach((x, i) => s.addColorStop(i / 2, x)); c.fillStyle = s; c.fillRect(TX - LX, -LZ, 2 * LX, 2 * LZ);
  let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  { // il pelo del panno: grana finissima, che si vede solo da vicino
    const g = document.createElement('canvas'), d = g.getContext('2d'); g.width = g.height = 256; for (let i = 0; i < 9000; i++) { d.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; const a = r() < .5, l = 1 + r() * 4; d.fillRect(r() * 256, r() * 256, a ? l : 1, a ? 1 : l); }
    c.save(); c.setTransform(K / 250, 0, 0, K / 250, 0, 0); c.fillStyle = c.createPattern(g, 'repeat'); c.fillRect(0, 0, cv.width * 250 / K, cv.height * 250 / K); c.restore();
  }
  const ORO = P.riga, riga = (...p) => { c.beginPath(); p.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](inX(u), inZ(v))); c.stroke(); };
  c.strokeStyle = ORO; c.lineWidth = .05; c.lineJoin = c.lineCap = 'round';
  const V = 3 + FASCIA, W = 3 + 2 * FASCIA;
  c.beginPath(); c.moveTo(inX(0), inZ(0)); c.lineTo(inX(-.62), inZ(0)); c.quadraticCurveTo(inX(-1), inZ(.1), inX(-1), inZ(.75)); c.lineTo(inX(-1), inZ(2.25)); c.quadraticCurveTo(inX(-1), inZ(2.9), inX(-.62), inZ(3)); c.lineTo(inX(0), inZ(3)); c.fillStyle = P.verde; c.fill(); c.stroke();
  for (let i = 0; i <= 12; i++) riga([i, 0], [i, 3]); for (let j = 0; j <= 3; j++) riga([0, j], [13, j]); riga([13, 0], [13, 3]);
  for (let i = 0; i <= 3; i++) riga([i * 4, 3], [i * 4, V]); riga([0, V], [12, V]); for (let i = 0; i <= 6; i++) riga([i * 2, V], [i * 2, W]); riga([0, W], [12, W]);
  const scritta = (t, u, v, px, tinta = '#ffffff', peso = 700, fam = 'Bodoni, serif') => { c.save(); c.translate(inX(u), inZ(v)); if (verticale) c.rotate(-Math.PI / 2); c.scale(px / 100, px / 100); c.fillStyle = tinta; c.font = `${peso} 100px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 5); c.restore(); };
  for (let n = 1; n <= 36; n++) {
    const k = casella(n), x = inX(k.u), z = inZ(k.v); c.save(); c.translate(x, z); c.beginPath(); c.ellipse(0, 0, .37, .44, 0, 0, 7); c.fillStyle = colore(n) === 'rosso' ? P.rosso : P.nero; c.fill(); c.lineWidth = .02; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); c.restore();
    scritta(n, k.u, k.v, .52);
  }
  scritta('0', -.5, 1.5, .78);
  ['c3', 'c2', 'c1'].forEach((_, i) => scritta('×3', 12.5, .5 + i, .44, P.oro, 800, 'Figtree, sans-serif'));
  // le parole del tappeto alla francese, come nelle sale: si leggono sempre lungo il tavolo
  const parola = (t, u, v, px, peso = 600, tinta = '#ffffff', fam = 'Bodoni, serif') => { c.save(); c.translate(inX(u), inZ(v)); c.scale(px / 100, px / 100); c.fillStyle = tinta; c.font = `${peso} 100px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 5); c.restore(); };
  ['1re douzaine', '2e douzaine', '3e douzaine'].forEach((t, i) => { parola(t, 1.72 + 4 * i, 3 + FASCIA / 2, .46); parola('×3', 3.55 + 4 * i, 3 + FASCIA / 2, .37, 800, P.oro, 'Figtree, sans-serif'); });
  [['Manque', '1–18'], ['Pair'], null, null, ['Impair'], ['Passe', '19–36']].forEach((t, i) => {
    const u = 1 + 2 * i, v = 3 + 1.5 * FASCIA; parola('×2', u + .71, v, .34, 800, P.oro, 'Figtree, sans-serif'); if (t) { parola(t[0], u - .27, v - (t[1] ? .1 : 0), .33); if (t[1]) parola(t[1], u - .27, v + .22, .25); return; }
    c.beginPath(); const x = inX(u - .2), z = inZ(v), a = .56, b = .3; c.moveTo(x - a, z); c.lineTo(x, z - b); c.lineTo(x + a, z); c.lineTo(x, z + b); c.closePath(); c.fillStyle = i === 2 ? P.rosso : P.nero; c.fill(); c.lineWidth = .02; c.strokeStyle = ORO; c.stroke();
  });
  // i punti sulle righe: losanga = due numeri, tondo = quattro, triangolo sul bordo = tre, doppio triangolo = sei
  for (const p of POSTI.values()) { const n = p.numeri.length; if (n < 2 || n > 6) continue; c.save(); c.translate(inX(p.u), inZ(p.v)); segno(c, p, Number.isInteger(p.u)); c.restore(); }
  // legenda stampata, con i nomi che si usano al tavolo
  const VOCI = [['Plein', '×36', 1], ['Cheval', '×18', 2], ['Transversale', '×12', 3], ['Carré', '×9', 4], ['Sixain', '×6', 6]], LK = .0031; c.font = '600 100px Bodoni, serif'; const largo = VOCI.map(([t, m]) => .5 + (c.measureText(t).width + c.measureText(' ' + m).width) * LK), vuoto = (12 * CU - largo.reduce((a, b) => a + b, 0)) / (VOCI.length - 1); let x = inX(0); const y = 2.74;
  VOCI.forEach(([t, m, n], i) => { c.save(); c.translate(x + .18, y); if (n === 1) { c.beginPath(); c.ellipse(0, 0, .15, .18, 0, 0, 7); c.fillStyle = P.rosso; c.fill(); c.lineWidth = .02; c.strokeStyle = ORO; c.stroke(); } else segno(c, { numeri: { length: n } }, false); c.restore(); c.save(); c.translate(x + .46, y + .1); c.scale(LK, LK); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = '600 100px Bodoni, serif'; c.fillStyle = '#ffffff'; c.fillText(t, 0, 0); const w = c.measureText(t + ' ').width; c.font = '800 88px Figtree, sans-serif'; c.fillStyle = P.oro; c.fillText(m, w, 0); c.restore(); x += largo[i] + vuoto; });
  c.save(); c.translate(inX(-1.15), 4.02); c.scale(.0021, .0021); c.fillStyle = 'rgba(255,255,255,.72)'; c.font = '500 100px Bodoni, serif'; c.textAlign = 'center'; c.fillText('Fiches virtuali,', 0, 0); c.fillText('senza valore in denaro', 0, 125); c.restore();
  c.strokeStyle = 'rgba(233,192,99,.55)'; c.lineWidth = .02; c.strokeRect(TX - LX + .5, -LZ + .5, 2 * LX - 1, 2 * LZ - 1);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t;
}
/** Legge la figura un filo più nitida di come farebbe da sola la scheda grafica. */
export const nitido = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -.6 )')); }; m.customProgramCacheKey = () => 'nitido'; return m; };
const rettangolo = (P, x, z, r) => { P.moveTo(-x + r, -z); P.lineTo(x - r, -z); P.absarc(x - r, -z + r, r, -Math.PI / 2, 0); P.lineTo(x, z - r); P.absarc(x - r, z - r, r, 0, Math.PI / 2); P.lineTo(-x + r, z); P.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI); P.lineTo(-x, -z + r); P.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5); return P; };

export function creaTavolo(tex) {
  const g = new T.Group();
  const ripeti = (t, a, b) => { t = t.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(a, b); t.needsUpdate = true; return t; };
  const panno = new T.MeshStandardMaterial({ roughness: .96, normalMap: ripeti(tex.pannoN, 11, 4), normalScale: new T.Vector2(.5, .5), envMapIntensity: .55 });
  // il riquadro dei numeri: stessa stoffa, trama continua, stampa più fitta
  const TUTTO = [TX - LX, TX + LX, -LZ, LZ], NUMERI = [TAPPETO.x0 - .12, TAPPETO.x1 + .12, TAPPETO.z0 - .12, 3.05], [a0, a1, b0, b1] = NUMERI, fine = panno.clone(); fine.normalMap = ripeti(tex.pannoN, 11 * (a1 - a0) / (2 * LX), 4 * (b1 - b0) / (2 * LZ)); fine.normalMap.offset.set(11 * (a0 - TX + LX) / (2 * LX), 4 * (LZ - b1) / (2 * LZ)); fine.polygonOffset = true; fine.polygonOffsetFactor = fine.polygonOffsetUnits = -1; nitido(fine);
  const riquadro = new T.Mesh(new T.PlaneGeometry(a1 - a0, b1 - b0), fine); riquadro.rotation.x = -Math.PI / 2; riquadro.position.set((a0 + a1) / 2, .002, (b0 + b1) / 2); riquadro.receiveShadow = true; riquadro.renderOrder = -1; g.add(riquadro);
  const orienta = v => { for (const [m, z, l] of [[panno, TUTTO, 3072], [fine, NUMERI, tex.grande ? 5120 : 4096]]) { m.map?.dispose(); m.map = stampa(v, z, l); m.needsUpdate = true; } }; orienta(false);
  const piano = new T.Mesh(new T.PlaneGeometry(2 * LX, 2 * LZ), panno); piano.rotation.x = -Math.PI / 2; piano.position.x = TX; piano.receiveShadow = true; g.add(piano);
  const cornice = (est, int, r, prof, smusso, mat, y) => {
    const s = rettangolo(new T.Shape(), LX + est, LZ + est, r + est); if (int != null) s.holes.push(rettangolo(new T.Path(), LX + int, LZ + int, Math.max(.05, r + int)));
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: !!smusso, bevelThickness: smusso, bevelSize: smusso, bevelSegments: 8, curveSegments: 24 }), mat); m.rotation.x = -Math.PI / 2; m.position.set(TX, y, 0); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const pelle = new T.MeshPhysicalMaterial({ color: STILE.pelle, roughness: .5, normalMap: ripeti(tex.pelleN, .32, .32), normalScale: new T.Vector2(.9, .9), clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .9 });
  const legno = new T.MeshPhysicalMaterial({ map: ripeti(tex.legno, .12, .12), color: STILE.legno, roughness: .4, clearcoat: 1, clearcoatRoughness: .1 });
  const ottone = new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .22, envMapIntensity: 1.4 });
  cornice(.62, .3, .5, .16, .26, pelle, .05); cornice(.04, -.03, .3, .05, 0, ottone, -.01); cornice(.8, null, .5, 1.5, .08, legno, -1.75); cornice(.9, .7, .5, .06, .02, ottone, -.45);
  const gamba = new T.LatheGeometry([[0, 0], [2.2, 0], [2.3, .06], [2.3, .2], [2.2, .28], [1.4, .5], [.9, 1.4], [1.15, 3.2], [.8, 4.8], [1.5, 6]].map(p => new T.Vector2(...p)), 48);
  for (const x of [-6, 8.5]) { const m = new T.Mesh(gamba, legno); m.position.set(x, -7.8, 0); m.castShadow = true; g.add(m); }

  // ── fiches ──
  const corpi = {}, lati = {}, facce = new Map(), fiches = new T.Group(); g.add(fiches);
  const lato = i => lati[i] ||= (() => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const c = cv.getContext('2d'), [, a] = COLORI[i], b = i ? '#ffffff' : '#8c2030'; c.scale(2, 2); c.fillStyle = a; c.fillRect(0, 0, 512, 32);
    for (let k = 0; k < 8; k++) { c.fillStyle = b; c.fillRect(k * 64 + 4, 0, 26, 32); c.fillStyle = a; c.fillRect(k * 64 + 13, 0, 8, 32); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return new T.MeshPhysicalMaterial({ map: t, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 });
  })();
  const faccia = (i, val) => {
    const k = i + '|' + val; if (facce.has(k)) return facce.get(k); if (facce.size > 160) { for (const m of facce.values()) { m.map.dispose(); m.dispose(); } facce.clear(); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 384; const c = cv.getContext('2d'), [, a, sc] = COLORI[i], b = i ? '#ffffff' : '#8c2030'; c.scale(2, 2); c.translate(96, 96);
    c.fillStyle = a; c.beginPath(); c.arc(0, 0, 96, 0, 7); c.fill();
    for (let j = 0; j < 8; j++) { c.save(); c.rotate(j * Math.PI / 4 + .13); c.fillStyle = b; c.fillRect(-16, -96, 32, 22); c.fillStyle = a; c.fillRect(-5, -96, 10, 22); c.restore(); }
    c.strokeStyle = b; c.lineWidth = 3; c.setLineDash([9, 6]); c.beginPath(); c.arc(0, 0, 66, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = i ? '#f4f6f8' : '#ffffff'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.stroke();
    const t = val == null ? '' : val >= 10000 ? Math.floor(val / 1000) + 'k' : String(val); c.fillStyle = '#1c1210'; c.font = `800 ${[62, 62, 58, 44, 36][t.length] || 30}px Figtree, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 3);
    const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; const m = new T.MeshPhysicalMaterial({ map: x, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }); facce.set(k, m); return m;
  };
  const corpo = n => corpi[n] ||= (() => { // n fiches impilate, appena storte come quando si posano a mano
    const u = new T.LatheGeometry([[.2, 0], [RF - .01, 0], [RF, .01], [RF, HF - .01], [RF - .01, HF], [.2, HF]].map(p => new T.Vector2(...p)), 40), P = u.attributes.position, N = u.attributes.normal, U = u.attributes.uv, I = u.index, pos = [], nor = [], uv = [], ind = [];
    let q = 11 + n; const r = () => (q = q * 16807 % 2147483647) / 2147483647 - .5;
    for (let k = 0; k < n; k++) { const dx = k ? r() * .03 : 0, dz = k ? r() * .03 : 0, a = r() * 6, base = k * P.count; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + dx, P.getY(i) + k * HF, P.getZ(i) + dz); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U.getX(i) + a, U.getY(i)); } for (let i = 0; i < I.count; i++) ind.push(I.getX(i) + base); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setIndex(ind); return o;
  })();
  const disco = new T.CircleGeometry(RF - .008, 40); disco.rotateX(-Math.PI / 2);
  const quante = v => { let n = 0; for (const x of [...GETTONI].reverse()) { n += Math.floor(v / x); v %= x; } return Math.max(1, Math.min(12, n)); };
  function pila(col, val, n = quante(val)) {
    const o = new T.Group(), a = new T.Mesh(corpo(n), lato(col)), b = new T.Mesh(disco, faccia(col, val)); a.castShadow = a.receiveShadow = b.receiveShadow = true; b.position.y = n * HF + .002; b.name = 'faccia'; o.add(a, b); o.userData = { n, val, col }; return o;
  }
  // la cassa del banco: pile ordinate per colore davanti alla croupier
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const p = pila([0, 1, 2, 3, 4, 5, 6, 8, 10, 7, 9, 11][i], null, 12), o = p.clone(); p.position.set(3.35 + i * .68, 0, -3.72 - j * .56); g.add(p); if (j) { o.position.set(3.35 + i * .68, 12 * HF, -4.28); g.add(o); } }
  // il tabellone degli ultimi numeri, accanto al cilindro
  const cs = document.createElement('canvas'); cs.width = 320; cs.height = 720; const ts = new T.CanvasTexture(cs); ts.colorSpace = T.SRGBColorSpace; ts.anisotropy = 8;
  const torre = new T.Group(), telaio = new T.Mesh(new T.BoxGeometry(2.06, 4.4, .22), ottone), vetroT = new T.Mesh(new T.PlaneGeometry(1.88, 4.23), new T.MeshBasicMaterial({ map: ts, toneMapped: false })), piede = new T.Mesh(new T.CylinderGeometry(.09, .09, 10, 20), ottone), base = new T.Mesh(new T.CylinderGeometry(.62, .7, .12, 36), ottone);
  vetroT.position.z = .115; telaio.position.y = vetroT.position.y = 3.6; piede.position.y = -3; base.position.y = -7.8; torre.add(telaio, vetroT, piede, base); torre.traverse(o => { o.castShadow = o.isMesh; }); torre.position.set(-10.2, .3, -6.9); torre.rotation.y = .42; g.add(torre);
  function storico(z) {
    const c = cs.getContext('2d'), T3 = { rosso: '#ff5a52', nero: '#ffffff', verde: '#54d68c' }; c.fillStyle = '#0c0f0d'; c.fillRect(0, 0, 320, 720); c.textBaseline = 'middle'; c.textAlign = 'center';
    if (z.length) { c.fillStyle = z[0] === 0 ? STILE.verde : colore(z[0]) === 'rosso' ? STILE.rosso : '#2a282c'; c.fillRect(16, 16, 288, 168); c.fillStyle = '#fff'; c.font = '700 150px Bodoni, serif'; c.fillText(z[0], 160, 108); } else { c.fillStyle = STILE.oro; c.font = '600 54px Bodoni, serif'; c.fillText('Roulette', 160, 80); c.font = '500 40px Bodoni, serif'; c.fillText('Européenne', 160, 134); }
    c.font = '700 58px Bodoni, serif'; z.slice(1, 9).forEach((n, i) => { c.fillStyle = T3[colore(n)]; c.fillText(n, n === 0 ? 160 : colore(n) === 'rosso' ? 236 : 84, 232 + i * 62); }); ts.needsUpdate = true;
  }
  storico([]);
  const inMano = new Map(); // "giocatore|posto" → pila sul tappeto
  let anime = []; const anima = (durata, f, ritardo = 0, dopo) => anime.push({ t: -ritardo, d: durata, f, dopo });
  const liscia = x => x * x * (3 - 2 * x), BANCO = new T.Vector3(-1.2, 0, -4.1);
  let ruota = 0; const orientaFacce = v => { ruota = v ? Math.PI / 2 : 0; fiches.traverse(o => { if (o.name === 'faccia') o.rotation.y = ruota; }); };

  /** lista: [{ id, c: colore, p: puntate }] */
  function puntate(lista, suona) {
    const vivi = new Set(), sul = {}; for (const g of lista) for (const k of Object.keys(g.p)) (sul[k] ||= []).push(g.id);
    for (const g of lista) for (const [k, val] of Object.entries(g.p)) {
      const p = POSTI.get(k); if (!p) continue; const ch = g.id + '|' + k, m = sul[k].length, i = sul[k].indexOf(g.id), a = i / m * Math.PI * 2 + .5, r = m > 1 ? Math.min(.31, .2 + m * .025) : 0;
      const x = inX(p.u) + Math.cos(a) * r, z = inZ(p.v) + Math.sin(a) * r; vivi.add(ch); let o = inMano.get(ch);
      if (o && (o.userData.val !== val || o.userData.col !== g.c)) { fiches.remove(o); o = null; }
      if (!o) { o = pila(g.c, val); o.children[1].rotation.y = ruota; fiches.add(o); inMano.set(ch, o); const e = o; suona?.(); anima(.24, s => { e.position.y = (1 - s * s) * 1.1; }); }
      o.position.x = x; o.position.z = z; o.scale.setScalar(m > 2 ? .82 : 1);
    }
    for (const [ch, o] of inMano) if (!vivi.has(ch)) { inMano.delete(ch); const y = o.position.y; anima(.18, s => { o.position.y = y + s * .8; o.scale.setScalar(1 - s * .9); }, 0, () => fiches.remove(o)); }
  }
  /** Il banco ritira le perdenti e paga le vincenti. pagamenti: [{ id, k, vinto }] */
  function regola(numero, lista, pagamenti, suona) {
    let i = 0;
    for (const [ch, o] of inMano) { const k = ch.slice(ch.indexOf('|') + 1); if (POSTI.get(k)?.numeri.includes(numero)) continue; inMano.delete(ch); const da = o.position.clone(), rit = .02 * i++; anima(.75, s => { const e = liscia(s); o.position.lerpVectors(da, BANCO, e); o.position.y = .02 + Math.sin(e * Math.PI) * .12; }, rit, () => fiches.remove(o)); }
    if (i) suona?.('ritira');
    pagamenti.forEach((p, j) => {
      const posta = inMano.get(p.id + '|' + p.k), g = lista.find(x => x.id === p.id); if (!posta || !g) return; const o = pila(g.c, p.vinto); o.children[1].rotation.y = ruota; o.visible = false; fiches.add(o); inMano.set(`+${p.id}|${p.k}|v`, o);
      const a = posta.position.clone().add(new T.Vector3(ruota ? 0 : RF * 2.1, 0, ruota ? -RF * 2.1 : 0)); anima(.8, s => { o.visible = true; const e = liscia(s); o.position.lerpVectors(BANCO, a, e); o.position.y = Math.sin(e * Math.PI) * .5; if (s === 1) suona?.('paga'); }, 1.1 + j * .16);
    });
    return 1.1 + pagamenti.length * .16 + .9;
  }
  function ritiraTutto() { for (const [ch, o] of inMano) { inMano.delete(ch); const da = o.position.clone(); anima(.6, s => { o.position.set(da.x, da.y + s * .1, da.z + s * s * 5); o.scale.setScalar(1 - s * .5); }, 0, () => fiches.remove(o)); } }

  // ── segnale sul numero uscito ──
  const vetro = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, transmission: 0, transparent: true, opacity: .42, clearcoat: 1, envMapIntensity: 2 });
  const segnale = new T.Group(); segnale.add(new T.Mesh(new T.LatheGeometry([[.1, 0], [.17, .01], [.17, .06], [.12, .1], [.08, .12]].map(p => new T.Vector2(...p)), 40), ottone), new T.Mesh(new T.LatheGeometry([[.08, .12], [.15, .22], [.17, .38], [.12, .52], [.05, .58], [0, .59]].map(p => new T.Vector2(...p)), 40), vetro), new T.Mesh(new T.SphereGeometry(.055, 24, 16), ottone));
  segnale.children[2].position.y = .63; segnale.traverse(o => { o.castShadow = o.isMesh && o.material !== vetro; }); segnale.visible = false; g.add(segnale);
  function segna(n) { if (n == null) { segnale.visible = false; return; } const k = casella(n), f = [...inMano.keys()].some(x => x.endsWith('|' + n)) ? .32 : 0; segnale.position.set(inX(k.u) - f, 2, inZ(k.v) - f); segnale.visible = true; anima(.5, s => { segnale.position.y = 2 * (1 - s * s); }); }

  // ── luce sui numeri coperti da una puntata, e fiche "fantasma" sotto il dito ──
  const luci = {}, matBuio = new T.MeshBasicMaterial({ color: STILE.nero, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), matLuce = new T.MeshBasicMaterial({ color: STILE.due, transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (let n = 0; n <= 36; n++) { // chi vince ha una cornice accesa, gli altri si scuriscono
    const k = casella(n), w = CU / 2 - .02, h = (n ? 1 : 3) * CV / 2 - .02, f = new T.Shape([[-w, -h], [w, -h], [w, h], [-w, h]].map(p => new T.Vector2(...p))); f.holes.push(new T.Path([[-w + .085, -h + .085], [w - .085, -h + .085], [w - .085, h - .085], [-w + .085, h - .085]].map(p => new T.Vector2(...p)))); const si = new T.Mesh(new T.ShapeGeometry(f), matLuce), no = new T.Mesh(new T.PlaneGeometry(2 * w - .03, 2 * h - .03), matBuio);
    for (const m of [si, no]) { m.rotation.x = -Math.PI / 2; m.position.set(inX(k.u), .004, inZ(k.v)); m.visible = false; g.add(m); } luci[n] = [si, no]; }
  let fantasma = null;
  function mira(posto, col, val) {
    for (const n in luci) { const si = !!posto && posto.numeri.includes(+n); luci[n][0].visible = si; luci[n][1].visible = !!posto && !si; }
    if (fantasma) { g.remove(fantasma); fantasma = null; }
    if (posto && col != null) { fantasma = pila(col, val, 1); fantasma.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .72; o.castShadow = false; } }); fantasma.children[1].rotation.y = ruota; fantasma.position.set(inX(posto.u), .5, inZ(posto.v)); g.add(fantasma); }
  }

  // ── segnaposto dei giocatori: targhetta con avatar, nome e fiches, più le pile davanti ──
  const targhe = new Map(), cornTarga = new T.BoxGeometry(1.72, 1.02, .05), piano2 = new T.PlaneGeometry(1.64, .94);
  function posti(lista) { // [{ id, nome, saldo, c, img, attivo }]
    for (const [id, t] of targhe) if (!lista.some(g => g.id === id)) { g.remove(t.o); targhe.delete(id); }
    const n = lista.length, passo = Math.min(2.6, 14.2 / Math.max(1, n)), k = Math.min(1, passo / 2.1);
    lista.forEach((q, i) => {
      let t = targhe.get(q.id); if (!t) { const o = new T.Group(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 294; const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; const c = new T.Mesh(cornTarga, ottone), p = new T.Mesh(piano2, new T.MeshStandardMaterial({ map: x, roughness: .6 })); p.position.z = .027; c.castShadow = true; const l = new T.Group(); l.add(c, p); l.position.y = .42; l.rotation.x = -.95; o.add(l); t = { o, cv, x, firma: '', pile: new T.Group() }; o.add(t.pile); g.add(o); targhe.set(q.id, t); }
      t.o.position.set(inX(6.2) + (i - (n - 1) / 2) * passo, 0, 3.62); t.o.scale.setScalar(k);
      const firma = [q.nome, q.saldo, q.c, q.attivo, !!q.img, q.av].join('|'); if (firma === t.firma) return; t.firma = firma;
      const c = t.cv.getContext('2d'), [, a] = COLORI[q.c]; c.fillStyle = q.attivo ? '#ffffff' : '#e8edf2'; c.fillRect(0, 0, 512, 294); c.fillStyle = a; c.fillRect(0, 0, 200, 294); if (q.img) c.drawImage(q.img, 0, 47, 200, 247);
      c.fillStyle = '#2a1013'; c.textBaseline = 'alphabetic'; let px = 54; do c.font = `700 ${px}px Figtree, sans-serif`; while (c.measureText(q.nome).width > 284 && (px -= 3) > 22); c.fillText(q.nome, 214, 104); c.font = '800 76px Figtree, sans-serif'; const s = q.saldo.toLocaleString('it-IT'); if (c.measureText(s).width > 284) c.font = '800 52px Figtree, sans-serif'; c.fillText(s, 214, 200); c.font = '600 34px Figtree, sans-serif'; c.fillStyle = 'rgba(42,16,19,.65)'; c.fillText('fiches', 214, 248); t.x.needsUpdate = true;
      t.pile.clear(); let f = Math.min(36, Math.ceil(Math.sqrt(q.saldo) * .8)); for (let j = 0; f > 0 && j < 3; j++, f -= 12) { const p = pila(q.c, null, Math.min(12, f)); p.position.set(1.17 + (j === 1 ? .3 : 0), 0, .42 - j * .5); t.pile.add(p); }
    });
  }

  return Object.assign(g, {
    fiches: { storico, puntate, regola, ritiraTutto, segna, mira, posti, orienta(v) { orienta(v); orientaFacce(v); }, dove: p => postoIn((p.x - X0) / CU, (p.z - Z0) / CV) },
    passo(dt) { const a = anime; anime = []; for (const e of a) { e.t += dt; if (e.t < 0) { anime.push(e); continue; } const s = Math.min(1, e.t / e.d); e.f(s); if (s < 1) anime.push(e); else e.dopo?.(); } },
  });
}
