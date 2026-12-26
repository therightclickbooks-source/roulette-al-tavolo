import * as R from './regole.js';
import { creaScena } from './scena.js';
import { COLORI } from './tavolo.js';
import { PARTI, casuale, valido, disegna, immagine } from './avatar.js';
import { apriRete, identita, dentroClaude } from './rete.js';
import { creaBanco, verifica, nomeBuono, POSTI_TAVOLO, ULTIME } from './banco.js';
import { regole } from './regolamento.js';
import { TAVOLO, CHIAVE } from './proprietario.js';
import { apriChiave } from './parola.js';
import * as A from './suoni.js';
import { cartellino, miePuntate } from './cartellino.js';

const $ = i => document.getElementById(i), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), it = n => n.toLocaleString('it-IT'), segno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + it(Math.abs(n));
const MEM = { leggi(k) { try { return JSON.parse(localStorage.getItem('roulette-' + k)); } catch { return null; } }, scrivi(k, v) { try { v === null ? localStorage.removeItem('roulette-' + k) : localStorage.setItem('roulette-' + k, JSON.stringify(v)); } catch { /* navigazione privata: si gioca lo stesso */ } } };
const dopo = ms => new Promise(r => setTimeout(r, ms)), pillola = n => `<span class="num ${R.colore(n)}">${n}</span>`;
const DETTI = { fr: { gioco: 'Faites vos jeux', ultime: 'Les jeux sont faits', rien: 'Rien ne va plus' }, it: { gioco: 'Fate il vostro gioco', ultime: 'Ultime puntate', rien: 'Rien ne va plus' } }, IT = { gioco: 'fate il vostro gioco', ultime: 'ultime puntate', rien: 'le puntate sono chiuse' };
const detto = (k, coda = '') => { const fr = A.opzioni.lingua === 'fr'; return `${DETTI[A.opzioni.lingua][k]}<small>${[fr || k === 'rien' ? IT[k] : '', coda].filter(Boolean).join(', ')}</small>`; }, chiama = n => A.opzioni.lingua === 'fr' ? `${R.annuncioFr(n)}<em>${R.annuncio(n)}</em>` : R.annuncio(n);
const avviso = t => { const d = document.createElement('div'); d.textContent = t; $('avvisi').append(d); setTimeout(() => d.remove(), 3200); };
const faccia = (a, c) => `<span class="faccia" style="background:${COLORI[c]?.[1] || '#0c5134'}">${disegna(a)}</span>`;

let S3 = null, G = null, gettone = 5;
// G: { banco: motore o null, io, codice, T: stato mostrato, rete, linea, attivo: chi punta da qui, p: puntate mie, storia, ultima, m, seme, promesse, chat, richiesta, animata, visti }
const stretto = () => innerWidth <= 860 || innerHeight <= 520;
const schermi = ['ingresso', 'porta', 'persona', 'attesa'];
function mostra(nome) { for (const s of schermi) $(s).hidden = s !== nome; document.body.dataset.fase = nome || 'gioco'; const g = !nome; $('alto').hidden = $('basso').hidden = !g; if (!g) $('lato').hidden = true; margini(); }
function margini() {
  if (!S3) return; const g = document.body.dataset.fase === 'gioco', l = $('lato'), largo = !stretto();
  S3.margini(g ? { t: $('alto').offsetHeight + 4, b: $('basso').offsetHeight + 2, l: 6, r: !l.hidden && largo ? l.offsetWidth + 14 : 6 } : { t: 0, r: 0, l: 0, b: 0 });
  document.documentElement.style.setProperty('--basso', $('basso').offsetHeight + 'px'); document.documentElement.style.setProperty('--centro', `${(innerWidth - (g && !l.hidden && largo ? l.offsetWidth + 14 : 0)) / 2}px`); $('esito').style.left = 'var(--centro)';
}
addEventListener('resize', margini); new ResizeObserver(margini).observe($('basso'));

// ───────── avvio ─────────
(async () => {
  try {
    S3 = await creaScena($('scena'), { avanza: x => { $('barra').firstElementChild.style.width = Math.round(4 + 96 * x) + '%'; }, suono(tipo, d) { if (tipo === 'lancio') A.rotolamento(d); else if (d.tipo === 'metallo') A.metallo(); else A.casella(d.f); } });
  } catch (e) { console.error(e); $('motto').textContent = 'Non riesco ad aprire la sala. Questo telefono o browser potrebbe non supportare la grafica 3D: prova con Chrome o Safari aggiornati.'; $('barra').hidden = true; return; }
  S3.croupier.suona(A.livello); S3.avvia(); S3.automatica('sala', 0); $('barra').hidden = true; $('scelte').hidden = false; document.body.dataset.fase = 'ingresso'; margini(); await ingresso(); riprendi();
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.ROULETTE = { get G() { return G; }, get S3() { return S3; } };
})();
const UNICO = dentroClaude() ? '' : TAVOLO; // il sito ha un tavolo solo, quello del proprietario
let puoBanco = false, chiaveQui = false; // chiaveQui: questo dispositivo è già del banco, non serve la parola d'ordine
async function ingresso() {
  const chiave = MEM.leggi('chiave-banco'), h = decodeURIComponent(location.hash.slice(1)).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (dentroClaude()) { const u = await window.claude.use('user').catch(() => null); puoBanco = (await u?.isOwner().catch(() => false)) ?? false; }
  else { puoBanco = true; chiaveQui = !UNICO || !!(chiave && (await identita(chiave)).codice === UNICO); }
  if (dentroClaude()) chiaveQui = puoBanco;
  $('i-banco').hidden = !puoBanco;
  if (UNICO) $('i-codice').value = UNICO;
  else if (/^[A-Z2-9]{8}$/.test(h)) { $('i-codice').value = h; $('motto').textContent = 'Sei invitato a un tavolo: entra e scegli il tuo avatar.'; }
  else if (!puoBanco) $('motto').textContent = 'Per sederti serve il codice che ti ha dato il banco.';
  const scrive = !UNICO && !$('i-codice').value; $('i-entra').hidden = !scrive; $('i-gioca').hidden = scrive;
}
/** Chi era seduto e riapre il link torna al suo posto da solo, senza riscrivere niente. Vale finché non si alza di sua volontà o il banco lo espelle. */
function riprendi() { const c = MEM.leggi('ultimo'), m = MEM.leggi('persona'), h = $('i-codice').value; if (!c || !m?.nome || !valido(m.a) || (!UNICO && h && h !== c) || (UNICO && chiaveQui)) return; entra(UNICO || c, m.nome, m.a, true); }
$('i-banco').onclick = async () => { A.sveglia(); if (!chiaveQui) { $('b-parola').value = ''; $('b-errore').hidden = true; mostra('porta'); $('b-parola').focus(); return; } $('i-banco').disabled = true; try { await apriTavolo(MEM.leggi('chiave-banco')); } finally { $('i-banco').disabled = false; } };
$('b-indietro').onclick = () => mostra('ingresso');
$('porta').querySelector('form').onsubmit = async e => {
  e.preventDefault(); A.sveglia(); const b = $('b-apri'), t = $('b-parola').value; if (!t.trim()) return $('b-parola').focus(); b.disabled = true; b.textContent = 'Controllo…'; $('b-errore').hidden = true;
  try { const k = await apriChiave(t, CHIAVE); if (!k) { $('b-errore').textContent = 'Parola d’ordine sbagliata. Controlla l’ordine delle parole.'; $('b-errore').hidden = false; $('b-parola').select(); return; } $('b-parola').value = ''; $('b-parola').blur(); chiaveQui = true; await apriTavolo(k); } finally { b.disabled = false; b.textContent = 'Apri il tavolo'; }
};
$('i-gioca').onclick = () => $('i-entra').requestSubmit();
$('i-entra').onsubmit = e => { e.preventDefault(); A.sveglia(); const c = $('i-codice').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) return avviso('Il codice ha 8 caratteri'); const m = MEM.leggi('persona'); persona({ titolo: 'Chi si siede?', ok: 'Siediti', nome: m?.nome, a: m?.a, indietro: () => mostra('ingresso'), fatto(nome, a) { MEM.scrivi('persona', { nome, a }); entra(c, nome, a); } }); };

