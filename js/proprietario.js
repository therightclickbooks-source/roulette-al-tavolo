// Il sito ha un solo tavolo, quello del proprietario. TAVOLO nasce dalla sua chiave pubblica; CHIAVE è quella privata, cifrata:
// senza la parola d'ordine non si apre. Per cambiare parola: test/attrezzi/parola.mjs.
// Con TAVOLO = '' e CHIAVE = null chiunque apra il sito può aprire un tavolo suo.
export const TAVOLO = 'HBNJ7ZZT';
export const CHIAVE = {
  "giri": 600000,
  "sale": "5pUJPz1SwzrLhXMTPulolA==",
  "iv": "a4DvwA4GObDPXuX2",
  "chiusa": "0SeLWkWWtxvsgtEYddqjjgAH0Y9XuxDDZSUt0dhqQYSB48lUKGROZf7ooadyco0ryXA20aZdsEUJX3zwJFBDWBF2SFDYiOpiuNNqhYHknvQyNUEALefPjre1lm6fClLJ3MexrSigNRa22Yl/ySY74eJ4oiS4bbi73l8FkVpxbKcleYEZwYutkFXIW6V/MRoiYCCJIZmi528lW4JQJ2uE+g9KVjsOvVxbxLAcDOi0gLAHAL0XeJOSh+lhC15Mk7iCwjpSh2quULpk5uMWydbeCtOyn1WevX+WlbifAN/V"
};
