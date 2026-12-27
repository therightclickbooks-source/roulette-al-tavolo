// Sito + server di messaggi MQTT locali, per le prove senza internet.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createWebSocketStream, WebSocketServer } from 'ws'; import Aedes from 'aedes';
const radice = path.resolve(import.meta.dirname, '..');
const tipi = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/manifest+json', json: 'application/json', mp3: 'audio/mpeg', jpg: 'image/jpeg', webp: 'image/webp' };
export function sito(porta) {
  const s = http.createServer((q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
    if (f === '/js/proprietario.js') f = '/test/proprietario-prova.js'; // nelle prove il tavolo e la parola d'ordine sono finti
    const p = path.join(radice, f); if (!p.startsWith(radice) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': tipi[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  return new Promise(ok => s.listen(porta, () => ok(s)));
}
export function broker(porta) {
  const a = new Aedes(), s = http.createServer(), w = new WebSocketServer({ server: s, handleProtocols: () => 'mqtt' });
  w.on('connection', (ws, q) => a.handle(createWebSocketStream(ws), q));
  return new Promise(ok => s.listen(porta, () => ok({ aedes: a, chiudi() { w.clients.forEach(c => c.terminate()); s.close(); a.close(); } })));
}
if (process.argv[1] === import.meta.filename) { await sito(8080); await broker(9001); console.log('http://localhost:8080/?server=ws://localhost:9001'); }
