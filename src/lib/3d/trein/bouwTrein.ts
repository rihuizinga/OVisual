import * as THREE from 'three';
import { ovService } from '@/services/ov/ovService';
import type { TreinOpPerron } from '@/services/ov/types';
import { laadPixels, maakTreintexturen } from './treinTextuur';
import { Romp, type Bochtlegger } from './treinGeometrie';
import { bakgrenzen, frontVan, leesTreinvorm } from './treinvorm';

const KOPPELING_M = 0.7;

/** Materiaal dat bij donker feller brandt; `lampen.ts` leest de volle sterkte uit `userData`. */
function gloeiend(opties: THREE.MeshStandardMaterialParameters & { emissiveIntensity: number }): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ ...opties, userData: { gloed: opties.emissiveIntensity }, side: THREE.DoubleSide });
}

const ruit = new THREE.MeshStandardMaterial({ color: '#10181f', roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide });
const wit = gloeiend({ color: '#ffffff', emissive: '#fff6dc', emissiveIntensity: 6 });
const rood = gloeiend({ color: '#8a0d0d', emissive: '#ff1a1a', emissiveIntensity: 3 });

export interface GeladenTrein {
  rompen: { romp: Romp; beeld: string; maak: (leg: Bochtlegger, begin: number, eerste: boolean, laatste: boolean) => THREE.Group }[];
  lengte: number;
}

async function laadDeel(beeld: string, rijtuigen: number) {
  const pixels = await laadPixels(ovService.treinbeeld(beeld));
  const vorm = leesTreinvorm(pixels);
  const texturen = maakTreintexturen(pixels, vorm);
  const romp = new Romp(vorm, bakgrenzen(beeld, rijtuigen));
  const lak = gloeiend({
    map: texturen.bak,
    roughnessMap: texturen.ruwheid,
    metalness: 0.12,
    emissiveMap: texturen.licht,
    emissive: '#ffffff',
    emissiveIntensity: 0.75,
  });
  const wielen = new THREE.MeshStandardMaterial({ map: texturen.onderstel, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  const { ruit: hoogtes, ruitBreedte, lampen } = frontVan(beeld);

  return {
    romp,
    beeld,
    maak(leg: Bochtlegger, begin: number, eerste: boolean, laatste: boolean) {
      const groep = new THREE.Group();
      const voegToe = (geometrie: THREE.BufferGeometry, materiaal: THREE.Material) => {
        const deel = new THREE.Mesh(geometrie, materiaal);
        deel.castShadow = true;
        deel.receiveShadow = true;
        groep.add(deel);
      };
      voegToe(romp.geometrie(leg, begin), lak);
      voegToe(romp.onderstel(leg, begin), wielen);
      for (const achter of [false, true]) {
        const breed = ruitBreedte * 1.42;
        voegToe(romp.frontvlak(leg, begin, achter, -breed, breed, ...hoogtes), ruit);
        // Alleen de buitenste fronten branden: wit voor, rood achter.
        const materiaal = achter ? laatste && rood : eerste && wit;
        if (!materiaal) continue;
        for (const kant of [-1, 1]) {
          voegToe(romp.frontvlak(leg, begin, achter, kant * 0.85 - 0.14, kant * 0.85 + 0.14, lampen, lampen + 0.16), materiaal);
        }
      }
      return groep;
    },
  };
}

/** Laadt alle treindelen, van voor naar achter. Null als NS een deel niet tekent. */
export async function laadTrein(trein: TreinOpPerron): Promise<GeladenTrein | null> {
  const delen = trein.voorkant === 'rechts' ? [...trein.delen].reverse() : trein.delen;
  if (delen.length === 0 || delen.some(({ beeld }) => !beeld)) return null;
  const rompen = await Promise.all(delen.map(({ beeld, rijtuigen }) => laadDeel(beeld!, rijtuigen)));
  const lengte = rompen.reduce((som, { romp }) => som + romp.lengte, 0) + KOPPELING_M * (rompen.length - 1);
  return { rompen, lengte };
}

/** Zet de trein neer vanaf de voorkant; het pad loopt van voor naar achter. */
export function plaatsTrein({ rompen }: GeladenTrein, leg: Bochtlegger, voorkant: number): THREE.Group {
  const groep = new THREE.Group();
  let begin = voorkant;
  rompen.forEach(({ romp, maak }, i) => {
    groep.add(maak(leg, begin, i === 0, i === rompen.length - 1));
    begin += romp.lengte + KOPPELING_M;
  });
  return groep;
}