// ───────── avatar ─────────
let carta = null;
function persona(o) { carta = { ...o, a: valido(o.a) ? o.a : casuale() }; $('p-titolo').textContent = o.titolo; $('p-ok').textContent = o.ok; $('p-nome').value = o.nome || ''; vesti(); mostra('persona'); if (matchMedia('(hover:hover)').matches) $('p-nome').focus(); }
function vesti() { $('p-volto').innerHTML = disegna(carta.a); $('p-parti').innerHTML = PARTI.map(([n], i) => `<div class="parte"><button type="button" data-i="${i}" data-d="-1" aria-label="${n}: precedente">‹</button><span>${n}</span><button type="button" data-i="${i}" data-d="1" aria-label="${n}: successivo">›</button></div>`).join(''); }
$('p-parti').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = carta.a.split('-').map(Number), i = +b.dataset.i, n = PARTI[i][1]; v[i] = (v[i] + +b.dataset.d + n) % n; carta.a = v.join('-'); $('p-volto').innerHTML = disegna(carta.a); A.tocco(); };
$('p-caso').onclick = () => { carta.a = casuale(); $('p-volto').innerHTML = disegna(carta.a); A.tocco(); };
$('p-indietro').onclick = () => carta.indietro();
$('persona').onsubmit = e => { e.preventDefault(); const n = nomeBuono($('p-nome').value); if (!n) return $('p-nome').focus(); $('p-nome').blur(); carta.fatto(n, carta.a); };

