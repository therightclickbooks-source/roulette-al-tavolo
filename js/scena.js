// La sala: luci, inquadrature e regia. Tiene insieme cilindro, tavolo e croupier.
import { binario } from './binario.js';
import * as T from 'three';
import { RGBELoader } from '../vendor/RGBELoader.js';
import { creaCilindro } from './cilindro.js';
import { creaTavolo, TAPPETO, inX, inZ } from './tavolo.js';
import { creaCroupier } from './croupier.js';
import { casella } from './regole.js';
import { STILE } from './stili.js';

const CX = -6.65, CZ = -.1, MANO = 2.5; // centro del cilindro e angolo da cui parte la pallina
const V = (x, y, z) => new T.Vector3(x, y, z), GIU = V(0, 1, 0), liscia = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function creaScena(canvas, { avanza = () => {}, suono = () => {} } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color = ACESFilmicToneMapping( color ); return clamp( mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, ' + STILE.vivo.toFixed(2) + ' ), 0., 1. ); }');
  R.toneMapping = T.CustomToneMapping; R.toneMappingExposure = STILE.esp; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .2, 200), L = new T.TextureLoader();
  let fatti = 0; const TOT = 16, uno = x => { avanza(++fatti / TOT); return x; };
  const carica = (f, colore) => L.loadAsync(f).then(t => { if (colore) t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); return uno(t); });
  const [fondo, hdr, legno, legnoN, pelleN, pannoN] = await Promise.all([carica(STILE.fondo, 1), binario(STILE.sala).then(b => { const q = new RGBELoader().parse(b), t = new T.DataTexture(q.data, q.width, q.height, T.RGBAFormat, q.type); t.colorSpace = T.LinearSRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.flipY = true; t.needsUpdate = true; return uno(t); }), carica('img/legno.jpg', 1), carica('img/legno-n.jpg'), carica('img/pelle-n.jpg'), carica('img/panno-n.jpg'), document.fonts.load('700 40px Bodoni'), document.fonts.load('500 40px Bodoni'), document.fonts.load('800 40px Figtree')]);
  hdr.mapping = T.EquirectangularReflectionMapping; S.environment = hdr; fondo.mapping = T.EquirectangularReflectionMapping; S.background = fondo; S.environmentIntensity = STILE.amb;
  S.environmentRotation.y = STILE.giro; S.backgroundRotation.y = STILE.giroFondo;

  const grande = R.capabilities.maxTextureSize >= 8192, tavolo = creaTavolo({ legno, legnoN, pelleN, pannoN, grande }), cil = creaCilindro({ legno, legnoN, grande }); cil.position.set(CX, .02, CZ); S.add(tavolo, cil);
  const cro = await creaCroupier('modelli/', carica); uno(); S.add(cro);
  // la moquette da casinò di bordo: losanghe d'oro e rosoni, che in lontananza si perde in quella della foto
  const mq = document.createElement('canvas'); mq.width = mq.height = 512; const m = mq.getContext('2d'), [scuro, chiaro, oro, blu] = STILE.moquette; m.fillStyle = scuro; m.fillRect(0, 0, 512, 512);
  const rosone = (x, y, r) => { for (let k = 0; k < 8; k++) { m.save(); m.translate(x, y); m.rotate(k * Math.PI / 4); m.fillStyle = k % 2 ? oro : chiaro; m.beginPath(); m.ellipse(0, -r * .62, r * .2, r * .4, 0, 0, 7); m.fill(); m.restore(); } m.fillStyle = blu; m.beginPath(); m.arc(x, y, r * .3, 0, 7); m.fill(); m.lineWidth = 5; m.strokeStyle = oro; m.stroke(); };
  m.lineWidth = 26; m.strokeStyle = chiaro; m.beginPath(); for (const [a, b, c2, d] of [[0, 256, 256, 0], [256, 0, 512, 256], [512, 256, 256, 512], [256, 512, 0, 256]]) { m.moveTo(a, b); m.lineTo(c2, d); } m.stroke(); m.lineWidth = 5; m.strokeStyle = oro; m.stroke();
  rosone(256, 256, 118); for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) rosone(x, y, 118); for (const [x, y] of [[256, 0], [0, 256], [512, 256], [256, 512]]) { m.fillStyle = blu; m.beginPath(); m.arc(x, y, 24, 0, 7); m.fill(); m.lineWidth = 5; m.strokeStyle = oro; m.stroke(); }
  const tm = new T.CanvasTexture(mq); tm.colorSpace = T.SRGBColorSpace; tm.wrapS = tm.wrapT = T.RepeatWrapping; tm.anisotropy = 8;
  const giro = new T.CircleGeometry(62, 64), quadri = giro.attributes.uv, px = giro.attributes.position; for (let i = 0; i < quadri.count; i++) quadri.setXY(i, px.getX(i) / 6, px.getY(i) / 6);
  const mo = new T.MeshBasicMaterial({ map: tm, color: 0x98888a, transparent: true, depthWrite: false }); mo.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiano;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiano = position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiano;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= 1. - smoothstep(34., 60., length(vPiano));'); };
  const moquette = new T.Mesh(giro, mo); moquette.rotation.x = -Math.PI / 2; moquette.position.y = -7.84; moquette.renderOrder = -2; S.add(moquette);
  // ombra morbida del tavolo sul pavimento
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'), sf = c.createRadialGradient(256, 256, 60, 256, 256, 256); sf.addColorStop(0, 'rgba(24,12,4,.62)'); sf.addColorStop(.45, 'rgba(24,12,4,.4)'); sf.addColorStop(1, 'rgba(24,12,4,0)'); c.fillStyle = sf; c.fillRect(0, 0, 512, 512);
  const terra = new T.Mesh(new T.PlaneGeometry(44, 24), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); terra.rotation.x = -Math.PI / 2; terra.position.y = -7.82; S.add(terra);

  const luce = (col, I, p, m, ang, sfuma, ombra) => { const l = new T.SpotLight(col, I, 0, ang, sfuma); l.position.copy(p); l.target.position.copy(m); if (ombra) { l.castShadow = true; l.shadow.mapSize.set(ombra, ombra); l.shadow.camera.near = 6; l.shadow.camera.far = 40; l.shadow.bias = -.0004; l.shadow.normalBias = .02; l.shadow.radius = 5; } S.add(l, l.target); return l; };
  const B = STILE.luci; luce(...B[0], V(3.5, 21, 3.5), V(2.8, 0, -.8), .62, .95, 2048);
  luce(...B[1], V(-10, 15, 7), V(CX, 0, CZ), .42, .8, 1024);
  luce(...B[2], V(3.5, 12, 7), V(-1.35, 6.6, -6.2), .3, .9);
  luce(...B[3], V(-6, 12, -14), V(-1.35, 6, -6), .35, .9);

  // ── inquadrature ──
  let W = 1, H = 1, ins = { l: 0, t: 0, r: 0, b: 0 }, verticale = false;
  const libera = () => [Math.max(80, W - ins.l - ins.r), Math.max(80, H - ins.t - ins.b)];
  const largo = (hf, max = 66) => { const [w, h] = libera(), a = w / h; return Math.min(max, a >= 1.25 ? hf : 2 * Math.atan(Math.tan(hf * Math.PI / 360) * 1.25 / a) * 180 / Math.PI); };
  const prova = new T.PerspectiveCamera();
  // trova posizione e mira perché tutti i punti stiano nell'area libera, il più grandi possibile
  function inquadra(punti, dir, su, fov) {
    const [w, h] = libera(), m = punti.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(punti.length); prova.fov = fov; prova.aspect = w / h; prova.up.copy(su); prova.updateProjectionMatrix(); let d = 20;
    for (let k = 0; k < 14; k++) { prova.position.copy(m).addScaledVector(dir, d); prova.lookAt(m); prova.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of punti) { const q = p.clone().project(prova); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } const mz = d * Math.tan(fov * Math.PI / 360), dx = (x0 + x1) / 2 * mz * w / h, dy = (y0 + y1) / 2 * mz; m.addScaledVector(V(1, 0, 0).applyQuaternion(prova.quaternion), dx).addScaledVector(V(0, 1, 0).applyQuaternion(prova.quaternion), dy); d *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / .975; }
  return { p: m.clone().addScaledVector(dir, d), m, su, fov };
  }
  const T0 = TAPPETO, angoli = (x0, x1, z0, z1) => [V(x0, 0, z0), V(x1, 0, z0), V(x0, 0, z1), V(x1, 0, z1)];
  let numero = 0, giroCam = 0, angPalla = 0;
  const PIANI = {
    tavolo() {
      const [w, h] = libera(); verticale = w < h;
      if (verticale) return inquadra(angoli(T0.x0 - .15, T0.x1 + .1, T0.z0 - .15, T0.z1 + .15), V(.12, 1, 0).normalize(), V(-1, 0, 0), 30);
      if (w > 1000) return inquadra([...angoli(T0.x0, T0.x1 + .3, T0.z0 - .2, 4.6), V(CX - 4.3, .8, CZ), V(CX, .8, 4)], V(0, 1, .5).normalize(), GIU, 28);
      return inquadra(angoli(T0.x0 - .1, T0.x1 + .1, T0.z0 - .1, T0.z1 + .1), V(0, 1, .3).normalize(), GIU, 28);
    },
    cilindro: () => { const a = .5 + Math.sin(giroCam * .16) * .5; return { p: V(CX + Math.sin(a) * 9.4, 7.4, CZ + Math.cos(a) * 9.4), m: V(CX, .35, CZ), su: GIU, fov: largo(37, 60) }; },
    pista: () => ({ p: V(CX + 2.3, 2.75, CZ + 6.2), m: V(CX + .1, .55, CZ - .6), su: GIU, fov: largo(50, 72) }),
    pallina: () => { const a = angPalla; return { p: V(CX - Math.sin(a) * 1.7, 5.3, CZ - Math.cos(a) * 1.7), m: V(CX + Math.sin(a) * 1.95, .2, CZ + Math.cos(a) * 1.95), su: GIU, fov: largo(27, 46) }; },
    croupier: () => ({ p: V(-6.4 + Math.sin(giroCam * .12) * .5, 5.6, 9), m: V(-3.5, 4.2, -5), su: GIU, fov: largo(41, 62) }),
    primo: () => ({ p: V(.4, 7.7, 3.9), m: V(-1.25, 7.0, -6), su: GIU, fov: largo(31, 46) }),
    sala: () => { const a = .62 + Math.sin(giroCam * .07) * .28; return { p: V(1 + Math.sin(a) * 21, 8.6, Math.cos(a) * 21), m: V(.6, 1.2, -1.4), su: GIU, fov: largo(43, 74) }; },
    vincente: () => { const k = casella(numero), x = inX(k.u), z = inZ(k.v); return verticale ? { p: V(x + 1.2, 8.5, z), m: V(x, 0, z), su: V(-1, 0, 0), fov: 34 } : { p: V(x + Math.sin(giroCam * .2) * .6, 5.4, z + 5.2), m: V(x, 0, z + .2), su: GIU, fov: largo(38, 56) }; },
  };
  let piano = 'sala', scelto = null, copione = [], tr = { t: 1, d: 1, da: null }, adesso = { p: V(0, 8, 20), m: V(0, 0, 0), su: GIU.clone(), fov: 40 };
  function taglia(nome, durata = 0) { if (nome === piano && tr.t >= 1) return; piano = nome; giroCam = 0; tr = { t: 0, d: calmo ? .001 : durata || .001, da: { p: adesso.p.clone(), m: adesso.m.clone(), su: adesso.su.clone(), fov: adesso.fov } }; }
  const auto = (nome, durata) => { if (!scelto) taglia(nome, durata); };
  function riprendi(dt) {
    giroCam += dt; const v = PIANI[piano](); tr.t = Math.min(1, tr.t + dt / tr.d); const s = liscia(tr.t), d = tr.da;
    if (s < 1 && d) { adesso.p.lerpVectors(d.p, v.p, s); adesso.m.lerpVectors(d.m, v.m, s); adesso.su.lerpVectors(d.su, v.su, s).normalize(); adesso.fov = d.fov + (v.fov - d.fov) * s; } else { adesso.p.copy(v.p); adesso.m.copy(v.m); adesso.su.copy(v.su); adesso.fov = v.fov; }
    const [w, h] = libera(); cam.position.copy(adesso.p); cam.up.copy(adesso.su); cam.lookAt(adesso.m);
    // il campo visivo vale per l'area libera dai pannelli: qui si allarga a tutto lo schermo e si sposta il centro
    cam.fov = 2 * Math.atan(Math.tan(adesso.fov * Math.PI / 360) * H / h) * 180 / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, (ins.r - ins.l) / 2, (ins.b - ins.t) / 2, W, H);
  }

  // ── lancio ──
  let lancio = null, fuochi = [];
  function lancia(n, seme) {
    numero = n; tavolo.fiches.segna(null); const meta = V(CX + Math.sin(MANO) * 3.5, 1.45, CZ + Math.cos(MANO) * 3.5); cro.lancia(meta); auto('croupier', .9);
    cil.userData.posa(null);
    return new Promise(ok => { lancio = { t: 0, n, seme, partita: false, ok, fuochi: [], regia: [[2.3, 'cilindro', 0], [6.3, 'pista', 0]] }; });
  }
  function seguiLancio(dt) {
    const l = lancio; if (!l) return; l.t += dt; const u = cil.userData;
    if (!l.partita && l.t > .92) { l.partita = true; l.c = u.lancia(l.n, l.seme, MANO); suono('lancio', l.c); l.regia.push([.92 + l.c.pista - .5, 'cilindro', .9], [.92 + l.c.contatto - .12, 'pallina', .55]); l.colpi = [...l.c.colpi]; }
    if (l.partita) { const t = l.t - .92; while (l.colpi.length && l.colpi[0].t <= t) suono('colpo', l.colpi.shift()); if (t >= l.c.fine + .9) { lancio = null; l.ok(); } }
    while (l.regia.length && l.regia[0][0] <= l.t) { const [, a, b] = l.regia.shift(); auto(a, b); }
  }

  // ── ciclo ──
  let prima = 0, vivo = true, partita = false, lenti = 0, conta = 0;
  // definizione: parte da quella giusta per lo schermo, sale se il telefono ha fiato, scende solo se serve davvero
  let dens = Math.min(devicePixelRatio || 1, 2), tetto = Math.min(3, Math.max(1.5, devicePixelRatio || 1)), minimo = .85, buoni = 0, cambio = null;
  function misura() { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; R.setPixelRatio(Math.min(dens, Math.max(1, Math.sqrt(6e6 / (W * H))))); R.setSize(W, H, false); }
  function tara(m) {
    const porta = d => { cambio = { da: dens, m }; dens = d; buoni = 0; misura(); }, torna = d => { dens = tetto = d; misura(); };
    if (cambio) {
      const { da, m: m0 } = cambio, salito = dens > da; cambio = null;
      if (salito && m > Math.max(.021, m0 * 1.2)) return torna(da); // troppo: si torna a prima
      if (!salito && m > m0 * .88) { minimo = da; return torna(da); } // non erano i pixel a frenare (risparmio energetico): inutile sfocare
    }
    if (m > .03 && dens > minimo + .01) porta(Math.max(minimo, dens * .8)); else if (m < .0185 && dens < tetto - .01 && ++buoni > 1) porta(Math.min(tetto, dens * 1.25));
  }
  function passo(dt) {
    cil.userData.passo(dt); seguiLancio(dt); const b = cil.userData.palla.position, a = Math.atan2(b.x, b.z); let da = a - angPalla; da = ((da + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; angPalla += da * (piano === 'pallina' ? 1 - Math.exp(-dt * 5) : 1);
    cro.guardaVerso(lancio ? V(CX + b.x, 0, CZ + b.z) : piano === 'primo' || piano === 'croupier' || piano === 'sala' ? cam.position : V(2.5, 1, 5)); cro.passo(dt); tavolo.passo(dt); riprendi(dt);
  }
  function ciclo(ms) {
    if (!vivo) return; requestAnimationFrame(ciclo); const v = prima ? (ms - prima) / 1000 : .016, dt = Math.min(.6, v); prima = ms; if (document.hidden) return;
    if (v < .5) { lenti += v; if (++conta === 50) { tara(lenti / 50); conta = lenti = 0; } }
    for (let r = dt; r > 1e-4; r -= .05) passo(Math.min(.05, r)); R.render(S, cam);
  }
  misura();
  let eraV = false; const orienta = () => { PIANI.tavolo(); if (verticale !== eraV) { eraV = verticale; tavolo.fiches.orienta(verticale); } };
  new ResizeObserver(() => { misura(); orienta(); }).observe(canvas); // girando il telefono, prima le misure nuove e poi la stampa dei numeri

  await Promise.race([R.compileAsync(S, cam), new Promise(r => setTimeout(r, 6000))]); // il lavoro pesante si fa mentre c'è ancora la schermata di caricamento
  const raggio = new T.Raycaster(), suolo = new T.Plane(GIU, 0), colpo = V(0, 0, 0);
  return {
    avvia() { if (partita) { if (!vivo) { vivo = true; prima = 0; requestAnimationFrame(ciclo); } return; } partita = true; riprendi(0); R.compile(S, cam); requestAnimationFrame(ciclo); },
    ferma() { vivo = false; }, passo, disegna: () => R.render(S, cam), info: R.info,
    margini(m) { ins = m; orienta(); }, get verticale() { return verticale; }, get stampato() { return eraV ? 'verticale' : 'orizzontale'; },
    inquadra(nome, d = 1.2) { scelto = nome; taglia(nome, d); }, automatica(nome, d = 1.2) { scelto = null; if (nome) taglia(nome, d); }, auto, get piano() { return piano; }, get scelto() { return scelto; }, get fermo() { return tr.t >= 1; },
    lancia, posa: n => { cil.userData.posa(n); if (n != null) numero = n; }, croupier: cro, ...tavolo.fiches, orienta,
    vincente(n) { numero = n; tavolo.fiches.segna(n); auto('vincente', 1.3); },
    /** Posto del tappeto sotto un punto dello schermo. */
    sotto(x, y) { const q = canvas.getBoundingClientRect(); raggio.setFromCamera(new T.Vector2((x - q.left) / q.width * 2 - 1, 1 - (y - q.top) / q.height * 2), cam); return raggio.ray.intersectPlane(suolo, colpo) ? tavolo.fiches.dove(colpo) : null; },
    schermo(posto) { const p = V(inX(posto.u), 0, inZ(posto.v)).project(cam), q = canvas.getBoundingClientRect(); return [q.left + (p.x + 1) / 2 * q.width, q.top + (1 - p.y) / 2 * q.height]; },
  };
}
