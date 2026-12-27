import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { ligtIn } from '../../spoor/wereld';
import { STIL } from '../bediening';
import type { Ruimte } from '../plaats/ruimte';
import { maakPoortgang } from '../gebruik/poortgang';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import { maakKijker } from './kijker';
import { maakKasten } from './omstanders';

const BEELD_S = 1 / 30;
/** Meer dan dit in één beeld, in meters en radialen, voelt als een sprong naar een andere camera. */
const [SPRONG_M, KNIK] = [1, 0.09];
/** Dichterbij komen mag even, bijvoorbeeld als je om een hoek gaat, maar niet bij elke deur. */
const HOOGSTENS_DICHTBIJ = 3;
const DICHTBIJ_M = 1.8;

const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [] });

/** Rent van de ene plek naar de andere en kijkt hoe ver de camera achter je blijft. */
function ren(van: { x: number; y: number; z: number }, naar: typeof van, ruimte: Ruimte = station.ruimte) {
  const { wereld, navigatie } = station;
  const route = navigatie.route(van, naar, { metKaart: true })!;
  const camera = new THREE.PerspectiveCamera();
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ruimte, () => null);
  const speler = maakSpeler({ ...van, hoek: Math.atan2(route[1]!.x - van.x, van.z - route[1]!.z) });
  kijker.kijk.hoek = speler.stand().hoek;
  speler.volg(route, { metKaart: true });
  const { poorten, magStap } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const opties = { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften, poorten, magStap };
  const kasten = maakKasten(kijker, () => wereld.hindernissen);
  let [sprong, knik, dichtst, ver, helling, hardst] = [0, 0, Infinity, 0, 0, 0];
  for (let beeld = 0; speler.onderweg() && beeld < 1500; beeld++) {
    const ik = speler.ververs(BEELD_S, STIL, kijker.kijk.hoek, 4.6, opties);
    kasten(BEELD_S, ik);
    kijker.ververs(BEELD_S, ik, { ...ik, opRoute: true });
    wereld.ververs(BEELD_S, ik);
    const nu = Math.hypot(camera.position.x - ik.x, camera.position.z - ik.z);
    if (beeld > 5) {
      sprong = Math.max(sprong, Math.abs(nu - ver));
      knik = Math.max(knik, Math.abs(camera.rotation.x - helling));
      dichtst = Math.min(dichtst, nu);
      if (beeld > 30 && ruimte.bijDeur!(ik) === 1) hardst = Math.max(hardst, Math.abs(nu - ver) / BEELD_S);
    }
    [ver, helling] = [nu, camera.rotation.x];
  }
  return { sprong, knik, dichtst, hardst };
}

test('door elke ingang van Delft, naar binnen en naar buiten, verspringt het beeld niet', { timeout: 60_000 }, () => {
  const ingangen = station.wereld.plekken.filter(({ id }) => id.startsWith('ingang-'));
  const hal = station.wereld.plekken.find(({ id }) => id === 'automaat-8.6')!;
  const tochten = ingangen.flatMap((ingang) => [
    { naam: `${ingang.id} in`, ...ren(ingang, hal) },
    { naam: `${ingang.id} uit`, ...ren(hal, ingang) },
  ]);
  expect(ingangen.length).toBeGreaterThan(6);
  expect(tochten.filter(({ sprong, knik }) => sprong > SPRONG_M || knik > KNIK)).toEqual([]);
  expect(tochten.filter(({ dichtst }) => dichtst < DICHTBIJ_M).length).toBeLessThanOrEqual(HOOGSTENS_DICHTBIJ);
});

/** In de app stond er een stijl achter je die op deze testkaart ontbreekt. Daarom is hier de hele deur dicht voor de camera. */
test('ook als de deur zelf in de weg staat, blijft de camera op afstand', { timeout: 60_000 }, () => {
  const deuren = station.wereld.vloeren.filter(({ id }) => id.startsWith('draaideur:')).map(({ vlak }) => vlak);
  const dichteDeur: Ruimte = {
    ...station.ruimte,
    dicht: (x, y, z) => station.ruimte.dicht(x, y, z) || (y < 3 && deuren.some((vlak) => ligtIn([x, z], vlak))),
  };
  const hal = station.wereld.plekken.find(({ id }) => id === 'automaat-8.6')!;
  const tochten = station.wereld.plekken.filter(({ id }) => id.startsWith('ingang-')).flatMap((ingang) => [
    { naam: `${ingang.id} in`, ...ren(ingang, hal, dichteDeur) },
    { naam: `${ingang.id} uit`, ...ren(hal, ingang, dichteDeur) },
  ]);
  expect(tochten.filter(({ hardst }) => hardst > 2.5)).toEqual([]);
});
