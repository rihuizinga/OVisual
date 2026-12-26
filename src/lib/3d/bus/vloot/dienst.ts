import type { Haltevertrek } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../navigatie';
import type { Vloer } from '../../wereld/typen';
import type { Busstationskaart } from '../halte/delft';
import { werkBusvormen, type Busvormen } from '../model/bouwBus';
import { BEGIN_M } from '../rit/busrit';
import { lijnweg } from '../rit/lijnen';
import { kiesBus } from '../rit/planning';
import type { Busstelsel } from '../stelsel';
import { maakRitweg } from '../weg/delft';
import { maakSnelheidskaart } from '../weg/snelheid';
import { maakBus, type RijdendeBus, type Rijweg } from './bus';
import { zoekKruisingen } from './oversteken';
import type { Buslink } from './passagier';

/** Zo vaak kijken we of er een bus bij moet komen. */
const KIJK_S = 1;

export interface Dienstopzet extends Pick<Buslink, 'speel'> {
  kaart: Busstationskaart;
  stelsel: Busstelsel;
  oversteken: readonly Vloer[];
  navigatie: RustigeNavigatie;
  /** Een bus komt erbij of gaat weg, voor het beeld en het geluid. */
  bijBus: (bus: RijdendeBus, komt: boolean) => void;
}

/** Wegen rekenen we één keer uit, en pas als er een bus over gaat. */
function maakWegen({ kaart, stelsel, oversteken }: Pick<Dienstopzet, 'kaart' | 'stelsel' | 'oversteken'>) {
  const wegen = new Map<string, Rijweg | null>();
  return (vertrek: Haltevertrek): Rijweg | null => {
    const [lijn, letter] = [lijnweg(vertrek), vertrek.perron];
    if (!lijn || !letter) return null;
    const sleutel = `${letter} ${lijn.kant} ${lijn.bolwerk}`;
    if (!wegen.has(sleutel)) {
      // Waar een bus vandaan komt, zegt de dienstregeling hier niet. We laten hem komen van de kant waar hij ook heen gaat.
      const rit = maakRitweg(kaart, stelsel, letter, { van: lijn.kant, naar: lijn.kant, bolwerk: lijn.bolwerk });
      wegen.set(sleutel, rit && {
        weg: rit.weg, verder: rit.verder, kaart: maakSnelheidskaart(rit.weg), kruisingen: zoekKruisingen(rit.weg, oversteken),
      });
    }
    return wegen.get(sleutel)!;
  };
}

/** Laat bussen komen op hun echte vertrektijd, en haalt ze weg als ze uit beeld zijn. */
export function maakDienst(opzet: Dienstopzet) {
  const { navigatie, speel, bijBus } = opzet;
  const wegVan = maakWegen(opzet);
  const geweest = new Set<string>();
  let vormen: Busvormen | null = null;
  let werk: ReturnType<typeof werkBusvormen> | null = null;
  let [bussen, vertrekken, wacht]: [RijdendeBus[], readonly Haltevertrek[] | null, number] = [[], null, 0];

  function voegBusToe(nu: number) {
    const bezig = bussen.map(({ vertrek: { rit, perron }, rit: { fase, stop } }) =>
      ({ rit, perron: perron ?? '', weg: fase === 'rijdt' && stop > 0 }));
    const vertrek = kiesBus(vertrekken, bezig, geweest, nu, (een) => {
      const rijweg = wegVan(een);
      return rijweg && rijweg.kaart.duurt(BEGIN_M, rijweg.weg.stops[0]!);
    });
    const [rijweg, lijn] = vertrek ? [wegVan(vertrek), lijnweg(vertrek)] : [null, null];
    if (!vertrek || !rijweg || !lijn) return;
    // Alle bussen delen deze vormen. De eerste keer maken we ze, en de bus zelf komt daarna.
    if (!vormen) return void (werk ??= werkBusvormen());
    geweest.add(vertrek.rit);
    const bij = (wat: 'deur' | 'knielt', plek: Parameters<typeof speel>[1]) => speel(wat === 'deur' ? 'busdeur' : 'busknielt', plek);
    const bus = maakBus({ vertrek, rijweg, lijn, vormen, navigatie, bij }, nu);
    bussen.push(bus);
    bijBus(bus, true);
  }

  function werkVerder() {
    const stap = werk?.next();
    if (stap?.done) [vormen, werk] = [stap.value, null];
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
    ververs(sec: number, nu: number) {
      haalWeg(bussen.filter(({ rit }) => rit.fase === 'klaar'));
      werkVerder();
      wacht -= sec;
      if (wacht > 0) return;
      wacht = KIJK_S;
      voegBusToe(nu);
    },
    opruimen() {
      haalWeg(bussen);
      vormen?.opruimen();
    },
  };
}
