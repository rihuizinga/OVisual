import { expect, test, vi } from 'vitest';
import { maakOmroeper, type Spreker } from './omroeper';
import { maakWachtrij } from './wachtrij';

const TEKST = 'De trein naar Leiden vertrekt over vijf minuten van spoor twee.';

/** Net als in een browser meldt de stem ook bij afbreken dat hij klaar is. */
function proef() {
  let klaar = () => {};
  const spreker: Spreker = {
    zeg: (_, __, af) => {
      klaar = af;
      return true;
    },
    stop: () => klaar(),
  };
  const toon = vi.fn();
  const rij = maakWachtrij();
  rij.meld({ plek: 'station', onderwerp: 'a', tekst: TEKST, spraak: TEKST, belang: 1 }, 0);
  const omroeper = maakOmroeper(rij, { spreker, gong: () => {}, volume: () => 1, toon });
  const tot = (van: number, eind: number) => {
    for (let sec = van; sec <= eind; sec += 0.1) omroeper.ververs(sec * 1000);
  };
  return { omroeper, toon, tot, spraakKlaar: () => klaar() };
}

test('wie het geluid uitzet tijdens een omroep, kan de tekst nog helemaal uitlezen', () => {
  const { omroeper, toon, tot } = proef();
  // Laat in het bericht: de gewone leestijd is dan al bijna om.
  tot(0, 9);
  omroeper.zwijg();
  tot(9, 14);
  expect(toon).toHaveBeenCalledTimes(1);
  expect(toon).toHaveBeenLastCalledWith({ plek: 'station', tekst: TEKST });
  tot(14, 18);
  expect(toon).toHaveBeenLastCalledWith(null);
});

test('met geluid aan verdwijnt de tekst als de stem klaar is', () => {
  const { toon, tot, spraakKlaar } = proef();
  tot(0, 4);
  spraakKlaar();
  tot(4, 4.2);
  expect(toon).toHaveBeenLastCalledWith(null);
});
