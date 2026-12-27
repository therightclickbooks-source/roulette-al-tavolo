// La guida: in ogni momento dice una cosa sola da fare. Qui si decide soltanto cosa dire; a disegnarla ci pensa app.js.
const it = n => n.toLocaleString('it-IT'), QUANTE = [100, 200, 500, 1000];
export const ENTRARE = ['Chi sei', 'Ti fanno entrare', 'Prendi le fiches', 'Giochi'];
export const APRIRE = ['Invita', 'Fai entrare', 'Dai le fiches', 'Gira'];
export const MANO = ['Puntate', 'Pallina', 'Risultato'];
const uscito = n => n === 0 ? 'È uscito lo zero' : n == null ? '' : `È uscito ${[1, 8, 11].includes(n) ? 'l’' : 'il '}${n}`;
const FASE = { puntate: 0, ultime: 0, chiusa: 1, gira: 1, esito: 2, prepara: 2 };

/** Quello che aspetta una risposta del banco, dal più urgente: chi bussa, chi chiede fiches, chi è seduto e non ne ha mai avute. */
export function richieste(T) {
  return [
    ...Object.entries(T.A).map(([id, a]) => ({ tipo: 'bussa', id, nome: a.n, a: a.a })),
    ...T.o.filter(id => T.G[id].q).map(id => ({ tipo: 'chiede', id, nome: T.G[id].n, a: T.G[id].a, c: T.G[id].c, q: T.G[id].q })),
    ...T.o.filter(id => !T.G[id].q && !T.G[id].r && !T.G[id].s).map(id => ({ tipo: 'nuovo', id, nome: T.G[id].n, a: T.G[id].a, c: T.G[id].c })),
  ];
}
/** Chi ha finito di puntare, tra quelli collegati da un altro telefono. */
export const pronti = T => { const via = T.o.map(id => T.G[id]).filter(q => !q.l && q.on && (q.s || q.k)); return [via.filter(q => q.k).length, via.length]; };

/**
 * v: { T, banco, id (chi punta da qui), puntato, resta, gettone, occupata, pronto, richiesta, chiede, ultima, conto, tastiera }
 * → { passi, ora, titolo, testo, quante, invita, fiches, mosse, ripeti, tasto: { nome, sotto, f, spento, forte } }
 */
export function guida(v) {
  const { T } = v, q = v.id ? T.G[v.id] : null, aperto = !v.occupata && (T.f === 'puntate' || T.f === 'ultime'), fase = v.occupata && T.f === 'esito' ? 1 : FASE[T.f] ?? 0, o = { passi: MANO, ora: fase, titolo: '', testo: '' };
  const vinto = q?.u ? q.u[1] - q.u[0] : null, chi = v.banco && q ? `${q.n} ha` : 'Hai', esito = () => !q || vinto == null ? '' : vinto > 0 ? `${chi} vinto ${it(vinto)} fiches` : vinto < 0 ? `${chi} perso ${it(-vinto)} fiches` : 'Conto in pari';

  if (v.banco) {
    const ric = richieste(T), conFiches = T.o.some(id => T.G[id].s > 0);
    if (!T.o.length) return { ...o, passi: APRIRE, ora: ric.length ? 1 : 0, titolo: ric.length ? 'C’è qualcuno alla porta' : 'Invita i tuoi amici', testo: ric.length ? 'Tocca «Fai entrare» e gli dai le fiches.' : 'Manda il link. Chi lo apre bussa, e il suo nome compare qui.', invita: !ric.length };
    if (!conFiches && fase === 0) return { ...o, passi: APRIRE, ora: 2, titolo: 'Ora le fiches', testo: 'Sono gratis e virtuali: decidi tu quante.' };
    if (fase === 1) return { ...o, titolo: 'La pallina gira', testo: 'Rien ne va plus: le puntate sono chiuse.' };
    if (fase === 2) return { ...o, titolo: esito() || uscito(T.z[0]), testo: esito() ? uscito(T.z[0]) + '.' : 'I conti sono già fatti.', tasto: { nome: 'Nuova mano', sotto: `parte da sola tra ${v.conto ?? 14}`, f: 'premi' } };
    if (T.f === 'ultime') return { ...o, titolo: 'Ultime puntate', testo: 'Tra pochi secondi la pallina parte.', fiches: !!q, tasto: { nome: 'Sta per girare', sotto: '', spento: true } };
    const [si, tot] = pronti(T), sul = T.o.some(id => Object.keys(T.G[id].p).length), tutti = tot > 0 && si === tot;
    const io = q && !v.puntato ? [`${q.n}, tocca il tappeto`, `Ogni tocco mette ${it(v.gettone)} fiches.`] : null;
    o.titolo = tutti ? 'Tutti pronti' : io ? io[0] : tot ? 'Stanno puntando' : `Hai puntato ${it(v.puntato)}`; o.testo = tutti ? 'Lancia la pallina.' : tot ? `${si === 1 ? 'Ha' : 'Hanno'} finito ${si} su ${tot}. Puoi girare quando vuoi.` : io ? io[1] : 'Quando siete pronti, gira.';
    return { ...o, fiches: !!q, mosse: !!q && v.puntato > 0, ripeti: q && !v.puntato ? v.ultima : 0, tasto: { nome: 'Gira', sotto: v.tastiera ? 'tasto spazio' : 'lancia la pallina', f: 'premi', forte: tutti || (!tot && sul), quieto: !sul && !tutti } };
  }

  if (!q) return o; const vuoto = !q.s && !v.puntato;
  if (fase !== 1 && (vuoto || v.chiede)) {
    const nuovo = !q.r; if (nuovo) Object.assign(o, { passi: ENTRARE, ora: 2 });
    if (v.richiesta) return { ...o, titolo: `Hai chiesto ${it(v.richiesta)} fiches`, testo: 'Appena il banco te le dà, puoi puntare.', aspetta: true };
    return { ...o, titolo: nuovo || !vuoto ? 'Quante fiches vuoi?' : 'Hai finito le fiches', testo: 'Tocca una quantità: la richiesta arriva al banco.', quante: QUANTE, indietro: !vuoto };
  }
  if (fase === 1) return { ...o, titolo: 'La pallina gira', testo: v.puntato ? 'Queste sono le tue puntate.' : 'Questa mano la guardi.' };
  if (fase === 2) return { ...o, titolo: esito() || 'Non avevi puntato', testo: `${uscito(T.z[0])}. La prossima mano parte tra poco.` };
  if (T.f === 'ultime') return { ...o, titolo: 'Ultime puntate', testo: 'Il tappeto si chiude tra pochi secondi.', fiches: true, mosse: v.puntato > 0 };
  if (v.pronto) return { ...o, titolo: v.puntato ? 'Sei pronto' : 'Salti questa mano', testo: 'Il banco sta per lanciare la pallina.', aspetta: true, cambia: true };
  if (!v.puntato) return { ...o, titolo: 'Tocca il tappeto', testo: `Ogni tocco mette ${it(v.gettone)} fiches.`, fiches: true, ripeti: v.ultima, salta: true };
  return { ...o, titolo: `Hai puntato ${it(v.puntato)}`, testo: 'Tocca ancora per aggiungere.', fiches: true, mosse: true, tasto: { nome: 'Ho finito', sotto: 'dillo al banco', f: 'pronto' } };
}
export const scala = (passi, ora) => passi.map((t, i) => `<li class="${i < ora ? 'fatto' : i === ora ? 'ora' : ''}"${i === ora ? ' aria-current="step"' : ''}><i>${i + 1}</i><span>${t}</span></li>`).join('');
