// La chiave privata del banco viaggia cifrata dentro il sito: la apre solo chi conosce la parola d'ordine.
const b64 = u => btoa(String.fromCharCode(...u)), da64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** Maiuscole, spazi, trattini e accenti non contano: «Uno due-TRE» vale «uno-due-tre». */
export const pulita = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function serratura(parola, sale, giri) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pulita(parola)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: giri }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function chiudiChiave(parola, segreto, giri = 600000) {
  const sale = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await serratura(parola, sale, giri), new TextEncoder().encode(JSON.stringify(segreto)));
  return { giri, sale: b64(sale), iv: b64(iv), chiusa: b64(new Uint8Array(c)) };
}
/** Restituisce la chiave del banco, oppure null se la parola è sbagliata. */
export async function apriChiave(parola, { giri, sale, iv, chiusa }) {
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: da64(iv) }, await serratura(parola, da64(sale), giri), da64(chiusa)))); } catch { return null; }
}
