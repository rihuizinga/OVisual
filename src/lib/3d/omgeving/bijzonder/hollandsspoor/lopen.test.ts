import { expect, test } from 'vitest';
import station from '@/services/omgeving/kaarten/GV.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { maakPoorten } from '../../../navigatie';
import { ligtIn } from '../../../spoor/wereld';
import { STIL } from '../../../wereld/bediening';
import { bouwStationsplaats } from '../../../wereld/plaats/stationsplaats';
import { zoekTikplek } from '../../../wereld/plaats/tikplek';
import { maakSpeler } from '../../../wereld/speler';
import { maakWandeling } from '../../../wereld/spel/wandeling';
import type { Plaats } from '../../../wereld/typen';
import { naarMidden } from '../markt/neerzetten';
import { hollandsSpoorHindernissen } from './hindernissen';
import { DEUREN, HOLLANDS_SPOOR } from './maten';

const bestand = station as unknown as Kaartbestand;
const midden = bestand.plattegrond.station;
const { navigatie, ruimte, straat, wereld } = bouwStationsplaats({
  code: 'GV', naam: 'Den Haag HS', plattegrond: bestand.plattegrond, voorzieningen: [],
});
straat.leg({ ...pakUit(bestand.grond), paden: [] });
const zuilen = hollandsSpoorHindernissen(midden);
straat.zetSpullen(zuilen);
/** Iedereen checkt in, zoals in de app. */
const poorten = maakPoorten(
  wereld.vloeren, (poort, wie) => wereld.poorten?.gaDoor(poort, wie), (poort, wie) => wereld.poorten?.isDoor(poort, wie),
);

/** Loopt beeld voor beeld, zoals in de app; zegt hoe ver het doel nog weg is en hoe vaak iemand in een zuil stond. */
async function loop(van: Plaats, doel: Plaats) {
  const speler = maakSpeler({ ...van, hoek: 0 });
  const wandeling = maakWandeling(speler, () => {}, () => {});
  const wacht = async (klaar: () => boolean) => {
    for (let i = 0; i < 5000 && !klaar(); i++) {
      straat.ververs(speler);
      await Promise.resolve();
    }
  };
  let tocht: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
  await wacht(() => straat.ligt());
  void straat.zoekTocht(van, doel, { metKaart: true }).then((uit) => (tocht = uit));
  await wacht(() => tocht !== undefined);
  if (!tocht) return { over: Infinity, erin: 0 };
  wandeling.begin(tocht, { plek: { ...doel, hoek: 0 }, doel: { naam: 'doel' }, zonderTrappen: false });
  let erin = 0;
  for (let i = 0; i < 3000 && wandeling.doel() !== null; i++) {
    straat.ververs(speler);
    speler.ververs(0.1, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften, poorten });
    wandeling.ververs(STIL);
    wereld.ververs(0.1, speler.stand());
    await Promise.resolve();
    const { x, z } = speler.stand();
    if (zuilen.some(({ vlak }) => ligtIn([x, z], vlak))) erin++;
  }
  return { over: Math.hypot(speler.stand().x - doel.x, speler.stand().z - doel.z), erin };
}

const plek = (x: number, z: number): Plaats => {
  const [px, pz] = naarMidden(HOLLANDS_SPOOR, midden)(x, z);
  return { x: px, y: 0, z: pz };
};

/** Loopt heen en terug; geeft per kant of je er kwam en hoe vaak je in een zuil stond. */
async function heenEnWeer(buiten: Plaats, binnen: Plaats) {
  const [heen, terug] = [await loop(buiten, binnen), await loop(binnen, buiten)];
  return [heen.over < 1, heen.erin, terug.over < 1, terug.erin];
}
const GOED = [true, 0, true, 0];

test('je loopt van het plein door elke deur de hal in en weer naar buiten', { timeout: 60_000 }, async () => {
  for (const { x } of DEUREN) {
    for (const buiten of [plek(x, 5.5), plek(-14, 9), plek(0, 15), plek(10, 15)]) {
      expect(await heenEnWeer(buiten, plek(x, -2.5)), `deur ${x}, plein ${buiten.x},${buiten.z}`).toEqual(GOED);
    }
  }
});

test('ook op de bestrating die op de kaart geen weg heet, loop je naar de deur ernaast en terug', { timeout: 60_000 }, async () => {
  for (const buiten of [plek(3.75, 8), plek(6, 8), plek(14, 9), plek(16, 7)]) {
    expect(await heenEnWeer(buiten, plek(DEUREN[0]!.x, -2.5)), `plein ${buiten.x},${buiten.z}`).toEqual(GOED);
  }
});

test('je loopt van het plein naar elk perron en weer terug', { timeout: 60_000 }, async () => {
  const perrons = wereld.perrons.filter(({ sporen }) => sporen.length > 0);
  expect(perrons.length).toBeGreaterThan(2);
  for (const { id } of perrons) {
    const wacht = wereld.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === id)!;
    expect(await heenEnWeer(plek(0, 15), wacht), id).toEqual(GOED);
  }
});

test('in de hal en in de deuren is er lucht: de camera past er en je tikt van binnen naar buiten', async () => {
  await loop(plek(0, 15), plek(0, 5.5));
  for (const { x } of DEUREN) {
    const [oog, doel] = [{ ...plek(x, -4), y: 2.2 }, plek(x, 5)];
    const lang = Math.hypot(doel.x - oog.x, oog.y, doel.z - oog.z);
    const richting = { x: (doel.x - oog.x) / lang, y: -oog.y / lang, z: (doel.z - oog.z) / lang };
    for (const z of [-4, -2, -1, -0.5]) expect(ruimte.dicht(plek(x, z).x, 1.8, plek(x, z).z), `deur ${x}, ${z} m`).toBe(false);
    const raak = zoekTikplek(oog, richting, navigatie, ruimte)!;
    expect(Math.hypot(raak.x - doel.x, raak.z - doel.z), `deur ${x}`).toBeLessThan(0.5);
  }
  expect(ruimte.dicht(plek(-7, -1).x, 1.8, plek(-7, -1).z)).toBe(true);
});
