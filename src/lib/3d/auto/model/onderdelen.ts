import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { doos, verf, zacht, type Verf, type Vorm } from '../../station/basis/vormen';
import { halfOp, type Fijnheid } from './bak';
import { opLijn, type Automaat } from './maten';
import { LAK, VERF } from './verf';

/** Zo hoog hangt het kenteken voor en achter, vanaf de weg. */
export const PLAAT = { breed: 0.52, hoog: 0.11, voorY: 0.36, uit: 0.012 } as const;
export const achterplaatY = ({ lijn, lang, dicht }: Automaat) => (dicht ? 0.78 : opLijn(lijn, lang) - 0.24);

const rond = (straal: number, breed: number, zijden: number, stijl: Verf) =>
  verf(new THREE.CylinderGeometry(straal, straal, breed, zijden).rotateZ(Math.PI / 2), stijl);

/** Een wiel met de buitenkant naar +x en de as op nul. */
export function bouwWiel({ wiel }: Pick<Automaat, 'wiel'>, fijn: Fijnheid): Vorm[] {
  if (fijn === 0) return [doos([0.2, wiel * 1.7, wiel * 1.7], [0, -wiel, 0], VERF.band)];
  if (fijn === 1) {
    const velg = verf(new THREE.CircleGeometry(wiel * 0.62, 8).rotateY(Math.PI / 2).translate(0.103, 0, 0), VERF.velg);
    return [rond(wiel, 0.2, 10, VERF.band), velg];
  }
  const spaken = Array.from({ length: 5 }, (_, i) =>
    doos([0.025, wiel * 0.6, 0.07], [0.1, 0.03, 0], VERF.velg).rotateX((i / 5) * Math.PI * 2));
  return [
    rond(wiel, 0.2, 24, VERF.band), rond(wiel * 0.66, 0.012, 20, VERF.velg).translate(0.097, 0, 0),
    rond(wiel * 0.6, 0.014, 20, VERF.kier).translate(0.099, 0, 0), ...spaken, rond(0.06, 0.03, 10, VERF.velg).translate(0.1, 0, 0),
  ];
}

export const wielplekken = ({ breed, vooras, wielbasis, wiel }: Automaat) =>
  [vooras, vooras + wielbasis].flatMap((z) =>
    ([1, -1] as const).map((kant) => ({ kant, plek: [kant * (breed / 2 - 0.135), wiel, z] as const })));

/** Het donker achter en onder de wielen. Van ver zitten de wielen er vast aan; dichterbij draaien ze en zijn ze los. */
export function bouwOnderstel(maat: Automaat, fijn: Fijnheid): Vorm[] {
  const { lang, breed } = maat;
  const wielen = (fijn === 0 ? wielplekken(maat) : []).flatMap(({ kant, plek: [x, y, z] }) =>
    bouwWiel(maat, fijn).map((deel) => (kant === 1 ? deel : deel.rotateY(Math.PI)).translate(x, y, z)));
  return [...wielen, doos([breed * 0.72, 0.5, lang * 0.94], [0, 0.17, lang / 2], VERF.kier)];
}

/** Een deel op de voor- of achterkant, dat met de ronding meebuigt. */
function opKop(maat: Automaat, voor: boolean, [x, y]: Punt, [b, h]: Punt, stijl: Verf, fijn: Fijnheid) {
  const z = voor ? 0.02 : maat.lang - 0.02;
  return fijn === 2 ? zacht([b, h, 0.07], [x, y, z], stijl, 0.02) : doos([b, h, 0.07], [x, y, z], stijl);
}

/** Koplampen, achterlichten, grille en de donkere onderkant van de bumpers. */
export function bouwKoppen(maat: Automaat, fijn: Fijnheid): Vorm[] {
  const { breed, lang, lijn, dicht } = maat;
  const [neus, achter] = [opLijn(lijn, 0), opLijn(lijn, lang)];
  const w = breed * 0.76;
  const [licht, laag]: [Punt, number] = dicht ? [[0.12, 0.36], 0.42] : [[0.34, 0.13], 0.18];
  const lampen = [-1, 1].flatMap((kant) => [
    opKop(maat, true, [kant * (w / 2 - 0.16), neus - 0.17], [0.32, 0.12], VERF.koplamp, fijn),
    opKop(maat, false, [kant * (w / 2 - licht[0] / 2), achter - laag], licht, VERF.achterlicht, fijn),
  ]);
  if (fijn === 0) return lampen;
  return [
    ...lampen,
    opKop(maat, true, [0, neus - 0.155], [w - 0.72, 0.07], VERF.donker, fijn),
    opKop(maat, true, [0, 0.2], [w * 0.94, 0.12], VERF.donker, fijn),
    opKop(maat, false, [0, 0.2], [w * 0.98, 0.15], VERF.donker, fijn),
    ...(fijn === 1 ? [
      opKop(maat, true, [0, PLAAT.voorY - PLAAT.hoog / 2], [PLAAT.breed, PLAAT.hoog], VERF.plaat, 1),
      opKop(maat, false, [0, achterplaatY(maat) - PLAAT.hoog / 2], [PLAAT.breed, PLAAT.hoog], VERF.plaat, 1),
    ] : []),
  ];
}

/** Kieren van de deuren, handgrepen, spiegels en ruitenwissers; alleen van dichtbij te zien. */
export function bouwKleinwerk(maat: Automaat): Vorm[] {
  const { stijlen, kap: [begin], lijn, ruitTot, wiel, vooras } = maat;
  const eersteDeur = Math.max(vooras + wiel + 0.16, begin + 0.12);
  const naden = [eersteDeur, ...stijlen, ruitTot - 0.05];
  const streep = (kant: number, z: number, y: number, hoog: number, lang: number, stijl: Verf, dik = 0.008) =>
    doos([dik, hoog, lang], [kant * (halfOp(maat, z, y + hoog / 2) + dik / 2 - 0.004), y, z], stijl);
  const wiper = (x: number) => doos([0.5, 0.012, 0.012], [x, opLijn(lijn, begin) + 0.045, begin - 0.02], VERF.kier);
  return [-1, 1].flatMap((kant) => [
    // Een naad in stukjes volgt de bolle zijkant.
    ...naden.flatMap((z) => [0.3, 0.42, 0.54, 0.66, 0.78].filter((y) => y + 0.12 < opLijn(lijn, z))
      .map((y) => streep(kant, z, y, 0.12, 0.01, VERF.kier))),
    ...naden.slice(1).map((z) => streep(kant, z - 0.16, opLijn(lijn, z) - 0.17, 0.026, 0.17, LAK, 0.03)),
    zacht([0.17, 0.13, 0.09], [kant * (maat.breed / 2 + 0.01), opLijn(lijn, begin) - 0.01, begin + 0.42], LAK, 0.035),
    doos([0.14, 0.1, 0.004], [kant * (maat.breed / 2 + 0.01), opLijn(lijn, begin) + 0.005, begin + 0.468], VERF.glas),
  ]).concat(wiper(-0.35), wiper(0.25));
}
