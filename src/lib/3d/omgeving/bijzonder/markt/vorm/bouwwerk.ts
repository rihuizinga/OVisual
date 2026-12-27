import * as THREE from 'three';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { alleenSchaduw, kiesBlik, maakOvergang, tekenAlleenInBeeld, type Blik, type Vloeistof } from './lagen';
import { maakMetselaar, type Metselaar } from './metselaar';
import { bouwAlles, type Gebouw } from './stap';

/** Binnen deze afstand bouwen we de fijne versie; pas een stuk verder weg gaat hij weer weg, zodat hij niet knippert. */
const FIJN_M = 230;
const WEG_M = 290;
/** Van verder weg valt de schaduw nooit op iets wat je ziet. */
const SCHADUW_M = 160;

/**
 * Eén gebouw: van ver een eenvoudige vorm, van dichtbij een fijne die in stukjes ontstaat. De schaduw komt altijd van de eenvoudige
 * vorm. `vlakbij` zegt of een fijner beeld de plaats van het gewone heeft overgenomen.
 */
export function maakBouwwerk(gebouw: Gebouw, { materiaal, vloei }: Vloeistof, vlakbij = () => false): Werkstuk {
  const { STAPPEN, KLEIN, SCHADUWLOOS, ...plaats } = gebouw;
  const { groep, zet, ver, voegToe } = maakStandplaats(plaats);
  const zetNeer = (m: Metselaar) => voegToe(new THREE.Mesh(m.klaar(), materiaal));
  const grof = maakMetselaar();
  bouwAlles(grof, STAPPEN, false);
  const eenvoudig = zetNeer(grof);
  const wissel = maakOvergang(vloei);
  const punt = new THREE.Vector3();
  let blik: Blik = 'ver';
  let fijn: THREE.Mesh | null = null;
  let bezig: { m: Metselaar; stap: number } | null = null;

  function ruimFijnOp() {
    fijn?.removeFromParent();
    fijn?.geometry.dispose();
    fijn = bezig = null;
    alleenSchaduw(eenvoudig, false);
  }
  /** Geeft terug of het beeld nog aan het wisselen is. */
  function kijk(camera: { x: number; z: number }): boolean {
    if (!fijn) return false;
    const { x, z, m } = KLEIN ?? { x: 0, z: 0, m: 60 };
    punt.set(x, 0, z).applyEuler(groep.rotation).add(groep.position);
    blik = kiesBlik(Math.hypot(punt.x - camera.x, punt.z - camera.z), m, blik);
    return wissel(fijn, blik === 'dichtbij' && vlakbij() ? 'vlakbij' : blik);
  }
  return {
    groep, zet,
    ververs(camera, tot) {
      const afstand = ver(camera);
      if (afstand > WEG_M && (fijn || bezig)) ruimFijnOp();
      eenvoudig.castShadow = !SCHADUWLOOS && afstand < SCHADUW_M;
      const wisselt = kijk(camera);
      if (fijn || (afstand > FIJN_M && !bezig)) return wisselt;
      bezig ??= { m: maakMetselaar(), stap: 0 };
      while (bezig.stap < STAPPEN.length && performance.now() < tot) if (!STAPPEN[bezig.stap]!(bezig.m, true)) bezig.stap++;
      if (bezig.stap < STAPPEN.length || performance.now() >= tot) return true;
      fijn = zetNeer(bezig.m);
      fijn.castShadow = false;
      tekenAlleenInBeeld(fijn);
      alleenSchaduw(eenvoudig, true);
      bezig = null;
      kijk(camera);
      return true;
    },
    opruimen() {
      ruimFijnOp();
      eenvoudig.geometry.dispose();
      groep.removeFromParent();
    },
  };
}
