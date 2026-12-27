import * as THREE from 'three';
import { klem, meng, vloeiend } from '@/lib/rekenen/getal';
import { heuphoogte, type Hondmaat } from './rassen';

type V3 = readonly [number, number, number];
/** Bij welk deel een hoek hoort: het lijf, een van de vier poten, of de staart. */
export const HONDDEEL = { lijf: 0, voorL: 1, voorR: 2, achterL: 3, achterR: 4, staart: 5 } as const;
/** Kleur van een hoek: vacht, buik, of donker zoals neus en ogen; `band` is de halsband. */
const TINT = { vacht: 0, buik: 1, donker: 2, band: 3 } as const;

/** `mee` is hoe ver langs de poot of staart, of hoeveel de hoek met de kop meedraait. */
interface Punt { plek: V3; mee: number; tint: number }

/** Met `grof` ongeveer een kwart van de driehoeken, voor een hond in de verte. */
function maakHuid(grof: boolean) {
  const [plek, mee, index]: [number[], number[], number[]] = [[], [], []];
  return {
    /** Een rooster van punten: `u` rondom, `v` in de lengte. */
    lap(deel: number, fijnRond: number, fijnLengte: number, punt: (u: number, v: number) => Punt) {
      const [rond, lengte] = grof ? [Math.max(4, Math.round(fijnRond / 2)), Math.ceil(fijnLengte / 2)] : [fijnRond, fijnLengte];
      const begin = plek.length / 3;
      for (let j = 0; j <= lengte; j++) {
        for (let i = 0; i <= rond; i++) {
          const { plek: p, mee: m, tint } = punt(i / rond, j / lengte);
          plek.push(...p);
          mee.push(deel, m, tint);
        }
      }
      const breed = rond + 1;
      for (let j = 0; j < lengte; j++) {
        for (let i = 0; i < rond; i++) {
          const a = begin + j * breed + i;
          index.push(a, a + breed, a + 1, a + 1, a + breed, a + breed + 1);
        }
      }
    },
    klaar(): THREE.BufferGeometry {
      const vorm = new THREE.BufferGeometry();
      vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
      vorm.setAttribute('mee', new THREE.Float32BufferAttribute(mee, 3));
      vorm.setIndex(index);
      vorm.computeVertexNormals();
      return vorm;
    },
  };
}
type Huid = ReturnType<typeof maakHuid>;

/** Een ring van het lijf: hoe hoog en hoe ver naar achter, hoe breed, en hoe hoog boven en onder dat midden. */
type Ring = readonly [y: number, z: number, breed: number, op: number, neer: number, mee: number];

/** Halverwege de nek. */
const NEKRING = 7;

const mengRing = (a: Ring, b: Ring, deel: number) => a.map((een, i) => meng(een, b[i]!, deel)) as unknown as Ring;

/** Van staart naar neus: romp, nek, kop en snuit in één stuk. */
function ringen({ hoog, lang, borst, nek, kop, snuit, ruig }: Hondmaat): Ring[] {
  const kraag = 1 + ruig * 0.28;
  const rug = hoog - borst * 0.35;
  const [kopY, kopZ] = [hoog + nek * 0.72, -nek * 0.75 - kop * 0.3];
  return [
    [rug, lang + borst * 0.62, 0.004, 0.004, 0.004, 0],
    [rug - borst * 0.04, lang + borst * 0.5, borst * 0.66, borst * 0.62, borst * 0.72, 0],
    [rug, lang, borst * 0.86, borst * 0.8, borst * 1.05, 0],
    [rug + borst * 0.02, lang * 0.62, borst * 0.82, borst * 0.78, borst * 1, 0],
    [rug, lang * 0.25, borst * 0.95, borst * 0.8, borst * 1.25, 0],
    [rug, -borst * 0.1, borst * 0.92, borst * 0.86, borst * 1.35, 0.05],
    [rug + nek * 0.12, -borst * 0.62, borst * 0.72 * kraag, borst * 0.82, borst * 1 * kraag, 0.35],
    [rug + nek * 0.5, -borst * 0.62 - nek * 0.26, borst * 0.55 * kraag, borst * 0.6 * kraag, borst * 0.66 * kraag, 0.8],
    [kopY - kop * 0.1, kopZ + kop * 0.85, kop * 0.82, kop * 0.85, kop * 0.9, 1],
    [kopY, kopZ, kop * 0.95, kop * 0.88, kop * 0.85, 1],
    [kopY - kop * 0.12, kopZ - kop * 0.72, kop * 0.72, kop * 0.62, kop * 0.62, 1],
    [kopY - kop * 0.3, kopZ - kop * 0.95, kop * 0.44, kop * 0.36, kop * 0.4, 1],
    [kopY - kop * 0.36, kopZ - kop * 0.9 - snuit * 0.6, kop * 0.36, kop * 0.32, kop * 0.32, 1],
    [kopY - kop * 0.36, kopZ - kop * 0.9 - snuit * 0.95, kop * 0.27, kop * 0.27, kop * 0.24, 1],
    [kopY - kop * 0.34, kopZ - kop * 0.9 - snuit * 1.02, 0.002, 0.002, 0.002, 1],
  ];
}