// ───────── collegamento ─────────
const base = o => ({ T: null, linea: [0, 1], attivo: null, p: {}, storia: [], ultima: {}, m: -1, seme: null, promesse: {}, chat: [], kc: Date.now(), richiesta: null, animata: 0, occupata: false, visti: 0, arrivi: new Map(), prova: null, ...o });
/** Il tavolo può essere stato lasciato aperto altrove. Ogni apertura prende un turno più alto: vince l'ultima, le altre si chiudono da sole. turno: [numero, chi, quando]. */
const dopoDi = (a, b) => (a?.[0] || 0) - (b?.[0] || 0) || (a?.[2] || 0) - (b?.[2] || 0);
async function apriBanco(segreto, gia = null) {
  const io = await identita(segreto); MEM.scrivi('chiave-banco', io.segreto); const g = base({ io, codice: io.codice }), qui = MEM.leggi('banco'), coda = []; let altrove = gia, trovato = () => {};
  const senti = {
    stato(id, d) { g.arrivi.set(id, Date.now()); if (g.banco) g.banco.ricevi(id, d); else coda.push([id, d]); }, visto: id => g.arrivi.set(id, Date.now()), linea(a, b) { g.linea = [a, b]; if (a && !g.banco) setTimeout(trovato, 1500); if (G === g) disegnaLato(); },
    doppio(d, nuovo, dalVivo) {
      if (d?.v !== 1 || !Array.isArray(d.turno)) return; if (!g.banco) { if (!altrove || dopoDi(d.turno, altrove.turno) > 0) altrove = d; if (qui?.turno?.[1] === d.turno[1]) trovato(); return; }
      if (G !== g || d.turno[1] === g.turno[1]) return; if (d.turno[0] > g.turno[0] || (d.turno[0] === g.turno[0] && d.turno[1] > g.turno[1])) { const tardi = !dalVivo && Date.now() - g.aperto < 25000; esci(); if (tardi) return void apriTavolo(segreto, d); /* un server lento ha consegnato solo ora il tavolo lasciato altrove: si riapre con quello */ $('motto').textContent = 'Hai aperto il banco su un altro dispositivo, quindi qui si è chiuso. Tocca «Sono il banco» per riportarlo qui.'; } else if (nuovo) g.rete.pubblica(pubblico());
    },
  };
  try { const pronto = new Promise(k => { trovato = k; }); g.rete = await apriRete({ codice: io.codice, io, banco: true }, senti); if (!dentroClaude()) await Promise.race([pronto, dopo(4000)]); } catch (e) { console.warn(e); g.linea = [0, 0]; }
  let salvato = qui && (qui.codice === io.codice ? qui : { S: qui.S, viste: qui.viste, richieste: qui.richieste }); if (altrove && dopoDi(altrove.turno, qui?.codice === io.codice ? qui.turno : null) > 0) { const { turno, ...S } = altrove; salvato = { S }; }
  g.turno = [Math.max(qui?.turno?.[0] || 0, altrove?.turno[0] || 0) + 1, Math.random().toString(36).slice(2, 10), Date.now()]; g.aperto = Date.now(); G = g;
  g.banco = creaBanco({ codice: io.codice, salvato, cambia: () => { if (G !== g || !g.banco) return; /* chiuso mentre la pallina girava: il giro si paga già dentro creaBanco, prima che g.banco esista */ g.turno[2] = Date.now(); MEM.scrivi('banco', { ...g.banco.salva(), codice: io.codice, turno: g.turno }); g.rete?.pubblica(pubblico()); arriva(structuredClone(g.banco.S)); } });
  const locali = g.banco.S.o.filter(k => g.banco.S.G[k].l); g.attivo = locali[0] || null; mostra(null); pannello(stretto() && g.banco.S.o.length ? null : 'gente'); /* a tavolo vuoto la prima cosa da fare è invitare */
  g.orologio = setInterval(() => g.banco.presenti(id => Date.now() - (g.arrivi.get(id) || 0) < 16000), 4000);
  luceAccesa(); if (g.banco.S.f === 'esito') await g.banco.nuovaMano(); else { arriva(structuredClone(g.banco.S)); g.rete?.pubblica(pubblico()); }
  for (const [id, d] of coda) if (G === g) g.banco.ricevi(id, d);
  if (!g.banco.S.o.length) { S3.auto('primo', 1.6); setTimeout(() => A.parla('benvenuti'), 700); }
}
const attendi = si => { const e = $('attendi'); if (e) e.hidden = !si; }; // chi ha ancora in memoria la pagina di prima non ha questo riquadro
/** Apre il banco e, se qualcosa va storto, lo dice: un tasto che non fa niente non aiuta nessuno. */
async function apriTavolo(segreto, gia) {
  attendi(true); try { await apriBanco(segreto, gia); } catch (e) { console.error(e); const g = G; G = null; clearInterval(g?.orologio); g?.rete?.chiudi(false); mostra('ingresso'); $('motto').textContent = `Il tavolo non si è aperto. Ricarica la pagina e riprova. Se succede ancora, manda questa scritta a chi cura il gioco: ${e?.message || e}`; } finally { attendi(false); }
}
/** Quello che esce dal banco: tutto lo stato, tranne il seme ancora sigillato (che infatti non è in S). */
const pubblico = () => ({ ...structuredClone(G.banco.S), turno: [...G.turno] });
async function entra(codice, nome, a, torna) {
  MEM.scrivi('ultimo', codice);
  const io = await identita(MEM.leggi('chiave')); MEM.scrivi('chiave', io.segreto); const g = G = base({ io, codice, nome, a, torna, attivo: io.id }); mostra('attesa'); $('a-regole').innerHTML = regole(); $('a-volto').innerHTML = disegna(a); $('a-volto').className = 'respira'; disegnaAttesa();
  try { g.rete = await apriRete({ codice, io, banco: false }, { stato(_, d) { if (G === g) { g.banco_visto = Date.now(); arriva(d); } }, visto() { g.banco_visto = Date.now(); }, linea(x, y) { g.linea = [x, y]; if (G === g) { disegnaAttesa(); if (x) invia(); } } }); invia(); } catch (e) { $('a-titolo').textContent = 'Collegamento non riuscito'; $('a-testo').textContent = e.message; }
  g.orologio = setInterval(() => { if (G === g) disegnaAttesa(); }, 3000); luceAccesa();
}
const invia = () => { if (G && !G.banco) G.rete?.pubblica({ n: G.nome, a: G.a, m: G.m, p: G.p, x: G.seme, c: G.chat.slice(-5), q: G.richiesta }); };
function esci() { const g = G; if (!g) return; if (!g.banco) MEM.scrivi('ultimo', null); clearInterval(g.orologio); clearInterval(g.conta); if (!g.banco) { g.rete?.pubblica({ n: g.nome, via: 1 }); setTimeout(() => g.rete?.chiudi(true), 700); } else g.rete?.chiudi(false); G = null; S3.ritiraTutto(); S3.posti([]); S3.segna(null); $('esito').hidden = true; S3.automatica('sala', 1); mostra('ingresso'); ingresso(); }
$('a-esci').onclick = esci; addEventListener('pagehide', () => { if (G && !G.banco) G.rete?.pubblica({ n: G.nome, via: 1 }); }); addEventListener('pageshow', e => { if (e.persisted) invia(); });
let luce = null; async function luceAccesa() { try { luce = await navigator.wakeLock?.request('screen'); } catch { /* lo schermo si spegnerà da solo */ } } document.addEventListener('visibilitychange', () => { if (!document.hidden && G) luceAccesa(); });

function disegnaAttesa() {
  if ($('attesa').hidden || !G || G.banco) return; const T = G.T, fuori = T?.b?.includes(G.io.id), vivo = Date.now() - (G.banco_visto || 0) < 15000; let t, s;
  if (fuori) { MEM.scrivi('ultimo', null); t = 'Il banco non ti fa entrare'; s = 'Per questo tavolo il banco ha detto di no. Se è un errore, parlane con chi lo gestisce.'; $('a-volto').className = ''; }
  else if (!G.linea[0]) { t = G.torna ? `Rieccoti, ${G.nome}` : 'Mi collego al tavolo'; s = G.torna ? 'Ti riporto al tuo posto con le tue fiches.' : 'Controlla che il telefono abbia internet.'; }
  else if (!T || !vivo) { t = 'Il tavolo è ancora chiuso'; s = G.torna ? 'Appena il banco lo riapre ritrovi il tuo posto e le tue fiches.' : 'Ti faccio entrare appena il banco lo apre. Intanto ripassa le regole.'; }
  else if (T.o.length >= POSTI_TAVOLO) { t = 'Il tavolo è pieno'; s = `Ci sono già ${POSTI_TAVOLO} giocatori. Resta qui: se si libera un posto il banco può farti sedere.`; }
  else { t = 'Il banco ti fa entrare a momenti'; s = T.A?.[G.io.id] ? 'Ha ricevuto la tua richiesta. Intanto leggi le regole.' : 'Sto bussando al tavolo. Intanto leggi le regole.'; }
  $('a-titolo').textContent = t; $('a-testo').textContent = s;
}

