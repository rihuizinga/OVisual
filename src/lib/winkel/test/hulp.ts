import type { Stand } from '../../3d/wereld/typen';
import { maakKlant, volgendeWinkelstap, type Klant } from '../mensen/klant';
import { maakMedewerker, volgendePersoneelsstap, type Medewerker } from '../mensen/personeel';
import type { Winkelruimte, Winkelstap } from '../mensen/stap';
import { Winkelstaat, type Winkelopzet } from '../winkelstaat';

export const VAKKEN = [
  { id: 'v-cola', product: 'colablik', ruimte: 6, deur: 'd1' },
  { id: 'v-water', product: 'water', ruimte: 6, deur: 'd1' },
  { id: 'v-kaas', product: 'broodje-kaas', ruimte: 2, deur: 'd2' },
  { id: 'v-chips', product: 'chips', ruimte: 4, deur: null },
  { id: 'v-appel', product: 'appel', ruimte: 5, deur: null },
];

export const maakStaat = (extra: Partial<Winkelopzet> = {}) =>
  new Winkelstaat({ vakken: VAKKEN, deuren: ['d1', 'd2'], kassas: ['k1', 'k2'], poort: true, rijplekken: 4, ...extra });

export const sta = (x: number, z: number): Stand => ({ x, y: 0, z, hoek: 0 });

export function maakRuimte(extra: Partial<Winkelruimte> = {}): Winkelruimte {
  return {
    staat: maakStaat(), zelfscan: true, kaart: [],
    plekken: {
      binnen: sta(-2, -2), buiten: sta(2, 1), poort: sta(2, -2), kassa: [sta(3, -3), sta(3, -4)],
      scanners: { kassa: [sta(3.5, -3), sta(3.5, -4)], poort: { ...sta(2.3, -1.6), staand: true } },
      rij: [0, 1, 2, 3].map((i) => sta(1.5 - i * 0.7, -3.5)), personeel: [sta(0, -6), sta(1, -6)], wacht: [sta(0, -2)], ophalen: null,
    },
    vakken: VAKKEN.map(({ id, deur }, i) => ({ id, deur, sta: sta(-3, -3 - i) })),
    ...extra,
  };
}

/** Steeds dezelfde reeks, zodat een test niet soms mislukt. */
export function vastToeval(begin = 7) {
  let stand = begin;
  return () => ((stand = (stand * 16807) % 2147483647) - 1) / 2147483646;
}

interface Loper {
  plek: Stand;
  stap: Winkelstap;
  nog: number;
  vraag: () => Winkelstap;
  weg: boolean;
}

const LOOP_MPS = 1.3;

/** Speelt een drukke winkel na: iedereen loopt recht naar zijn doel en doet dan wat de stap zegt. */
export function speelNa(winkel: Winkelruimte, aantal: number, opties: { tussen: number; personeel?: number; seconden: number }) {
  const toeval = vastToeval();
  const klanten: Klant[] = Array.from({ length: aantal }, (_, i) => maakKlant(`klant-${i}`, toeval));
  const ploeg: Medewerker[] = Array.from({ length: opties.personeel ?? 0 }, (_, i) => maakMedewerker(`ploeg-${i}`, i, toeval));
  const lopers: Loper[] = [];
  const begin = (vraag: () => Winkelstap, plek: Stand) => {
    const stap = vraag();
    lopers.push({ plek, stap, vraag, weg: false, nog: reistijd(plek, stap) });
  };
  ploeg.forEach((een) => begin(() => volgendePersoneelsstap(een, winkel), winkel.plekken.personeel[een.post]!));
  let [tijd, meestSamen] = [0, 0];
  const DT = 0.1;
  for (; tijd < opties.seconden; tijd += DT) {
    const binnen = Math.floor(tijd / opties.tussen);
    while (klanten.length > 0 && aantal - klanten.length <= binnen) {
      const klant = klanten.shift()!;
      begin(() => volgendeWinkelstap(klant, winkel), winkel.plekken.buiten);
    }
    for (const loper of lopers.filter(({ weg }) => !weg)) {
      loper.nog -= DT;
      if (loper.nog > 0) continue;
      loper.plek = loper.stap.doel ?? loper.plek;
      loper.stap.doe?.();
      if (loper.stap.klaar) loper.weg = true;
      else {
        loper.stap = loper.vraag();
        loper.nog = reistijd(loper.plek, loper.stap);
      }
    }
    winkel.staat.tik(DT);
    const actief = lopers.slice(ploeg.length).filter(({ weg }) => !weg);
    meestSamen = Math.max(meestSamen, actief.length);
    if (klanten.length === 0 && actief.length === 0) break;
  }
  return { tijd, meestSamen, over: lopers.slice(ploeg.length).filter(({ weg }) => !weg).length + klanten.length };
}

const reistijd = (van: Stand, { doel, duur }: Winkelstap) =>
  duur + (doel ? Math.hypot(doel.x - van.x, doel.z - van.z) / LOOP_MPS : 0);
