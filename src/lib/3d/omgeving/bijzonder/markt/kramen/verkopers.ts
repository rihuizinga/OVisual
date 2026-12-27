import * as THREE from 'three';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { maakKraamwerk } from '../../../../personage/beweging/markt/kraamwerk';
import { alleVormen, onderdeelInStapjes } from '../../../../personage/onderdelen';
import { maakPersonages, type Personages } from '../../../../personage/personages';
import { marktUiterlijk } from '../../../../personage/werkkleding';
import type { Werkstuk } from '../neerzetten';
import { reiktAan } from './aanreiken';
import { isMarkt, SOORTEN, type Soort } from './maten';
import { kiesPlek, klantBij, ver, verkoopplekken, type Verkoopplek } from './verkoopplekken';

/** Verder weg ruimen we ze op. */
const WEG_M = 60;
/** Zo lang duurt verschijnen of verdwijnen. */
const VLOEI_S = 0.5;
const KLOK_MS = 5000;
/** Verkopers zijn vanaf een meter of negen eenvoudiger getekend. */
const DETAIL = 0.5;

/** Eén verkoper met zijn eigen soort waar. Hij staat steeds achter de kraam die het dichtst bij je is. */
function maakVerkoper(soort: Soort, nummer: number) {
  let plek: Verkoopplek | null = null;
  let werk: ReturnType<typeof maakKraamwerk> | null = null;
  let zicht = 0;
  return {
    stap(figuren: Personages, plekken: readonly Verkoopplek[], ik: { x: number; z: number }, sec: number, open: boolean) {
      const wil = open ? kiesPlek(plekken, soort, ik, plek) : null;
      if (wil !== plek && zicht === 0) {
        plek = wil;
        werk = plek && maakKraamwerk(plek, nummer + 1);
      }
      if (!plek || !werk) return figuren.zet(nummer, { x: 0, y: -500, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0, zichtbaar: 0 }, sec);
      zicht = THREE.MathUtils.clamp(zicht + (wil === plek ? sec : -sec) / VLOEI_S, 0, 1);
      figuren.zet(nummer, { ...werk.volg(sec, { bezoek: klantBij(plek, ik), geeft: reiktAan(plek.nummer) }), zichtbaar: zicht }, sec);
    },
  };
}

/** Kleedt de verkopers aan, met een adempauze na elk stukje rekenwerk. */
function* kleedAan(): Generator<void, Personages> {
  const uiterlijken = SOORTEN.map((soort, i) => marktUiterlijk(maakGemengdToeval(71 + i), soort));
  for (const naam of alleVormen(uiterlijken)) {
    yield* onderdeelInStapjes(naam) as Generator<void, unknown>;
    yield;
  }
  return maakPersonages(uiterlijken, { detail: DETAIL, zuinig: true });
}

/** Hooguit vier marktkooplui, één per soort waar, bij de kramen waar jij bent. */
export function maakVerkopers(marktdag: boolean): Werkstuk {
  const groep = new THREE.Group();
  const verkopers = SOORTEN.map(maakVerkoper);
  let plekken: Verkoopplek[] = [];
  let bezig: ReturnType<typeof kleedAan> | null = null;
  let figuren: Personages | null = null;
  let [gekeken, open, vorige] = [-Infinity, false, 0];

  function ruimOp() {
    figuren?.opruimen();
    figuren = bezig = null;
  }
  function kleed(tot: number): boolean {
    bezig ??= kleedAan();
    while (performance.now() < tot) {
      const stap = bezig.next();
      if (!stap.done) continue;
      groep.add((figuren = stap.value).groep);
      figuren.groep.updateWorldMatrix(true, true);
      return true;
    }
    return true;
  }
  return {
    groep,
    zet: (midden) => void (plekken = verkoopplekken(midden)),
    ververs(camera, tot, nu) {
      if (!marktdag) return false;
      if (Math.abs(nu - gekeken) > KLOK_MS) [gekeken, open] = [nu, isMarkt(nu)];
      const dichtst = Math.min(...plekken.map((plek) => ver(plek, camera)));
      if (dichtst > WEG_M) ruimOp();
      if (!figuren) return open && dichtst < WEG_M && kleed(tot);
      const klok = performance.now();
      const sec = Math.min(0.1, (klok - vorige) / 1000);
      vorige = klok;
      for (const verkoper of verkopers) verkoper.stap(figuren, plekken, camera, sec, open);
      figuren.klaar({ x: camera.x, y: 1.6, z: camera.z });
      return false;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