// ───────── lo stato del tavolo arriva qui, uguale per banco e giocatori ─────────
function arriva(T) {
  if (!T || T.v !== 1 || typeof T.G !== 'object' || !Array.isArray(T.o)) return; const g = G, prima = g.T; g.T = T; const mio = g.banco ? null : T.G[g.io.id];
  if (!g.banco) {
    if (!mio) { if (document.body.dataset.fase !== 'attesa') { mostra('attesa'); $('a-regole').innerHTML = regole(); $('esito').hidden = true; } g.dentro = 0; return disegnaAttesa(); }
    if (!g.dentro) { g.dentro = 1; if (g.torna) { g.torna = false; avviso(`Rieccoti, ${g.nome}: hai ancora ${it(mio.s)} fiches`); } mostra(null); pannello(stretto() ? null : 'gente'); A.parla('nuovo'); if (T.f === 'gira' || T.f === 'esito') { g.animata = T.m; if (T.f === 'esito' && T.z.length) S3.posa(T.z[0]); } S3.auto('tavolo', 1.6); }
    const era = prima?.G[g.io.id]; if (era && mio.r > era.r) { avviso(`Il banco ti ha dato ${it(mio.r - era.r)} fiches`); A.paga(); } if (era && (mio.r > era.r || (era.q && !mio.q))) g.richiesta = null;
    if (T.f === 'puntate') g.promesse = { [T.m]: T.h, [T.m - 1]: g.promesse[T.m - 1] };
    if (T.f === 'chiusa' && T.m === g.m && !g.seme) { g.seme = R.nuovoSeme(); invia(); }
  } else if (T.f === 'puntate') g.promesse = { [T.m]: T.h };
  if (T.m !== g.m) { const primo = g.m < 0; g.m = T.m; g.p = primo && mio && T.f === 'puntate' ? { ...mio.p } : {}; g.storia = []; /* chi rientra ritrova anche le puntate che aveva sul tappeto */ g.seme = null; g.prova = null; if (prima) $('esito').hidden = true; g.nuova = 1; if (!g.banco) invia(); }
  for (const m of T.ch) if (m[0] > (g.letti ?? -1)) { if (g.letti != null && m[1] && m[1] !== (g.banco ? 'B' : g.io.id)) { if ($('lato').hidden || $('lato').dataset.l !== 'chat') g.visti++; } } g.letti = T.ch.at(-1)?.[0] ?? g.letti ?? 0;
  if (T.f === 'puntate' && g.nuova && !g.occupata) apreMano();
  if (T.f === 'ultime' && prima?.f !== 'ultime') { A.parla('ultime'); let k = ULTIME; const tic = () => { if (G !== g || g.T.f !== 'ultime' || k < 1) return; annuncia(detto('ultime', k), 1300); k--; setTimeout(tic, 1000); }; tic(); }
  if (T.f === 'gira' && g.animata !== T.m) giro(T);
  disegnaTavolo(); disegnaBasso(); disegnaLato(); disegnaAlto();
}
function apreMano() { const g = G; S3.segna(null); if (!g.T.o.length) return; g.nuova = 0; A.parla(g.T.m % 3 === 1 ? 'gioco' : 'gioco2'); annuncia(detto('gioco'), 2100); if (!S3.scelto) { S3.auto('primo', 1); S3.croupier.invita(); clearTimeout(g.verso); g.verso = setTimeout(() => { if (G === g && !g.occupata) S3.auto('tavolo', 1.5); }, 2500); } }
let tAnn = 0; function annuncia(html, ms) { $('annuncio').innerHTML = html; $('annuncio').className = 'si'; clearTimeout(tAnn); tAnn = setTimeout(() => { $('annuncio').className = ''; }, ms); }

async function giro(T) {
  const g = G; g.animata = T.m; g.occupata = true; clearTimeout(g.verso); mira(null); $('esito').hidden = true; if (stretto() && document.activeElement !== $('m-testo')) pannello(null); const lista = giocatori(T); annuncia(detto('rien'), 2200); A.parla('rien'); A.fiato(.3);
  verifica(g.codice, T.g, g.promesse[T.m], g.io.id, g.seme).then(v => { g.prova = v; });
  await Promise.race([S3.lancia(T.g.n, `${T.m}|${T.g.x}`), dopo(19000)]); // se lo schermo era spento l'animazione non avanza: dopo 19 secondi si va avanti
  if (G !== g) return; const n = T.g.n; const pieno = lista.some(q => q.p[n]); A.fiato(pieno ? 1.9 : 1.5); setTimeout(() => A.fiato(1), 4500); if (pieno) setTimeout(A.applauso, 3100); A.parla('n' + n, pieno ? 'pieno' : 'nessuno'); S3.vincente(n); annuncia(`<span class="grande ${R.colore(n)}">${n}</span><small>${chiama(n)}</small>`, 3400); g.banco?.arrivata();
  await dopo(1700); if (G !== g) return; const pag = []; for (const q of lista) for (const [k, v] of Object.entries(q.p)) { const w = R.incasso({ [k]: v }, n); if (w) pag.push({ id: q.id, k, vinto: w - v }); }
  g.occupata = 'paga'; const t = S3.regola(n, lista, pag, x => x === 'ritira' ? A.ritira() : A.paga()); await dopo(Math.min(4200, 900 + t * 700)); if (G !== g) return;
  for (let i = 0; i < 40 && g.T.f === 'gira'; i++) await dopo(100); if (G !== g) return; g.occupata = false; disegnaTavolo(); disegnaLato(); disegnaAlto(); disegnaBasso(); if (g.T.m === T.m) tabellone(T, lista);
  if (g.nuova) apreMano(); else if (g.banco) contaNuova();
}
function contaNuova() { const g = G; let k = 14; clearInterval(g.conta); g.resta = k; g.conta = setInterval(() => { if (G !== g || g.T.f !== 'esito') return clearInterval(g.conta); g.resta = --k; if (k <= 0) { clearInterval(g.conta); g.banco.nuovaMano(); } else disegnaBasso(); }, 1000); disegnaBasso(); }

