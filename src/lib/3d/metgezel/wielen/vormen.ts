import * as THREE from 'three';
import { maakBouwsel, type Bouwsel, type Fietspunt } from '../../fiets/vorm/bouwsel';
import { STANG, WIELMAAT, type Wielsoort } from './maten';

/** Links en rechts hetzelfde. */
const beide = (doe: (kant: -1 | 1) => void) => ([-1, 1] as const).forEach(doe);

type Kleed = 'lak' | 'zwart' | 'wit';

/** Losse driehoeken van stof. */
function doek(b: Bouwsel, punten: readonly Fietspunt[], stof: Kleed) {
  const vlak = new THREE.BufferGeometry();
  vlak.setAttribute('position', new THREE.Float32BufferAttribute(punten.flatMap(([rechts, hoog, vooruit]) => [rechts, hoog, -vooruit]), 3));
  vlak.computeVertexNormals();
  b.vorm(vlak, stof);
}

/** Een halve kom van stof, zoals een bak of een kap: `van` en `tot` zijn hoeken om de dwarse as, 0 is naar voren en een kwart is omhoog. */
function kom(b: Bouwsel, [x, y, z]: Fietspunt, [breed, hoog, lang]: Fietspunt, van: number, tot: number, stof: Kleed) {
  const ribben = 10;
  const punt = (deel: number, kant: number): Fietspunt => {
    const hoek = van + (tot - van) * deel;
    return [x + kant * breed, y + Math.sin(hoek) * hoog, z + Math.cos(hoek) * lang];
  };
  for (let i = 0; i < ribben; i++) {
    const [a, c, d, e] = [punt(i / ribben, -1), punt((i + 1) / ribben, -1), punt(i / ribben, 1), punt((i + 1) / ribben, 1)];
    doek(b, [a, c, d, d, c, e], stof);
  }
  beide((kant) => {
    // De zijkant is een waaier van platte driehoekjes vanuit het midden.
    for (let i = 0; i < ribben; i++) doek(b, [[x + kant * breed, y, z], punt(i / ribben, kant), punt((i + 1) / ribben, kant)], stof);
  });
}

/** Hoofdje met een muts, en een dekentje tot onder de kin. */
function kindje(b: Bouwsel, [x, y, z]: Fietspunt, rechtop: boolean) {
  b.bol([x, y, z], [0.072, 0.076, 0.07], 'huid', 14);
  // Bolle wangen en een lachje.
  beide((kant) => b.bol([x + kant * 0.034, y - 0.022, z + 0.038], [0.032, 0.029, 0.03], 'huid', 9));
  b.bocht([[x - 0.02, y - 0.032, z + 0.0685], [x, y - 0.041, z + 0.071], [x + 0.02, y - 0.032, z + 0.0685]], 0.0026, 'leer', 6, 3);
  b.bol([x, y + 0.036, z - 0.016], [0.08, 0.064, 0.079], 'streep', 14);
  b.bol([x, y + 0.103, z - 0.02], [0.022, 0.022, 0.022], 'jas', 7);
  beide((kant) => b.bol([x + kant * 0.026, y + 0.002, z + 0.064], [0.0085, 0.0105, 0.006], 'zwart', 7));
  b.bol([x, y - 0.018, z + 0.07], [0.011, 0.009, 0.01], 'huid', 7);
  if (rechtop) {
    // Een dik jasje met een kraag, armen met een bocht en wanten.
    b.bol([x, y - 0.17, z + 0.01], [0.112, 0.125, 0.096], 'helm', 14);
    b.bol([x, y - 0.078, z + 0.004], [0.066, 0.026, 0.062], 'streep', 11);
    beide((kant) => {
      const arm: Fietspunt[] = [
        [x + kant * 0.088, y - 0.115, z + 0.015], [x + kant * 0.125, y - 0.185, z + 0.045], [x + kant * 0.075, y - 0.215, z + 0.13],
      ];
      b.bocht(arm, 0.034, 'helm', 6, 8);
      b.bol(arm[0]!, [0.036, 0.036, 0.036], 'helm', 8);
      b.bol([x + kant * 0.068, y - 0.215, z + 0.15], [0.03, 0.027, 0.034], 'streep', 8);
      b.buis([x + kant * 0.055, y - 0.27, z + 0.04], [x + kant * 0.06, y - 0.27, z + 0.22], 0.045, 'broek', 8, 0.038);
      b.buis([x + kant * 0.06, y - 0.27, z + 0.22], [x + kant * 0.06, y - 0.42, z + 0.27], 0.036, 'broek', 8, 0.03);
      b.bol([x + kant * 0.06, y - 0.44, z + 0.3], [0.03, 0.026, 0.052], 'streep', 8);
    });
  }
}

