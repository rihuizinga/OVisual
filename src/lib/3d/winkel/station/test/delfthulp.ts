import { vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { maakTas } from '@/lib/winkel/tas';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakNavigatie } from '../../../navigatie';
import { bouwStationswereld } from '../../../station/bouwStationswereld';
import { laadKaart, type Proefcode } from '../../../station/algemeen/proef/laad';
import type { Stationswereld, Stationswinkel } from '../../../station/typen';
import type { Winkelsoort } from '../../indeling/typen';
import { meetSporen } from '../../../station/delft/plan';
import kaart from '../../../station/delft/testkaart.json';
import { maakAfval } from '../../../wereld/afval/afval';
import { STIL } from '../../../wereld/bediening';
import { maakSpeler } from '../../../wereld/speler';
import type { Bedienbaar, Plaats, Stand } from '../../../wereld/typen';
import { isWerkendeWinkel, richtWinkelsIn } from '../richtWinkelsIn';
import type { Dienstmoment } from '../zaak';

/** Een gewone maandag: alles is open om elf uur, en AH to go gaat om acht uur 's avonds dicht. */
export const MIDDAG = '2026-12-28T11:00:00+01:00';
export const BIJNA_DICHT = '2026-12-28T19:59:30+01:00';
export const DICHT = '2026-12-28T23:30:00+01:00';
const NAMEN = ['AH to go', 'Kiosk', 'Starbucks', 'Smullers'];
const STAP_S = 0.1;
/** Zo lang mag een wandeling door het station duren. */
const LANGST_SEC = 240;

const uren = [1, 2, 3, 4, 5, 6, 7].map((dag) => ({ dag, van: '07:00', tot: '20:00', volgendeDag: false }));
const maakVoorzieningen = (namen: readonly string[]): Voorziening[] => namen.map((naam) => ({
  id: naam, naam, soort: 'eten', plek: null, omschrijving: '', kleur: null, uren,
}));
/** Een stukje stoep voor de deuren; in de wereld ligt daar de echte straat. */
const STOEP = [[-17, 21.4], [29.4, 21.4], [29.6, -14.6], [23.35, -13.4], [23.25, 13.75], [-16.6, 13.85]] as const;

/** Een stift die alles goedvindt en niets tekent. */
const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

export function zetKlok(tijd: string) {
  vi.useFakeTimers({ now: new Date(tijd) });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
}

/** Het echte station Delft met onze winkels, en een speler die er loopt zoals in de app. */
export function maakDelft(zaad = 4, drukte = 1, rustig = false, poortjesDicht = false, ook: readonly string[] = []) {
  const plattegrond = kaart as unknown as Plattegrond;
  const voorzieningen = maakVoorzieningen([...NAMEN, ...ook]);
  const station = bouwStationswereld(plattegrond, 'DT', { voorzieningen, eigenInrichting: isWerkendeWinkel, poortjesDicht })!;
  const { stelsel } = meetSporen(plattegrond)!;
  const navigatie = maakNavigatie(station);
  const stoep = STOEP.map(([v, u]) => stelsel.naarWereld(v, u));
  navigatie.voegToe({ vloeren: [{ id: 'stoep', soort: 'straat', vlak: stoep, hoogte: () => 0 }] });
  return speelStation(station, navigatie, { zaad, drukte, rustig });
}

interface Anders {
  vul?: (station: Stationswereld) => void;
  /** Richt alleen deze zaak in; alle winkels van Utrecht bouwen duurt tien keer zo lang. */
  alleen?: string;
  /** Geeft die ene zaak een andere inrichting. */
  soort?: Winkelsoort;
  /** Hoort van waar er een weg gezocht wordt tijdens het bouwen. */
  bijRoute?: (van: Plaats) => void;
}

/** Een ander echt station, met de winkels die daar volgens de bron zijn. */
export function maakAnder(code: Proefcode, { vul, alleen, soort, bijRoute }: Anders = {}) {
  const { plattegrond, voorzieningen: daar } = laadKaart(code);
  const eigenInrichting = (winkel: Stationswinkel) => {
    if (alleen !== undefined && winkel.naam !== alleen) winkel.soort = null;
    else winkel.soort = soort ?? winkel.soort;
    return isWerkendeWinkel(winkel);
  };
  const station = bouwStationswereld(plattegrond, code, { algemeen: true, voorzieningen: daar, eigenInrichting })!;
  vul?.(station);
  const net = maakNavigatie(station);
  const navigatie: typeof net = !bijRoute ? net : {
    ...net,
    route(van, ...rest) {
      bijRoute(van);
      return net.route(van, ...rest);
    },
  };
  return speelStation(station, navigatie, { zaad: 4, drukte: 1, rustig: false });
}

interface Speelkeuze {
  zaad: number;
  drukte: number;
  rustig: boolean;
}

