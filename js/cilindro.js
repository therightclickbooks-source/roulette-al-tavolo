// Il cilindro: vasca in legno laccato, rotore con le 37 caselle, pallina d'avorio. Unità: 1 = 10 cm.
import * as T from 'three';
import { CILINDRO, colore, dado } from './regole.js';
import { STILE } from './stili.js';
import { nitido } from './tavolo.js';

const PASSO = Math.PI * 2 / 37, R_PISTA = 3.53, R_CASELLA = 1.87, RB = .105;
const giro = (punti, n = 148) => new T.LatheGeometry(punti.map(p => new T.Vector2(...p)), n);
const mod = (x, m) => ((x % m) + m) % m;

// profilo interno della vasca: raggio → altezza della superficie su cui rotola la pallina
const PROFILO = [[1.62, .11], [2.1, .13], [2.12, .29], [2.48, .37], [2.56, .4], [3.36, .8], [3.45, .86], [3.6, .93], [3.7, 1.04]];
const quota = r => { for (let i = 1; i < PROFILO.length; i++) if (r <= PROFILO[i][0]) { const [a, b] = [PROFILO[i - 1], PROFILO[i]]; return b[1] + (a[1] - b[1]) * (b[0] - r) / (b[0] - a[0]); } return 1.04; };
const DEFLETTORI = [...Array(8)].map((_, i) => i * Math.PI / 4 + .2);