function romp(huid: Huid, maat: Hondmaat) {
  const lijst = ringen(maat);
  huid.lap(HONDDEEL.lijf, 14, 34, (u, v) => {
    const op = v * (lijst.length - 1);
    const i = Math.min(lijst.length - 2, Math.floor(op));
    const [y, z, breed, boven, neer, mee] = mengRing(lijst[i]!, lijst[i + 1]!, op - i);
    const hoek = u * Math.PI * 2;
    const [zij, hoogte] = [Math.sin(hoek), Math.cos(hoek)];
    // Langer haar hangt onder de buik en borst.
    const haar = hoogte < -0.3 && mee < 0.5 ? 1 + maat.ruig * 0.25 * (0.6 + 0.4 * Math.sin(z * 90 + u * 40)) : 1;
    const neus = v > 0.945 && hoogte > -0.35;
    const tint = neus ? TINT.donker : hoogte < -0.45 ? TINT.buik : TINT.vacht;
    return { plek: [zij * breed, y + hoogte * (hoogte > 0 ? boven : neer * haar), z], mee, tint };
  });
}

/** Bol die met de kop meedraait: oog, wang of neus. */
function bol(huid: Huid, [x, y, z]: V3, [a, b, c]: V3, tint: number, rond = 7) {
  huid.lap(HONDDEEL.lijf, rond, 5, (u, v) => {
    const [om, op] = [u * Math.PI * 2, v * Math.PI];
    return { plek: [x + Math.sin(op) * Math.sin(om) * a, y + Math.cos(op) * b, z + Math.sin(op) * Math.cos(om) * c], mee: 1, tint };
  });
}

function oor(huid: Huid, { kop, oren }: Hondmaat, [, kopY, kopZ]: V3, kant: number) {
  const lengte = kop * { hangt: 1.35, staat: 1.35, tipt: 0.95 }[oren];
  huid.lap(HONDDEEL.lijf, 6, 5, (u, v) => {
    const om = u * Math.PI * 2;
    const breed = kop * (oren === 'hangt' ? 0.42 * Math.sin(Math.PI * (0.2 + v * 0.75)) : 0.42 * (1 - v) + 0.01);
    const dik = kop * 0.1 * (1 - v * 0.6);
    const val = oren === 'tipt' ? vloeiend(klem((v - 0.45) / 0.55, 0, 1)) : 0;
    const op = oren === 'hangt' ? -v * lengte + kop * 0.12 * Math.sin(v * Math.PI) : (v - val * 0.75) * lengte;
    const uit = oren === 'hangt' ? kop * (0.1 + 0.3 * Math.sin(v * 2.2)) : kop * 0.12 * v;
    return {
      plek: [
        kant * (kop * (oren === 'hangt' ? 0.72 : 0.52) + uit + Math.sin(om) * (oren === 'hangt' ? dik : breed)),
        kopY + kop * (oren === 'hangt' ? 0.55 : 0.62) + op,
        kopZ + kop * 0.3 + Math.cos(om) * (oren === 'hangt' ? breed : dik) - val * kop * 0.45,
      ],
      mee: 1,
      tint: TINT.vacht,
    };
  });
}

