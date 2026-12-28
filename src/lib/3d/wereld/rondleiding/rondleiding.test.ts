import { afterEach, expect, test, vi } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import { rondleidingBij } from '@/lib/rondleiding';
import type { Centrumbestand } from '@/services/omgeving/centrum';
import type { Plattegrond } from '@/services/ov/types';
import stationkaart from '@/services/omgeving/kaarten/DT.json';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import borden from '@/services/omgeving/straatbeeld/DT.json';
import verder from '@/services/omgeving/centrum/DT.json';
import { marktHindernissen } from '../../omgeving/bijzonder/markt/hindernissen';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import { zetNeer } from '../../omgeving/spullen/plaats';
import type { Buitenspullen } from '../../omgeving/spullen/typen';
import { leesKaart } from '../../omgeving/straat/kaart/leesKaart';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import { bordhindernissen, type Straatbeeld } from '../../omgeving/straatbeeld';
import { maakGids } from '../../reizigers/gids/gids';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { STIL } from '../bediening';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import type { Bestemming } from '../spel/bestemmingen';
import { maakWandeling } from '../spel/wandeling';
import { maakSpeler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { maakRondleiding, type RondleidingInWereld } from './maakRondleiding';

const plattegrond = stationkaart.plattegrond as unknown as Plattegrond;
const [dichtbij, ver] = [stationkaart, centrum].map(({ grond }) => pakUit(grond as unknown as IngepakteGrond)) as [Grond, Grond];
const kaart: Grond = {
  wegdelen: [...dichtbij.wegdelen, ...ver.wegdelen],
  terrein: [...dichtbij.terrein, ...ver.terrein],
  paden: (verder as unknown as Centrumbestand).paden,
};
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { navigatie, straat, wereld } = station;
straat.leg(kaart);
// Alles wat in de weg kan staan, ook de kramen op een donderdag in de zomer.
const zoekGrond = maakZoeker(leesKaart([...kaart.wegdelen, ...kaart.terrein], plattegrond.station));
for (const { spullen } of [stationkaart, verder] as unknown as { spullen: Buitenspullen }[]) {
  straat.zetSpullen(maakHindernissen(zetNeer(spullen, plattegrond.station, zoekGrond, () => true), zoekGrond));
}
straat.zetSpullen(bordhindernissen(borden as unknown as Straatbeeld, plattegrond.station));
straat.zetSpullen(marktHindernissen(plattegrond.station, Date.parse('2026-07-02T11:00:00Z')));

const { haltes, vanaf } = rondleidingBij('DT')!;
const naar = maakProjectie(plattegrond.station);
const plekken = haltes.map(({ plek: [lat, lng] }) => naar([lat, lng])).map(([x, z]) => ({ x, y: 0, z }));
const stand = ([lat, lng]: readonly [number, number], kijk: readonly [number, number]): Stand => {
  const [[x, z], [kx, kz]] = [naar([lat, lng]), naar([...kijk])];
  return { x, y: 0, z, hoek: Math.atan2(kx - x, z - kz) };
};
const begin = stand(vanaf.plek, vanaf.kijk);
const panden = kaart.terrein.filter(({ laag }) => laag === 'pand').map(({ randen }) => randen[0]!.map(([lat, lng]) => naar([lat, lng])));
const plat = (a: Pick<Plaats, 'x' | 'z'>, b: Pick<Plaats, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);
const STAP_S = 0.1;

/** De scherpste bocht in de eerste meters van een lijn, in graden. */
function scherpste(punten: readonly Pick<Plaats, 'x' | 'z'>[], tot: number): number {
  let [verst, af] = [0, 0];
  for (let i = 1; i < punten.length - 1 && af < tot; i++) {
    const [a, b, c] = [punten[i - 1]!, punten[i]!, punten[i + 1]!];
    af += plat(a, b);
    if (plat(a, b) < 0.5 || plat(b, c) < 0.5) continue;
    const draai = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
    verst = Math.max(verst, (Math.acos(Math.cos(draai)) * 180) / Math.PI);
  }
  return verst;
}

let tour: RondleidingInWereld | null = null;

afterEach(() => {
  tour?.opruimen();
  tour = null;
  sessionStorage.clear();
});

/** Speelt de rondleiding met de echte kaart en de echte gids, zonder beeld. */
function speelTour(van: Stand = begin) {
  const speler = maakSpeler(van);
  const wandeling = maakWandeling(speler, () => {}, () => {});
  const ik = { plek: { ...van } as Plaats, vx: 0, vz: 0, straal: 0.35 };
  const gids = maakGids({
    nr: 0, wereld: { navigatie, poortjes: { lezer: () => null } } as never,
    speler: ik, teken: () => false, spraak: () => undefined, rustig: false,
  });
  const zet = vi.spyOn(gids, 'zet');
  let hier = true;
  async function loopNaar({ plekken: [plek], naam, tempo }: Bestemming) {
    const tocht = await straat.zoekTocht(speler.stand(), plek!, { metKaart: true });
    if (tocht) wandeling.begin(tocht, { plek: plek!, doel: { naam, ...(tempo && { tempo }) }, zonderTrappen: false });
  }
  tour = maakRondleiding({
    code: 'DT', station, speler, gids, kijkt: () => speler.stand().hoek, isHier: () => hier,
    loopNaar: (doel) => void loopNaar(doel),
  })!;
  async function speel(sec: number, klaar: () => boolean = () => false, elke?: () => void) {
    for (let t = 0; t < sec && !klaar(); t += STAP_S) {
      straat.ververs(speler);
      speler.ververs(STAP_S, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });
      wandeling.ververs(STIL);
      const { x, y, z } = speler.stand();
      Object.assign(ik, { vx: (x - ik.plek.x) / STAP_S, vz: (z - ik.plek.z) / STAP_S, plek: { x, y, z } });
      gids.ververs(STAP_S, { zet: () => {} } as never);
      tour!.ververs(STAP_S);
      elke?.();
      for (let keer = 0; keer < 3; keer++) await Promise.resolve();
    }
    return klaar();
  }
  const warmOp = () => speel(4000, () => straat.weg(begin) === 'klaar' && gids.r.taak !== undefined);
  return { speler, wandeling, gids, zet, speel, warmOp, vlieg: () => (hier = false), tour };
}