export function creaCilindro(tex) {
  const g = new T.Group(), rotore = new T.Group(); g.add(rotore);
  const legno = (u, v, col = 0xffffff, ruv = .38) => {
    const m = tex.legno.clone(), n = tex.legnoN.clone(); for (const t of [m, n]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(u, v); t.needsUpdate = true; }
    return new T.MeshPhysicalMaterial({ map: m, normalMap: n, normalScale: new T.Vector2(.25, .25), color: col, roughness: ruv, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 });
  };
  const ottone = new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .19, envMapIntensity: 1.5 });
  const cromo = new T.MeshStandardMaterial({ color: 0xf2f4f6, metalness: 1, roughness: .13, envMapIntensity: 1.5 });
  const ombre = m => { m.castShadow = m.receiveShadow = true; return m; };
  const add = (geo, mat, dove = g) => { const m = ombre(new T.Mesh(geo, mat)); dove.add(m); return m; };

  // vasca, dall'esterno verso l'interno
  add(giro([[4.02, -.02], [4.14, .05], [4.2, .35], [4.2, .8], [4.14, 1.02], [4.02, 1.12], [3.9, 1.15]]), legno(9, .55, STILE.legno));
  add(giro([[3.9, 1.15], [3.86, 1.165], [3.82, 1.15]]), ottone);
  add(giro([[3.82, 1.15], [3.76, 1.14], [3.7, 1.04], [3.62, .945], [3.53, .9], [3.45, .86], [3.4, .83]]), legno(12, .3, STILE.cilindro, .3));
  add(giro([[3.4, .83], [3.375, .835], [3.36, .8]]), ottone);
  add(giro([[3.36, .8], [2.96, .6], [2.56, .4]]), legno(10, .5, STILE.cilindro));
  add(giro([[2.56, .4], [2.535, .41], [2.515, .37], [2.5, .2]]), ottone);
  const def = new T.OctahedronGeometry(1, 0);
  DEFLETTORI.forEach((a, i) => {
    const m = add(def, cromo), lungo = i % 2; m.position.set(Math.sin(a) * 2.98, .655, Math.cos(a) * 2.98);
    m.rotation.set(0, a, 0); m.rotateX(-.46); m.scale.set(lungo ? .055 : .2, .05, lungo ? .24 : .07);
  });

  // rotore: anello dei numeri
  const cv = document.createElement('canvas'); const N = tex.grande ? 192 : 110; cv.width = 37 * N; cv.height = tex.grande ? 768 : 512; const c = cv.getContext('2d'); c.scale(N / 112, cv.height / 512);
  const TINTE = { rosso: [STILE.rosso, STILE.rosso], nero: [STILE.nero, STILE.nero], verde: [STILE.verde, STILE.verde] };
  CILINDRO.forEach((n, i) => {
    const x = i * 112, [a, b] = TINTE[colore(n)], s = c.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, a); s.addColorStop(1, b); c.fillStyle = s; c.fillRect(x, 0, 113, 512);
    c.fillStyle = '#d8b25c'; c.fillRect(x - 2, 0, 4, 512); if (!i) c.fillRect(37 * 112 - 2, 0, 2, 512);
    c.save(); c.translate(x + 56, 118); c.scale(1, 1.18); c.fillStyle = '#ffffff'; c.font = '700 88px Bodoni, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 4); c.restore();
  });
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.x = -1; t.offset.x = .5 / 37; t.anisotropy = 16;
  // la v della tornitura segue i punti: anello numeri (metà alta della figura), fondo caselle (metà bassa)
  const lacca = nitido(new T.MeshPhysicalMaterial({ map: t, roughness: .62, clearcoat: .22, clearcoatRoughness: .3, envMapIntensity: .3 }));
  const anello = giro([[2.49, .375], [2.1, .29]], 37 * 6), uv = anello.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i) * .5); add(anello, lacca, rotore);
  const fondo = giro([[2.1, .29], [2.1, .13], [1.8, .1], [1.62, .1]], 37 * 6), uf = fondo.attributes.uv; for (let i = 0; i < uf.count; i++) uf.setY(i, .44 - uf.getY(i) * .4);
  add(fondo, new T.MeshStandardMaterial({ map: t, roughness: .38, metalness: .25, envMapIntensity: .8 }), rotore);
  add(giro([[2.5, .3], [2.505, .375], [2.485, .382], [2.47, .37]]), ottone, rotore); add(giro([[2.115, .29], [2.1, .305], [2.085, .285]]), ottone, rotore);
  const setti = new T.InstancedMesh(new T.BoxGeometry(.022, .17, .49), cromo, 37), o = new T.Object3D();
  for (let i = 0; i < 37; i++) { const a = -(i + .5) * PASSO; o.position.set(Math.sin(a) * 1.862, .195, Math.cos(a) * 1.862); o.rotation.set(0, a, 0); o.updateMatrix(); setti.setMatrixAt(i, o.matrix); }
  ombre(setti); rotore.add(setti);
  // cono e torretta
  add(giro([[1.63, .1], [1.63, .3]]), ottone, rotore);
  add(giro([[1.63, .3], [1.6, .325], [1.56, .32]]), ottone, rotore);
  add(giro([[1.56, .32], [1.1, .43], [.62, .6], [.42, .7]]), legno(6, .8, 0xe0ab90), rotore);
  add(giro([[.46, .67], [.47, .73], [.38, .78], [.27, .82], [.17, .95], [.13, 1.12], [.15, 1.22], [.24, 1.28], [.27, 1.35], [.24, 1.42], [.13, 1.48], [.09, 1.56], [.13, 1.63], [.16, 1.71], [.11, 1.8], [0, 1.84]], 64), ottone, rotore);
  for (let i = 0; i < 4; i++) {
    const b = new T.Group(), asta = ombre(new T.Mesh(new T.CylinderGeometry(.034, .044, .78, 16), ottone)), pomo = ombre(new T.Mesh(new T.SphereGeometry(.095, 24, 16), ottone));
    asta.rotation.z = Math.PI / 2; asta.position.x = .58; pomo.position.x = 1; b.add(asta, pomo); b.position.y = 1.35; b.rotation.y = i * Math.PI / 2; rotore.add(b);
  }
  const palla = ombre(new T.Mesh(new T.SphereGeometry(RB, 40, 28), new T.MeshPhysicalMaterial({ color: 0xf4f6f8, roughness: .18, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 })));
  g.add(palla);

  // ── movimento ──
  let ang = 0, vel = .32, corsa = null, t0 = 0, ferma = null; // ferma: numero in cui la pallina riposa
  const polo = (r, y, a) => palla.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
  const angoloCasella = n => -CILINDRO.indexOf(n) * PASSO;
  g.userData = {
    rotore, palla, PASSO,
    get angolo() { return ang; },
    posa(n) { ferma = n; corsa = null; palla.visible = n != null; },
    /** Avvia il lancio. mano: angolo da cui parte la pallina. Restituisce durata e colpi da far suonare. */
    lancia(numero, seme, mano) { corsa = traiettoria(numero, seme, mano, ang, vel); t0 = 0; ferma = null; palla.visible = true; return corsa; },
    get tempo() { return corsa ? t0 : null; },
    get corsa() { return corsa; },
    passo(dt) {
      if (corsa) {
        t0 += dt; const s = corsa.leggi(Math.min(t0, corsa.fine)); ang = s.rot; polo(s.r, s.y, s.a); palla.rotation.set(s.a * 9, s.a * 5, t0 * 6); vel = s.v;
        if (t0 >= corsa.fine) { ferma = corsa.numero; corsa = null; }
      } else {
        vel += (.32 - vel) * Math.min(1, dt * .25); ang += vel * dt;
        if (ferma != null) polo(R_CASELLA, .115 + RB, ang + angoloCasella(ferma));
      }
      rotore.rotation.y = ang;
    },
  };
  return g;
}

/**
 * Il numero è già stato sorteggiato: qui si costruisce una corsa credibile che finisce lì.
 * Fasi: pista (la pallina rallenta), discesa, urto su un deflettore, rimbalzi tra le caselle, riposo. Il rotore gira al contrario.
 */
