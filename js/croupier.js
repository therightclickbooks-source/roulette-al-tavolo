// La croupier. Corpo e viso MakeHuman, abito e capelli della sua comunità (test/attrezzi/croupier). Qui vive: respira, guarda, batte le palpebre, sorride, parla, lancia la pallina.
import { binario } from './binario.js';
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1), GIU = V(0, -1);
const liscia = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x), tra = (x, a, b) => Math.max(a, Math.min(b, x));
// un'onda lenta e irregolare fra -1 e 1: nessuno sta fermo davvero, e nessuno si muove a orologio
const onda = (t, k) => (Math.sin(t * 1.0 + k * 1.7) + Math.sin(t * .61 + k * 4.1) + Math.sin(t * .37 + k * 7.3)) / 3;

/** Ombra di contatto nel colore dei vertici, tinta di suo per la pelle; per la pelle la luce sfuma nel rosso dove si spegne. */
function rifinisci(m, tinta, pelle, velo) {
  m.vertexColors = true; const u = { tinta: { value: new T.Vector3(...tinta) }, velo: { value: new T.Color(velo || 0) } }; m.onBeforeCompile = s => { // numeri a parte, così le stoffe condividono lo stesso programma grafico
    Object.assign(s.uniforms, u); s.fragmentShader = 'uniform vec3 tinta, velo;\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= pow(max(vColor.rgb, vec3(.02)), tinta);`);
    if (velo) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += velo * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * vColor.rgb;\n#include <opaque_fragment>`); // la peluria della stoffa in controluce
    if (pelle) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'vec3 vela = vec3(.30, .11, .06); reflectedLight.directDiffuse += clamp((dot(geometryNormal, directLight.direction) + vela) / (1. + vela), 0., 1.) * directLight.color * BRDF_Lambert( material.diffuseColor );'));
  }; m.customProgramCacheKey = () => 'croupier' + !!pelle + !!velo; return m;
}

// ── occhi: bulbo con iride incavata, cornea lucida davanti, ombra delle palpebre sopra ──
function disegnaOcchio() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), M = N / 2; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let g = x.createRadialGradient(M, M, M * .2, M, M, M); g.addColorStop(0, '#e6dfda'); g.addColorStop(.45, '#ddd2cc'); g.addColorStop(.75, '#cfb0a6'); g.addColorStop(1, '#b98378'); x.fillStyle = g; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 90; i++) { let a = r() * 7, d = M * (.98 - r() * .1); const f = M * (.42 + r() * .3); x.strokeStyle = `rgba(${165 + r() * 30 | 0},${60 + r() * 30 | 0},${55 + r() * 25 | 0},${.08 + r() * .16})`; x.lineWidth = .7 + r() * 1.5; x.beginPath(); x.moveTo(M + Math.cos(a) * d, M + Math.sin(a) * d); while (d > f) { d -= 9; a += (r() - .5) * .07; x.lineTo(M + Math.cos(a) * d, M + Math.sin(a) * d); } x.stroke(); }
  const R = M * IRIDE; g = x.createRadialGradient(M, M, R * .3, M, M, R * 1.07); g.addColorStop(0, '#5a2c10'); g.addColorStop(.35, '#653413'); g.addColorStop(.62, '#4c2811'); g.addColorStop(.84, '#2e190d'); g.addColorStop(.95, '#211c15'); g.addColorStop(1, 'rgba(60,45,38,0)'); x.fillStyle = g; x.beginPath(); x.arc(M, M, R * 1.07, 0, 7); x.fill();
  for (let i = 0; i < 620; i++) { const a = r() * 6.283, d0 = R * (.34 + r() * .18), d1 = R * (.62 + r() * .33), l = r(); x.strokeStyle = l > .5 ? `rgba(${200 + r() * 40 | 0},${150 + r() * 40 | 0},${80 + r() * 40 | 0},${.04 + r() * .13})` : `rgba(30,18,8,${.08 + r() * .22})`; x.lineWidth = .7 + r() * 1.7; x.beginPath(); x.moveTo(M + Math.cos(a) * d0, M + Math.sin(a) * d0); x.quadraticCurveTo(M + Math.cos(a + (r() - .5) * .1) * (d0 + d1) / 2, M + Math.sin(a + (r() - .5) * .1) * (d0 + d1) / 2, M + Math.cos(a + (r() - .5) * .05) * d1, M + Math.sin(a + (r() - .5) * .05) * d1); x.stroke(); }
  g = x.createRadialGradient(M, M, R * .28, M, M, R * .44); g.addColorStop(0, '#060403'); g.addColorStop(.62, '#0a0604'); g.addColorStop(1, 'rgba(30,16,8,0)'); x.fillStyle = g; x.beginPath(); x.arc(M, M, R * .44, 0, 7); x.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const IRIDE = .272, APRE = 1.75; // l'iride occupa il 30% dell'arco che va dal davanti (0) a 100 gradi (1)
