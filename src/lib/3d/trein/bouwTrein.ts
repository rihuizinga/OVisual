import * as THREE from 'three';
import { ovService } from '@/services/ov/ovService';
import type { TreinOpPerron } from '@/services/ov/types';
import { laadPixels, maakTreintexturen } from './treinTextuur';
import { Romp, type Bochtlegger } from './treinGeometrie';
import { bakgrenzen, frontVan, leesTreinvorm, type Treinvorm } from './treinvorm';
import type { Voorwerk } from './vorm/leesDeel';

const KOPPELING_M = 0.7;

/** Materiaal dat bij donker feller brandt; `lampen.ts` leest de volle sterkte uit `userData`. */
function gloeiend(opties: THREE.MeshStandardMaterialParameters & { emissiveIntensity: number }): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ ...opties, userData: { gloed: opties.emissiveIntensity }, side: THREE.DoubleSide });
}

const ruit = new THREE.MeshStandardMaterial({ color: '#10181f', roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide });
const wit = gloeiend({ color: '#ffffff', emissive: '#fff6dc', emissiveIntensity: 6 });
const rood = gloeiend({ color: '#8a0d0d', emissive: '#ff1a1a', emissiveIntensity: 3 });

interface Treindeelvorm {
  beeld: string;
  pixels: ImageData;
  vorm: Treinvorm;
  rijtuigen: number;
}

export interface GeladenTrein {
  rompen: (Treindeelvorm & {
    romp: Romp;
    /** Meters vanaf de voorkant van de hele trein. */
    begin: number;
    maak: (leg: Bochtlegger, begin: number, eerste: boolean, laatste: boolean) => THREE.Group;
  })[];
  lengte: number;
  /** Al gelezen en uitgerekende treindelen per tekening; zie `bereidVoor`. */
  voorwerk?: ReadonlyMap<string, Voorwerk>;
}

/** Materialen van de losse buitenkant; pas gemaakt als iemand die gebruikt. */
function maakMaterialen(pixels: ImageData, vorm: Treinvorm) {
  const texturen = maakTreintexturen(pixels, vorm);
  const lak = gloeiend({
    map: texturen.bak,
    roughnessMap: texturen.ruwheid,
    metalness: 0.12,
    emissiveMap: texturen.licht,
    emissive: '#ffffff',
    emissiveIntensity: 0.75,
  });
  const wielen = new THREE.MeshStandardMaterial({ map: texturen.onderstel, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  return { lak, wielen };
}

async function laadDeel(beeld: string, rijtuigen: number) {
  const pixels = await laadPixels(ovService.treinbeeld(beeld));
  const vorm = leesTreinvorm(pixels);
  const romp = new Romp(vorm, bakgrenzen(beeld, rijtuigen));
  let materialen: ReturnType<typeof maakMaterialen> | null = null;
  const { ruit: hoogtes, ruitBreedte, lampen } = frontVan(beeld);

  return {
    romp, beeld, pixels, vorm, rijtuigen,
    maak(leg: Bochtlegger, begin: number, eerste: boolean, laatste: boolean) {
      materialen ??= maakMaterialen(pixels, vorm);
      const { lak, wielen } = materialen;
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
  const geladen = await Promise.all(delen.map(({ beeld, rijtuigen }) => laadDeel(beeld!, rijtuigen)));
  let lengte = -KOPPELING_M;
  const rompen = geladen.map((deel) => {
    const begin = lengte + KOPPELING_M;
    lengte = begin + deel.romp.lengte;
    return { ...deel, begin };
  });
  return { rompen, lengte };
}

/** Zet de trein neer vanaf de voorkant; het pad loopt van voor naar achter. */
export function plaatsTrein({ rompen }: GeladenTrein, leg: Bochtlegger, voorkant: number): THREE.Group {
  const groep = new THREE.Group();
  rompen.forEach(({ begin, maak }, i) => groep.add(maak(leg, voorkant + begin, i === 0, i === rompen.length - 1)));
  return groep;
}
