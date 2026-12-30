import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakAfval } from '../afval/afval';
import { STIL } from '../bediening';
import { maakWandeling } from '../spel/wandeling';
import type { Bedienbaar, Stand } from '../typen';
import { stationsdingen } from './dingen';
import { dingenRondom } from './kiesDing';
import { maakZitten } from './zitten';
import { maakGebruik, NIETS, STIPPEN, type Gebruik, type Gebruiksstand } from './maakGebruik';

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
  const stoelen = () => [...station.zitplekken, ...winkels.zitplekken()];
  const zitten = maakZitten({ stoelen, mensen: winkels.mensen, speler, navigatie });
  dingen = () => [...vast, ...winkels.bedienbaar(), ...zitten.dingen()];
  const wandeling = maakWandeling(speler, bijBericht, () => {});
  gebruik = maakGebruik({
    dingen, speler, navigatie, bijBericht, tas: winkels.tashandelingen, bijGebruik: (nieuw) => void (stand = nieuw),
    loop(plek, naam, na) {
      const route = navigatie.route(speler.stand(), plek);
      if (route) wandeling.begin({ route, verder: null }, { plek, doel: { naam, na }, zonderTrappen: false });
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
    // Kwam de lift al terwijl je naar de knop liep, dan hoef je er niet meer op te drukken.
    if (ding.naam === 'Liftknop' && stand.ding?.id === ding.id && ding.reden?.() === 'De lift staat er') continue;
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
  loop(winkels.winkels.find(({ naam }) => naam === 'AH to go')!.plekken!.binnen);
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
  // Je bonnetje heb je nog: dat scan je bij het poortje, en daarna mag het ook weg.
  if (winkels.bedienbaar().some(({ naam, handelingen }) => naam === 'Bonnetje' && handelingen().length > 0)) {
    wijs('Bonnetje');
    druk('Pak je bonnetje');
  }
  expect(winkels.inHand()).not.toBeNull();
  wijs('Uitgang');
  druk('Bonnetje scannen');
  wijs('Prullenbak');
  druk('Bonnetje weggooien');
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

test('op elke bank en stoel die je aangeboden krijgt kun je zitten, en je kunt daarna altijd weer weg', { timeout: 3 * RUIM }, () => {
  const { speler, navigatie, station, winkels } = delft;
  const [hal] = station.plekken.filter(({ soort }) => soort === 'kaartautomaat');
  const mis: string[] = [];
  let gezeten = 0;
  for (const stoel of [...station.zitplekken, ...winkels.zitplekken()]) {
    const voor = { x: stoel.x + Math.sin(stoel.hoek) * 0.6, y: stoel.y, z: stoel.z - Math.cos(stoel.hoek) * 0.6, hoek: stoel.hoek };
    if (!navigatie.vloerBij(voor)) continue;
    delft.zetNeer(voor);
    const ding = dingen().find(({ id }) => id === `zit-${stoel.id}`);
    if (!ding) continue;
    ding.handelingen()[0]!.doe();
    verder(0.4);
    const kanOp = stand.ding?.handelingen[0]?.naam === 'Sta op';
    if (speler.bezig() !== 'zitten' || !kanOp) mis.push(`${stoel.id}: ${JSON.stringify(stand.ding)}`);
    if (Math.abs(stoel.y - navigatie.vloerBij(voor)!.hoogte(voor.x, voor.z)) > 0.3) mis.push(`${stoel.id}: zit niet op vloerhoogte`);
    gebruik.doe('opstaan');
    gebruik.ververs(0.3, 0);
    if (stand.ding?.naam === 'Je zit') mis.push(`${stoel.id}: staat, maar de knop zegt nog Sta op`);
    if (speler.bezig() !== 'lopen' || !navigatie.route(speler.stand(), hal!)) mis.push(`${stoel.id}: komt niet weg`);
    verder(0.4);
    if (stand.ding?.naam === 'Je zit') mis.push(`${stoel.id}: 'Je zit' blijft staan`);
    gezeten++;
  }
  expect(mis).toEqual([]);
  // Bijna alle plaatsen: ooit sloeg deze test stil bijna alles over.
  expect(gezeten).toBeGreaterThan(300);
});

test('wat nu belangrijk is staat bovenaan in de lijst, ook van verder weg', () => {
  const ding = (id: string, x: number, eerst = false): Bedienbaar => ({
    id, naam: id, bereik: 1, plek: () => ({ x, y: 1, z: 0 }), sta: () => ({ x, y: 0, z: 0, hoek: 0 }),
    handelingen: () => [{ id: 'doe', naam: 'Doe', doe: () => {} }], eerst: () => eerst,
  });
  const lijst = [ding('koek', 1), ding('ver', 12), ding('kassa', 18, true), ding('te ver', 40, true)];
  expect(dingenRondom(lijst, { x: 0, y: 0, z: 0 }, null).map(({ id }) => id)).toEqual(['kassa', 'koek']);
});

test('stippen wijzen alleen naar iets dat je echt kunt bereiken, en verdwijnen als je rent', { timeout: RUIM }, () => {
  verder(0.6);
  const { rondom } = gebruik.plekken();
  expect(rondom.length).toBeLessThanOrEqual(STIPPEN);
  const kan = dingenRondom(dingen(), delft.speler.stand(), stand.ding?.id ?? null).map((ding) => JSON.stringify(ding.plek()));
  for (const plek of rondom) expect(kan).toContain(JSON.stringify(plek));
  gebruik.ververs(0.3, 5);
  expect(gebruik.plekken().rondom).toEqual([]);
});

test('wat je scant houd je voor het glas, en al het andere pak je zoals altijd', () => {
  const glas = { x: 1, y: 0.9, z: 0 };
  const plek = { x: 0.8, y: 1, z: 0 };
  const speler = { bezig: () => 'lopen', onderweg: () => false, stand: () => ({ x: 0, y: 0, z: 0, hoek: 0 }), kijkNaar: () => {} };
  const doe = vi.fn();
  const ding = {
    id: 'proef', naam: 'Proef', bereik: 2, plek: () => plek,
    handelingen: () => [
      { id: 'pak', naam: 'Pak', gebaar: 'pakken', doe },
      { id: 'scan', naam: 'Scan', gebaar: 'staan', scan: () => glas, doe },
    ],
  };
  const los = maakGebruik({
    dingen: () => [ding], tas: () => [], speler, navigatie: { zichtbaar: () => true },
    loop: () => {}, bijGebruik: () => {}, bijBericht: () => {},
  } as unknown as Parameters<typeof maakGebruik>[0]);
  los.kies('proef');
  los.doe('pak');
  expect([los.gebaar(), los.reik(), los.scan()]).toEqual(['pakken', plek, undefined]);
  los.doe('scan');
  expect([los.gebaar(), los.reik(), los.scan()]).toEqual(['staan', undefined, glas]);
  los.doe('pak');
  expect([los.gebaar(), los.reik(), los.scan()]).toEqual(['pakken', plek, undefined]);
  expect(doe).toHaveBeenCalledTimes(3);
});

test('sta je voor een poortje, dan wijst er geen stip naar het poortje ernaast', () => {
  const poort = (id: string, x: number): Bedienbaar => ({
    id, naam: 'Poortje', bereik: 1, plek: () => ({ x, y: 1, z: 0 }), handelingen: () => [{ id: 'in', naam: 'Inchecken', doe: () => {} }],
  });
  const lijst = [poort('links', -0.5), poort('rechts', 0.5)];
  expect(dingenRondom(lijst, { x: 0, y: 0, z: 0 }, 'rechts')).toEqual([]);
  expect(dingenRondom(lijst, { x: 0, y: 0, z: 0 }, null)).toHaveLength(1);
});

test('naast iemand met een vrije stoel erbij krijg je twee knoppen, en elke knop doet het zijne', () => {
  const gedaan: string[] = [];
  const ding = (id: string, samen: 'stoel' | 'mens', x: number): Bedienbaar => ({
    id, naam: id, bereik: 1.7, samen, eerst: () => true, plek: () => ({ x, y: 1, z: -0.8 }),
    handelingen: () => [{ id: `doe-${id}`, naam: id, doe: () => void gedaan.push(id) }],
  });
  const ik = { x: 0, y: 0, z: 0, hoek: 0 };
  let [nu, ziet] = [NIETS, true];
  const samen = maakGebruik({
    dingen: () => [ding('stoel', 'stoel', 0), ding('stoel2', 'stoel', 0.4), ding('reiziger', 'mens', 0.6)], tas: () => [],
    speler: { stand: () => ik, bezig: () => 'lopen', onderweg: () => false, kijkNaar: () => {} }, navigatie: delft.navigatie,
    loop: () => {}, bijGebruik: (stand) => (nu = stand), bijBericht: () => {}, zichtbaar: () => ziet,
  });
  samen.ververs(1, 0);
  expect([nu.ding?.id, nu.erbij?.id]).toEqual(['stoel', 'reiziger']);
  samen.doe('doe-reiziger');
  samen.ververs(1, 0);
  expect([nu.ding?.id, nu.erbij?.id]).toEqual(['reiziger', 'stoel']);
  samen.doe('doe-stoel');
  ziet = false;
  samen.ververs(1, 0);
  expect(nu.erbij).toBeNull();
  expect(gedaan).toEqual(['reiziger', 'stoel']);
});