// ───────── disegno ─────────
const mie = id => G.banco ? G.T.G[id]?.p || {} : id === G.io.id && (G.T.f === 'puntate' || G.T.f === 'ultime') && G.m === G.T.m ? G.p : G.T.G[id]?.p || {};
const giocatori = T => T.o.map(id => ({ id, c: T.G[id].c, p: T.f === 'puntate' || T.f === 'ultime' ? mie(id) : T.G[id].p }));
function disegnaTavolo() {
  const g = G, T = g.T; if (g.occupata) return; const L = giocatori(T); S3.puntate(T.f === 'esito' ? [] : L, () => A.fiche());
  const dati = T.o.map(id => { const q = T.G[id], im = immagine(q.a); if (!im.i.complete || !im.i.naturalWidth) im.pronta.then(() => { if (G === g && !im.fatto) { im.fatto = 1; disegnaTavolo(); } }); return { id, nome: q.n, av: q.a, saldo: q.s - (T.f === 'esito' ? 0 : R.totale(mie(id))), c: q.c, img: im.i.complete && im.i.naturalWidth ? im.i : null, attivo: id === g.attivo }; }); S3.posti(dati);
}
function disegnaAlto() { const T = G.T; if (!G.occupata || G.occupata === 'paga') { $('storia').innerHTML = T.z.slice(0, 16).map(pillola).join(''); S3.storico(T.z); } $('nuovi').hidden = !G.visti && !(G.banco && Object.keys(T.A).length); $('nuovi').textContent = G.visti + (G.banco ? Object.keys(T.A).length + T.o.filter(k => T.G[k].q).length : 0); }
function disegnaBasso() {
  const g = G, T = g.T; if (!T) return; const q = T.G[g.attivo], aperto = T.f === 'puntate' || T.f === 'ultime', p = q ? mie(g.attivo) : {}, tot = aperto || g.occupata || T.f === 'chiusa' ? R.totale(p) : 0, resta = q ? q.s - (T.f === 'esito' ? (g.occupata && q.u ? q.u[1] : 0) : tot) : 0, /* finché si paga, il saldo resta quello di prima */ locali = g.banco ? T.o.filter(k => T.G[k].l) : [];
  $('seduti').hidden = locali.length < 2; $('seduti').innerHTML = locali.length > 1 ? locali.map(k => `<button data-k="${k}" aria-pressed="${k === g.attivo}" title="${esc(T.G[k].n)}">${faccia(T.G[k].a, T.G[k].c)}</button>`).join('') : '';
  $('io').innerHTML = q ? `<b>${it(resta)}</b><span>${g.banco ? esc(q.n) : 'fiches'}${tot ? `, ${it(tot)} sul tappeto` : ''}</span>${g.banco ? '' : `<button id="chiedi">${q.q || g.richiesta ? 'Richiesta inviata' : 'Chiedi fiches'}</button>`}` : g.banco ? `<b>Banco</b><span>${T.o.length ? `${T.o.length} al tavolo` : 'Nessun giocatore'}</span>` : '';
  const c = COLORI[q?.c ?? 1]; $('gettoni').hidden = $('mosse').hidden = !q; $('gettoni').innerHTML = R.GETTONI.map(v => `<button class="gett" role="radio" aria-checked="${v === gettone}" data-v="${v}" style="--c:${c[1]}" ${resta < v || !aperto ? 'disabled' : ''}>${v}</button>`).join('');
  $('mie').innerHTML = q && tot ? miePuntate(p, R.POSTI) : ''; $('mie').hidden = !q || !tot;
  const u = g.ultima[g.attivo]; $('m-annulla').disabled = !aperto || !g.storia.length; $('m-togli').disabled = !aperto || !tot; $('m-ripeti').disabled = !aperto || !u || !!tot || R.totale(u) > resta; $('m-doppio').disabled = !aperto || !tot || tot > resta;
  const b = $('gira'); b.hidden = !g.banco; if (g.banco) { const [t, s, on] = !T.o.length ? ['Gira', 'fai sedere qualcuno', 0] : T.f === 'puntate' && !g.occupata ? ['Gira', matchMedia('(hover:hover)').matches ? 'tasto spazio' : 'lancia la pallina', 1] : T.f === 'ultime' ? ['Ultime puntate', '', 0] : T.f === 'esito' && !g.occupata ? ['Nuova mano', `parte da sola tra ${g.resta ?? 14}`, 1] : ['In gioco', '', 0]; b.firstElementChild.textContent = t; b.lastElementChild.textContent = s; b.disabled = !on; }
}
let apertoCassa = null;
function pannello(l) { const e = $('lato'); if (!l) { e.hidden = true; return margini(); } e.hidden = false; e.dataset.l = l; for (const b of e.querySelectorAll('[data-l]')) b.setAttribute('aria-selected', b.dataset.l === l); if (l === 'chat' && G) { G.visti = 0; if (G.T) disegnaAlto(); } if (l === 'regole' && !$('t-regole').firstChild) $('t-regole').innerHTML = regole(); margini(); disegnaLato(); }
function disegnaLato() {
  const e = $('lato'), g = G; if (!g?.T || e.hidden) return; const T = g.T, l = e.dataset.l; $('l-invita').hidden = !g.banco;
  if (l === 'gente') {
    if (document.activeElement?.closest('#t-gente') && document.activeElement.tagName === 'INPUT') return; // non cancellare quello che il banco sta scrivendo
    const at = Object.entries(T.A), nascosto = g.occupata && T.f === 'esito', rid = g.occupata ? null : 1;
    let h = g.banco ? `<div class="invita"><b>Invita al tavolo</b><div><button class="oro" data-f="manda">WhatsApp</button><button class="chiaro" data-f="copia">Copia link</button><button class="chiaro" data-f="qr">QR</button></div></div>` : ''; h += g.banco && at.length ? `<div class="titoletto">Chiedono di sedersi</div>` + at.map(([id, a]) => { const era = g.banco.lasciato(id); return `<div class="pers bussa">${faccia(a.a)}<strong>${esc(a.n)}</strong><span><button class="oro" data-f="ammetti" data-id="${id}">${era ? 'Nuovo posto' : 'Ammetti'}</button> <button data-f="rifiuta" data-id="${id}" aria-label="Rifiuta ${esc(a.n)}">No</button></span>${era ? `<button class="oro torna" data-f="ridai" data-id="${id}" data-q="${era}">Ridai il suo posto, ${it(T.G[era].s)} fiches</button>` : ''}</div>`; }).join('') : '';
    h += `<div class="titoletto">${T.o.length ? `Al tavolo, ${T.o.length} di ${POSTI_TAVOLO}` : 'Il tavolo è vuoto'}</div>`;
    h += T.o.map(id => { const q = T.G[id], d = q.s - q.r, s = nascosto ? '…' : it(q.s - (T.f === 'esito' ? 0 : R.totale(mie(id)))), ap = g.banco && apertoCassa === id;
      return `<div class="scheda ${ap ? 'aperta' : ''}"><${g.banco ? `button data-f="apri" data-id="${id}"` : 'div'} class="pers ${q.on ? '' : 'via'}">${faccia(q.a, q.c)}<span><strong>${esc(q.n)}${id === g.io.id ? ' (tu)' : ''}</strong><small>${q.on ? q.l ? 'su questo schermo' : R.totale(mie(id)) && T.f !== 'esito' ? it(R.totale(mie(id))) + ' sul tappeto' : 'al tavolo' : 'non collegato'}${q.z ? ', chat spenta' : ''}</small></span><span class="soldi"><b>${s}</b>${nascosto ? '' : `<span class="${d > 0 ? 'su' : d < 0 ? 'giu' : ''}">${d ? segno(d) : 'in pari'}</span>`}</span></${g.banco ? 'button' : 'div'}>` +
        (g.banco && q.q ? `<div class="chiede"><span>Chiede ${it(q.q)} fiches</span><button class="oro" data-f="dai" data-id="${id}" data-q="${q.q}">Carica</button><button data-f="ignora" data-id="${id}">No</button></div>` : '') +
        (ap ? `<div class="cassa"><div>${[50, 100, 500, 1000].map(v => `<button class="oro" data-f="dai" data-id="${id}" data-q="${v}">+${it(v)}</button>`).join('')}</div><div class="due"><input id="quante" inputmode="numeric" placeholder="Altra quantità" aria-label="Quantità di fiches"><button class="oro" data-f="daiN" data-id="${id}">Carica</button><button data-f="togliN" data-id="${id}">Ritira</button></div><div class="due" style="grid-template-columns:1fr 1fr">${q.l ? '<span></span>' : `<button data-f="silenzia" data-id="${id}">${q.z ? 'Riaccendi chat' : 'Spegni chat'}</button>`}<button class="brutto" data-f="espelli" data-id="${id}">${g.sicuro === id ? 'Tocca ancora per espellere' : q.l ? 'Fai alzare' : 'Espelli'}</button></div></div>` : '') + '</div>'; }).join('');
    if (g.banco) h += `<button class="chiaro" data-f="aggiungi" ${g.banco.pieno() ? 'disabled' : ''}>Aggiungi un giocatore su questo schermo</button>`;
    if (g.banco && T.b.length) h += `<button class="chiaro" data-f="perdona">Fai ribussare chi hai espulso (${T.b.length})</button>`;
    if (!g.banco) h += `<button class="chiaro" data-f="alzati">Alzati dal tavolo</button>`;
    $('t-gente').innerHTML = h;
  } else if (l === 'chat') {
    const m = $('messaggi'), giu = m.scrollHeight - m.scrollTop - m.clientHeight < 60, io = g.banco ? 'B' : g.io.id, firma = T.ch.at(-1)?.[0] + '|' + T.ch.length; if (m.dataset.f === firma) return; m.dataset.f = firma;
    m.innerHTML = T.ch.length ? T.ch.map(([, id, n, t, o]) => !id ? `<div class="sist">${esc(t)}</div>` : id === io ? `<div class="msg mio"><p>${esc(t)}</p></div>` : `<div class="msg">${T.G[id] ? faccia(T.G[id].a, T.G[id].c) : '<span class="faccia" style="background:#dcaa4c"></span>'}<p><b>${esc(n)}, ${esc(o)}</b>${esc(t)}</p></div>`).join('') : '<div class="sist">Ancora nessun messaggio.</div>'; if (giu) m.scrollTop = m.scrollHeight;
  } else if (l === 'invita' && g.banco) {
    const c = dentroClaude(), k = g.codice, stato = g.linea[0] ? 'Tavolo aperto: chi entra compare nei Giocatori.' : g.linea[1] ? 'Mi sto collegando a internet.' : 'Collegamento non disponibile: puoi giocare con tutti su questo schermo.', f = k + g.linea[0] + g.linea[1]; if ($('t-invita').dataset.f === f) return; $('t-invita').dataset.f = f;
    let qr = ''; if (!c && window.qrcode) { const q = qrcode(0, 'M'); q.addData(link()); q.make(); qr = `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`; }
    $('t-invita').innerHTML = `<p>${c ? 'Gli altri aprono questa stessa pagina e scrivono il codice.' : 'Fai inquadrare il QR oppure manda il link.'}</p>${UNICO ? '' : `<div class="codice">${k.slice(0, 4)} ${k.slice(4)}</div>`}${qr}<div class="fila"><button class="oro" data-f="copia">${c ? 'Copia il codice' : 'Copia il link'}</button>${c ? '' : '<button class="chiaro" data-f="manda">Manda su WhatsApp</button>'}</div><p>${stato}</p><p>Nessuno si siede finché non tocchi «Ammetti».</p>`;
  }
}
const link = () => location.origin + location.pathname.replace(/index\.html$/, '') + (UNICO ? '' : '#' + G.codice);
function tabellone(T, lista) {
  const g = G, n = T.g.n, ora = g.T, righe = lista.map(q => ({ id: q.id, t: R.totale(q.p), w: R.incasso(q.p, n) })).filter(x => ora.G[x.id]).sort((a, b) => (b.w - b.t) - (a.w - a.t));
  const v = g.prova, pr = v === true ? 'Sorteggio controllato: il codice sigillato prima delle puntate è lo stesso che ha dato il numero.' : v === false ? 'Attenzione: il codice svelato non corrisponde a quello sigillato prima delle puntate.' : 'Sei arrivato a mano iniziata: questo sorteggio non lo posso controllare.';
  $('esito').innerHTML = `<header>${pillola(n)}<div><h2>${R.annuncio(n)}</h2></div><button data-f="chiudi">Chiudi</button></header>${righe.length ? `<table><thead><tr><th>Giocatore</th><th>Puntato</th><th>Tornato</th><th>Mano</th><th>Fiches</th></tr></thead><tbody>${righe.map(x => { const q = ora.G[x.id], d = x.w - x.t; return `<tr><td><span>${faccia(q.a, q.c)}${esc(q.n)}</span></td><td>${it(x.t)}</td><td>${it(x.w)}</td><td class="netto ${d > 0 ? 'su' : d < 0 ? 'giu' : ''}">${x.t ? segno(d) || '0' : '–'}</td><td>${it(q.s)}</td></tr>`; }).join('')}</tbody></table>` : ''}<p class="prova">${pr}</p><details><summary>Vedi i codici</summary>Impronta: ${esc(g.promesse[T.m] || '–')}<br>Segreto: ${esc(T.g.x)}<br>Codici dei telefoni: ${esc(Object.values(T.g.y).join(', ') || 'nessuno')}</details>`;
  $('esito').hidden = false; const alto = $('esito').offsetHeight, libero = innerHeight - $('basso').offsetHeight - 10; $('esito').style.top = Math.max($('alto').offsetHeight + 6, libero - alto) + 'px';
}

