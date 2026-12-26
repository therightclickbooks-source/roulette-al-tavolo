"""Voce della croupier. Italiano: piper "paola" (CC0). Francese: piper "siwis" (CC BY 4.0).
Uso: python voci.py modello.onnx cartella_suoni it|fr, poi impacca.py"""
import sys, subprocess, wave, io, json, re
from piper import PiperVoice, SynthesisConfig
v = PiperVoice.load(sys.argv[1]); out = sys.argv[2]
U = 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove'.split()
D = {20: 'venti', 30: 'trenta'}
def num(n):
    if n < 20: return U[n]
    d, u = n // 10 * 10, n % 10
    if not u: return D[d]
    return (D[d][:-1] if u in (1, 8) else D[d]) + ('tré' if u == 3 else U[u])
ROSSI = {1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}
F = {'benvenuti': 'Benvenuti al tavolo della roulette.', 'gioco': 'Signore e signori, fate il vostro gioco.', 'gioco2': 'Fate il vostro gioco.', 'ultime': 'Ultime puntate.',
     'rien': ('[[le ʒˈø sˈɔ̃ fˈɛ.]]', '[[ʁjˈɛ̃ nə vˈa plˈy.]]'), 'nuovo': 'Benvenuto al tavolo.', 'nessuno': 'Nessuna vincita. Il banco ritira.', 'complimenti': 'Complimenti ai vincitori.'}
for n in range(37):
    F[f'n{n}'] = 'Zero!' if n == 0 else (num(n).capitalize() + '.', ('Rosso' if n in ROSSI else 'Nero') + ', ' + ('dispari' if n % 2 else 'pari') + ', ' + ('[[mˈɑ̃k]]' if n < 19 else '[[pˈas]]') + '.')
if sys.argv[3] == 'fr':
    U = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt'.split()
    def nf(n): return U[n] if n <= 20 else ('trente' if n >= 30 else 'vingt') + ('' if n == 30 else ' et un' if n % 10 == 1 else '-' + U[n % 10])
    F = {'benvenuti': 'Mesdames et messieurs, bonsoir. Bienvenue à la table.', 'gioco': 'Mesdames et messieurs, faites vos jeux.', 'gioco2': "Faites vos jeux, s'il vous plaît.", 'ultime': 'Les jeux sont faits ?', 'rien': 'Rien ne va plus !',
         'nuovo': 'Bienvenue à la table.', 'nessuno': 'Rien au numéro.', 'pieno': 'Un plein au numéro. Félicitations !'}
    for n in range(37): F[f'n{n}'] = 'Zéro !' if n == 0 else (nf(n).capitalize() + '.', ('Rouge' if n in ROSSI else 'Noir') + ', ' + ('impair' if n % 2 else 'pair') + ' et ' + ('manque' if n < 19 else 'passe') + '.')
else: F['nessuno'] = 'Niente al numero.'; F['pieno'] = 'Un pieno al numero. Complimenti!'
cfg = SynthesisConfig(length_scale=1.16 if sys.argv[3] == "fr" else 1.08, noise_scale=.5, noise_w_scale=.333)
def parla(t):
    b = io.BytesIO()
    with wave.open(b, 'wb') as w: v.synthesize_wav(t, w, syn_config=cfg)
    b.seek(0); w = wave.open(b); return w.readframes(w.getnframes()), w.getframerate()
for k, t in F.items():
    pcm = b''
    for p in (t if isinstance(t, tuple) else (t,)): d, sr = parla(p); pcm += d + b'\0\0' * int(sr * .14)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'silenceremove=1:0:-50dB,highpass=f=90,acompressor=threshold=-20dB:ratio=3:makeup=4dB,aecho=0.9:0.5:38|61:0.10|0.06,loudnorm=I=-17', '-ar', '24000', '-b:a', '40k', f'{out}/{k}.mp3'], input=pcm, check=True)
