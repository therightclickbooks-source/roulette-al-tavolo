// Collegamento tra banco e telefoni.
// Il banco pubblica lo stato intero del tavolo; ogni giocatore pubblica il proprio. Nessun messaggio è "di differenza":
// se uno si perde basta quello dopo, e chi rientra dopo aver bloccato lo schermo recupera tutto da solo.
//
// Ogni messaggio è firmato. Il codice del tavolo è ricavato dalla chiave pubblica del banco: chi lo conosce può chiedere
// di entrare, ma non può fingersi il banco, né un altro giocatore, né caricarsi fiches da solo.
//
// Due strade, stessa interfaccia: tre server MQTT pubblici insieme (contenuto cifrato), oppure la "room" se la pagina è aperta dentro Claude.

const SERVER = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const PREFISSO = 'roulette-tavolo-v1'; // cambia quando i telefoni con la pagina vecchia non capirebbero quella nuova
const enc = new TextEncoder(), dec = new TextDecoder();
const impronta = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esa = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const da64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const dentroClaude = () => typeof window !== 'undefined' && typeof window.claude?.use === 'function';

// ───────────────────────── identità e firme ─────────────────────────
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, FIRMA = { name: 'ECDSA', hash: 'SHA-256' };
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const idDi = async pub => esa((await impronta('persona|' + pub)).slice(0, 8));
export const codiceDi = async pub => [...(await impronta('tavolo|' + pub)).slice(0, 8)].map(b => ALFABETO[b % 31]).join('');
/** salvata: quello che ha restituito .segreto la volta prima; senza, nasce un'identità nuova. */
export async function identita(salvata) {
  let k; try { if (salvata) k = { priv: await crypto.subtle.importKey('jwk', salvata, EC, true, ['sign']), pub: salvata }; } catch { /* chiave rovinata: se ne crea un'altra */ }
  if (!k) { const c = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); k = { priv: c.privateKey, pub: await crypto.subtle.exportKey('jwk', c.privateKey) }; }
  const pub = k.pub.x + '.' + k.pub.y;
  return { pub, id: await idDi(pub), codice: await codiceDi(pub), segreto: k.pub, firma: async t => b64(new Uint8Array(await crypto.subtle.sign(FIRMA, k.priv, enc.encode(t)))) };
}
const chiavi = new Map();
async function autentico(o, codice) {
  try {
    if (typeof o?.k !== 'string' || typeof o.d !== 'string' || !Number.isSafeInteger(o.r)) return null;
    if (!chiavi.has(o.k)) { const [x, y] = o.k.split('.'); chiavi.set(o.k, { chiave: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y }, EC, false, ['verify']), id: await idDi(o.k), codice: await codiceDi(o.k) }); }
    const c = chiavi.get(o.k); if (!await crypto.subtle.verify(FIRMA, c.chiave, da64(o.f), enc.encode(`${codice}|${o.r}|${o.d}`))) return null;
    return { id: c.id, banco: c.codice === codice, r: o.r, dati: JSON.parse(o.d) };
  } catch { return null; }
}
const flusso = async (u, C) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new C('deflate-raw'))).arrayBuffer());
const stringi = o => flusso(enc.encode(JSON.stringify(o)), CompressionStream), allarga = async u => JSON.parse(dec.decode(await flusso(u, DecompressionStream)));

/** cb: stato(id, dati) · visto(id) · linea(collegati, totale). Il banco sente i giocatori, i giocatori sentono solo il banco. */
/** Il banco sente anche sé stesso: così trova il tavolo lasciato aperto su un altro dispositivo. doppio(dati, nuovo, dalVivo). */
export async function apriRete({ codice, io, banco }, cb) {
  let r = 0, ultimo = null, coda = null, chiusa = false; const viste = new Map();
  const riceve = async (o, dalVivo) => {
    const m = await autentico(o, codice); if (!m || chiusa) return;
    if (m.id === io.id) { if (banco && o.f !== ultimo?.f) { const nuovo = m.r > r; r = Math.max(r, m.r); cb.doppio?.(m.dati, nuovo, dalVivo); } return; }
    if (m.banco === !!banco) return; if (dalVivo) cb.visto(m.id);
    if ((viste.get(m.id) ?? -1) >= m.r) return; viste.set(m.id, m.r); cb.stato(m.id, m.dati);
  };
  const strada = dentroClaude() ? await reteClaude(codice, !!banco, riceve, cb) : await reteMqtt(codice, io.id, !!banco, riceve, cb, viste, () => ultimo);
  async function spedisci() { const s = coda; coda = null; if (!s || chiusa) return; r = Math.max(r + 1, Date.now()); const d = JSON.stringify(s), n = r; ultimo = { k: io.pub, r: n, d, f: await io.firma(`${codice}|${n}|${d}`) }; await strada.manda(ultimo); }
  let timer = 0;
  return {
    pubblica(s) { coda = s; timer ||= setTimeout(() => { timer = 0; spedisci(); }, 90); },
    chiudi(pulisci) { if (chiusa) return; chiusa = true; clearTimeout(timer); strada.chiudi(pulisci); },
  };
}