function stang(b: Bouwsel, dwars: boolean) {
  const { x, y, vooruit } = STANG;
  if (dwars) b.buis([-x - 0.05, y, vooruit], [x + 0.05, y, vooruit], 0.015, 'leer', 10);
  else beide((kant) => b.buis([kant * x, y, vooruit - 0.06], [kant * x, y, vooruit + 0.08], 0.017, 'zwart', 10));
}

function kinderwagen(b: Bouwsel) {
  const { x, y, vooruit } = STANG;
  stang(b, true);
  beide((kant) => {
    const boog: Fietspunt[] = [
      [kant * (x + 0.05), y, vooruit], [kant * 0.25, 0.72, 0.6], [kant * 0.24, 0.42, 0.88], [kant * 0.22, 0.115, 1.16],
    ];
    b.bocht(boog, 0.012, 'zwart', 14);
    b.buis([kant * 0.24, 0.5, 0.82], [kant * 0.24, 0.15, 0.62], 0.012, 'zwart', 8);
  });
  b.buis([-0.27, 0.15, 0.62], [0.27, 0.15, 0.62], 0.01, 'zwart', 8);
  b.buis([-0.24, 0.115, 1.16], [0.24, 0.115, 1.16], 0.01, 'zwart', 8);
  // De bak: van onder rond, met een deken en een kap aan de kant van wie duwt.
  kom(b, [0, 0.72, 0.93], [0.19, 0.19, 0.38], Math.PI, Math.PI * 2, 'lak');
  kom(b, [0, 0.72, 0.76], [0.195, 0.27, 0.215], Math.PI * 0.42, Math.PI, 'lak');
  b.bol([0, 0.71, 1.02], [0.175, 0.055, 0.28], 'wit', 14);
  b.doos([0, 0.715, 0.93], [0.36, 0.02, 0.7], 'wit');
  kindje(b, [0, 0.77, 0.72], false);
  b.doos([0, 0.27, 0.86], [0.36, 0.1, 0.4], 'zwart');
}

function buggy(b: Bouwsel) {
  const { x, y, vooruit } = STANG;
  stang(b, false);
  beide((kant) => {
    b.buis([kant * x, y, vooruit], [kant * 0.2, 0.085, 1.08], 0.011, 'chroom', 8);
    b.buis([kant * 0.2, 0.62, 0.68], [kant * 0.23, 0.095, 0.6], 0.011, 'chroom', 8);
    b.buis([kant * 0.19, 0.42, 0.62], [kant * 0.19, 0.42, 0.96], 0.01, 'chroom', 8);
  });
  b.buis([-0.23, 0.095, 0.6], [0.23, 0.095, 0.6], 0.008, 'chroom', 8);
  // Rug, zitting en voetsteun van stof, met een kap erboven.
  b.doos([0, 0.65, 0.63], [0.36, 0.46, 0.02], 'lak', -0.22);
  b.doos([0, 0.41, 0.8], [0.36, 0.025, 0.3], 'lak');
  b.doos([0, 0.27, 0.99], [0.34, 0.28, 0.015], 'lak', 0.3);
  b.doos([0, 0.13, 1.08], [0.32, 0.015, 0.1], 'zwart');
  kom(b, [0, 0.83, 0.66], [0.19, 0.2, 0.27], Math.PI * 0.12, Math.PI * 0.85, 'lak');
  kindje(b, [0, 0.76, 0.75], true);
}

