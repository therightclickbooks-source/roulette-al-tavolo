// Suoni del tavolo: ritagli di registrazioni vere (vedi README), messi a tempo con la pallina e con le fiches. La voce della croupier passa da un analizzatore che le muove la bocca.
import { VOCI } from './voci.js';
let ctx, uscita, vociGain, analisi, onda, sala, riverbero, attesa = 1; const cache = new Map(), scelte = { effetti: true, voce: true, lingua: 'fr' };
export const opzioni = scelte;
const PASSO = { rimbalzi: .3, fiche: .5, paga: 1.5 }, inizi = {};
const scarica = f => { if (!cache.has(f)) cache.set(f, fetch(`suoni/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(e => { cache.delete(f); throw e; })); return cache.get(f); };
const byte = k => { const [l, f] = k.split('/'), v = f && VOCI[l]?.[f]; return f ? (v ? scarica('voci-' + l).then(b => b.slice(v[0], v[0] + v[1])) : Promise.reject()) : scarica(k).then(b => b.slice(0)); };
const suoni = new Map(), prendi = k => { if (!suoni.has(k)) suoni.set(k, byte(k).then(b => ctx.decodeAudioData(b)).then(b => { if (PASSO[k]) inizi[k] = attacchi(b, PASSO[k]); return b; }).catch(() => { suoni.delete(k); return null; })); return suoni.get(k); };
// più colpi stanno in un file solo: qui si trova dove comincia ciascuno, perché ogni browser sposta l'mp3 di qualche millesimo
function attacchi(b, passo) { const d = b.getChannelData(0), n = Math.floor(b.duration / passo + .1), r = []; for (let i = 0; i < n; i++) { const da = Math.floor((i * passo + .01) * b.sampleRate), a = Math.min(d.length, Math.floor((i + 1) * passo * b.sampleRate)); let m = 0, j = da; for (let k = da; k < a; k++) m = Math.max(m, Math.abs(d[k])); while (j < a && Math.abs(d[j]) < m * .12) j++; r.push(Math.max(0, j / b.sampleRate - .003)); } return r; }
/** Va chiamata da un tocco: i browser non fanno suonare nulla prima. */
export function sveglia() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); uscita = ctx.createGain(); uscita.gain.value = .85; const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; uscita.connect(c).connect(ctx.destination);
    // il riverbero di una sala con moquette e soffitto alto: corto e scuro
    riverbero = ctx.createConvolver(); const n = Math.floor(ctx.sampleRate * 1.1), h = ctx.createBuffer(2, n, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { s += .35 * ((Math.random() * 2 - 1) - s); d[i] = s * Math.exp(-5.2 * i / n); } } riverbero.buffer = h; const w = ctx.createGain(); w.gain.value = .3; riverbero.connect(w).connect(uscita);
    vociGain = ctx.createGain(); analisi = ctx.createAnalyser(); analisi.fftSize = 512; onda = new Float32Array(512); vociGain.connect(analisi); analisi.connect(uscita); analisi.connect(riverbero); applica();
    prendi('sala').then(b => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 1; s.loopEnd = 34; sala = ctx.createGain(); sala.gain.value = 0; s.connect(sala).connect(uscita); s.start(0, 1); applica(); });
    ['rotola', 'rimbalzi', 'fiche', 'paga', 'ritira', 'applauso'].forEach(prendi); precarica();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const precarica = () => ['gioco', 'gioco2', 'rien', 'ultime', 'nessuno', 'pieno'].forEach(k => prendi(`${scelte.lingua}/${k}`));
export function applica() { if (!ctx) return; const t = ctx.currentTime; sala?.gain.setTargetAtTime(scelte.effetti ? .5 * attesa : 0, t, .7); vociGain.gain.setTargetAtTime(scelte.voce ? 1.15 : 0, t, .05); }
/** La sala trattiene il fiato mentre la pallina corre (0,3), si scioglie quando si ferma (1,6). */
export function fiato(x) { attesa = x; applica(); }
export function livello() { if (!ctx || !scelte.voce) return 0; analisi.getFloatTimeDomainData(onda); let s = 0; for (const x of onda) s += x * x; return Math.sqrt(s / onda.length); }
let fila = Promise.resolve();
export function lingua(l) { scelte.lingua = l; if (ctx) precarica(); }
export function parla(...frasi) { if (!ctx || !scelte.voce) return; const l = scelte.lingua; for (const k of frasi) { const pronta = prendi(`${l}/${k}`); fila = fila.then(async () => { const b = await pronta; if (!b || !scelte.voce) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(vociGain); s.start(); await new Promise(r => { s.onended = r; setTimeout(r, b.duration * 1000 + 300); }); }); } }

const attivo = () => ctx && scelte.effetti && ctx.state === 'running';
async function suona(k, vol, { pezzo, rate = 1, ritardo = 0 } = {}) {
  if (!attivo()) return; const b = await prendi(k); if (!b || !attivo()) return; const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + ritardo; s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(uscita); g.connect(riverbero);
  if (pezzo == null) s.start(t); else { const L = inizi[k], i = Math.floor(pezzo * L.length); s.start(t, L[i], (i + 1) * PASSO[k] - L[i]); }
}
const caso = (a, b) => a + Math.random() * (b - a);
export const fiche = (v = 1) => suona('fiche', .55 * v, { pezzo: Math.random(), rate: caso(.95, 1.08) });
export const paga = () => suona('paga', .7, { pezzo: Math.random(), rate: caso(.97, 1.04) });
export const ritira = () => suona('ritira', .8, { rate: .82 });
export const applauso = () => suona('applauso', .6);
export const casella = f => suona('rimbalzi', .5 + 1.1 * f, { pezzo: Math.random(), rate: caso(.95, 1.06) });
export function metallo() { // la pallina contro una losanga d'ottone: il colpo vero, più acuto, con la coda del metallo
  suona('rimbalzi', 1.7, { pezzo: Math.random(), rate: 1.4 }); if (!attivo()) return; const t = ctx.currentTime; [[3120, .05], [5230, .03], [7900, .015]].forEach(([f, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + .28); o.connect(g).connect(uscita); o.start(t); o.stop(t + .3); });
}
export const tocco = () => suona('fiche', .16, { pezzo: .2, rate: 1.3 });
/** La pallina in pista: il rotolio registrato, che gira intorno a chi ascolta insieme alla pallina disegnata e tace al primo contatto col rotore. */
export async function rotolamento(corsa) {
  if (!attivo()) return; const t0 = ctx.currentTime, b = await prendi('rotola'); if (!b || !attivo()) return; const salta = ctx.currentTime - t0, D = corsa.contatto - salta; if (D < .5) return; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.(); s.buffer = b;
  const N = 240, vol = new Float32Array(N), pan = new Float32Array(N); for (let i = 0; i < N; i++) { const x = salta + D * i / (N - 1), a = corsa.leggi(x).a; vol[i] = i < N - 1 ? .42 * (1 + .3 * Math.cos(a)) * (x > corsa.urto ? .45 : 1) : 0; pan[i] = Math.sin(a) * .55; }
  g.gain.setValueCurveAtTime(vol, t, D); s.connect(g); if (p) { p.pan.setValueCurveAtTime(pan, t, D); g.connect(p); p.connect(uscita); p.connect(riverbero); } else g.connect(uscita); s.start(t, salta); s.stop(t + D + .03);
}