test('alleen op een station met een rondleiding is er een', () => {
  expect(maakRondleiding({ code: 'UT' } as never)).toBeNull();
});

test('je loopt de hele ronde: elke halte heeft een weg, pijlen, een aanwijzing en een verhaal', { timeout: 120_000 }, async () => {
  const { speler, wandeling, gids, zet, speel, warmOp, tour } = speelTour();
  await warmOp();
  expect(gids.r.taak!.verhaal).toBe('gids-begin');
  expect(tour.stand()).toBeNull();
  expect(tour.pijlen()).toBe(0);
  const gidsplek = () => (zet.mock.lastCall![0] as { plek: Stand }).plek;
  expect(plat(gidsplek(), begin)).toBeGreaterThan(2);
  for (const [nr, halte] of haltes.entries()) {
    gids.r.taak!.bijEinde('verder');
    const teksten = new Set<string>();
    let [pijlen, los, tijd, samen, scherp] = [0, 0, 0, 0, 0];
    const er = await speel(400, () => tour.stand()?.nummer === nr + 1 && tour.stand()!.bij, () => {
      pijlen = Math.max(pijlen, tour.pijlen());
      const tekst = tour.stand()?.aanwijzing?.tekst;
      if (tekst) teksten.add(tekst);
      if (!navigatie.vloerBij(speler.stand())) los++;
      tijd++;
      const groepje = gids.aanwezig();
      if (groepje.length === 5 && groepje.every(({ loper }) => plat(loper.plek, speler.stand()) < 9)) samen++;
      const lijn = tour.lijn();
      if (lijn) scherp = Math.max(scherp, scherpste(lijn.punten, 30));
      // De lijn op het kaartje begint bij jou en eindigt bij de halte.
      if (lijn && lijn.punten.length > 1) {
        expect(plat(lijn.punten[0]!, speler.stand())).toBeLessThan(15);
        expect(plat(lijn.punten.at(-1)!, plekken[nr]!)).toBeLessThan(6);
      }
    });
    expect({ halte: halte.id, er, los }).toEqual({ halte: halte.id, er: true, los: 0 });
    // De gids en het groepje blijven bij je, en de weg slingert niet.
    expect(samen / tijd, halte.id).toBeGreaterThan(0.9);
    expect(scherp, halte.id).toBeLessThan(110);
    expect(pijlen, halte.id).toBeGreaterThan(1);
    expect(teksten.size, halte.id).toBeGreaterThan(0);
    await speel(30, () => wandeling.doel() === null);
    await speel(4);
    expect(plat(speler.stand(), plekken[nr]!)).toBeLessThan(1.5);
    expect(plat(gids.r.loper.plek, gidsplek()), halte.id).toBeLessThan(1);
    expect(gids.aanwezig(), halte.id).toHaveLength(5);
    expect(tour.pijlen()).toBe(0);
    expect(gids.r.taak!.verhaal).toBe(halte.verhaal);
    // De gids staat op de grond, naast je en niet in een muur.
    const plek = gidsplek();
    // Niet recht voor je: dan zie je alleen je eigen rug.
    const { x, z } = speler.stand();
    const [kx, kz] = naar([...halte.kijk]);
    const kant = Math.atan2(plek.x - x, z - plek.z) - Math.atan2(kx - x, z - kz);
    expect(Math.abs(Math.sin(kant)), halte.id).toBeGreaterThan(0.3);
    expect(plat(plek, speler.stand())).toBeGreaterThan(0.8);
    expect(plat(plek, speler.stand())).toBeLessThan(3);
    expect(navigatie.vloerBij(plek), halte.id).not.toBeNull();
    expect(panden.some((pand) => ligtIn([plek.x, plek.z], pand)), halte.id).toBe(false);
  }
  gids.r.taak!.bijEinde('verder');
  await speel(1);
  expect(tour.stand()).toBeNull();
  expect(gids.r.taak!.verhaal).toBe('gids-begin');
});