function rollator(b: Bouwsel) {
  const { x, y, vooruit } = STANG;
  stang(b, false);
  beide((kant) => {
    const voor: Fietspunt[] = [
      [kant * x, y, vooruit + 0.06], [kant * 0.22, 0.86, 0.56], [kant * 0.24, 0.5, 0.72], [kant * 0.24, 0.1, 0.92],
    ];
    b.bocht(voor, 0.014, 'lak', 14);
    b.buis([kant * 0.235, 0.6, 0.66], [kant * 0.27, 0.1, 0.36], 0.014, 'lak', 8);
    // Remhendel met een kabel.
    b.buis([kant * x, y - 0.045, vooruit - 0.05], [kant * x, y - 0.02, vooruit + 0.07], 0.007, 'zwart', 6);
    const kabel: Fietspunt[] = [
      [kant * x, y - 0.02, vooruit + 0.08], [kant * 0.27, 0.7, 0.62], [kant * 0.26, 0.35, 0.48], [kant * 0.26, 0.14, 0.38],
    ];
    b.bocht(kabel, 0.004, 'zwart', 12, 5);
  });
  b.buis([-0.24, 0.42, 0.75], [0.24, 0.42, 0.75], 0.01, 'lak', 8);
  b.doos([0, 0.6, 0.62], [0.42, 0.035, 0.22], 'zwart');
  b.bocht([[-0.22, 0.84, 0.6], [-0.12, 0.84, 0.72], [0.12, 0.84, 0.72], [0.22, 0.84, 0.6]], 0.018, 'zwart', 12);
  // Het mandje onder de zitting, met wat boodschappen.
  b.doos([0, 0.44, 0.7], [0.36, 0.2, 0.2], 'kunststof');
  b.doos([0.06, 0.55, 0.71], [0.12, 0.08, 0.1], 'papier', 0.15);
  b.bol([-0.08, 0.55, 0.7], [0.05, 0.05, 0.05], 'groen', 8);
}

/** Dezelfde vormen met weinig hoeken: van een meter of tien zie je dat niet. */
function maakGrofBouwsel(): Bouwsel {
  const b = maakBouwsel();
  return {
    ...b,
    buis: (van, naar, dik, stof, _, dikEind) => b.buis(van, naar, dik, stof, 4, dikEind),
    bocht: (punten, dik, stof) => b.bocht(punten, dik, stof, 5, 3),
    ring: (as, straal, dik, stof) => b.ring(as, straal, dik, stof, 10, 3),
    schijf: (as, straal, breed, stof) => b.schijf(as, straal, breed, stof, 6),
    bol: (midden, maat, stof) => b.bol(midden, maat, stof, 5),
  };
}

const BOUW: Record<Wielsoort, (b: Bouwsel) => void> = { kinderwagen, buggy, rollator };

/** Alles behalve de wielen: die draaien los mee. De plek van wie duwt is nul. */
export function vormWielgoed(soort: Wielsoort, grof = false): THREE.BufferGeometry {
  const b = grof ? maakGrofBouwsel() : maakBouwsel();
  BOUW[soort](b);
  return b.klaar();
}

/** Een wiel met straal en breedte 1, met spaken zodat je het ziet draaien. */
export function vormWiel(grof = false): THREE.BufferGeometry {
  const b = grof ? maakGrofBouwsel() : maakBouwsel();
  b.schijf([0, 0, 0], 0.2, 1, 'chroom', 10);
  b.ring([0, 0, 0], 0.86, 0.14, 'rubber', 20, 6);
  for (let i = 0; i < 5; i++) {
    const hoek = (i / 5) * Math.PI * 2;
    b.buis([0, 0, 0], [0, Math.cos(hoek) * 0.8, Math.sin(hoek) * 0.8], 0.06, 'staal', 5);
  }
  return b.klaar();
}

export const AANTAL_WIELEN = Math.max(...Object.values(WIELMAAT).map(({ wielen }) => wielen.length));