// ───────── puntate ─────────
function cambia(nuove, ricorda = true) {
  const g = G, q = g.T.G[g.attivo]; if (!q || (g.T.f !== 'puntate' && g.T.f !== 'ultime')) return false; if (R.totale(nuove) > q.s) { avviso(q.s ? 'Fiches finite' : g.banco ? 'Prima carica le fiches a ' + q.n : 'Non hai fiches: chiedile al banco'); return false; }
  if (ricorda) g.storia.push([g.attivo, { ...mie(g.attivo) }]); if (R.totale(nuove)) g.ultima[g.attivo] = { ...nuove };
  if (g.banco) g.banco.punta(g.attivo, nuove); else { g.p = R.pulisci(nuove, q.s); invia(); disegnaTavolo(); disegnaBasso(); disegnaLato(); } return true;
}
const punta = id => { const p = { ...mie(G.attivo) }; p[id] = (p[id] || 0) + gettone; return cambia(p); };
function mira(p, x, y) { if (!p) { S3?.mira(null); $('mira').hidden = true; return; } const q = G.T.G[G.attivo], gia = mie(G.attivo)[p.id]; S3.mira(p, q?.c, gettone); $('mira').innerHTML = cartellino(p, gettone, gia || 0); $('mira').hidden = false; const c = $('mira'), w = c.offsetWidth, h = c.offsetHeight, sotto = innerHeight - $('basso').offsetHeight - 14, su = $('alto').offsetHeight + 4, lato = innerWidth > 760; /* di fianco al dito se c'è posto, altrimenti nella metà opposta del tavolo: i numeri accesi restano in vista */ c.style.left = (lato && $('lato').hidden && S3.piano === 'tavolo' ? Math.min(innerWidth * .19, x - 90) - w / 2 : lato ? x + 70 + w < innerWidth - 8 ? x + 70 : x - 70 - w : Math.max(8, Math.min(innerWidth - w - 8, x - w / 2))) + 'px'; c.style.top = (lato ? Math.max(su, Math.min(sotto - h, y - h / 2)) : y - h - 56 > su ? y - h - 56 : Math.min(sotto - h, y + 64)) + 'px'; }
const puoPuntare = () => G?.T && document.body.dataset.fase === 'gioco' && !G.occupata && (G.T.f === 'puntate' || G.T.f === 'ultime') && G.T.G[G.attivo];
let preso = null; const cv = $('scena');
cv.addEventListener('pointerdown', e => { A.sveglia(); $('menu-regia').hidden = $('menu-audio').hidden = true; if (!puoPuntare()) return; clearTimeout(G.verso); if (S3.piano !== 'tavolo' && !S3.scelto) { S3.auto('tavolo', .7); return; } preso = e.pointerId; cv.setPointerCapture(preso); mira(S3.sotto(e.clientX, e.clientY), e.clientX, e.clientY); });
cv.addEventListener('pointermove', e => { if (preso === e.pointerId || (e.pointerType === 'mouse' && puoPuntare() && preso == null)) mira(S3.sotto(e.clientX, e.clientY), e.clientX, e.clientY); });
cv.addEventListener('pointerup', e => { if (preso !== e.pointerId) return; preso = null; const p = puoPuntare() && S3.sotto(e.clientX, e.clientY); if (p) punta(p.id); if (e.pointerType !== 'mouse') mira(null); else if (p) mira(p, e.clientX, e.clientY); });
for (const t of ['pointercancel', 'pointerleave']) cv.addEventListener(t, () => { preso = null; mira(null); });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('gettoni').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { gettone = +b.dataset.v; A.fiche(.7); disegnaBasso(); } };
$('seduti').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { G.attivo = b.dataset.k; A.tocco(); disegnaBasso(); disegnaTavolo(); } };
$('m-annulla').onclick = () => { const s = G.storia; while (s.length) { const [id, p] = s.pop(); if (!G.T.G[id]) continue; G.attivo = id; cambia(p, false); break; } disegnaBasso(); };
$('m-togli').onclick = () => cambia({});
$('m-ripeti').onclick = () => { const u = G.ultima[G.attivo]; if (u) cambia({ ...u }) && A.paga(); };
$('m-doppio').onclick = () => cambia(Object.fromEntries(Object.entries(mie(G.attivo)).map(([k, v]) => [k, v * 2])));
$('io').onclick = e => { if (e.target.id !== 'chiedi') return; const q = G.T.G[G.io.id]; if (q.q || G.richiesta) return avviso('Il banco ha già la tua richiesta'); $('io').innerHTML = `<form id="quanto" style="display:flex;gap:6px"><input id="q-n" inputmode="numeric" value="200" aria-label="Quante fiches" style="width:92px"><button class="oro" style="margin:0;min-height:46px;padding:0 14px">Chiedi</button></form>`; $('q-n').select(); $('quanto').onsubmit = v => { v.preventDefault(); const n = Math.trunc(+$('q-n').value.replace(/\D/g, '')); if (!n) return disegnaBasso(); G.richiesta = [Date.now(), Math.min(100000, n)]; invia(); avviso('Richiesta inviata al banco'); disegnaBasso(); }; };

