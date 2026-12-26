// Il sito ha un solo tavolo, quello del proprietario. TAVOLO nasce dalla sua chiave pubblica; CHIAVE è quella privata, cifrata:
// senza la parola d'ordine non si apre. Per cambiare parola: test/attrezzi/parola.mjs.
// Con TAVOLO = '' e CHIAVE = null chiunque apra il sito può aprire un tavolo suo.
export const TAVOLO = 'XVDWSJCN';
export const CHIAVE = {
  "giri": 20000,
  "sale": "xcfhILIIQeAar3gA7PfB0w==",
  "iv": "8H8Ej/HGBuT32sNY",
  "chiusa": "+l9PaUnZ99KcWhj8RT4t/nyNM3gKJ+lkdPx1ZIuMQ1UHh6scvOZqVluDNH845dBBjPr25Wi/0nbVbcSl0NytyEfXNXRb4OTekEm3hXkEeeEEJtqoPF9vZ0DJa+LeOEPtX3h0V5pIbIeGXEA5ULImei3b2PJ059pZ5I2TiwrFNL4rvfFpnal9eV6Z1rb7ShAFlcs3Wk7NG0v3GUSvVds0CGEzbkV84TtPwO2t8Y5ca/aIg96BvVxFmqD8U6K+3g8YL0yFk0NwIgI/zS9l2LBzdYQZkLr+YNDU22Gn7cPr"
};
