import * as THREE from 'three';
import { draaiing, inWinkel } from '../../indeling/stelsel';
import type { Indeling, Meubel } from '../../indeling/typen';
import { eigenHout } from '../bordjes';
import { Bouwer, kleur, type Kleur } from '../bouwer';
import type { Werk } from '../koeling';
import type { Vel } from '../vel';
import { maakVerf, type Winkellicht } from '../verf';

const [STAAL, DONKER, WIT, GLOEI] = [kleur('#b4babe'), kleur('#24272b'), kleur('#ffffff'), kleur('#ff7a2a', 1.7)];
const [KAST_M, WAND_M, KAP_M] = [0.88, 0.05, 0.1];
/** Waar het spit staat, vanaf de achterkant en boven het blad. */
const SPIT = { voor: 0.25, y: KAST_M + 0.12 };
/** Het vlees van onder naar boven, met de straal op die hoogte. Onderaan is er het meeste af gesneden. */
const VLEES = [
  [0, 0.08], [0.03, 0.12], [0.12, 0.13], [0.22, 0.145], [0.32, 0.16], [0.42, 0.175], [0.52, 0.185], [0.6, 0.175], [0.64, 0.13],
  [0.65, 0.02],
] as const;
const TINTEN: readonly Kleur[] = [kleur('#8a4a26'), kleur('#99572b'), kleur('#7d4323'), kleur('#925028')];
const HOEKEN = 20;
/** In zoveel seconden is het spit rond. */
const ROND_SEC = 14;

/** Staande grill op een kast achter de toonbank: gloeiende platen tegen een stalen wand, met een kap erboven. */
export function bouwGrillkast({ bouw, gloed, vel }: Werk, meubel: Meubel) {
  const { x, z, hoek, breed, diep, hoog } = meubel;
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const nerf = eigenHout(vel, meubel);
  bouw.doos({
    op: [0, 0, diep / 2], maat: [breed, KAST_M - 0.03, diep], kleur: WIT,
    beeld: { voor: nerf, links: nerf, rechts: nerf }, zonder: ['onder', 'achter'],
  });
  bouw.doos({ op: [0, KAST_M - 0.03, diep / 2], maat: [breed + 0.02, 0.03, diep + 0.02], kleur: STAAL });
  bouw.doos({ op: [0, KAST_M, WAND_M / 2], maat: [breed, hoog - KAST_M, WAND_M], kleur: STAAL, zonder: ['achter'] });
  bouw.doos({ op: [0, hoog - KAP_M, diep / 2], maat: [breed, KAP_M, diep], kleur: STAAL });
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [kant * (breed / 2 - 0.015), KAST_M, 0.14], maat: [0.03, hoog - KAST_M - KAP_M, 0.2], kleur: STAAL });
  }
  const vrij = hoog - KAP_M - KAST_M;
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
export function maakSpit({ meubels }: Indeling, vel: Vel, licht: Winkellicht) {
  const kast = meubels.find(({ soort }) => soort === 'grill');
  if (!kast) return null;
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
