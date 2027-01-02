import { doos, profiel, stang, zacht, type Drie, type Verf, type Vorm } from '../station/basis/vormen';
import type { Bouw } from './bouw';

export const EIK: Verf = { kleur: '#c4925a', ruw: 0.5 };
export const CHROOM: Verf = { kleur: '#a9aeb2', ruw: 0.3, metaal: 0.85 };
export const lak = (kleur: string, ruw = 0.45): Verf => 
  kleur === 'hout' ? EIK : kleur === 'licht' ? { kleur: '#fff3dc', gloed: 1 } : { kleur, ruw };
/** Een stalen buis met een kleur erop glimt iets, maar is niet van chroom. */
const buisverf = (kleur: string): Verf => kleur === 'hout' ? EIK : kleur.toLowerCase() === '#9da1a4' ? CHROOM : { kleur, ruw: 0.4,
  metaal: 0.2 };

const KWART = Math.PI / 2;
/** Van opzij: de bovenkant van de schaal, van de voorrand van de zitting tot de bovenkant van de rug. */
const SCHAAL = [[0.215, 0.435], [0.19, 0.452], [0.08, 0.452], [-0.06, 0.441], [-0.14, 0.45], [-0.185, 0.485], [-0.21, 0.55], [-0.232,
  0.66], [-0.25, 0.82]] as const;

function schaal(breed: number, stijl: Verf, dik = 0.013): Vorm {
  const onder = SCHAAL.map(([z, y]) => [z - (y > 0.5 ? dik : 0), y - (y > 0.5 ? 0 : dik)] as const).toReversed();
  return profiel([...SCHAAL, ...onder], breed, [0, 0, 0], stijl);
}

/** Schoolstoel: een gebogen schaal op een frame van ronde buis. De rug zit aan de kant van +x. */
export function schoolstoel(zit: string, buis: string): Vorm[] {
  const frame = buisverf(buis);
  const delen = [schaal(0.4, lak(zit))];
  for (const kant of [-1, 1]) {
    const x = kant * 0.19;
    const punten: Drie[] = [[x, 0.015, 0.21], [x * 0.92, 0.43, 0.15], [x * 0.92, 0.43, -0.13], [x, 0.015, -0.22]];
    for (let i = 1; i < punten.length; i++) delen.push(stang(punten[i - 1]!, punten[i]!, 0.011, frame, 7));
    delen.push(stang([x * 0.92, 0.43, -0.13], [x * 0.86, 0.7, -0.262], 0.01, frame, 6));
    for (const z of [0.21, -0.22]) delen.push(doos([0.03, 0.02, 0.03], [x, 0, z], { kleur: '#17181a', ruw: 0.8 }));
  }
  delen.push(stang([-0.17, 0.42, 0.13], [0.17, 0.42, 0.13], 0.009, frame, 5), stang([-0.17, 0.42, -0.12], [0.17, 0.42, -0.12], 0.009,
    frame, 5));
  return delen.map((deel) => deel.rotateY(-KWART));
}

/** Houten stoel met dikke rode zitting en rug, zoals in de kapel. */
function kapelstoel(stof: string): Vorm[] {
  const hout: Verf = { kleur: '#2a1b15', ruw: 0.5 };
  const delen = [
    zacht([0.44, 0.07, 0.43], [0, 0.4, 0], { kleur: stof, ruw: 0.95 }, 0.03),
    zacht([0.4, 0.27, 0.05], [0, 0.68, -0.225], { kleur: stof, ruw: 0.95 }, 0.024, { draai: [-8, 0, 0] }),
  ];
  for (const kant of [-0.22, 0.22]) {
    delen.push(zacht([0.035, 0.42, 0.045], [kant, 0, 0.2], hout, 0.008), stang([kant, 0, -0.24], [kant, 0.9, -0.24], 0.019, hout, 6));
    delen.push(doos([0.03, 0.05, 0.42], [kant, 0.35, -0.02], hout));
  }
  return delen.map((deel) => deel.rotateY(-KWART));
}

export function stoel(b: Bouw, x: number, z: number, ry = 0, zit = 'hout', buis = '#8f2430') {
  b.blok(x, 0.45, z, 0.42, 0.06, 0.42, 'geen' + (zit === 'hout' ? '#c4925a' : zit), true, ry);
  b.vorm('stoel' + zit + buis, () => buis === '#241a18' ? kapelstoel(zit) : schoolstoel(zit, buis), x, 0, z, ry);
  b.blok(x, 0.011, z, 0.56, 0.002, 0.56, 'schaduw', false, ry);
}

/** Hoge kruk met een ronde zitting en een voetsteun. */
export function kruk(b: Bouw, x: number, z: number, kleur: string) {
  b.blok(x, 0.78, z, 0.34, 0.06, 0.34, 'geen' + kleur, true);
  b.vorm('kruk' + kleur, () => {
    const delen = [zacht([0.36, 0.05, 0.36], [0, 0.75, 0], lak(kleur), 0.02)];
    for (const i of [-1, 1]) for (const j of [-1, 1]) delen.push(stang([i * 0.19, 0, j * 0.19], [i * 0.13, 0.75, j * 0.13], 0.011,
      CHROOM, 6));
    for (const i of [-1, 1]) {
      delen.push(stang([i * 0.172, 0.26, -0.172], [i * 0.172, 0.26, 0.172], 0.009, CHROOM, 5), stang([-0.172, 0.26, i * 0.172], [0.172,
        0.26, i * 0.172], 0.009, CHROOM, 5));
    }
    return delen;
  }, x, 0, z);
}
