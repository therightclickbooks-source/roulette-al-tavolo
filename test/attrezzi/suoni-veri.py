"""Ritaglia i suoni del tavolo da registrazioni vere (freesound.org, tutte CC0). Uso: python suoni-veri.py cartella_originali cartella_suoni
59194 roulette del Casino di Evian (f_ilippo) · 633997 e 532866 fiches (reg7783, Joma86) · 532861 fiches spinte (Joma86) · 540369 fiche singola (Za-Games)
675861 e 438129 sala da gioco (craigsmith) · 792298 applauso (hz37) · 480738 esultanza (craigsmith)"""
import sys, subprocess, numpy as np
A, O = sys.argv[1:3]; SR = 44100
def leggi(i, ch=1): x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{A}/{i}.mp3', '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); return x.reshape(-1, ch).copy()
def scrivi(n, x, br, filtro='anull'): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-af', filtro, '-b:a', br, f'{O}/{n}.mp3'], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def sfuma(x, a, b): x = x.copy(); n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None]; return x
def taglia(x, a, b, i=.002, f=.02): return sfuma(x[int(a * SR):int(b * SR)], i, f)
def file_di(pezzi, passo, br, n, filtro='anull'): # tanti colpi in un file solo, uno ogni "passo" secondi, tutti alla stessa forza
    y = np.zeros((int(len(pezzi) * passo * SR), 1), np.float32)
    for i, p in enumerate(pezzi): k = int((i * passo + .06) * SR); y[k:k + len(p)] += p / np.abs(p).max() * .8
    scrivi(n, y, br, filtro); print(n, len(pezzi), 'pezzi ogni', passo, 's')
ev = leggi(59194)
scrivi('rotola', sfuma(ev[int(.19 * SR):int(13.4 * SR)], .02, .6) * 4.5, '80k', 'highpass=f=140,compand=attacks=0.05:decays=0.4:points=-80/-80|-45/-30|-25/-17|0/-4,alimiter=limit=0.8')
colpi = [20.036, 20.158, 20.272, 20.380, 20.488, 20.630, 20.766, 20.894, 21.004, 21.170, 21.292, 21.396, 21.504]
file_di([taglia(ev, a - .004, (colpi[i + 1] if i + 1 < len(colpi) else a + .1) - .012) for i, a in enumerate(colpi)], .3, '96k', 'rimbalzi', 'highpass=f=160')
goccia = leggi(532866); fila = leggi(633997)
file_di([taglia(goccia, a - .004, a + .19, f=.06) for a in (2.728, 5.656, 6.2, 6.794, 11.85, 12.792)] + [taglia(leggi(540369), 0, .4, f=.1)], .5, '96k', 'fiche', 'highpass=f=200')
file_di([taglia(fila, a, b, f=.15) for a, b in ((.55, 1.5), (3.0, 4.2), (5.82, 7.05), (8.58, 9.7), (11.3, 12.5))], 1.5, '96k', 'paga', 'highpass=f=160')
spinta = leggi(532861); scrivi('ritira', sfuma(spinta, .005, .15) * (.8 / np.abs(spinta).max()), '96k', 'highpass=f=120')
# sala: due registrazioni sfasate tra destra e sinistra, richiuse in un giro senza stacchi
def giro(x, d, s): n, f = int(d * SR), int(s * SR); y = x[:n].copy(); r = np.linspace(0, 1, f)[:, None]; y[:f] = y[:f] * np.sqrt(r) + x[n:n + f] * np.sqrt(1 - r); return y
a = giro(leggi(675861)[int(1.5 * SR):], 33, 3); b = giro(leggi(438129)[int(3 * SR):], 33, 3); a /= a.std(); b /= b.std(); r = lambda x, s: np.roll(x, int(s * SR), 0)
L = a + .55 * r(b, 9) + .35 * r(a, .023); R = r(a, 15.7) + .55 * b + .35 * r(a, 15.731); st = np.hstack([L, R]); st = np.vstack([st[-SR:], st, st[:SR]]) * .07
scrivi('sala', st, '80k', 'highpass=f=110,lowpass=f=5200,alimiter=limit=0.7')   # un secondo in più per parte: il gioco gira solo sui 33 centrali
appl = leggi(792298, 2)[:int(6.5 * SR)]; es = leggi(480738)[int(1.0 * SR):int(6.0 * SR)]; appl = sfuma(appl, .25, 2.4) / np.abs(appl).max() * .55; appl[:len(es)] += sfuma(es, .05, 1.8) / np.abs(es).max() * .45; scrivi('applauso', appl, '80k', 'highpass=f=120')
