import * as THREE from 'three';
import type { Bouwsel, Fietspunt } from '../../fiets/vorm/bouwsel';
import { huid, spatbord, type Snede } from './huid';
import { ACHTERAS, BAND_M, HANDVAT, KOFFER, VOORAS, WIEL_M, type Fijnheid } from './maten';

const snede = (vooruit: number, hoog: number, breed: number, dik: number): Snede => ({ hoog, vooruit, breed, dik });
const RONDTE = { 0: 6, 1: 10, 2: 20 } as const;

/** Lijst met minder tussenstappen voor wie verder weg staat; begin en eind blijven. */
const dunner = <T>(rij: readonly T[], fijn: Fijnheid) => (fijn ? rij : rij.filter((_, i) => i % 2 === 0 || i === rij.length - 1));

/** De kap onder het zadel, van het achterlicht tot je kuiten. */
const KAP = [
  snede(-0.8, 0.655, 0.045, 0.035), snede(-0.74, 0.645, 0.1, 0.075), snede(-0.6, 0.605, 0.15, 0.125), snede(-0.42, 0.545, 0.17, 0.175),
  snede(-0.22, 0.51, 0.168, 0.195), snede(-0.06, 0.49, 0.155, 0.19), snede(0, 0.48, 0.13, 0.165),
];
const ZITTING = [
  snede(-0.68, 0.765, 0.09, 0.03), snede(-0.6, 0.762, 0.13, 0.045), snede(-0.42, 0.752, 0.142, 0.05), snede(-0.2, 0.728, 0.138, 0.048),
  snede(-0.02, 0.71, 0.095, 0.04), snede(0.04, 0.7, 0.05, 0.02),
];
const VLOERPLAAT = [
  snede(-0.12, 0.285, 0.13, 0.04), snede(0, 0.285, 0.165, 0.045), snede(0.3, 0.285, 0.17, 0.045), snede(0.42, 0.3, 0.12, 0.05),
];
/** Het schild voor je benen loopt schuin mee met de voorvork; hier van onder naar boven. */
const SCHILD = [
  snede(0.43, 0.27, 0.11, 0.045), snede(0.45, 0.36, 0.17, 0.06), snede(0.455, 0.52, 0.195, 0.065), snede(0.425, 0.7, 0.185, 0.065),
  snede(0.375, 0.84, 0.135, 0.06), snede(0.34, 0.92, 0.07, 0.045),
];

/** Alles wat vastzit: kappen, zadel, vloerplaat, achterbrug en verlichting achter. */
export function bouwRomp(b: Bouwsel, fijn: Fijnheid) {
  const rond = RONDTE[fijn];
  huid(b, 'lang', dunner(KAP, fijn), 'lak', rond);
  huid(b, 'lang', dunner(ZITTING, fijn), 'zwart', rond);
  huid(b, 'lang', dunner(VLOERPLAAT, fijn), 'lak', rond);
  huid(b, 'hoog', dunner(SCHILD, fijn), 'lak', rond);
  b.doos([0, 0.332, 0.18], [0.29, 0.012, 0.36], 'rubber');
  // De binnenkant van het schild is zwart kunststof.
  b.doos([0, 0.62, 0.372], [0.29, 0.44, 0.03], 'kunststof', 0.14);
  b.doos([0, 0.235, 0.02], [0.24, 0.07, 0.62], 'kunststof');
  b.doos([0, 0.632, -0.79], [0.17, 0.04, 0.035], 'achterlicht');
  b.doos([0, 0.5, -0.86], [0.13, 0.26, 0.012], 'kunststof', -0.3);
  if (!fijn) return;
  for (const kant of [-1, 1]) {
    b.buis([kant * 0.095, 0.27, -0.24], [kant * 0.095, ACHTERAS[1], ACHTERAS[2]], 0.022, 'zwart', 6);
    b.buis([kant * 0.095, ACHTERAS[1], ACHTERAS[2]], [kant * 0.11, 0.56, -0.56], 0.02, 'chroom', 6);
    b.buis([kant * 0.12, 0.735, -0.58], [kant * 0.12, 0.768, -0.97], 0.011, 'zwart', 5);
  }
  // De plaat waar de koffer op vastzit.
  b.doos([0, 0.772, KOFFER.vooruit], [0.27, 0.022, 0.27], 'zwart');
  spatbord(b, snede(ACHTERAS[2], ACHTERAS[1], 0.062, WIEL_M + 0.022), [-95, -5], 'kunststof', fijn === 2 ? 14 : 6);
}