const giro = (anelli, z) => { // superficie di rotazione attorno all'asse dello sguardo; z(k) dà [raggio, avanti] per k da 0 a 1
  const P = [], U = [], I = [], S = 40; for (let i = 0; i <= anelli; i++) for (let j = 0; j <= S; j++) { const k = i / anelli, a = j / S * Math.PI * 2, [r, d] = z(k); P.push(Math.cos(a) * r, Math.sin(a) * r, d); U.push(.5 + .5 * k * Math.cos(a), .5 + .5 * k * Math.sin(a)); if (i < anelli && j < S) { const q = i * (S + 1) + j; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
};
function creaOcchi(testa, dati, scala) {
  const tex = disegnaOcchio(), ti = IRIDE * APRE, zi = Math.cos(ti), ri = Math.sin(ti);
  const bulbo = giro(48, k => { const t = k * APRE; return t < ti ? [Math.tan(t) / Math.tan(ti) * ri, zi - .035 - .10 * (1 - k / IRIDE) ** 1.0 + .035 * (k / IRIDE) ** 8] : [Math.sin(t), Math.cos(t)]; });
  const cornea = giro(20, k => { const t = k * ti * 1.12; return [Math.sin(t) * 1.002, Math.cos(t) * 1.002 + .062 * Math.cos(Math.min(1, k * 1.0) * Math.PI / 2) ** 1.6]; });
  const palpebra = giro(24, k => [Math.sin(k * 1.05) * 1.008, Math.cos(k * 1.05) * 1.008]);
  const mb = new T.MeshPhysicalMaterial({ map: tex, roughness: .4, specularIntensity: .12, envMapIntensity: .5 }), mc = new T.MeshPhysicalMaterial({ color: 0, roughness: .03, specularIntensity: 1, envMapIntensity: .2, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); let g = x.createLinearGradient(0, 34, 0, 98); g.addColorStop(0, 'rgba(38,18,14,.94)'); g.addColorStop(.3, 'rgba(60,30,24,.62)'); g.addColorStop(.52, 'rgba(90,50,42,.16)'); g.addColorStop(.8, 'rgba(90,50,42,.05)'); g.addColorStop(1, 'rgba(90,40,34,.42)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); g = x.createRadialGradient(64, 64, 20, 64, 64, 58); g.addColorStop(0, 'rgba(90,40,34,0)'); g.addColorStop(1, 'rgba(80,34,28,.7)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const mp = new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(c), { colorSpace: T.SRGBColorSpace }), transparent: true, blending: T.MultiplyBlending, depthWrite: false, toneMapped: false });
  testa.updateWorldMatrix(true, false); const inv = testa.matrixWorld.clone().invert(), qt = testa.getWorldQuaternion(Q()).invert(), st = testa.getWorldScale(V()).x;
  return ['l', 'r'].map(k => { const [a, b, d, r] = dati[k], nido = new T.Group(), gira = new T.Group(), o = new T.Mesh(palpebra, mp), l = new T.Mesh(cornea, mc); nido.position.copy(scala(V(a, b, d)).applyMatrix4(inv)); nido.quaternion.copy(qt); nido.scale.setScalar(r * scala.k / st); const f = new T.Mesh(bulbo, mb); f.receiveShadow = true; o.renderOrder = 2; l.renderOrder = 3; gira.add(f, l); nido.add(gira, o); testa.add(nido); return Object.assign(gira, { nido }); });
}

export async function creaCroupier(base, carica) {
  const M = 10.15, POSTO = V(-1.35, -7.9, -6.35); // un'unità sono dieci centimetri
  const [bin, dati, pelle, pori, cap, capN, sop, cig, abN, lana, den] = await Promise.all([binario(base + 'figura.json'), fetch(base + 'occhi.json').then(r => r.json()), carica(base + 'pelle.jpg', 1), carica(base + 'pori-n.jpg'), carica(base + 'capelli.webp', 1), carica(base + 'capelli-n.jpg'), carica(base + 'sopracciglia.webp', 1), carica(base + 'ciglia.webp', 1), carica(base + 'abito-n.jpg'), carica(base + 'lana-n.jpg'), carica(base + 'denti.jpg', 1)]);
  const g = await new GLTFLoader().parseAsync(bin, base), m = g.scene; for (const t of [pelle, cap, capN, sop, cig, abN, den]) t.flipY = false; for (const [t, k] of [[pori, [11, 20]], [lana, [70, 70]]]) { t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...k); }
  const F = T.MeshPhysicalMaterial, S = T.MeshStandardMaterial, d2 = { side: T.DoubleSide }, pelo = { ...d2, forceSinglePass: true, transparent: true, depthWrite: false }, v2 = (a, b = a) => new T.Vector2(a, b);
  const incarnato = { map: pelle, normalMap: pori, normalScale: v2(.32), roughness: .47, specularIntensity: .55, envMapIntensity: .85 };
  const mat = {
    testa: rifinisci(new F(incarnato), [.72, .86, .92], 1), mani: rifinisci(new F({ ...incarnato, roughness: .52 }), [.72, .86, .92], 1), denti: rifinisci(new F({ map: den, color: 0xf2ece6, roughness: .3, envMapIntensity: .5 }), [.06, .08, .1]),
    capelli: rifinisci(new F({ map: cap, normalMap: capN, normalScale: v2(1.5), roughness: .46, specularIntensity: .55, specularColor: 0xffd9b8, envMapIntensity: .6, alphaTest: .06, transparent: true, forceSinglePass: true, ...d2 }), [1.3, 1.35, 1.4], 0, 0x2a1c14),
    sopracciglia: new F({ map: sop, roughness: .8, specularIntensity: .2, ...pelo }), ciglia: new F({ map: cig, roughness: .7, specularIntensity: .2, ...pelo }),
    lana: rifinisci(new S({ color: 0x17161a, normalMap: abN, normalScale: v2(.55), roughness: .84 }), [1.1, 1.1, 1.1], 0, 0x3a3944), ombra: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), raso: rifinisci(new S({ color: 0x0b0a0d, normalMap: abN, normalScale: v2(.35), roughness: .44, envMapIntensity: .8 }), [1, 1, 1]),
    cotone: rifinisci(new S({ color: 0xe4ebf8, normalMap: abN, normalScale: v2(.8), roughness: .8, ...d2 }), [.72, .62, .52]), bottoni: rifinisci(new F({ color: 0x121114, roughness: .25, clearcoat: .6, ...d2 }), [1, 1, 1]), lucido: new F({ color: 0x08080a, roughness: .18, clearcoat: .8 }), scarpe: rifinisci(new S({ color: 0x0c0b0d, roughness: .3 }), [1, 1, 1]),
  };
  let denti; const O = {}, dito = { thumb: 0, index: 1, middle: 2, ring: 3, pinky: 4 }, viso = [];
  m.traverse(o => {
    if (o.isBone) { let k = { pelvis: 'Bacino', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head' }[o.name]; const p = o.name.match(/^(\w+?)_(?:(\d+)_)?([lr])$/); if (p) { const L = p[3].toUpperCase(); k = p[1] in dito ? `${L}_Finger${dito[p[1]]}${['', '1', '2'][p[2] - 1]}` : { clavicle: L + '_Clavicle', upperarm: L + '_UpperArm', lowerarm: L + '_Forearm', hand: L + '_Hand' }[p[1]]; } if (k) O[k] = o; }
    if (o.isMesh) { o.material = mat[o.material.name] || mat[o.name]; o.castShadow = !['testa', 'denti', 'ciglia', 'sopracciglia'].includes(o.material.name || o.name); if (o.name.startsWith('denti')) denti = o; o.receiveShadow = true; o.frustumCulled = false; if (o.material.transparent) o.renderOrder = 1; if (o.morphTargetDictionary) viso.push(o); }
  });
  m.scale.setScalar(M); m.updateMatrixWorld(true);
  const occhi = creaOcchi(O.Head, dati.occhi, Object.assign(p => p.multiplyScalar(M), { k: M }));
  { const bot = new T.SphereGeometry(.047, 18, 10).scale(1, 1, .42), inv = O.Spine2.matrixWorld.clone().invert(); for (const [x, y, z, a, b, c] of dati.bottoni) { const o = new T.Mesh(bot, mat.lucido); o.position.set(x, y, z).multiplyScalar(M); o.quaternion.setFromUnitVectors(Z, new T.Vector3(a, b, c)); o.updateMatrix(); o.applyMatrix4(inv); O.Spine2.add(o); } }
  POSTO.y = 8.479 - dati.occhi.l[1] * M; // gli occhi restano all'altezza delle inquadrature
  const riposo = Object.values(O).map(o => [o, o.quaternion.clone(), o.position.clone()]);
  const smorfia = (k, v) => { for (const o of viso) { const i = o.morphTargetDictionary[k]; if (i != null) o.morphTargetInfluences[i] = v; } };

  // braccia: due ossa che raggiungono un punto nello spazio
  const a = V(), b = V(), c = V(), t = V(), q1 = Q(), q2 = Q(), pq = Q();
  const ruota = (osso, dq, peso = 1) => { osso.getWorldQuaternion(q2); osso.parent.getWorldQuaternion(pq); q2.premultiply(dq); pq.invert().multiply(q2); osso.quaternion.slerp(pq, peso); osso.updateWorldMatrix(false, true); };
  const gira = (osso, asse, ang) => ruota(osso, new T.Quaternion().setFromAxisAngle(asse, ang));
  function raggiungi(L, meta, gomito) {
    const su = O[L + '_UpperArm'], av = O[L + '_Forearm'], ma = O[L + '_Hand']; su.getWorldPosition(a); av.getWorldPosition(b); ma.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = Math.min(l1 + l2 - .02, Math.max(.5, a.distanceTo(meta)));
    // il piano del gomito: spalla, meta e lato verso cui sporge
    const dir = t.copy(meta).sub(a).normalize().clone(), lato = gomito.clone().addScaledVector(dir, -gomito.dot(dir)).normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sen = Math.sqrt(Math.max(0, 1 - cos * cos)), G = a.clone().addScaledVector(dir, l1 * cos).addScaledVector(lato, l1 * sen), E = a.clone().addScaledVector(dir, d);
    ruota(su, q1.setFromUnitVectors(b.clone().sub(a).normalize(), G.clone().sub(a).normalize())); av.getWorldPosition(b); ma.getWorldPosition(c); ruota(av, q1.setFromUnitVectors(c.sub(b).normalize(), E.sub(b).normalize()));
  }
  // la mano: dita verso una direzione, palmo rivolto a "palmo". Metà della torsione la fa l'avambraccio, come nel braccio vero
  function mano(L, dita, palmo) {
    const h = O[L + '_Hand'], av = O[L + '_Forearm'];
    const serve = () => { h.getWorldPosition(a); O[L + '_Finger2'].getWorldPosition(b); const x0 = b.clone().sub(a).normalize(), y0 = O[L + '_Finger1'].getWorldPosition(V()).sub(O[L + '_Finger4'].getWorldPosition(V())), n0 = V().crossVectors(x0, y0).normalize().multiplyScalar(L === 'R' ? -1 : 1), da = new T.Matrix4().makeBasis(x0, V().crossVectors(n0, x0), n0), xg = dita.clone().normalize(), ng = palmo.clone().addScaledVector(xg, -palmo.dot(xg)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xg, V().crossVectors(ng, xg), ng).multiply(da.transpose())); };
    const s = serve(), asse = h.getWorldPosition(V()).sub(av.getWorldPosition(V())).normalize(); let ang = 2 * Math.atan2(V(s.x, s.y, s.z).dot(asse), s.w); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI; gira(av, asse, ang * .55); ruota(h, serve());
  }
  // le dita si piegano verso il palmo, ognuna un poco diversa
  const dita = (L, piega, palmo) => { for (let n = 1; n < 5; n++) { const f = O[`${L}_Finger${n}`], f2 = O[`${L}_Finger${n}1`]; if (!f || !f2) continue; const v = f2.getWorldPosition(V()).sub(f.getWorldPosition(V())).normalize(), asse = V().crossVectors(v, palmo).normalize(); for (const [s, k] of [['', .7], ['1', 1], ['2', .7]]) { const o = O[`${L}_Finger${n}${s}`]; if (o) gira(o, asse, piega * k * (.82 + n * .09)); } } };

  let bocca = 0, volume = () => 0, tempo = 0, batte = 2, doppio = false, lancio = null, gesto = 9, felice = 0;
  const verso = V(0, 4, 14), testaV = verso.clone(), occhiV = verso.clone(), scatto = V(); let prossimo = 0;
  const PIANO = { R: V(-3.45, .62, -4.5), L: V(1.0, .62, -4.62) }, INVITO = V(-3.5, 2.2, -3.7);
  const gruppo = new T.Group(); gruppo.add(m); gruppo.position.copy(POSTO);
  return Object.assign(gruppo, {
    ossa: O, smorfia, suona(f) { volume = f; }, guardaVerso(p) { verso.copy(p); },
    /** meta: punto sul bordo del cilindro da cui parte la pallina. */
    lancia(meta) { lancio = { t: 0, meta }; },
    invita() { if (!lancio) { gesto = 0; felice = 1; } },
    passo(dt) {
      tempo += dt; gesto += dt; for (const [o, q, p] of riposo) { o.quaternion.copy(q); o.position.copy(p); } gruppo.updateMatrixWorld(true);
      let pr = 0; if (lancio) { lancio.t += dt; const x = lancio.t; pr = x < .75 ? liscia(x / .75) : x < 1.35 ? 1 : 1 - liscia((x - 1.35) / .8); if (x > 2.3) lancio = null; }
      const inv = gesto < 3.4 ? liscia(gesto / .7) * (1 - liscia((gesto - 2.5) / .9)) : 0; felice = Math.max(0, felice - dt * .22);
      // corpo: il peso passa piano da una gamba all'altra, il petto respira, il busto si sporge verso il cilindro nel lancio
      const res = Math.sin(tempo * 1.45), peso = onda(tempo * .33, 1); O.Bacino.position.x += peso * .006; gira(O.Bacino, Z, peso * .012);
      gira(O.Spine, X, .13 + pr * .2); gira(O.Spine, Z, -peso * .018); gira(O.Spine1, Z, pr * .2); gira(O.Spine1, Y, -pr * .28 - inv * .08 + onda(tempo * .3, 3) * .02); gira(O.Spine2, X, -.012 - res * .011);
      for (const [L, k] of [['R', 1], ['L', -1]]) gira(O[L + '_Clavicle'], Z, k * -(.05 - (res + 1) * .012));
      // braccia
      const mr = PIANO.R.clone().lerp(INVITO, inv); if (lancio) { const sw = liscia((lancio.t - .85) / .45); mr.lerp(lancio.meta, pr).add(V(-.9 * sw * pr, .12 * pr, .75 * sw * pr)); } mr.x += onda(tempo * .4, 5) * .03;
      const palmo = GIU.clone().lerp(V(-.15, .75, .65), inv).normalize(); raggiungi('R', mr, V(-1, -.25, -.55)); mano('R', V(-.25 - pr * .5 - inv * .5, -.12 + inv * .1, 1 - pr * .3), palmo); dita('R', .2 + pr * .25 + inv * .05, palmo);
      raggiungi('L', PIANO.L, V(1, -.25, -.55)); mano('L', V(.2, -.12, 1), GIU); dita('L', .2 + onda(tempo * .5, 8) * .03, GIU);
      // testa e occhi: gli occhi scattano per primi, la testa li segue con calma
      testaV.lerp(verso, 1 - Math.exp(-dt * 2.6)); prossimo -= dt; if (prossimo < 0) { prossimo = .5 + Math.random() * 2.1; scatto.set((Math.random() - .5) * .9, (Math.random() - .5) * .45, 0); if (Math.random() < .25) scatto.multiplyScalar(2.6); }
      occhiV.lerp(t.copy(verso).add(scatto), 1 - Math.exp(-dt * 26));
      O.Head.getWorldPosition(a); const d = testaV.clone().sub(a), yaw = tra(Math.atan2(d.x, d.z), -.85, .85), pit = tra(Math.atan2(.85 - d.y, Math.hypot(d.x, d.z)), -.2, .55), vivo = onda(tempo * .55, 11) * .022;
      gira(O.Neck, Y, yaw * .35); gira(O.Head, Y, yaw * .48 + vivo); const lato = V(Math.cos(yaw), 0, -Math.sin(yaw)); gira(O.Neck, lato, pit * .2 - .06); gira(O.Head, lato, pit * .6 - .05 + onda(tempo * .5, 13) * .015); gira(O.Head, V(Math.sin(yaw), 0, Math.cos(yaw)), .035 + onda(tempo * .28, 17) * .022 - inv * .04);
      let giu = 0; for (const o of occhi) { o.nido.updateWorldMatrix(true, false); const p = o.nido.worldToLocal(t.copy(occhiV)); const h = tra(Math.atan2(p.x, p.z), -.5, .5), w = tra(Math.atan2(p.y, Math.hypot(p.x, p.z)), -.5, .35); o.rotation.set(-w, h, 0, 'YXZ'); giu -= w / 2; }
      // palpebre, sorriso e bocca
      batte -= dt; let k = 0; if (batte < .2) { const x = (.2 - batte) / .2; k = x < .38 ? liscia(x / .38) : 1 - liscia((x - .38) / .62); } if (batte < 0) { doppio = !doppio && Math.random() < .18; batte = doppio ? .28 : 1.8 + Math.random() * 3.6; }
      bocca += (Math.min(1, volume() * 5) - bocca) * Math.min(1, dt * 22); const f = Math.sin(tempo * 9.1) * .5 + .5, r = .42 + felice * .3 - bocca * .22 + onda(tempo * .22, 19) * .05;
      smorfia('batti', Math.min(1, k + .07 * (1 - k))); smorfia('guardagiu', tra(giu / .45, 0, 1)); smorfia('guardasu', tra(-giu / .4, 0, 1)); smorfia('socchiudi', r * .3); smorfia('sorriso', r); smorfia('fossette', r * .25); smorfia('su', felice * .3 + bocca * .18); smorfia('fronte', .12 + felice * .15 + bocca * .15 + onda(tempo * .3, 23) * .06);
      smorfia('apri', bocca * (.15 + .17 * f) + felice * .035); smorfia('o', bocca * (1 - f) * .35); smorfia('u', bocca * f * .16); smorfia('giu', bocca * .1); if (denti) denti.visible = bocca > .01 || felice > .05;
    },
  });
}
