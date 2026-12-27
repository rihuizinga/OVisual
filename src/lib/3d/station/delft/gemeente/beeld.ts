import * as THREE from 'three';
import type { Werk } from '../../../navigatie/werk';
import { metBinnenlicht, type Lichtstand, maakLichtstand } from '../../basis/binnenlicht';
import { Bordenvel } from '../../basis/bordenvel';
import { Bouwplaats, type Beweger } from '../../basis/bouwplaats';
import type { Stationsmaterialen } from '../../basis/materialen';
import { maakScherfstof } from '../../basis/scherven';
import { maakVloerstof } from '../../basis/vloerstof';
import { kaartVan } from '../plafond/latten';
import type { Beurt } from './beurt';
import { GLAS, NAAD, NOORD, ZAK, ZUID } from './plan';
import { bouwRuimte } from './ruimte';

/** Binnen deze afstand bouwen we de inrichting; voorbij de tweede laten we haar weer los. */
const [BOUW_M, WEG_M] = [32, 48];
/** Zoveel tijd per beeld gaat er hooguit in het bouwen zitten. */
const BEURT_MS = 4;

/** Hier is het lichter dan in de stationshal: het plafond is wit en laag. */
const STERKTE = 1.35;

/** Eigen lampen, want deze hal ligt buiten de stationshal en lager. De sterkte volgt die van het station. */
function maakLicht(station: Lichtstand): Lichtstand {
  const licht = { ...maakLichtstand(), hal: { get value() { return station.hal.value * STERKTE; } } as Lichtstand['hal'] };
  licht.kleur.value.setRGB(1, 0.985, 0.955);
  licht.halMin.value.set(-56, -0.5, NOORD - 1);
  licht.halMax.value.set(NAAD.v + 0.5, 7, ZUID + 1);
  return licht;
}

function maakStoffen(licht: Lichtstand) {
  return {
    lak: metBinnenlicht(new THREE.MeshStandardMaterial({
      vertexColors: true, emissive: '#ffffff', emissiveIntensity: 2.4, side: THREE.DoubleSide,
    }), licht, { lak: true }),
    // Matte grijsblauwe steen in banen, bijna zonder kleurverschil.
    hal: maakVloerstof('natuursteenDonker', licht, {
      tint: new THREE.Color('#434548').multiplyScalar(1 / 0.06), slijtage: 0.3, ruw: 1.5, maat: 0.75, egaal: 0.7,
    }),
    accentwand: maakScherfstof(licht),
  };
}

function* bouwInrichting(station: Bouwplaats, groep: THREE.Group, beurt: Beurt): Werk<() => void> {
  const licht = maakLicht(station.materialen.licht);
  const eigen = maakStoffen(licht);
  const materialen: Stationsmaterialen = { ...station.materialen, licht, ...eigen };
  const plaats = new Bouwplaats(station.stelsel, materialen, station.catalogus, new Bordenvel());
  // Onder de zuilen zit een lichtring, dus daar valt geen schaduw.
  plaats.contact = () => {};
  yield* bouwRuimte(plaats, kaartVan(station.materialen.licht), beurt);
  const { lagen } = yield* plaats.bouw();
  groep.add(lagen.boven, ...lagen.gelaagd.map(({ mesh }) => mesh));
  groep.traverse((deel) => (deel.castShadow = false));
  const gedeeld = new Set<unknown>(Object.values(station.materialen));
  return () => {
    groep.traverse((deel) => {
      if (!(deel instanceof THREE.Mesh)) return;
      if (deel instanceof THREE.InstancedMesh || deel instanceof THREE.BatchedMesh) deel.dispose();
      deel.geometry.dispose();
      const stof = deel.material as THREE.MeshStandardMaterial;
      if (gedeeld.has(stof)) return;
      stof.map?.dispose();
      stof.dispose();
    });
    groep.clear();
  };
}

/** Hoe ver sta je van de hal? Binnen is het nul. */
function afstand(v: number, u: number): number {
  const west = Math.min(...GLAS.map(([glas]) => glas));
  return Math.hypot(Math.max(0, west - v, v - NAAD.v), Math.max(0, NOORD - u, u - ZUID));
}

/** De inrichting van de hal, in kleine hapjes gebouwd zodra je in de buurt komt. */
export function maakBeeld(station: Bouwplaats, beurt: Beurt): Beweger & { staatEr: () => boolean } {
  const groep = new THREE.Group();
  groep.name = 'gemeente';
  groep.position.y = ZAK;
  let werk: Werk<() => void> | null = null;
  let ruimOp: (() => void) | null = null;
  return {
    laag: 'boven',
    groep,
    altijd: true,
    staatEr: () => ruimOp !== null,
    ververs(_sec, ik) {
      const ver = Math.hypot(afstand(ik.x, ik.z), Math.min(0, ik.y + 4) * 4);
      if (ver > WEG_M) {
        ruimOp?.();
        [werk, ruimOp] = [null, null];
      }
      if (ver < BOUW_M && !ruimOp) werk ??= bouwInrichting(station, groep, beurt);
      const tot = performance.now() + BEURT_MS;
      while (werk && performance.now() < tot) {
        const stap = werk.next();
        if (stap.done) [werk, ruimOp] = [null, stap.value];
      }
    },
  };
}