/** Zoekt een knop aan het begin van zijn id of naam, zo nodig achter "Meer". */
export function blader(ding: Bedienbaar, begin: string) {
  const knop = (naam: string) => ding.handelingen().find((een) => een.id.startsWith(naam) || een.naam.startsWith(naam));
  for (let keer = 0; keer < 9 && !knop(begin); keer++) knop('meer')?.doe();
  return knop(begin);
}

type Winkels = ReturnType<typeof richtWinkelsIn>;
type Wacht = (sec: number, tot?: () => boolean) => boolean;

/** Wat je in een winkel doet: ergens op drukken, betalen en je bonnetje pakken. */
function maakHanden(winkels: Winkels, loop: (naar: Plaats) => number | null, wacht: Wacht) {
  /** Het bonnetje uit de kassa waar je net betaalde. */
  function pakBon(): string | null {
    const bon = winkels.bedienbaar().find((een) => een.naam === 'Bonnetje' && een.handelingen().length > 0);
    return bon ? doe(bon.id, 'bon') : 'er hangt geen bonnetje';
  }
  /** Loopt naar een ding en doet er iets mee, zoals met de knop in beeld. */
  function doe(id: string, ...handelingen: string[]): string | null {
    const ding = winkels.bedienbaar().find((een) => een.id === id);
    if (!ding) return `${id} is er niet`;
    const over = loop(ding.sta!());
    if (over === null || over > ding.bereik) return `${id} is niet te bereiken: ${over}`;
    for (const naam of handelingen) {
      const kan = () => blader(ding, naam);
      // Is de kassa nog bezet, dan wacht je even.
      if (!wacht(90, () => kan() !== undefined)) return `${id}: ${naam} kan niet (${ding.reden?.()})`;
      kan()!.doe();
      wacht(0.5);
    }
    return null;
  }

  /** Rekent af bij wie er achter de toonbank staat: geen tas, wel met de pas. */
  function betaal() {
    const balie = winkels.bedienbaar().find(({ naam }) => naam === 'Toonbank')!;
    const fout = doe(balie.id, 'afrekenen');
    const stap = () => balie.handelingen().find(({ id }) => id === 'pas' || id === 'nee' || id.startsWith('tas-nee'));
    for (let keer = 0; keer < 4 && wacht(5, () => stap() !== undefined); keer++) {
      stap()!.doe();
      wacht(1);
    }
    return fout;
  }

  return { doe, betaal, pakBon };
}

function speelStation(station: Stationswereld, navigatie: ReturnType<typeof maakNavigatie>, { zaad, drukte, rustig }: Speelkeuze) {
  const [tas, meldingen, diensten] = [maakTas(), [] as string[], [] as Dienstmoment[]];
  const ingang = station.plekken.find(({ soort }) => soort === 'ingang')!;
  const buiten = { ...ingang, ...navigatie.stap(ingang, -Math.sin(ingang.hoek) * 5, Math.cos(ingang.hoek) * 5) };
  const [speler, afval] = [maakSpeler(buiten), maakAfval()];
  // De meeste tests spoelen de tijd vooruit in één adem; dan moet elke weg er meteen zijn.
  const wegen = rustig ? navigatie : { ...navigatie, vraagRoute: undefined };
  const winkels = richtWinkelsIn({
    navigatie: wegen,
    station, drukte, toeval: vastToeval(zaad), ik: buiten, afval, tas,
    bijMelding: (tekst) => meldingen.push(tekst), bijDienst: (moment) => diensten.push(moment),
  });
  if (!rustig) winkels.maakAf();
  const wereld = { navigatie, liften: station.liften, landing: () => null, zweefhoogte: 45 };

  function wacht(sec: number, tot: () => boolean = () => false) {
    for (let t = 0; t < sec; t += STAP_S) {
      if (tot()) return true;
      vi.setSystemTime(Date.now() + STAP_S * 1000);
      speler.ververs(STAP_S, STIL, 0, 5, wereld);
      station.ververs(STAP_S, speler.stand());
      winkels.ververs(STAP_S, speler.stand());
    }
    return tot();
  }

  /** Loopt erheen; geeft terug hoeveel meter er overblijft, of null als er geen weg is. */
  function loop(naar: Plaats): number | null {
    const route = navigatie.route(speler.stand(), naar);
    if (!route) return null;
    speler.volg(route);
    wacht(LANGST_SEC, () => !speler.onderweg());
    const { x, y, z } = speler.stand();
    return Math.hypot(x - naar.x, y - naar.y, z - naar.z);
  }

  const handen = maakHanden(winkels, loop, wacht);
  return {
    station, navigatie, winkels, speler, tas, meldingen, diensten, buiten, afval, wacht, loop, ...handen,
    zetNeer: (plek: Stand) => speler.verplaats(plek),
    opruimen() {
      winkels.opruimen();
      station.opruimen();
    },
  };
}

export type Delft = ReturnType<typeof maakDelft>;
