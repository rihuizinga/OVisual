import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { metDoorkijk } from '../../materiaal/doorkijk';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Hindernis, Plaats } from '../../wereld/typen';
import { beperkSchaduw } from '../spullen/licht/dichtbijSchaduw';
import { deelIn, tekenAtlas, type Indeling } from './beeld/atlas';
import { hangOp } from './hangplek';
import { lichtplekken, maakStoplichten } from './stoplicht/maakStoplichten';
import type { Straatbeeld } from './typen';
import { bordvorm, paalvorm, tekstvorm, zetPaal, zetPlaat } from './vormen';

/** Verder weg is een bord nog maar een paar beeldpunten groot. */
const ZICHT_M = 110;
/** Pas opnieuw kijken wat er in de buurt staat als je zo ver verder bent. */
const STAP_M = 5;
/** Hart van de paal tot het bord; een lantaarn is dikker. */
const UIT_M = { paal: 0.05, smal: 0.05, lantaarn: 0.15 };
/** Dikte en hoogte van wat je tegenhoudt. Onder de borden loop je gewoon door. */
const [DIK_M, HOOG_M] = [0.1, 2.2];
const WERK_MS = 4;
const PER_KEER = 60;

/** De tijd voor de stoplichten: de lampen en het verkeer kijken op dezelfde klok. */
export const stadsklok = () => Date.now() / 1000;

/** Waar je omheen loopt. Een lantaarn houdt je zelf al tegen, en een paal in een smalle doorgang zou de enige weg afsluiten. */
export function bordhindernissen({ palen, lichten = [] }: Pick<Straatbeeld, 'palen' | 'lichten'>, midden: Coordinaat): Hindernis[] {
  const naar = maakProjectie(midden);
  const half = DIK_M / 2;
  return [...palen.filter(([, , aan]) => aan === 'paal'), ...lichten].map(([lat, lng]) => {
    const [x, z] = naar([lat, lng]);
    const vlak: Punt[] = [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
    return { vlak, van: 0, tot: HOOG_M };
  });
}

function hangAlles({ palen }: Straatbeeld, midden: Coordinaat) {
  const naar = maakProjectie(midden);
  return palen.map(([lat, lng, aan, borden]) => ({ plek: naar([lat, lng]), aan, ...hangOp(borden) }));
}

/** Alle palen, borden en onderborden samen in één reeks. */
function* bouwReeks(opgehangen: ReturnType<typeof hangAlles>, indeling: Indeling, materiaal: THREE.Material) {
  const vormen = new Map<string, THREE.BufferGeometry>([['paal', paalvorm(indeling)]]);
  for (const beeld of indeling.borden.keys()) vormen.set(`bord ${beeld}`, bordvorm(beeld, indeling));
  for (const tekst of indeling.teksten.keys()) vormen.set(`onderbord ${tekst}`, tekstvorm(tekst, indeling));
  yield;
  const aantal = opgehangen.reduce((som, { platen, aan }) => som + platen.length + (aan === 'lantaarn' ? 0 : 1), 0);
  const tel = (kies: (vorm: THREE.BufferGeometry) => number) => [...vormen.values()].reduce((som, vorm) => som + kies(vorm), 0);
  const [punten, hoeken] = [tel((vorm) => vorm.getAttribute('position').count), tel((vorm) => vorm.index!.count)];
  const reeks = new THREE.BatchedMesh(aantal, punten, hoeken, materiaal);
  const nummers = new Map([...vormen].map(([naam, vorm]) => [naam, reeks.addGeometry(vorm)]));
  for (const vorm of vormen.values()) vorm.dispose();
  const plekken: Plaats[] = [];
  const zet = (naam: string, [x, z]: Punt, stand: THREE.Matrix4) => {
    reeks.setMatrixAt(reeks.addInstance(nummers.get(naam)!), stand);
    plekken.push({ x, y: 0, z });
  };
  yield;
  for (const [i, { plek, aan, platen, top }] of opgehangen.entries()) {
    if (aan !== 'lantaarn') zet('paal', plek, zetPaal(plek, top));
    for (const { soort, naam, kijktNaar, y } of platen) zet(`${soort} ${naam}`, plek, zetPlaat(plek, y, kijktNaar, UIT_M[aan]));
    if (i % PER_KEER === 0) yield;
  }
  reeks.sortObjects = false;
  reeks.castShadow = reeks.receiveShadow = true;
  return { reeks, plekken };
}

/** Verkeersborden op hun echte plek. Bouwt zichzelf in kleine stukjes op terwijl de wereld al loopt. */
export function maakStraatbeeld(straatbeeld: Straatbeeld, midden: Coordinaat, klok = stadsklok) {
  const stoplichten = maakStoplichten(lichtplekken(straatbeeld.lichten ?? [], midden), klok);
  const groep = Object.assign(new THREE.Group(), { name: 'borden' }).add(stoplichten.groep);
  const lak = metDoorkijk(new THREE.MeshStandardMaterial({ roughness: 0.55 }));
  let gezien: Plaats | null = null;
  let klaar: { ververs: (camera: Plaats) => void } | null = null;
  let gestopt = false;

  function* bouw(): Werk<void> {
    const opgehangen = hangAlles(straatbeeld, midden);
    const indeling = deelIn(opgehangen.flatMap(({ platen }) => platen));
    yield;
    lak.map = yield* tekenAtlas(indeling);
    const { reeks, plekken } = yield* bouwReeks(opgehangen, indeling, lak);
    const kiesSchaduw = beperkSchaduw(reeks, plekken);
    groep.add(reeks);
    klaar = {
      ververs(camera) {
        plekken.forEach(({ x, z }, id) => reeks.setVisibleAt(id, Math.hypot(x - camera.x, camera.y, z - camera.z) < ZICHT_M));
        kiesSchaduw(camera);
        stoplichten.kies(camera);
      },
    };
  }
  const werk = bouw();

  return {
    groep,
    /** Elk beeld aanroepen, met de plek van de camera. Zegt of alles er staat. */
    ververs(camera: Plaats): boolean {
      if (gestopt) return true;
      const tot = performance.now() + WERK_MS;
      while (!klaar && performance.now() < tot) if (werk.next().done) break;
      if (!klaar) return false;
      const verder = !gezien || Math.hypot(camera.x - gezien.x, camera.y - gezien.y, camera.z - gezien.z) >= STAP_M;
      if (verder) klaar.ververs((gezien = { x: camera.x, y: camera.y, z: camera.z }));
      stoplichten.brand();
      return true;
    },
    opruimen() {
      gestopt = true;
      stoplichten.opruimen();
      groep.traverse((deel) => deel instanceof THREE.BatchedMesh && deel.dispose());
      groep.clear();
      lak.map?.dispose();
      lak.dispose();
    },
  };
}
