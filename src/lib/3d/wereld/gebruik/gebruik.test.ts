import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakAfval } from '../afval/afval';
import { STIL } from '../bediening';
import { maakWandeling } from '../spel/wandeling';
import type { Bedienbaar, Stand } from '../typen';
import { stationsdingen } from './dingen';
import { maakGebruik, NIETS, type Gebruik, type Gebruiksstand } from './maakGebruik';

const RUIM = 60_000;
let [delft, gebruik, stand, berichten, dingen]: [Delft, Gebruik, Gebruiksstand, string[], () => Bedienbaar[]] = [] as never;

/** Alles zoals in de app: het station, de winkels, jouw personage en de knop. */
beforeEach(() => {
  zetKlok(MIDDAG);
  delft = maakDelft(4, 0);
  [stand, berichten] = [NIETS, []];
  const { speler, navigatie, winkels, station } = delft;
  const bijBericht = (tekst: string) => void berichten.push(tekst);
  const vast = stationsdingen({ station, navigatie, afval: maakAfval(), ik: speler.stand, neemAfval: () => {} });
  dingen = () => [...vast, ...winkels.bedienbaar()];
  const wandeling = maakWandeling(speler, bijBericht, () => {});
  gebruik = maakGebruik({
    dingen, speler, navigatie, bijBericht, tas: winkels.tashandelingen, bijGebruik: (nieuw) => void (stand = nieuw),
    loop(plek, naam, na) {
      const route = navigatie.route(speler.stand(), plek);
      if (route) wandeling.begin(route, { plek, doel: { naam, na }, zonderTrappen: false });
      else bijBericht(`geen weg naar ${naam}`);
    },
  });
  verder = (sec, tot = () => false) => {
    for (let t = 0; t < sec && !tot(); t += 0.1) {
      delft.wacht(0.05);
      wandeling.ververs(STIL);
      gebruik.ververs(0.1, speler.onderweg() ? 1.5 : 0);
    }
    return tot();
  };
}, RUIM);
let verder: (sec: number, tot?: () => boolean) => boolean;

afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Drukt op de knop die er staat, en wacht tot de volgende er is. */
function druk(begin: string) {
  const klaar = () => stand.ding?.handelingen.find(({ naam }) => naam.startsWith(begin)) !== undefined;
  expect(verder(40, klaar), `${begin}: er staat ${JSON.stringify(stand.ding)} ${berichten.join(' ')}`).toBe(true);
  gebruik.doe(stand.ding!.handelingen.find(({ naam }) => naam.startsWith(begin))!.id);
  verder(60, () => !delft.speler.onderweg());
  verder(0.6);
}
function wijs(naam: string) {
  const keuze = gebruik.rondom().find((een) => een.naam === naam);
  expect(keuze, `${naam} staat niet in: ${gebruik.rondom().map((een) => een.naam).join(', ')}`).toBeDefined();
  gebruik.kies(keuze!.id);
  verder(60, () => !delft.speler.onderweg());
}

test('bij alles in het station kun je komen, en dan doet de eerste knop het ook', { timeout: 3 * RUIM }, () => {
  const mis: string[] = [];
  const [hal] = delft.station.plekken.filter(({ soort }) => soort === 'kaartautomaat');
  for (const ding of dingen().filter(({ sta, handelingen }) => sta && handelingen().length > 0)) {
    delft.zetNeer(hal as Stand);
    gebruik.kies(ding.id);
    verder(200, () => !delft.speler.onderweg());
    verder(0.4);
    const [eerste] = stand.ding?.handelingen ?? [];
    if (stand.ding?.id !== ding.id || !eerste) {
      mis.push(`${ding.id}: ${JSON.stringify(stand.ding)}`);
      continue;
    }
    gebruik.doe(eerste.id);
    if (!gebruik.gebaar()) mis.push(`${ding.id}: geen gebaar`);
    if (ding.handelingen()[0]?.id === eerste.id && !ding.reden?.()) mis.push(`${ding.id}: ${eerste.naam} doet niets`);
  }
  expect(mis).toEqual([]);
});

test('je koopt een kaartje met steeds dezelfde knop', { timeout: RUIM }, () => {
  const automaat = delft.station.plekken.find(({ soort }) => soort === 'kaartautomaat')!;
  delft.zetNeer(automaat);
  verder(1);
  expect(stand.ding?.naam).toBe('Kaartautomaat');
  for (const stap of ['Kaartje kopen', 'Enkele reis', 'Betalen met je pas']) druk(stap);
  expect(stand.ding).toMatchObject({ handelingen: [], reden: 'Je kaartje wordt gemaakt' });
  druk('Kaartje pakken');
});

test('in de AH to go koop je iets, eet je het op en gooi je het afval weg', { timeout: RUIM }, () => {
  const { winkels, loop, tas } = delft;
  loop(winkels.winkels.find(({ naam }) => naam === 'AH to go')!.plekken()!.binnen);
  verder(1);
  const iets = gebruik.rondom().find(({ naam }) => /appel|banaan|chips|reep|koek|krant|mueslireep/i.test(naam));
  expect(iets, gebruik.rondom().map(({ naam }) => naam).join(', ')).toBeDefined();
  wijs(iets!.naam);
  druk(iets!.naam);
  expect(winkels.inHand()).not.toBeNull();
  wijs('Zelfscankassa');
  for (let i = 0; i < 12 && tas.inhoud().dingen.length === 0; i++) {
    if (!verder(20, () => (stand.ding?.handelingen.length ?? 0) > 0)) break;
    const { handelingen } = stand.ding!;
    gebruik.doe((handelingen.find(({ id }) => ['scan', 'verder', 'tas-nee', 'pas'].includes(id)) ?? handelingen[0]!).id);
    verder(1);
  }
  expect(tas.inhoud().dingen).toHaveLength(1);
  while (stand.tas.length > 0) {
    gebruik.neemUitTas(stand.tas[0]!.id);
    verder(1);
  }
  wijs('Prullenbak');
  druk('');
  expect(winkels.inHand()).toBeNull();
});

test('ren je ergens voorbij, dan springt er niets in beeld', () => {
  const automaat = delft.station.plekken.find(({ soort }) => soort === 'kaartautomaat')!;
  delft.zetNeer(automaat);
  gebruik.ververs(1, 4.2);
  expect(stand.ding).toBeNull();
  gebruik.ververs(1, 0);
  expect(stand.ding).not.toBeNull();
});
