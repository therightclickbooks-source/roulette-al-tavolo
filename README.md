# Roulette al tavolo

**Si gioca qui:** https://therightclickbooks-source.github.io/roulette-al-tavolo/

Roulette europea in 3D per più persone: il banco apre il tavolo, ammette chi vuole, assegna fiches virtuali e lancia la pallina con un tasto. Pagina web senza compilazione: basta servire la cartella.

**Le fiches sono virtuali e non valgono denaro.** Il gioco non ha prezzi, pagamenti né riscatto, e non va usato per giocare a soldi: in Italia il gioco d'azzardo senza concessione è reato.

## Come funziona
- **Banco**: chi apre il tavolo. Solo la sua chiave privata può firmare lo stato del tavolo, e il codice del tavolo nasce da quella chiave: nessun telefono può fingersi il banco o darsi fiches.
- **Giocatori**: aprono il link, toccano «Siediti al tavolo», scelgono nome e faccia, chiedono le fiches con un tocco, puntano e toccano «Ho finito».
- **Sorteggio**: prima delle puntate il banco pubblica l'impronta SHA-256 di un codice segreto. A tappeto chiuso ogni telefono aggiunge un suo codice a caso; il numero nasce solo da questi (`estrai` in `js/regole.js`), e le puntate non entrano nel calcolo. A fine mano ogni telefono ricontrolla. L'animazione è costruita per arrivare al numero già sorteggiato.
- **Rete**: messaggi cifrati e firmati attraverso broker MQTT pubblici, oppure la stanza condivisa di Claude quando la pagina gira lì.
- **Un solo proprietario**: il sito ha un solo tavolo. In `js/proprietario.js` c'è la chiave privata del banco cifrata (PBKDF2, 600.000 giri, e AES-GCM): «Sono il banco» la apre con la parola d'ordine, una volta per dispositivo. Per cambiare parola: `node test/attrezzi/parola.mjs js/proprietario.js cambia`, che legge da tastiera la vecchia e la nuova.
- **Banco su più dispositivi**: aprendolo altrove si ritrovano posti, fiches e chat dall'ultimo stato firmato rimasto sui broker; il dispositivo di prima si chiude da solo. I broker sono pubblici e possono perdere quello stato: la copia sicura resta sull'ultimo dispositivo usato.
- **Rientro**: chi esce per errore riapre il link e torna al suo posto con fiches e puntate.
- **Croupier**: `js/croupier.js` la anima dal vivo (respiro, sguardo, palpebre, sorriso, mani); il modello si rifà con `test/attrezzi/croupier`. **Definizione**: la grafica parte dalla densità dello schermo, sale se il telefono ha fiato e scende solo se serve (`tara` in `js/scena.js`).
- **Puntate spiegate**: `js/cartellino.js` mostra numeri vincenti, × (posta compresa) e quanto torna, dagli stessi dati che pagano.

## Prove
`node --test test/*.test.mjs` controlla regole, sorteggio, banco e pallina. `cd test && npm install`, poi `node test/partita.mjs cartella` gioca una mano con un banco e due telefoni; `rientro.mjs` prova uscite, rientri e cambio di dispositivo del banco; `riapre.mjs` prova che il banco si riapra sempre; `gira.mjs` prova che girando il telefono i numeri restino dritti; `percorso.mjs` segue passo per passo quello che la guida dice di fare; `foto.mjs` e `audio.mjs` registrano schermate e suono. Nelle prove `server.mjs` sostituisce tavolo e parola d'ordine con quelli finti di `test/proprietario-prova.js`.

## Materiali di altri
| Cosa | Autore | Licenza |
|---|---|---|
| Croupier: corpo, viso, pelle, ciglia, sopracciglia, scarpe ([MakeHuman](https://static.makehumancommunity.org/)) | Data Collection AB, Joel Palmius, Jonas Hauquier | CC0 |
| Croupier: abito con papillon «Suit with dinner jacket» | MRT | CC0 |
| Croupier: espressioni del viso | Mika Suominen | CC0 |
| Croupier: capelli «50s updo», ricolorati | Elvaerwyn | [CC BY](https://creativecommons.org/licenses/by/4.0/) |
| three.js | three.js authors | MIT |
| qrcode-generator | Kazuhiko Arase | MIT |
| Sala (`img/sala-nave.jpg`) | dalla foto [«Bar in Casino Dea Bendata in Costa Firenze»](https://commons.wikimedia.org/wiki/File:Bar_in_Casino_Dea_Bendata_in_Costa_Firenze,_Barcelona,_Spain,_2024_January.jpg) di Ximonic (Simo Räsänen), ricolorata e chiusa a 360 gradi con `test/attrezzi/nave.py` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), anche per questa versione |
| Riflessi (`ballroom`) e materiali | Poly Haven | CC0 |
| Bodoni Moda, Figtree | autori dei caratteri | SIL OFL 1.1 |
| Voce francese (piper, voce siwis) | SIWIS, Università di Edimburgo | CC BY 4.0 |
| Voce italiana (piper, voce paola) | paola | CC0 |
| Rotolio e rimbalzi: [roulette del Casinò di Évian](https://freesound.org/s/59194/) | f_ilippo | CC0 |
| Fiches: [633997](https://freesound.org/s/633997/), [532866](https://freesound.org/s/532866/), [532861](https://freesound.org/s/532861/), [540369](https://freesound.org/s/540369/) | reg7783, Joma86, Za-Games | CC0 |
| Sala: [675861](https://freesound.org/s/675861/), [438129](https://freesound.org/s/438129/) | craigsmith | CC0 |
| Applauso: [792298](https://freesound.org/s/792298/), [480738](https://freesound.org/s/480738/) | hz37, craigsmith | CC0 |
