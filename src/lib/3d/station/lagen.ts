import type { Plattegrond } from '@/services/ov/types';

const isTrein = ({ soort }: { soort: string }) => soort === 'trein';

/** Liggen alle treinperrons onder de grond, zoals in Delft of op Schiphol? */
export function isOndergronds({ perrons }: Pick<Plattegrond, 'perrons'>): boolean {
  const lijst = perrons.filter(isTrein);
  return lijst.length > 0 && lijst.every(({ hoogte }) => hoogte < 0);
}

/** Wat je op straat ziet: bij een ondergronds station blijven alleen tram en trappen naar de ingang over. */
export function straatlaag(plattegrond: Plattegrond): Plattegrond {
  if (!isOndergronds(plattegrond)) return plattegrond;
  const boven = <T extends { hoogte: number }>(lijst: T[]) => lijst.filter(({ hoogte }) => hoogte >= 0);
  return {
    ...plattegrond,
    sporen: boven(plattegrond.sporen),
    perrons: boven(plattegrond.perrons),
    trappen: boven(plattegrond.trappen),
    nummers: plattegrond.nummers.filter((nummer) => !isTrein(nummer)),
    opgangen: [],
  };
}

/** De perronlaag van een ondergronds station, op hoogte nul gezet zodat je er gewoon in kunt staan. */
export function onderlaag(plattegrond: Plattegrond): Plattegrond {
  const onder = <T extends { hoogte: number }>(lijst: T[]) =>
    lijst.filter(({ hoogte }) => hoogte < 0).map((deel) => ({ ...deel, hoogte: 0 }));
  return {
    ...plattegrond,
    sporen: onder(plattegrond.sporen.filter(isTrein)),
    perrons: onder(plattegrond.perrons.filter(isTrein)),
    trappen: onder(plattegrond.trappen),
    nummers: plattegrond.nummers.filter(isTrein),
    kappen: [],
  };
}
