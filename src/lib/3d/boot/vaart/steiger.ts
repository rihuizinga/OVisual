import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
import { buis, doos, stang, voegSamen, type Verf, type Vorm } from '../../station/basis/vormen';
import type { Stand } from '../../wereld/typen';
import type { Vaarplek } from './route';
import { WATER_Y } from './route';

/** De steiger ligt aan bakboord, tussen de boot en de kade; op de luchtfoto liggen er drie boten achter elkaar. */
export const STEIGER = { breed: 1.4, lang: 36, naastBoot: 1.45, y: 0.32 } as const;
const VAN = -6;
const ANDERE_BOTEN = [12.2, 24.4] as const;
/** De trap naar beneden ligt langs de kade, naast de tweede boot. */
const TRAP = { van: 7.5, treden: 8, aantrede: 0.26, breed: 0.7 } as const;
const HOUT: Verf = { kleur: '#77654e', ruw: 0.85 };
const PAAL: Verf = { kleur: '#4a3f33', ruw: 0.9 };
const BORD: Verf = { kleur: '#25486b', ruw: 0.5 };
const STAAL: Verf = { kleur: '#5a5f63', ruw: 0.5, metaal: 0.5 };
const DIEP = 1.4;

/** Van de boot naar de kant: x is stuurboord en z naar achteren, net als in het bootmodel. */
export const vanBoot = ({ x, y, z, hoek }: Stand, opzij: number, hoog: number, achter: number): Stand => ({
  x: x + Math.cos(hoek) * opzij - Math.sin(hoek) * achter, y: y + hoog, z: z + Math.sin(hoek) * opzij + Math.cos(hoek) * achter, hoek,
});

/** Hier sta je op de kade om in te stappen, met je gezicht naar het water. */
export const instapplek = (ligplaats: Stand): Stand => ({
  ...vanBoot(ligplaats, -(STEIGER.naastBoot + STEIGER.breed + 1), 0, TRAP.van - 1), y: 0, hoek: ligplaats.hoek + Math.PI / 2,
});

/** Waar de twee andere boten van de vloot liggen. */
export const andereBoten = (ligplaats: Stand): Stand[] => ANDERE_BOTEN.map((achter) => vanBoot(ligplaats, 0, 0, achter));

function bouwHout(): Vorm[] {
  const { breed, lang, naastBoot, y } = STEIGER;
  const midden = -(naastBoot + breed / 2);
  const planken = Array.from({ length: Math.floor(lang / 0.5) }, (_, i) =>
    doos([breed, 0.05, 0.47], [midden, y - 0.05, VAN + 0.25 + i * 0.5], HOUT));
  const palen = Array.from({ length: 10 }, (_, i) => VAN + 0.4 + i * 3.9).flatMap((z) => [
    buis(0.1, DIEP + y + 0.45, [-(naastBoot + 0.08), -DIEP, z], PAAL),
    buis(0.09, DIEP + y - 0.06, [-(naastBoot + breed - 0.1), -DIEP, z], PAAL),
  ]);
  return [...planken, ...palen];
}

function bouwTrap(): Vorm[] {
  const { van, treden, aantrede, breed } = TRAP;
  const [x, hoog] = [-(STEIGER.naastBoot + STEIGER.breed - breed / 2), -WATER_Y - STEIGER.y];
  const trede = Array.from({ length: treden }, (_, i) =>
    doos([breed, 0.05, aantrede], [x, STEIGER.y + (hoog * (i + 1)) / treden - 0.05, van + (treden - i) * aantrede], HOUT));
  const [onder, boven] = [van + treden * aantrede, van];
  const [kant, laag, straat] = [x + breed / 2, STEIGER.y, STEIGER.y + hoog];
  return [
    ...trede,
    stang([kant, laag, onder], [kant, laag + 1, onder], 0.025, STAAL),
    stang([kant, straat, boven], [kant, straat + 1, boven], 0.025, STAAL),
    stang([kant, laag + 1, onder], [kant, straat + 1, boven], 0.025, STAAL),
  ];
}

/** Bankje op de steiger, en op de kade een bord zonder echte prijzen of tijden. */
function bouwRest(): Vorm[] {
  const [bank, kade] = [-(STEIGER.naastBoot + STEIGER.breed - 0.25), -(STEIGER.naastBoot + STEIGER.breed + 0.35)];
  return [
    doos([0.36, 0.05, 1.6], [bank, STEIGER.y + 0.42, 1], HOUT),
    ...[0.4, 1.6].map((z) => doos([0.3, 0.42, 0.06], [bank, STEIGER.y, z], STAAL)),
    ...[TRAP.van - 2.4, TRAP.van - 3.6].map((z) => buis(0.03, 1.75, [kade, -WATER_Y, z], STAAL)),
    doos([0.04, 0.7, 1.2], [kade, -WATER_Y + 1, TRAP.van - 3], BORD),
  ];
}

function maakTekst(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [512, 288];
  const stift = doek.getContext('2d');
  if (stift) {
    stift.fillStyle = '#25486b';
    stift.fillRect(0, 0, 512, 288);
    Object.assign(stift, { fillStyle: '#ffffff', textAlign: 'center', textBaseline: 'middle' });
    stift.font = '700 84px "Open Sans", system-ui, sans-serif';
    stift.fillText('Rondvaart', 256, 112);
    stift.font = '600 44px "Open Sans", system-ui, sans-serif';
    stift.fillText('Hugo de Groot', 256, 200);
  }
  const map = new THREE.CanvasTexture(doek);
  map.colorSpace = THREE.SRGBColorSpace;
  laatTekeningLos(map);
  const bord = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.66), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
  bord.position.set(-(STEIGER.naastBoot + STEIGER.breed + 0.35) - 0.025, -WATER_Y + 1.35, TRAP.van - 3);
  // Je leest het vanaf de straat.
  bord.rotation.y = -Math.PI / 2;
  return bord;
}

/** De houten steiger aan de Koornmarkt. De plek klopt met de luchtfoto; hout, trap en bord zijn nagemaakt. */
export function bouwSteiger(ligplaats: Vaarplek | Stand) {
  const vorm = voegSamen([...bouwHout(), ...bouwTrap(), ...bouwRest()]);
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const [hout, bord] = [new THREE.Mesh(vorm, stof), maakTekst()];
  hout.castShadow = hout.receiveShadow = true;
  const groep = new THREE.Group().add(hout, bord);
  groep.position.set(ligplaats.x, ligplaats.y, ligplaats.z);
  groep.rotation.y = -ligplaats.hoek;
  return {
    groep,
    opruimen: () => [vorm, stof, bord.geometry, bord.material, bord.material.map].forEach((deel) => deel?.dispose()),
  };
}