function kopdelen(huid: Huid, maat: Hondmaat) {
  const { hoog, nek, kop, snuit } = maat;
  const midden: V3 = [0, hoog + nek * 0.72, -nek * 0.75 - kop * 0.3];
  const [, y, z] = midden;
  for (const kant of [-1, 1]) {
    oor(huid, maat, midden, kant);
    bol(huid, [kant * kop * 0.45, y + kop * 0.2, z - kop * 0.74], [kop * 0.13, kop * 0.14, kop * 0.1], TINT.donker);
  }
  bol(huid, [0, y - kop * 0.22, z - kop * 0.9 - snuit * 0.98], [kop * 0.17, kop * 0.13, kop * 0.12], TINT.donker);
  // De halsband volgt de nek, net iets ruimer.
  const lijst = ringen(maat);
  huid.lap(HONDDEEL.lijf, 14, 2, (u, v) => {
    const om = u * Math.PI * 2;
    const [ry, rz, breed, boven, neer, mee] = mengRing(lijst[NEKRING]!, lijst[NEKRING + 1]!, 0.05 + v * 0.22);
    const uit = v === 0 || v === 1 ? 1.06 : 1.13;
    return { plek: [Math.sin(om) * breed * uit, ry + Math.cos(om) * (Math.cos(om) > 0 ? boven : neer) * uit, rz], mee, tint: TINT.band };
  });
}

function poot(huid: Huid, maat: Hondmaat, deel: number, kant: number, achter: boolean) {
  const heup = heuphoogte(maat);
  const z = achter ? maat.lang : 0;
  huid.lap(deel, 8, 12, (u, v) => {
    const om = u * Math.PI * 2;
    // Boven een brede dij of schouder, dan een dunne poot en onderaan een voet.
    const dij = (1 - vloeiend(klem(v / 0.5, 0, 1))) * (achter ? 2.1 : 1.5);
    const voet = vloeiend(klem((v - 0.84) / 0.1, 0, 1));
    // Bovenaan rond, zodat de dij in het lijf verdwijnt.
    const kap = Math.sqrt(1 - (1 - Math.min(1, v / 0.24)) ** 2);
    const straal = maat.poot * (1 + dij + voet * 0.3) * (v === 1 ? 0.6 : 1) * kap;
    return {
      plek: [
        kant * maat.spoor + Math.sin(om) * straal * (0.85 - dij * 0.14),
        heup * (1 - v),
        z + Math.cos(om) * straal * (1 + dij * 0.25) - voet * maat.poot * 0.55,
      ],
      mee: v,
      tint: v > 0.75 ? TINT.buik : TINT.vacht,
    };
  });
}

function staart(huid: Huid, { hoog, lang, borst, staart: { lang: lengte, op, dik }, ruig }: Hondmaat) {
  const [y0, z0] = [hoog - borst * 0.02, lang + borst * 0.4];
  huid.lap(HONDDEEL.staart, 7, 8, (u, v) => {
    const om = u * Math.PI * 2;
    const hoek = op + v * (op > 0.8 ? 0.4 : 0.5);
    const straal = dik * (1 + ruig * Math.sin(v * Math.PI) * 1.4) * (1 - v * 0.75);
    return {
      plek: [Math.sin(om) * straal, y0 + Math.sin(hoek) * v * lengte + Math.cos(om) * straal, z0 + Math.cos(hoek) * v * lengte],
      mee: v,
      tint: Math.cos(om) < -0.3 ? TINT.buik : TINT.vacht,
    };
  });
}

/** Een hele hond, staand, met zijn schouders op nul en zijn neus naar -z. De beweging doet de grafische kaart. */
export function vormHond(maat: Hondmaat, grof = false): THREE.BufferGeometry {
  const huid = maakHuid(grof);
  romp(huid, maat);
  kopdelen(huid, maat);
  staart(huid, maat);
  const { voorL, voorR, achterL, achterR } = HONDDEEL;
  for (const [deel, kant, achter] of [[voorL, -1, false], [voorR, 1, false], [achterL, -1, true], [achterR, 1, true]] as const) {
    poot(huid, maat, deel, kant, achter);
  }
  return huid.klaar();
}
