import { KLANKNAMEN, maakKlank, recept } from './voorraad';

/** Draait los van het beeld. Korte klanken eerst: die heb je het snelst nodig. */
const volgorde = [...KLANKNAMEN].sort((a, b) => Number(recept(a).lus) - Number(recept(b).lus));
for (const naam of volgorde) {
  const golf = maakKlank(naam);
  self.postMessage([naam, golf], { transfer: [golf.buffer] });
}
