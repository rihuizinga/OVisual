import type { Plattegrond } from '@/services/ov/types';
import { dichtstOpLijn } from '../spoor/spoorpad';
import { maakProjectie } from '../spoor/wereld';

const isTrein = ({ soort }: { soort: string }) => soort === 'trein';

/** Liggen alle treinperrons onder de grond, zoals in Delft of op Schiphol? */
export function isOndergronds({ perrons }: Pick<Plattegrond, 'perrons'>): boolean {
  const lijst = perrons.filter(isTrein);
  return lijst.length > 0 && lijst.every(({ hoogte }) => hoogte < 0);
}

/** Stoppen alle treinen in een tunnel, terwijl er op de kaart ook perron op straathoogte ligt? Zo staat Rijswijk op de kaart. */
export function stoptInTunnel(plattegrond: Plattegrond): boolean {
  const [sporen, nummers] = [plattegrond.sporen.filter(isTrein), plattegrond.nummers.filter(isTrein)];
  if (isOndergronds(plattegrond) || nummers.length === 0 || !sporen.some(({ hoogte }) => hoogte < 0)) return false;
  const naar = maakProjectie(plattegrond.station);
  const lijnen = sporen.map(({ hoogte, lijn }) => ({ hoogte, lijn: lijn.map(naar) }));
  return nummers.every(({ plek }) => {
    const hier = naar([plek.lat, plek.lng]);
    const ver = lijnen.map(({ hoogte, lijn }) => ({ hoogte, ver: dichtstOpLijn(lijn, hier).afstand }));
    return ver.sort((a, b) => a.ver - b.ver)[0]!.hoogte < 0;
  });
}

/** Zonder paden naar beneden ligt de vloer van zo'n station gelijk met de straat. Sporen en perrons horen dan op die hoogte. */
function gelijkMetStraat(plattegrond: Plattegrond): Plattegrond {
  const op = <T extends { soort: string; hoogte: number }>(lijst: T[]) =>
    lijst.map((deel) => (isTrein(deel) && deel.hoogte < 0 ? { ...deel, hoogte: 0 } : deel));
  return { ...plattegrond, sporen: op(plattegrond.sporen), perrons: op(plattegrond.perrons) };
}

/** Wat je op straat ziet: bij een ondergronds station blijven alleen tram en trappen naar de ingang over. */
export function straatlaag(plattegrond: Plattegrond): Plattegrond {
  if (stoptInTunnel(plattegrond)) return gelijkMetStraat(plattegrond);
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
