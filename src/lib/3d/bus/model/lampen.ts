import * as THREE from 'three';
import { doos, voegSamen, zacht, type Drie, type Verf, type Vorm } from '../../station/basis/vormen';
import { HALF, HOOG, LANG } from './maten';

const wit: Verf = { kleur: '#f4f6ff', ruw: 0.2, gloed: 1 };
const rood: Verf = { kleur: '#ff1a12', ruw: 0.3, gloed: 1 };
const oranje: Verf = { kleur: '#ff8a00', ruw: 0.3, gloed: 1 };

const beide = (maak: (kant: 1 | -1) => Vorm[]): Vorm[] => [...maak(-1), ...maak(1)];
const lamp = (maat: Drie, plek: Drie, stijl: Verf, graden = 0) => zacht(maat, plek, stijl, 0.015, { draai: [0, graden, 0] });

const knipper = (kant: 1 | -1): Vorm => voegSamen([
  lamp([0.05, 0.2, 0.05], [kant * 1.19, 0.8, 0.215], oranje, kant * -45),
  doos([0.02, 0.05, 0.12], [kant * (HALF + 0.004), 1, 2.02], oranje),
  lamp([0.13, 0.13, 0.03], [kant * 1.1, 1.42, LANG - 0.018], oranje),
]);

/** Lampen die elk apart aan en uit gaan. */
export const bouwLampvormen = () => ({
  rijden: voegSamen([
    ...beide((kant) => [
      lamp([0.24, 0.09, 0.05], [kant * 1.0, 0.8, 0.1], wit, kant * -28),
      lamp([0.13, 0.05, 0.04], [kant * 0.8, 0.7, 0.04], wit, kant * -10),
      lamp([0.13, 0.13, 0.03], [kant * 1.1, 1.26, LANG - 0.018], rood),
      lamp([0.05, 0.05, 0.03], [kant * 1.0, HOOG.dakrand - 0.05, 0.27], wit),
    ]),
  ]),
  remmen: voegSamen([...beide((kant) => [lamp([0.13, 0.13, 0.03], [kant * 1.1, 1.1, LANG - 0.018], rood)]),
    lamp([0.4, 0.035, 0.03], [0, 2.5, LANG], rood)]),
  links: knipper(-1),
  rechts: knipper(1),
});
export type Lampvormen = ReturnType<typeof bouwLampvormen>;
export type Lampnaam = keyof Lampvormen;

export const GLOED: Record<Lampnaam, string> = { rijden: '#ffffff', remmen: '#ff1a12', links: '#ff8a00', rechts: '#ff8a00' };
/** Hoe fel een lamp is die aanstaat, en als hij uit is. */
const [AAN, UIT] = [2.6, 0.04];

const metHoekkleur: THREE.Material['onBeforeCompile'] = (programma) => {
  programma.fragmentShader = programma.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;');
};

export function maakLampen<N extends string>(vormen: Record<N, Vorm>, gloed: Record<N, string>) {
  const namen = Object.keys(vormen) as N[];
  const stoffen = Object.fromEntries(namen.map((naam) => [naam, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.3, emissive: gloed[naam], emissiveIntensity: UIT,
  })])) as Record<N, THREE.MeshStandardMaterial>;
  // Voorlamp en achterlicht delen soms één stof: de kleur komt uit de hoekpunten.
  for (const naam of namen) stoffen[naam].onBeforeCompile = metHoekkleur;
  return {
    beelden: namen.map((naam) => new THREE.Mesh(vormen[naam], stoffen[naam])),
    zet: (naam: N, sterkte: number) => void (stoffen[naam].emissiveIntensity = UIT + sterkte * AAN),
    opruimen: () => namen.forEach((naam) => stoffen[naam].dispose()),
  };
}