// ───────────────────────── MQTT ─────────────────────────
async function reteMqtt(codice, id, banco, riceve, cb, viste, ultimo) {
  const radice = `${PREFISSO}/${esa((await impronta(`stanza/${codice}`)).slice(0, 12))}`, mio = `${radice}/${banco ? 'b' : 'g'}`, suo = `${radice}/${banco ? 'g' : 'b'}`;
  const chiave = await crypto.subtle.importKey('raw', await impronta(`chiave/${codice}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const cifra = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, await stringi(o))); return unisci(iv, c); };
  const decifra = async u => { try { return await allarga(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, chiave, u.slice(12)))); } catch { return null; } };
  let chiusa = false;
  const locale = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server');
  const fili = (locale ? locale.split(',') : SERVER).map(url => new Filo(url, banco ? [`${suo}/#`, `${mio}/s/${id}`] : [`${suo}/#`], {
    aperto: async f => { linea(); if (ultimo()) f.invia(`${mio}/s/${id}`, await cifra(ultimo()), true); batti(); }, chiuso: () => linea(),
    arriva: async (tema, corpo, tenuto) => {
      if (chiusa || !corpo.length) return; const o = await decifra(corpo); if (!o || typeof o !== 'object') return; if (tema === `${mio}/s/${id}`) return riceve(o, !tenuto); const [tipo] = tema.slice(suo.length + 1).split('/');
      if (tipo === 's') return riceve(o, !tenuto);
      if (o.chiedi === id && ultimo()) return manda(`${mio}/s/${id}`, ultimo(), true);
      if (typeof o.p === 'string' && viste.has(o.p)) cb.visto(o.p);
      if (typeof o.p === 'string' && o.r > (viste.get(o.p) ?? -1)) manda(`${mio}/h`, { chiedi: o.p }, false); // mi manca qualcosa: lo richiedo
    },
  }));
  const linea = () => { if (!chiusa) cb.linea(fili.filter(f => f.pronto).length, fili.length); };
  const manda = async (tema, o, tieni) => { const c = o ? await cifra(o) : new Uint8Array(); fili.forEach(f => f.invia(tema, c, tieni)); };
  const batti = () => { if (ultimo() && !chiusa) manda(`${mio}/h`, { p: id, r: ultimo().r }, false); };
  const orologio = setInterval(batti, 4000), sveglia = () => { if (document.visibilityState === 'visible') { fili.forEach(f => f.controlla()); batti(); } };
  document.addEventListener('visibilitychange', sveglia); addEventListener('online', sveglia);
  return {
    manda: o => manda(`${mio}/s/${id}`, o, true),
    async chiudi(pulisci) { chiusa = true; clearInterval(orologio); document.removeEventListener('visibilitychange', sveglia); removeEventListener('online', sveglia); if (pulisci) await manda(`${mio}/s/${id}`, null, true); setTimeout(() => fili.forEach(f => f.chiudi()), 400); },
  };
}

/** Client MQTT 3.1.1 ridotto all'osso: collegati, ascolta dei temi, pubblica (QoS 0). */
export class Filo {
  constructor(url, temi, cb) { Object.assign(this, { url, temi, cb, pronto: false, attesa: 1000, finito: false }); this.apri(); }

  apri() {
    clearTimeout(this.riprova);
    let ws;
    try { ws = new WebSocket(this.url, ['mqtt']); } catch { return this.caduto(); }
    this.ws = ws; this.resto = new Uint8Array();
    ws.binaryType = 'arraybuffer';
    this.limite = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => {
      const nome = 'rl' + esa(crypto.getRandomValues(new Uint8Array(9)));
      ws.send(pacchetto(0x10, [...testo('MQTT'), 4, 2, 0, 40, ...testo(nome)]));
    };
    ws.onmessage = e => { if (ws === this.ws) this.leggi(new Uint8Array(e.data)); };
    ws.onclose = () => { if (ws === this.ws) this.caduto(); };
    ws.onerror = () => {};
  }

  caduto() {
    clearTimeout(this.limite); clearInterval(this.ping); clearTimeout(this.silenzio);
    const era = this.pronto; this.pronto = false; this.ws = null;
    if (era) this.cb.chiuso();
    if (this.finito) return;
    this.riprova = setTimeout(() => this.apri(), this.attesa * (0.8 + Math.random() * 0.4));
    this.attesa = Math.min(this.attesa * 2, 12000);
  }

