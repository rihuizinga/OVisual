import type { Haltevertrek } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../navigatie';
import type { Busstationskaart } from '../halte/delft';
import { lijnweg, type Lijnweg } from '../rit/lijnen';
import { kiesBus } from '../rit/planning';
import { BOUWPLAATSEN, type Bouwplaats } from '../soort/beeld';
import { STADSBUS } from '../soort/stadsbus';
import type { Voertuigsoort } from '../soort/typen';
import type { Plaats } from '../../wereld/typen';
import type { Busstelsel } from '../stelsel';
import { TRAM } from '../tram/soort';
import { maakTramweg, spoorkruisingen } from '../tram/weg';
import { maakRitweg } from '../weg/delft';
import { maakSnelheidskaart } from '../weg/snelheid';
import { maakBus, type RijdendeBus, type Rijweg } from './bus';
import { zoekKruisingen, type Zone } from './oversteken';
import type { Buslink } from './passagier';

const SOORTEN: Record<Voertuigsoort['naam'], Voertuigsoort> = { bus: STADSBUS, tram: TRAM };
/** Zo vaak kijken we of er een bus bij moet komen. */
const KIJK_S = 1;
/** Zo dicht bij de voorkant van een bus die stilstaat, sta je bij dat perron. */
const BIJ_PERRON_M = 12;

export interface Dienstopzet extends Pick<Buslink, 'speel'> {
  kaart: Busstationskaart;
  stelsel: Busstelsel;
  oversteken: readonly Zone[];
  navigatie: RustigeNavigatie;
  /** Een bus komt erbij of gaat weg, voor het beeld en het geluid. */
  bijBus: (bus: RijdendeBus, komt: boolean) => void;
}

/** Wegen rekenen we één keer uit, en pas als er een bus over gaat. */
function maakWegen({ kaart, stelsel, oversteken }: Pick<Dienstopzet, 'kaart' | 'stelsel' | 'oversteken'>) {
  const wegen = new Map<string, Rijweg | null>();
  // Waar een bus vandaan komt, zegt de dienstregeling hier niet. We laten hem komen van de kant waar hij ook heen gaat.
  const busweg = (letter: string, { kant, mee }: Lijnweg) =>
    maakRitweg(kaart, stelsel, letter, { van: kant, naar: kant, bolwerk: mee });
  return (vertrek: Haltevertrek): Rijweg | null => {
    const [lijn, letter] = [lijnweg(vertrek), vertrek.perron];
    if (!lijn || !letter) return null;
    const sleutel = `${letter} ${lijn.kant} ${lijn.mee}`;
    if (!wegen.has(sleutel)) {
      const soort = SOORTEN[lijn.soort];
      const rit = lijn.soort === 'tram' ? maakTramweg(letter) : busweg(letter, lijn);
      wegen.set(sleutel, rit && {
        soort, weg: rit.weg, kanten: rit.kanten, verder: rit.verder, kaart: maakSnelheidskaart(rit.weg),
        // Een tram komt niet op het busplein, maar een bus rijdt wel over het spoor.
        kruisingen: [...(lijn.soort === 'bus' ? zoekKruisingen(rit.weg, oversteken, soort) : []), ...spoorkruisingen(rit.weg, soort)],
      });
    }
    return wegen.get(sleutel)!;
  };
}

type Naam = Voertuigsoort['naam'];

/** Alle bussen delen hun vormen, en alle trams ook. We maken ze pas als de eerste eraan komt, een hapje per beeld. */
function maakPlaatsen() {
  const klaar = new Map<Naam, Bouwplaats>();
  const bezig = new Map<Naam, ReturnType<(typeof BOUWPLAATSEN)[Naam]>>();
  return {
    vraag(naam: Naam): Bouwplaats | null {
      if (!klaar.has(naam) && !bezig.has(naam)) bezig.set(naam, BOUWPLAATSEN[naam]());
      return klaar.get(naam) ?? null;
    },
    werkVerder() {
      const [eerste] = bezig;
      const stap = eerste?.[1].next();
      if (!eerste || !stap?.done) return;
      bezig.delete(eerste[0]);
      klaar.set(eerste[0], stap.value);
    },
    opruimen: () => klaar.forEach((plaats) => plaats.opruimen()),
  };
}

/** Laat bussen komen op hun echte vertrektijd, en haalt ze weg als ze uit beeld zijn. */
export function maakDienst(opzet: Dienstopzet) {
  const { navigatie, speel, bijBus } = opzet;
  const wegVan = maakWegen(opzet);
  const geweest = new Set<string>();
  const plaatsen = maakPlaatsen();
  let [bussen, vertrekken, wacht]: [RijdendeBus[], readonly Haltevertrek[] | null, number] = [[], null, 0];

  /** Sta je waar dit vertrek stopt? */
  function bijPerron(vertrek: Haltevertrek, ik: Plaats) {
    const rijweg = wegVan(vertrek);
    if (!rijweg) return false;
    const { x, z } = rijweg.soort.standOp(rijweg.weg, rijweg.weg.stops[0]!);
    return Math.hypot(x - ik.x, z - ik.z) < BIJ_PERRON_M;
  }

  function voegBusToe(nu: number, ik: Plaats) {
    const bezig = bussen.map(({ vertrek: { rit, perron }, rit: { fase, stop } }) =>
      ({ rit, perron: perron ?? '', weg: fase === 'rijdt' && stop > 0 }));
    const vertrek = kiesBus(vertrekken, bezig, geweest, nu, (een) => {
      const rijweg = wegVan(een);
      return rijweg && rijweg.kaart.duurt(rijweg.soort.begin, rijweg.weg.stops[0]!);
    }, (een) => bijPerron(een, ik));
    const [rijweg, lijn] = vertrek ? [wegVan(vertrek), lijnweg(vertrek)] : [null, null];
    if (!vertrek || !rijweg || !lijn) return;
    const plaats = plaatsen.vraag(lijn.soort);
    if (!plaats) return;
    geweest.add(vertrek.rit);
    const bus = maakBus({ vertrek, rijweg, lijn, bouw: plaats.bouw, navigatie, bij: (wat, plek) => speel(wat, plek, lijn.soort) }, nu);
    bussen.push(bus);
    bijBus(bus, true);
  }

  function haalWeg(weg: readonly RijdendeBus[]) {
    if (weg.length === 0) return;
    for (const bus of weg) {
      bijBus(bus, false);
      bus.opruimen();
    }
    bussen = bussen.filter((bus) => !weg.includes(bus));
  }

  return {
    bussen: (): readonly RijdendeBus[] => bussen,
    zetVertrekken: (nieuw: readonly Haltevertrek[] | null) => void (vertrekken = nieuw),
    /** Wanneer deze bus nu weggaat, in milliseconden. */
    vertrektijd: ({ vertrek }: RijdendeBus) =>
      Date.parse(vertrekken?.find(({ rit }) => rit === vertrek.rit)?.verwacht ?? vertrek.verwacht),
    ververs(sec: number, nu: number, ik: Plaats) {
      haalWeg(bussen.filter(({ rit }) => rit.fase === 'klaar'));
      plaatsen.werkVerder();
      wacht -= sec;
      if (wacht > 0) return;
      wacht = KIJK_S;
      voegBusToe(nu, ik);
    },
    opruimen() {
      haalWeg(bussen);
      plaatsen.opruimen();
    },
  };
}
