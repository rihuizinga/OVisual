import type { Toeval } from '@/lib/rekenen/toeval';
import type { RustigeNavigatie } from '../../navigatie';
import type { Pleksoort, Stationsplek, Stationswereld } from '../../station/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import { maakRij } from './rij';
import { kiesGewogen, stap, ver } from './meten';
import { maakVoorkeur } from './voorkeur';
import { maakStraatplek, voorIngang } from './straatplek';
import { kiesZitje, zoekZitjes, type Zitje } from './zitjes';
import { BUITEN, type Gebied } from '../typen';

/** Zo ver uit elkaar staan mensen die elkaar niet kennen, en zo ver van een deur of trap: daar loopt iedereen. */
const [ELKAAR_M, DOORGANG_M] = [0.95, 2.3];
const DOORGANGEN: readonly Pleksoort[] = ['ingang', 'poortje', 'trap', 'roltrap', 'lift', 'winkel', 'stalling', 'incheckpaal'];
const POGINGEN = 14;

interface Opzet {
  station: Pick<Stationswereld, 'plekken' | 'zitplekken' | 'vloerplekken' | 'informatie'>;
  navigatie: RustigeNavigatie;
  gebiedVan: (plek: Plaats) => Gebied | null;
  /** Waar de speler is. */
  ik: () => Plaats;
  toeval: Toeval;
}

const inGebied = (lijst: readonly Stationsplek[], gebied: Gebied) => lijst.filter(({ vloer }) => vloer === gebied);

/** Staat of gaat hier niemand heen, en is het geen doorgang? */
const maakVrij = (bezet: ReadonlyMap<number, Plaats>, doorgangen: readonly Plaats[]) => (plek: Plaats, ruim = ELKAAR_M) =>
  [...bezet.values()].every((ander) => ver(ander, plek) >= ruim) && doorgangen.every((deur) => ver(deur, plek) >= DOORGANG_M);

/** Zoekt vrije plekken om te staan, te zitten en te wachten, en onthoudt wie waar heen gaat. */
export function maakPlekken({ station, navigatie, gebiedVan, ik, toeval }: Opzet) {
  const bezet = new Map<number, Plaats>();
  const van = (soort: Pleksoort) => station.plekken.filter((plek) => plek.soort === soort);
  const [borden, wachtplekken, ingangen] = [van('vertrekbord'), van('wachtplek'), van('ingang')];
  const rij = maakRij(van('kaartautomaat'), toeval, station.informatie?.loket);
  const { gewicht, omJeHeen } = maakVoorkeur(station.plekken, ik);
  const zitjes = zoekZitjes(station.zitplekken, navigatie, gebiedVan);
  const kies = <T>(lijst: readonly T[]): T | undefined => lijst[Math.floor(toeval() * lijst.length)];

  const vrij = maakVrij(bezet, station.plekken.filter(({ soort }) => DOORGANGEN.includes(soort)));

  /** Een plek in de buurt waar je ook echt kunt staan. */
  function rond(midden: Stand, opzij: number, terug: number, ruim?: number): Stand | null {
    for (let i = 0; i < POGINGEN; i++) {
      const wens = stap(midden, -toeval() * terug, (toeval() - 0.5) * 2 * opzij);
      const echt = navigatie.stap(midden, wens.x - midden.x, wens.z - midden.z);
      if (vrij(echt, ruim)) return { ...echt, hoek: midden.hoek + (toeval() - 0.5) * 0.7 };
    }
    return null;
  }

  function neem<T extends Plaats>(nr: number, plek: T | null): T | null {
    if (plek) bezet.set(nr, { x: plek.x, y: plek.y, z: plek.z });
    return plek;
  }

  return {
    /** Een spoor waar iemand vandaan kan vertrekken of aankomen. */
    spoor: (sporen: readonly string[]) => kies(sporen.length > 0 ? sporen : wachtplekken.flatMap((plek) => plek.sporen)) ?? '',
    perronVan: (spoor: string): Gebied | null => wachtplekken.find(({ sporen }) => sporen.includes(spoor))?.vloer ?? null,
    bord(nr: number, gebied: Gebied): Stand | null {
      const bord = kiesGewogen(inGebied(borden, gebied), omJeHeen, toeval);
      return bord ? neem(nr, rond(bord, 1.6, 1.4)) : null;
    },
    /** Ergens op de open vloer, uit de loop. */
    rustigePlek(nr: number, gebied: Gebied): Stand | null {
      const open = (station.vloerplekken ?? []).filter((plek) => gebiedVan(plek) === gebied);
      const plek = kiesGewogen(open, omJeHeen, toeval);
      return plek ? neem(nr, rond({ ...plek, hoek: toeval() * 2 * Math.PI }, 1.5, 1.5)) : this.bord(nr, gebied);
    },
    /** Buiten, een paar meter van de ingang. */
    voorDeur(nr: number): Stand | null {
      const buiten = voorIngang(kiesGewogen(ingangen, omJeHeen, toeval), toeval);
      const plek = buiten && gebiedVan(buiten) === BUITEN ? rond(buiten, 3.5, 3.5) : null;
      return neem(nr, plek && gebiedVan(plek) === BUITEN ? plek : null);
    },
    /** Een stoel met het plekje ervoor. */
    zitje(nr: number, gebied: Gebied, bij?: Plaats, mag: (id: string) => boolean = () => true): Zitje | null {
      const kansen = zitjes.filter((een) => een.gebied === gebied && mag(een.zitje.id) && (!bij || ver(een.zitje, bij) < 45));
      const plek = kiesZitje(kansen, gewicht, [...bezet.values()], toeval);
      neem(nr, plek?.doel ?? null);
      return plek;
    },
    /** Staan wachten: op het perron bij het eigen spoor, en anders op een rustige plek in de hal. */
    staan(nr: number, gebied: Gebied, spoor: string): Stand | null {
      const wacht = wachtplekken.filter((plek) => plek.vloer === gebied && plek.sporen.includes(spoor));
      if (wacht.length === 0) return this.rustigePlek(nr, gebied);
      return neem(nr, rond(kiesGewogen(wacht, gewicht, toeval)!, 9, 1.2));
    },
    buiten: maakStraatplek(ingangen, navigatie, gebiedVan, toeval),
    /** De eerste van deze plekken waar nog niemand staat of heen gaat. */
    kiesVrij: (nr: number, lijst: readonly Stand[]): Stand | null =>
      neem(nr, lijst.find((plek) => vrij(plek) && ver(ik(), plek) >= ELKAAR_M) ?? null),
    /** Hier staat of gaat nu iemand heen. */
    neem,
    rij,
    laatLos(nr: number) {
      bezet.delete(nr);
      rij.verlaat(nr);
    },
  };
}

export type Plekken = ReturnType<typeof maakPlekken>;
