import * as THREE from 'three';
import { inWinkel } from '../../indeling/stelsel';
import type { Indeling } from '../../indeling/typen';
import { Bouwer, kleur, type Kleur } from '../bouwer';
import type { Vel } from '../vel';
import { maakVerf, type Winkellicht } from '../verf';
import { ZAKEN } from '../../indeling/zaken';
import { KAST_M, WAND_M, type Kookplek } from './kast';

const [DONKER, GLOEI] = [kleur('#24272b'), kleur('#ff7a2a', 1.7)];
/** Waar het spit staat, vanaf de achterkant en boven het blad. */
const SPIT = { voor: 0.25, y: 1 };
/** Het vlees van onder naar boven, met de straal op die hoogte. Onderaan is er het meeste af gesneden. */
const VLEES = [
  [0, 0.08], [0.03, 0.12], [0.12, 0.13], [0.22, 0.145], [0.32, 0.16], [0.42, 0.175], [0.52, 0.185], [0.6, 0.175], [0.64, 0.13],
  [0.65, 0.02],
] as const;
const TINTEN: readonly Kleur[] = [kleur('#8a4a26'), kleur('#99572b'), kleur('#7d4323'), kleur('#925028')];
const HOEKEN = 20;
/** In zoveel seconden is het spit rond. */
const ROND_SEC = 14;

/** Gloeiende platen tegen de stalen wand, en de voet en stang van het spit. */
export function bouwSpitplaten({ bouw, gloed, breed, vrij }: Kookplek) {
  for (let i = 0; i < 5; i++) {
    const y = KAST_M + 0.08 + (i * (vrij - 0.12)) / 5;
    gloed.doos({ op: [0, y, WAND_M + 0.01], maat: [breed - 0.2, vrij / 5 - 0.06, 0.012], kleur: GLOEI, zonder: ['achter'] });
  }
  bouw.buis([0, KAST_M, SPIT.voor], 0.16, 0.025, DONKER, 18);
  bouw.buis([0, KAST_M, SPIT.voor], 0.008, vrij, DONKER, 6);
}

/** Straal op deze hoogte en hoek: laagjes vlees liggen nooit precies recht op elkaar, zo zie je het draaien. */
const ruw = (straal: number, laag: number, hoek: number) =>
  straal * (1 + 0.05 * Math.sin(hoek * 3 + laag * 1.7) + 0.035 * Math.sin(hoek * 7 - laag * 2.3));

function bouwVlees(vel: Vel): THREE.BufferGeometry {
  const bouw = new Bouwer(vel);
  VLEES.slice(1).forEach(([boven, dik], laag) => {
    const [onder, dun] = VLEES[laag]!;
    for (let i = 0; i < HOEKEN; i++) {
      const punt = (nr: number, y: number, straal: number, hier: number) => {
        const hoek = (nr / HOEKEN) * Math.PI * 2;
        const r = ruw(straal, hier, hoek);
        return [Math.sin(hoek) * r, y, Math.cos(hoek) * r] as const;
      };
      bouw.vlak(
        [punt(i, onder, dun, laag), punt(i + 1, onder, dun, laag), punt(i + 1, boven, dik, laag + 1), punt(i, boven, dik, laag + 1)],
        TINTEN[(laag * 3 + Math.floor((i + laag * 5) / 7)) % TINTEN.length]!,
      );
    }
  });
  return bouw.maak();
}

/** Het vlees aan het spit, dat langzaam ronddraait. */
export function maakSpit({ soort: zaak, meubels }: Indeling, vel: Vel, licht: Winkellicht) {
  const kast = meubels.find(({ soort }) => soort === 'grill');
  if (!kast || ZAKEN[zaak].eten?.toestel !== 'spit') return null;
  const [x, z] = inWinkel(kast, 0, SPIT.voor);
  // Als exemplaar en niet als los ding: het winkellicht rekent met de stand van een exemplaar.
  const mesh = new THREE.InstancedMesh(bouwVlees(vel), maakVerf(licht, { kaart: vel.kaart }), 1);
  mesh.frustumCulled = false;
  const stand = new THREE.Matrix4();
  let hoek = 0;
  return {
    mesh,
    ververs(sec: number) {
      hoek = (hoek + (sec / ROND_SEC) * Math.PI * 2) % (Math.PI * 2);
      mesh.setMatrixAt(0, stand.makeRotationY(hoek).setPosition(x, SPIT.y, z));
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
