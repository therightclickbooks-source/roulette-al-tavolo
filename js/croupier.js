// La croupier: modello Microsoft Rocketbox (MIT). Respira, guarda, lancia la pallina, parla muovendo la bocca.
import { binario } from './binario.js';
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const V = () => new T.Vector3(), Q = () => new T.Quaternion();
export async function creaCroupier(base, carica) {
  const g = await new GLTFLoader().parseAsync(await binario(base + 'croupier.json'), base), m = g.scene; m.scale.setScalar(.1);
  const [bc, bn, hc, hn, ci] = await Promise.all([carica(base + 'body-color.jpg', 1), carica(base + 'body-normal.jpg'), carica(base + 'head-color.jpg', 1), carica(base + 'head-normal.jpg'), carica(base + 'ciglia.png', 1)]);
  const mat = { f014_body: new T.MeshPhysicalMaterial({ map: bc, normalMap: bn, roughness: .72, sheen: .4, sheenRoughness: .5, sheenColor: 0x444450, envMapIntensity: .8 }), f014_head: new T.MeshPhysicalMaterial({ map: hc, normalMap: hn, normalScale: new T.Vector2(.8, .8), roughness: .5, sheen: .35, sheenRoughness: .45, sheenColor: 0xff9a70, specularIntensity: .6, envMapIntensity: .75 }), f014_opacity: new T.MeshStandardMaterial({ map: ci, transparent: true, alphaTest: .12, side: T.DoubleSide, roughness: .8, depthWrite: false }) };
  const O = {}; m.traverse(o => { if (o.isBone) O[o.name.replace('Bip01_', '')] = o; if (o.isMesh) { o.material = mat[o.material.name] || mat.f014_body; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material === mat.f014_opacity) o.castShadow = false; } });
  const mix = new T.AnimationMixer(m), az = Object.fromEntries(g.animations.map(c => [c.name, mix.clipAction(c)]));
  const respira = az.f_idle_breathe_01, guarda = az.f_idle_look_around_01, invita = az.f_gestic_presentation_right_01; respira.play();
  // papillon, cucito al collo
  const nero = new T.MeshPhysicalMaterial({ color: 0x0b0a0d, roughness: .35, sheen: 1, sheenRoughness: .3, sheenColor: 0x555566 }), papi = new T.Group(), ala = new T.Shape(); ala.moveTo(.1, .12); ala.bezierCurveTo(.6, .5, 1.5, 1.05, 2.7, .95); ala.bezierCurveTo(2.95, .4, 2.95, -.4, 2.7, -.95); ala.bezierCurveTo(1.5, -1.05, .6, -.5, .1, -.12);
  const ag = new T.ExtrudeGeometry(ala, { depth: .5, bevelEnabled: true, bevelSize: .22, bevelThickness: .28, bevelSegments: 5, curveSegments: 14 }); for (const s of [1, -1]) { const a = new T.Mesh(ag, nero); a.rotation.y = s > 0 ? -.12 : Math.PI + .12; a.position.z = s > 0 ? -.2 : .3; papi.add(a); } const nodo = new T.Mesh(new T.SphereGeometry(.62, 20, 14), nero); nodo.scale.set(.85, 1, .8); nodo.position.z = .25; papi.add(nodo); papi.traverse(o => { o.castShadow = true; });

  m.updateMatrixWorld(true);
  // sorriso: angoli della bocca in su e in fuori, guance e palpebre appena alzate (spostamenti in decimetri, rispetto al viso)
  const SORRISO = { RMouthCorner: [-.045, .075, -.03], LMouthCorner: [.045, .075, -.03], RCheek: [-.02, .05, .02], LCheek: [.02, .05, .02], RInnerEyebrow: [0, .03, 0], LInnerEyebrow: [0, .03, 0], MMiddleEyebrow: [0, .03, 0], ROuterEyebrow: [0, .045, 0], LOuterEyebrow: [0, .045, 0], REyeBlinkBottom: [0, .012, 0], LEyeBlinkBottom: [0, .012, 0], MUpperLip: [0, .012, -.01], RMouthBottom: [-.02, .02, -.01], LMouthBottom: [.02, .02, -.01] };
  for (const [n, d] of Object.entries(SORRISO)) { const o = O[n]; if (!o) continue; const w = o.getWorldPosition(new T.Vector3()).add(new T.Vector3(...d).multiplyScalar(1.45)); o.position.copy(o.parent.worldToLocal(w)); }
  const riposo = {}; for (const k of ['MJaw', 'REyeBlinkTop', 'LEyeBlinkTop', 'RMouthCorner', 'LMouthCorner']) if (O[k]) riposo[k] = { p: O[k].position.clone(), q: O[k].quaternion.clone() };

  // braccia: due ossa che raggiungono un punto nello spazio
  const a = V(), b = V(), c = V(), t = V(), as = V(), q1 = Q(), q2 = Q(), pq = Q();
  const ruota = (osso, dq, peso) => { osso.getWorldQuaternion(q2); osso.parent.getWorldQuaternion(pq); q2.premultiply(dq); pq.invert().multiply(q2); osso.quaternion.slerp(pq, peso); osso.updateWorldMatrix(false, true); };
  function raggiungi(L, meta, peso, gomito) {
    if (peso <= 0) return; const su = O[L + '_UpperArm'], av = O[L + '_Forearm'], ma = O[L + '_Hand'];
    const era = [su.quaternion.clone(), av.quaternion.clone()];
    su.getWorldPosition(a); av.getWorldPosition(b); ma.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = Math.min(l1 + l2 - .02, Math.max(.5, a.distanceTo(meta)));
    // 1. piano del gomito: spalla, meta e lato verso cui sporge
    const dir = t.copy(meta).sub(a).normalize().clone(), lato = gomito.clone().addScaledVector(dir, -gomito.dot(dir)).normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sen = Math.sqrt(Math.max(0, 1 - cos * cos)), G = a.clone().addScaledVector(dir, l1 * cos).addScaledVector(lato, l1 * sen), M = a.clone().addScaledVector(dir, d);
    ruota(su, q1.setFromUnitVectors(b.clone().sub(a).normalize(), G.clone().sub(a).normalize()), 1); av.getWorldPosition(b); ma.getWorldPosition(c);
    ruota(av, q1.setFromUnitVectors(c.sub(b).normalize(), M.sub(b).normalize()), 1);
    if (peso < 1) { su.quaternion.slerpQuaternions(era[0], su.quaternion.clone(), peso); av.quaternion.slerpQuaternions(era[1], av.quaternion.clone(), peso); su.updateWorldMatrix(false, true); }
  }
  // la mano: palmo rivolto in giù, dita verso una direzione
  function mano(L, dita, giu, peso) { const h = O[L + '_Hand'], f = O[L + '_Finger2'], i = O[L + '_Finger1'], z = O[L + '_Finger4']; h.getWorldPosition(a); f.getWorldPosition(b); const x0 = b.clone().sub(a).normalize(), y0 = i.getWorldPosition(V()).sub(z.getWorldPosition(V())), n0 = V().crossVectors(x0, y0).normalize().multiplyScalar(L === 'R' ? -1 : 1), da = new T.Matrix4().makeBasis(x0, V().crossVectors(n0, x0), n0), xg = dita.clone().normalize(), ng = giu.clone().addScaledVector(xg, -giu.dot(xg)).normalize(), aM = new T.Matrix4().makeBasis(xg, V().crossVectors(ng, xg), ng); q1.setFromRotationMatrix(aM.multiply(da.transpose())); ruota(h, q1, peso); }
  const dita = (L, piega) => { for (const n of ['1', '2', '3', '4']) for (const s of ['', '1', '2']) { const o = O[`${L}_Finger${n}${s}`]; if (o) { o.quaternion.multiply(q1.setFromAxisAngle(as.set(0, 0, 1), -piega * (s ? 1 : .7))); } } };

  let bocca = 0, volume = () => 0, tempo = 0, batte = 2, lancio = null, sguardo = V().set(0, 4, 14), verso = sguardo.clone(), gesto = 6;
  const PIANO = { R: V().set(-3.55, .55, -4.55), L: V().set(1.1, .55, -4.7) }, GIU = V().set(0, -1, 0), liscia = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);
  const gruppo = new T.Group(); gruppo.add(m); gruppo.position.set(-1.35, -7.9, -6.35);
  return Object.assign(gruppo, {
    ossa: O, suona(f) { volume = f; }, guardaVerso(p) { verso.copy(p); },
    /** meta: punto sul bordo del cilindro da cui parte la pallina. presa: la pallina segue la mano fino al rilascio. */
    lancia(meta) { lancio = { t: 0, meta }; },
    invita() { if (!lancio && invita) { invita.reset().setLoop(T.LoopOnce).fadeIn(.4).play(); invita.time = 1; gesto = 0; } },
    passo(dt) {
      tempo += dt; if (invita?.isRunning() && invita.time > 5.2) invita.fadeOut(.6), invita.time > 5.9 && invita.stop();
      mix.update(dt); gruppo.updateMatrixWorld(true); gesto += dt;
      let pr = 0; if (lancio) { lancio.t += dt; const x = lancio.t; pr = x < .75 ? liscia(x / .75) : x < 1.35 ? 1 : 1 - liscia((x - 1.35) / .8); if (x > 2.3) lancio = null; }
      // busto: si sporge verso il cilindro durante il lancio
      const sp = O.Spine1 || O.Spine; ruota(O.Spine, q1.setFromAxisAngle(as.set(1, 0, 0), .16 + pr * .2), 1); ruota(sp, q1.setFromAxisAngle(as.set(0, 0, 1), pr * .22), 1); ruota(sp, q1.setFromAxisAngle(as.set(0, 1, 0), -pr * .3), 1);
      const libera = 1 - liscia(gesto < 4.2 ? Math.min(1, gesto / .5) : 1 - (gesto - 4.2) / .8);
      const mr = PIANO.R.clone(); if (lancio) { const x = lancio.t, sw = liscia((x - .85) / .45); mr.lerp(lancio.meta, pr).add(V().set(-.9 * sw * pr, .12 * pr, .75 * sw * pr)); }
      raggiungi('R', mr, Math.max(libera, pr), V().set(-1, -.25, -.55)); mano('R', V().set(-.25 - pr * .5, -.12, 1 - pr * .3), GIU, Math.max(libera, pr) * .9); dita('R', .22 + pr * .25);
      raggiungi('L', PIANO.L, .96, V().set(1, -.25, -.55)); mano('L', V().set(.2, -.12, 1), GIU, .9); dita('L', .2);
      // testa: segue con calma quello che conta
      sguardo.lerp(verso, 1 - Math.exp(-dt * 2.6)); O.Head.getWorldPosition(a); const d = sguardo.clone().sub(a), yaw = Math.max(-.85, Math.min(.85, Math.atan2(d.x, d.z))), pit = Math.max(-.2, Math.min(.55, Math.atan2(-d.y, Math.hypot(d.x, d.z))));
      ruota(O.Neck, q1.setFromAxisAngle(as.set(0, 1, 0), yaw * .35), 1); ruota(O.Head, q1.setFromAxisAngle(as.set(0, 1, 0), yaw * .5), 1); ruota(O.Head, q1.setFromAxisAngle(as.set(Math.cos(yaw), 0, -Math.sin(yaw)), pit * .75 - .16), 1);
      // bocca e palpebre
      bocca += (Math.min(1, volume() * 5) - bocca) * Math.min(1, dt * 22); if (riposo.MJaw) O.MJaw.quaternion.copy(riposo.MJaw.q).multiply(q1.setFromAxisAngle(as.set(0, 0, 1), -bocca * .16));
      batte -= dt; const k = batte < .16 ? Math.sin(Math.max(0, batte) / .16 * Math.PI) : 0; if (batte < 0) batte = 2 + Math.random() * 3.4; for (const n of ['REyeBlinkTop', 'LEyeBlinkTop']) if (riposo[n]) O[n].quaternion.copy(riposo[n].q).multiply(q1.setFromAxisAngle(as.set(0, 0, 1), -k * .5));
    },
    attaccaPapillon(dx = 0, dy = -1.2, dz = 6.2) { mix.update(0); gruppo.updateMatrixWorld(true); const p = O.Neck.getWorldPosition(V()); papi.scale.setScalar(.1); papi.position.set(p.x + dx * .1, p.y + dy * .1, p.z + dz * .1); papi.rotation.x = -.35; gruppo.parent.add(papi); papi.updateMatrixWorld(true); (O.Spine2 || O.Neck).attach(papi); },
  });
}