test('loop je een andere straat in, dan komt er een nieuwe weg; en stoppen haalt alles weg', { timeout: 60_000 }, async () => {
  const { speler, wandeling, gids, zet, speel, warmOp, tour } = speelTour();
  await warmOp();
  gids.r.taak!.bijEinde('verder');
  await speel(30, () => tour.pijlen() > 3 && wandeling.doel() !== null);
  // Terwijl de weg naar de Oude Delft wijst, loop je zelf naar de Markt.
  wandeling.laatLos();
  const tocht = await (async () => {
    let uit: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
    void straat.zoekTocht(speler.stand(), plekken[3]!, { metKaart: true }).then((gevonden) => (uit = gevonden));
    await speel(30, () => uit !== undefined);
    return uit!;
  })();
  wandeling.begin(tocht, { plek: { ...plekken[3]!, hoek: 0 }, doel: { naam: 'Markt' }, zonderTrappen: false });
  // Je rent hier: ook dan houden de gids en het groepje je bij.
  let [tijd, samen] = [0, 0];
  await speel(300, () => wandeling.doel() === null, () => {
    tijd++;
    if (gids.aanwezig().filter(({ loper }) => plat(loper.plek, speler.stand()) < 12).length === 5) samen++;
  });
  expect(samen / tijd).toBeGreaterThan(0.85);
  expect(plat(speler.stand(), plekken[3]!)).toBeLessThan(2);
  await speel(20, () => tour.pijlen() > 3 && plat(tour.lijn()!.punten[0]!, speler.stand()) < 8.5);
  expect(plat(tour.lijn()!.punten[0]!, speler.stand())).toBeLessThan(8.5);
  expect(plat(tour.lijn()!.punten.at(-1)!, plekken[0]!)).toBeLessThan(6);
  expect(zet.mock.lastCall![0]).toMatchObject({ soort: 'mee' });
  expect(gids.r.taak).toBeUndefined();
  tour.stop();
  await speel(0.3);
  expect([tour.stand(), tour.lijn(), tour.pijlen()]).toEqual([null, null, 0]);
});

test('na een blik op de grote kaart ga je verder bij dezelfde halte; in de lucht of in de trein is er niets te zien', async () => {
  sessionStorage.setItem('ovisual.rondleiding', 'DT:2');
  const { zet, speel, vlieg, tour } = speelTour();
  expect(tour.bestemmingen()[0]!.bestemmingen[0]!.naam).toBe('Verder naar de Oude Kerk');
  await speel(40, () => tour.pijlen() > 0);
  expect(tour.stand()).toMatchObject({ naar: 'de Oude Kerk', nummer: 3, aantal: 5, bij: false });
  vlieg();
  await speel(0.3);
  expect(tour.pijlen()).toBe(0);
  expect(zet.mock.lastCall![0]).toBeNull();
});

const paren = haltes.flatMap((van, a) => haltes.map((doel, b) => [van.id, doel.id, a, b] as const))
  .filter(([, , a, b]) => a !== b && b !== a + 1);
test.each(paren)('ook van %s naar %s is er een weg', { timeout: 60_000 }, async (_, __, a, b) => {
  const { speler, wandeling, speel } = speelTour({ ...plekken[a]!, hoek: 0 });
  await speel(400, () => straat.ligt());
  let uit: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
  void straat.zoekTocht(speler.stand(), plekken[b]!, { metKaart: true }).then((gevonden) => (uit = gevonden));
  await speel(60, () => uit !== undefined);
  wandeling.begin(uit!, { plek: { ...plekken[b]!, hoek: 0 }, doel: { naam: 'halte' }, zonderTrappen: false });
  await speel(400, () => wandeling.doel() === null);
  expect(plat(speler.stand(), plekken[b]!)).toBeLessThan(1.5);
});
