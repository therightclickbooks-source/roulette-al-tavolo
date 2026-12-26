"""Unisce le frasi di ogni lingua in un file solo e scrive dove comincia ciascuna. Uso: python impacca.py cartella_con_fr_e_it cartella_gioco"""
import sys, json, pathlib
A, G = map(pathlib.Path, sys.argv[1:3]); ind = {}
for l in ('fr', 'it'):
    b = b''; ind[l] = {}
    for f in sorted((A / l).glob('*.mp3')): d = f.read_bytes(); ind[l][f.stem] = [len(b), len(d)]; b += d
    (G / 'suoni' / f'voci-{l}.mp3').write_bytes(b)
(G / 'js' / 'voci.js').write_text('// Dove comincia e quanto è lunga ogni frase dentro suoni/voci-fr.mp3 e suoni/voci-it.mp3 (scritto da test/attrezzi/impacca.py)\nexport const VOCI = ' + json.dumps(ind, separators=(',', ':')) + ';\n')