/** Wat meedraait met het stuur: voorvork, spatbord, stuur, koplamp en spiegels. */
export function bouwVoorkant(b: Bouwsel, fijn: Fijnheid) {
  const zijden = fijn === 2 ? 8 : 5;
  const { opzij, hoog, vooruit } = HANDVAT;
  spatbord(b, snede(VOORAS[2], VOORAS[1], 0.066, WIEL_M + 0.02), [-70, 45], 'lak', fijn ? 8 + fijn * 4 : 4);
  huid(b, 'lang', [snede(0.19, 0.99, 0.09, 0.035), snede(0.28, 0.995, 0.13, 0.06), snede(0.37, 0.98, 0.1, 0.07),
    snede(0.41, 0.97, 0.06, 0.05)], 'lak', RONDTE[fijn]);
  b.vorm(lampvorm(0.066, fijn).translate(0, 0.978, -0.412), 'licht');
  for (const kant of [-1, 1]) {
    b.buis([kant * 0.082, VOORAS[1], VOORAS[2]], [kant * 0.075, 0.56, 0.5], 0.024, 'zwart', zijden);
    b.buis([kant * 0.08, 0.995, 0.29], [kant * (opzij + 0.06), hoog, vooruit], 0.017, 'zwart', zijden);
    if (!fijn) continue;
    // Handvat, remhendel en spiegel.
    b.buis([kant * (opzij - 0.05), hoog, vooruit + 0.008], [kant * (opzij + 0.07), hoog, vooruit - 0.004], 0.021, 'rubber', zijden);
    b.buis([kant * 0.18, 0.99, 0.31], [kant * (opzij + 0.05), 0.975, 0.285], 0.007, 'chroom', 4);
    b.bocht([[kant * 0.17, 1, 0.28], [kant * 0.24, 1.09, 0.31], [kant * 0.3, 1.17, 0.29]], 0.007, 'zwart', 4 * fijn, 4);
    b.bol([kant * 0.31, 1.2, 0.285], [0.065, 0.045, 0.014], 'zwart', fijn === 2 ? 12 : 7);
  }
  if (fijn === 2) b.doos([0, 1.052, 0.255], [0.13, 0.006, 0.075], 'zwart', 0.35);
}

/** Ronde koplamp die naar voren kijkt. */
const lampvorm = (straal: number, fijn: Fijnheid) => new THREE.CylinderGeometry(straal, straal, 0.02, 8 + fijn * 6).rotateX(Math.PI / 2);

/** Dicht wiel met een dikke band, zoals bij een scooter met de motor in het achterwiel. */
export function bouwWiel(b: Bouwsel, as: Fietspunt, fijn: Fijnheid) {
  const rond = [9, 14, 28][fijn]!;
  b.ring(as, WIEL_M - BAND_M, BAND_M, 'rubber', rond, 3 + fijn * 2);
  b.schijf(as, WIEL_M - BAND_M * 1.6, 0.066, 'zwart', rond);
  if (!fijn) return;
  b.schijf(as, 0.062, 0.12, 'chroom', 10);
  if (fijn < 2) return;
  for (const kant of [-0.037, 0.037]) b.ring([kant, as[1], as[2]], 0.128, 0.006, 'chroom', rond, 4);
}

const { hoog, vooruit, breed, dik, lang, naad } = KOFFER;
const kofferlaag = (y: number, uit: number): Snede => ({ hoog: y, vooruit, breed: breed * uit, dik: lang * uit });

/** De bak van de koffer achterop. */
export function bouwKofferbak(b: Bouwsel, fijn: Fijnheid) {
  const lagen = [kofferlaag(hoog - dik, 0.8), kofferlaag(hoog - dik * 0.8, 0.94), kofferlaag(naad, 1)];
  huid(b, 'hoog', lagen, 'lak', RONDTE[fijn]);
  if (fijn) huid(b, 'hoog', [kofferlaag(naad - 0.008, 1.02), kofferlaag(naad + 0.004, 1.02)], 'zwart', RONDTE[fijn]);
}

/** Het deksel, dat achterin scharniert. */
export function bouwDeksel(b: Bouwsel, fijn: Fijnheid) {
  const top = hoog + dik;
  huid(b, 'hoog', [kofferlaag(naad + 0.004, 1), kofferlaag(top - 0.035, 0.97), kofferlaag(top - 0.01, 0.86), kofferlaag(top, 0.6)], 'lak',
    RONDTE[fijn]);
}

/** De middenbok waar hij op staat als niemand rijdt. */
export function bouwBok(b: Bouwsel) {
  for (const kant of [-1, 1]) b.buis([kant * 0.07, 0.24, -0.24], [kant * 0.14, 0.012, -0.3], 0.013, 'staal', 6);
  b.buis([-0.14, 0.1, -0.27], [0.14, 0.1, -0.27], 0.01, 'staal', 5);
}

/** Helm met open gezicht: een schaal over kruin, oren en achterhoofd, met een klein klepje. Het midden is de nul. */
export function bouwHelm(b: Bouwsel, fijn: Fijnheid) {
  const rond = 8 + fijn * 6;
  b.vorm(new THREE.SphereGeometry(0.135, rond, rond, 0, Math.PI * 2, 0, Math.PI * 0.58).scale(0.92, 1, 1.05), 'lak');
  b.vorm(new THREE.TorusGeometry(0.128, 0.008, 4, rond).rotateX(Math.PI / 2).scale(0.93, 1, 1.05).translate(0, -0.033, 0), 'zwart');
}