// ───────── comandi del banco ─────────
const premi = () => { A.sveglia(); const g = G; if (!g?.banco || !g.T.o.length || g.occupata) return; if (g.T.f === 'puntate') { mira(null); g.banco.gira(); } else if (g.T.f === 'esito') { clearInterval(g.conta); g.banco.nuovaMano(); } };
$('gira').onclick = premi;
addEventListener('keydown', e => { if (!G || document.body.dataset.fase !== 'gioco' || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); premi(); } else if (e.key >= '1' && e.key <= '6') { gettone = R.GETTONI[e.key - 1]; disegnaBasso(); } else if (e.key === 'z') $('m-annulla').click(); else if (e.key === 'f') document.documentElement.requestFullscreen?.().catch(() => {}); });
const AZIONI = {
  ammetti: id => { if (G.banco.ammetti(id)) { A.parla('nuovo'); apertoCassa = id; } else avviso('Il tavolo è pieno'); }, rifiuta: id => G.banco.rifiuta(id), perdona: () => G.banco.perdona(), ridai: (id, era) => { if (G.banco.ridai(id, era)) A.parla('nuovo'); else avviso('Quel posto è di nuovo collegato'); }, apri: id => { apertoCassa = apertoCassa === id ? null : id; G.sicuro = null; if (G.T.G[id]?.l) { G.attivo = id; disegnaBasso(); disegnaTavolo(); } },
  dai: (id, q) => { if (G.banco.carica(id, +q)) A.paga(); }, daiN: id => { const n = Math.trunc(+$('quante').value.replace(/\D/g, '')); $('quante').blur(); if (n) AZIONI.dai(id, n); }, togliN: id => { const n = Math.trunc(+$('quante').value.replace(/\D/g, '')); $('quante').blur(); if (n && !G.banco.carica(id, -n)) avviso('Non ha fiches libere da ritirare'); },
  ignora: id => G.banco.ignora(id), silenzia: id => G.banco.silenzia(id), espelli: id => { if (G.sicuro !== id) { G.sicuro = id; return; } G.sicuro = null; if (G.attivo === id) G.attivo = G.T.o.find(k => k !== id && G.T.G[k].l) || null; G.banco.espelli(id); },
  aggiungi: () => persona({ titolo: 'Nuovo giocatore', ok: 'Fai sedere', indietro: () => { mostra(null); pannello('gente'); }, fatto(n, a) { mostra(null); pannello('gente'); const id = G.banco.aggiungi(n, a); if (id) { G.attivo = id; apertoCassa = id; A.parla('nuovo'); if (S3.piano === 'primo' || S3.piano === 'sala') S3.auto('tavolo', 1.6); arriva(structuredClone(G.banco.S)); } } }),
  qr: () => pannello('invita'), alzati: esci, copia: async () => { const t = dentroClaude() ? G.codice : link(); try { await navigator.clipboard.writeText(t); avviso('Copiato'); } catch { avviso(t); } }, manda: () => window.open('https://wa.me/?text=' + encodeURIComponent('Ti aspetto al tavolo della roulette: ' + link()), '_blank', 'noopener'),
};
$('lato').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b || b.disabled) return; AZIONI[b.dataset.f](b.dataset.id, b.dataset.q); disegnaLato(); });
$('lato').querySelector('.linguette').onclick = e => { const b = e.target.closest('button[data-l]'); if (b) pannello(b.dataset.l); }; $('l-chiudi').onclick = () => pannello(null);
$('esito').onclick = e => { if (e.target.dataset.f === 'chiudi') $('esito').hidden = true; };
$('scrivi').onsubmit = e => { e.preventDefault(); const t = $('m-testo').value.trim(); if (!t) return; $('m-testo').value = ''; if (G.banco) G.banco.scrivi(t); else { if (G.T.G[G.io.id]?.z) return avviso('Il banco ha spento la tua chat'); G.chat.push([++G.kc, t]); invia(); } };
$('b-lato').onclick = () => { if (!$('lato').hidden) pannello(null); else pannello(G.visti ? 'chat' : 'gente'); };
const REGIE = [[null, 'Regia automatica'], ['tavolo', 'Tavolo'], ['cilindro', 'Cilindro'], ['pista', 'Bordo del cilindro'], ['croupier', 'Croupier'], ['sala', 'Sala']];
$('b-regia').onclick = () => { $('menu-audio').hidden = true; const m = $('menu-regia'); m.hidden = !m.hidden; m.innerHTML = REGIE.map(([k, t]) => `<button data-r="${k ?? ''}" aria-pressed="${(S3.scelto ?? null) === k}">${t}</button>`).join(''); };
$('menu-regia').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; clearTimeout(G.verso); b.dataset.r ? S3.inquadra(b.dataset.r) : S3.automatica(G.occupata ? null : 'tavolo'); $('menu-regia').hidden = true; };
$('b-audio').onclick = () => { A.sveglia(); $('menu-regia').hidden = true; $('menu-audio').hidden = !$('menu-audio').hidden; };
Object.assign(A.opzioni, MEM.leggi('audio') || {}); $('o-lingua').value = A.opzioni.lingua; $('o-lingua').onchange = e => { A.lingua(e.target.value); MEM.scrivi('audio', A.opzioni); A.parla('gioco2'); }; for (const k of ['voce', 'effetti']) { $('o-' + k).checked = A.opzioni[k]; $('o-' + k).onchange = e => { A.opzioni[k] = e.target.checked; A.applica(); MEM.scrivi('audio', A.opzioni); $('b-audio').classList.toggle('muto', !A.opzioni.voce && !A.opzioni.effetti); }; }