export function traiettoria(numero, seme, mano, rot0, vel0) {
  const d = dado(seme), H = 1 / 120, tra = (a, b) => a + (b - a) * d();
  const TP = tra(7.6, 9.4), TU = TP + .62, TC = TU + tra(.42, .56); // fine pista, urto, primo contatto col rotore
  const w0 = -tra(10.5, 11.8), w1 = -3.5;
  // rimbalzi: durata, altezza, caselle percorse sul rotore
  const n = 4 + Math.floor(d() * 4), salti = [];
  for (let k = 0; k < n; k++) { const f = 1 - k / n; salti.push({ d: .1 + .27 * f * tra(.8, 1.15), h: .5 * f * f * tra(.7, 1.1) + .05, j: k === 0 ? -Math.round(tra(4, 8)) : k === n - 1 ? (d() < .5 ? 1 : -1) : Math.round(tra(-3.4, 1.8) * f), fuori: d() < .4 ? tra(.1, .38) * f : 0 }); }
  // dopo il primo rimbalzo la pallina corre sui divisori: colpi fitti, uno per casella, come nella registrazione di Evian (uno ogni 110 ms)
  const fitti = 5 + Math.floor(d() * 5); salti.splice(1, 0, ...Array.from({ length: fitti }, () => ({ d: tra(.092, .128), h: tra(.035, .12), j: d() < .2 ? -2 : -1, fuori: d() < .25 ? tra(.03, .1) : 0 })));
  const TF = TC + salti.reduce((s, x) => s + x.d, 0), FINE = TF + 1.1;
  const rot = [], wr = t => vel0 + (2.1 - vel0) * Math.min(1, t / 1.2) - 1.15 * Math.max(0, Math.min(1, (t - 1.2) / (FINE - 1.2)));
  let a = rot0; for (let t = 0; t <= FINE + H; t += H) { rot.push(a); a += wr(t) * H; }
  const leggiRot = t => { const i = Math.min(rot.length - 2, Math.floor(t / H)), f = t / H - i; return rot[i] + (rot[i + 1] - rot[i]) * f; };
  const casa = -CILINDRO.indexOf(numero) * PASSO, somma = salti.reduce((s, x) => s + x.j, 0);
  const aC = casa - somma * PASSO + leggiRot(TC);               // angolo del primo contatto, imposto dal numero
  let aU = aC + 1.5 * (TC - TU) + .05;                          // l'urto avviene un po' prima, sul deflettore più vicino
  const def = DEFLETTORI.map(x => x + Math.round((aU - x) / (2 * Math.PI)) * 2 * Math.PI).sort((x, y) => Math.abs(x - aU) - Math.abs(y - aU))[0]; aU = def;
  // pista + discesa: velocità da w0 a w1, angolo totale aggiustato perché parta dalla mano della croupier
  const area = t => { const s = Math.min(1, t / TU), k = 1.7; return w1 * t + (w0 - w1) * TU * (1 - (1 - s) ** (k + 1)) / (k + 1); };
  const grezzo = area(TU), giusto = grezzo - (mod(grezzo - (aU - mano) + Math.PI, 2 * Math.PI) - Math.PI), scala = giusto / grezzo;
  const colpi = [{ t: TU, tipo: 'metallo', f: 1 }]; let q = TC; for (const s of salti) { colpi.push({ t: q, tipo: 'casella', f: Math.min(1, .5 + s.h * 1.3) }); q += s.d; } colpi.push({ t: TF, tipo: 'casella', f: .5 });
  return {
    numero, fine: FINE, pista: TP, urto: TU, contatto: TC, arrivo: TF, colpi,
    leggi(t) {
      const ro = leggiRot(t), v = wr(t); let r, y, an;
      if (t < TU) {
        an = aU - giusto + area(t) * scala; const s = Math.max(0, (t - TP) / (TU - TP)); r = R_PISTA - (R_PISTA - 2.98) * s * s; y = quota(r) + RB + Math.max(0, .3 - t * 1.6) * .5;
        if (t < TP) y += .012 * Math.abs(Math.sin(t * 31)) * (t / TP);
      } else if (t < TC) {
        const s = (t - TU) / (TC - TU); an = aU + (aC - aU) * s; r = 2.98 + (2.28 - 2.98) * s; y = quota(2.98) + (quota(2.28) - quota(2.98)) * s + RB + 4 * .3 * s * (1 - s);
      } else {
        let k = TC, j = 0, i = 0; while (i < salti.length && t > k + salti[i].d) { k += salti[i].d; j += salti[i].j; i++; }
        const base = casa - somma * PASSO;
        if (i < salti.length) {
          const s = (t - k) / salti[i].d, da = i ? R_CASELLA : 2.28; an = ro + base + (j + salti[i].j * s) * PASSO;
          r = da + (R_CASELLA - da) * s + salti[i].fuori * Math.sin(Math.PI * s); y = quota(da) * (1 - s) + .115 * s + RB + 4 * salti[i].h * s * (1 - s);
        } else { const e = t - TF; an = ro + casa + .3 * PASSO * Math.exp(-e * 6) * Math.sin(e * 26); r = R_CASELLA; y = .115 + RB + .05 * Math.exp(-e * 9) * Math.abs(Math.sin(e * 24)); }
      }
      return { a: an, r, y, rot: ro, v };
    },
  };
}