  leggi(u) {
    let b = this.resto.length ? unisci(this.resto, u) : u;
    for (;;) {
      if (b.length < 2) break;
      let n = 0, k = 0, i = 1, fine = false;
      while (i < b.length && i < 5) { const x = b[i++]; n += (x & 127) << (7 * k++); if (!(x & 128)) { fine = true; break; } }
      if (!fine || b.length < i + n) break;
      this.pacchetto(b[0], b.subarray(i, i + n));
      b = b.subarray(i + n);
    }
    this.resto = b.slice();
  }

  pacchetto(testa, p) {
    clearTimeout(this.silenzio);
    const tipo = testa >> 4;
    if (tipo === 2) {
      if (p[1] !== 0) return this.ws.close();
      this.ws.send(pacchetto(0x82, [0, 1, ...this.temi.flatMap(t => [...testo(t), 0])]));
    } else if (tipo === 9) {
      clearTimeout(this.limite);
      this.pronto = true; this.attesa = 1000;
      this.ping = setInterval(() => this.controlla(), 25000);
      this.cb.aperto(this);
    } else if (tipo === 3) {
      const n = p[0] << 8 | p[1], q = testa >> 1 & 3, i = 2 + n + (q ? 2 : 0);
      this.cb.arriva(dec.decode(p.subarray(2, 2 + n)), p.slice(i), !!(testa & 1));
    }
  }

  invia(tema, corpo, tieni) {
    if (!this.pronto || this.ws?.readyState !== 1) return;
    this.ws.send(unisci(pacchetto(0x30 | (tieni ? 1 : 0), testo(tema), corpo.length), corpo));
  }

  /** Il filo è vivo? Se non risponde in 5 secondi lo riapre (capita dopo il blocco schermo). */
  controlla() {
    if (this.finito) return;
    if (!this.ws) { this.attesa = 1000; return this.apri(); }
    if (!this.pronto || this.ws.readyState !== 1) return;
    this.ws.send(new Uint8Array([0xC0, 0]));
    clearTimeout(this.silenzio);
    this.silenzio = setTimeout(() => { const w = this.ws; this.attesa = 1000; this.caduto(); w?.close(); }, 5000);
  }

  chiudi() { this.finito = true; clearTimeout(this.riprova); const w = this.ws; this.caduto(); w?.close(); }
}

const testo = s => { const u = enc.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
const unisci = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
function pacchetto(testa, corpo, extra = 0) {
  let n = corpo.length + extra; const l = [];
  do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n);
  return new Uint8Array([testa, ...l, ...corpo]);
}

// ───────────────────────── Claude ─────────────────────────
// Qui ogni pagina può tenere al massimo 4 KB: lo stato del banco viaggia compresso e diviso su quattro stanze.
const PEZZI = 4, MISURA = 3500;
async function reteClaude(codice, banco, riceve, cb) {
  const room = await window.claude.use('room').catch(() => null); if (!room) throw new Error('Questa pagina di Claude non può collegare più telefoni.');
  const stanze = await Promise.all([...Array(PEZZI)].map((_, i) => room.join(`rl1-${codice.toLowerCase()}-${i}`))), via = [], parti = new Map(); let vivi = [];
  const prova = async (peer, dalVivo) => { const p = parti.get(peer); if (!p?.[0]) return; const n = p[0].n, t = p[0].t; let s = ''; for (let i = 0; i < n; i++) { if (p[i]?.t !== t) return; s += p[i].s; } try { await riceve(await allarga(da64(s)), dalVivo); } catch { /* pezzi rovinati */ } };
  stanze.forEach((q, i) => via.push(q.onPeers(c => { if (!i) { vivi = c.peers.map(x => x.peer); for (const k of parti.keys()) if (!vivi.includes(k)) parti.delete(k); } for (const x of [...c.joined, ...c.updated]) { const d = x.presence?.d; if (!d || typeof d.s !== 'string' || x.sameTab) continue; if (!parti.has(x.peer)) parti.set(x.peer, []); parti.get(x.peer)[i] = d; prova(x.peer, true); } }, () => cb.linea(0, 1))));
  via.push(stanze[0].onConnection(ok => cb.linea(ok ? 1 : 0, 1), () => cb.linea(0, 1)));
  const orologio = setInterval(() => vivi.forEach(k => prova(k, true)), 4000); // ripassa le firme già viste: serve solo a sapere chi è ancora qui
  let eran = 1;
  return {
    async manda(o) { const s = b64(await stringi(o)), n = Math.max(1, Math.ceil(s.length / MISURA)), t = o.r; if (n > PEZZI) return console.warn('stato troppo grande', s.length); for (let i = Math.max(n, eran) - 1; i >= 0; i--) await stanze[i].presence({ d: i < n ? { t, n, s: s.slice(i * MISURA, (i + 1) * MISURA) } : null }).catch(() => {}); eran = n; },
    async chiudi() { clearInterval(orologio); via.forEach(f => f()); setTimeout(() => stanze.forEach(q => q.leave().catch(() => {})), 500); },
  };
}
