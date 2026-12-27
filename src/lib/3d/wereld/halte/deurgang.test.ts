import * as THREE from 'three';
import { expect, test } from 'vitest';
import { zetTrein } from '@/lib/3d/navigatie/test/dubbeldekker';
import { inTrein, isBuiten } from '@/lib/3d/trein/halte/binnen';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { wereldstelsel } from '@/lib/3d/trein/loopvlakken';
import { maakBinnenruimte } from '@/lib/3d/trein/plan/binnenruimte';
import { omtrekVan } from '@/lib/3d/trein/plan/maakPlan';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import { STIL } from '../bediening';
import { maakKijker } from '../spel/kijker';
import { maakSpeler } from '../speler';
import type { Plaats } from '../typen';
import { maakDeurgang } from './deurgang';
import { opPerron } from './uitstap';

const STAP_S = 1 / 20;

/** Een echte dubbeldekker aan het perron van Delft, met alle deuren open. */
function zetOp() {
  const { navigatie, trein: loopdeel, bocht, plan, romp, plek } = zetTrein(() => true);
  navigatie.voegToe(loopdeel);
  const stelsel = wereldstelsel(bocht);
  const kant = bocht.naarTrein(plek).opzij > 0 ? 1 : -1;
  const trein = {
    lengte: plan.lengte, kant,
    naarTrein: (waar: Plaats) => bocht.naarTrein(waar),
    naarWereld: ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) => stelsel.naar(langs, opzij, hoogte),
    hoekInWereld: (langs: number, hoek: number) => stelsel.hoek(langs, [Math.cos(hoek), Math.sin(hoek)]),
    vrijBinnen: maakBinnenruimte([{ begin: 0, plan, omtrek: omtrekVan(romp) }]),
    deurstaten: () => plan.deuren.map(({ van, tot, onder }, i) => (
      { id: `deur-${i}`, groep: 'gewoon', stand: 1, beweging: 'open', plaats: stelsel.naar((van + tot) / 2, kant * 1.42, onder) })),
  } as unknown as Treinwereld;
  return { navigatie, trein };
}

/** Loopt van binnen naar het perron, zoals in de wereld, en meet elk beeld waar de camera is. */
function stapUit() {
  const { navigatie, trein } = zetOp();
  const deur = dichtsteDeur(trein, trein.naarWereld({ langs: trein.lengte / 2, opzij: 0, hoogte: 1 }))!;
  const doel = opPerron(trein, deur.buiten, navigatie, []);
  const speler = maakSpeler(deur.binnen);
  const [camera, gang] = [new THREE.PerspectiveCamera(58, 390 / 844), maakDeurgang()];
  let binnen = true;
  const dicht = (plek: Plaats) => gang.dicht(plek) ?? (binnen ? isBuiten(trein, plek) : inTrein(trein, plek) !== null);
  const ruimte = {
    dicht: (x: number, y: number, z: number) => dicht({ x, y, z }), precies: () => binnen || gang.open(),
    hoogstens: () => (gang.open() ? 1.5 : Infinity),
  };
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ruimte, () => null);
  kijker.kijk.hoek = deur.binnen.hoek;
  for (let i = 0; i < 20; i++) kijker.ververs(STAP_S, speler.stand(), { ...speler.stand(), snelheid: 0, opRoute: true });
  speler.volg(navigatie.route(speler.stand(), doel)!);
  const beelden = [];
  for (let i = 0; i < 60; i++) {
    binnen = inTrein(trein, speler.stand()) !== null;
    gang.volg(binnen ? trein : null, speler.stand());
    const ik = speler.ververs(STAP_S, STIL, kijker.kijk.hoek, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
    kijker.ververs(STAP_S, ik, { ...ik, opRoute: true });
    camera.updateMatrixWorld();
    const oog = trein.naarTrein(camera.position);
    const rug = new THREE.Vector3(ik.x, ik.y + 1.2, ik.z).project(camera);
    const omlaag = -Math.asin(camera.getWorldDirection(new THREE.Vector3()).y);
    beelden.push({
      ver: Math.hypot(camera.position.x - ik.x, camera.position.z - ik.z), rug: rug.x, omlaag,
      // In de wand van de trein mag hij alleen zijn waar de deur zit.
      inWand: inTrein(trein, camera.position) !== null && !trein.vrijBinnen(oog)
        && Math.abs(oog.langs - trein.naarTrein(deur.plaats).langs) > 0.6,
    });
  }
  return beelden;
}

test('stap je uit, dan kijkt de camera je na door de deur: niet tegen je hoofd, niet steil omlaag, en je blijft in beeld', () => {
  const beelden = stapUit();
  expect(Math.min(...beelden.map(({ ver }) => ver))).toBeGreaterThan(0.85);
  expect(Math.max(...beelden.map(({ omlaag }) => omlaag))).toBeLessThan(0.35);
  expect(Math.max(...beelden.map(({ rug }) => Math.abs(rug)))).toBeLessThan(0.6);
  expect(beelden.some(({ inWand }) => inWand)).toBe(false);
  // En daarna staat hij weer op zijn gewone afstand.
  expect(beelden.at(-1)!.ver).toBeGreaterThan(4);
});
