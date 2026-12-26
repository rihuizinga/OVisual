import type { Gebeurtenis } from '../trein/bediening/toiletstand';
import type { Plaats, Vloer } from '../wereld/typen';
import type { Geluid } from './maakGeluid';
import type { Doorlopendsoort, Kortsoort } from './soorten/alle';
import type { Schoen } from './typen';

/** Een korte klank, of een geluid dat een paar seconden doorloopt. */
type Klinkt = Kortsoort | { lus: Doorlopendsoort; sec: number };

/** Zolang als de trein het laat duren; zie `toiletstand.ts`. */
const LOOPT_S = 4;
const TREIN: Record<Gebeurtenis, Klinkt> = {
  toiletdeur: 'wcDeur', slot: 'slot', deksel: 'klep', spoelen: 'spoelen', papier: 'papierrol', zeep: 'zeep',
  kraan: { lus: 'kraan', sec: LOOPT_S }, droger: { lus: 'droger', sec: LOOPT_S }, klep: 'klep', verschoontafel: 'klaptafel',
  alarmknop: 'knop', treindeurknop: 'knop', klaptafel: 'klaptafel', leeslampje: 'leeslamp', stopcontact: 'knop', noodrem: 'knop',
  hamer: 'knop',
};

/** Wat een winkel meldt met `bijKlank`. */
export type Winkelklank = 'piep' | 'deur' | 'poort' | 'fout' | 'betaald' | 'pak' | 'koffie'
  /** Het bonnetje komt uit de zelfscankassa en wordt afgescheurd. */
  | 'bon'
  /** Het bonnetje wordt gescand bij de uitgang. */
  | 'bonscan'
  /** Iets te drinken in plaats van `pak`, dat ritselt. */
  | 'fles'
  | 'mandje'
  /** Een pincode wordt getoetst. */
  | 'pin';
const WINKEL: Record<Winkelklank, Kortsoort> = {
  piep: 'scanner', deur: 'koeldeur', poort: 'poortje', fout: 'mislukt', betaald: 'betaald', pak: 'ritsel', koffie: 'koffie',
  bon: 'bonnetje', bonscan: 'bonscan', fles: 'flesje', mandje: 'mandje', pin: 'pinnen',
};

interface Meldt {
  bijGebeurtenis: (luister: (wat: Gebeurtenis, plek: Plaats) => void) => () => void;
}

export interface Loper {
  /** Meters per seconde. */
  snelheid: number;
  /** Uit `navigatie.vloerBij`; null als je vliegt, zit of nergens op staat. */
  vloer: Vloer | null;
  schoen?: Schoen;
  koffer?: boolean;
  /** Of er in dit beeld een voet neerkwam, uit `personages.landt`. */
  landt?: boolean;
}

type Klinker = Pick<Geluid, 'speel' | 'voegToe' | 'zetSpeler'>;

/** Knoopt de wereld aan het geluid: treinen, winkels en waar je op loopt. `ik` is waar de speler nu staat. */
export function verbindWereld(geluid: Klinker, ik: () => Plaats) {
  const los = new Set<() => void>();

  /** Voor `sec` seconden; ruimt zichzelf op. */
  function speelEven(soort: Doorlopendsoort, sec: number, plek: () => Plaats) {
    const weg = geluid.voegToe({ soort, sterkte: 1, plek, zone: 'trein' });
    const stop = () => {
      clearTimeout(klok);
      los.delete(stop);
      weg();
    };
    const klok = setTimeout(stop, sec * 1000);
    los.add(stop);
  }

  return {
    /** Alles wat je in een trein aanraakt. Geeft terug hoe je de trein weer loslaat. */
    trein({ bijGebeurtenis }: Meldt, rijdtMee: () => boolean = () => false) {
      const stop = bijGebeurtenis((wat, plek) => {
        const klinkt = TREIN[wat];
        if (typeof klinkt === 'string') return geluid.speel(klinkt, plek, 'trein');
        const { x, y, z } = ik();
        // Rijd je zelf mee, dan blijft de kraan naast je en niet achter op het spoor.
        const vast = () => (rijdtMee() ? { x: ik().x + plek.x - x, y: ik().y + plek.y - y, z: ik().z + plek.z - z } : plek);
        speelEven(klinkt.lus, klinkt.sec, vast);
      });
      const weg = () => {
        los.delete(weg);
        stop();
      };
      los.add(weg);
      return weg;
    },
    /** Geef dit aan de winkel als `bijKlank`; `plekVan` zoekt op waar een vak, deur of kassa staat. */
    winkel: (plekVan: (bron: string) => Plaats | null) => (klank: Winkelklank, bron: string) => {
      const plek = plekVan(bron);
      if (plek) geluid.speel(WINKEL[klank], plek);
    },
    /** Elk beeld: daaruit komen je voetstappen, met de klank van de vloer. */
    loop: ({ vloer, ...rest }: Loper) => geluid.zetSpeler({ ...rest, vloer: vloer?.soort ?? null, laag: vloer?.laag }),
    opruimen: () => [...los].forEach((stop) => stop()),
  };
}
