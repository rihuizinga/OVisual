import { vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { maakTas } from '@/lib/winkel/tas';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakNavigatie } from '../../../navigatie';
import { bouwStationswereld } from '../../../station/bouwStationswereld';
import { laadKaart, type Proefcode } from '../../../station/algemeen/proef/laad';
import type { Stationswereld } from '../../../station/typen';
import { meetSporen } from '../../../station/delft/plan';
import kaart from '../../../station/delft/testkaart.json';
import { maakAfval } from '../../../wereld/afval/afval';
import { STIL } from '../../../wereld/bediening';
import { maakSpeler } from '../../../wereld/speler';
import type { Plaats, Stand } from '../../../wereld/typen';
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
const voorzieningen: Voorziening[] = NAMEN.map((naam) => ({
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
export function maakDelft(zaad = 4, drukte = 1, rustig = false, poortjesDicht = false) {
  const plattegrond = kaart as unknown as Plattegrond;
  const station = bouwStationswereld(plattegrond, 'DT', { voorzieningen, eigenInrichting: isWerkendeWinkel, poortjesDicht })!;
  const { stelsel } = meetSporen(plattegrond)!;
  const navigatie = maakNavigatie(station);
  const stoep = STOEP.map(([v, u]) => stelsel.naarWereld(v, u));
  navigatie.voegToe({ vloeren: [{ id: 'stoep', soort: 'straat', vlak: stoep, hoogte: () => 0 }] });
  return speelStation(station, navigatie, { zaad, drukte, rustig });
}

/** Een ander echt station, met de winkels die daar volgens de bron zijn. */
export function maakAnder(code: Proefcode, zaad = 4) {
  const { plattegrond, voorzieningen: daar } = laadKaart(code);
  const station = bouwStationswereld(plattegrond, code, { algemeen: true, voorzieningen: daar, eigenInrichting: isWerkendeWinkel })!;
  return speelStation(station, maakNavigatie(station), { zaad, drukte: 1, rustig: false });
}

interface Speelkeuze {
  zaad: number;
  drukte: number;
  rustig: boolean;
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
      const kan = () => ding.handelingen().find((een) => een.id.startsWith(naam));
      // Is de kassa nog bezet, dan wacht je even.
      if (!wacht(90, () => kan() !== undefined)) return `${id}: ${naam} kan niet (${ding.reden?.()})`;
      kan()!.doe();
      wacht(0.5);
    }
    return null;
  }

  return {
    station, navigatie, winkels, speler, tas, meldingen, diensten, buiten, afval, wacht, loop, doe, pakBon,
    zetNeer: (plek: Stand) => speler.verplaats(plek),
    opruimen() {
      winkels.opruimen();
      station.opruimen();
    },
  };
}

export type Delft = ReturnType<typeof maakDelft>;

/** Een vak met iets uit de koeling, en de deur ervoor. */
export function broodje(delft: Delft) {
  const deuren = delft.winkels.bedienbaar().filter(({ id }) => id.includes('-deur-'));
  for (const deur of deuren) {
    deur.handelingen()[0]!.doe();
    const keuze = deur.handelingen().find(({ naam }) => /^Broodje/.test(naam));
    deur.handelingen().at(-1)!.doe();
    if (keuze) return { deur: deur.id, vak: `winkel-AH to go-${keuze.id}` };
  }
  throw new Error('geen broodje in de koeling');
}

/** Koopt een broodje bij de AH to go; geeft terug wat er misging. */
export function koopBroodje(delft: Delft, metBon = true): string[] {
  const { deur, vak } = broodje(delft);
  const kassa = delft.winkels.bedienbaar().find(({ naam }) => naam === 'Zelfscankassa')!.id;
  return [
    delft.doe(deur, 'open'), delft.doe(vak, 'pak'),
    delft.doe(kassa, 'begin', 'scan', 'verder', 'tas-nee', 'pas'), delft.wacht(8) ? '' : null, metBon ? delft.pakBon() : null,
  ].filter((fout) => fout !== null);
}
