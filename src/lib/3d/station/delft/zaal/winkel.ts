import { wandvlak } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis } from '../../../wereld/typen';

/** Fiets & Service: de winkel in de stalling, waar je ook je banden oppompt. Plek van de deur naar foto's, de diepte is geschat. */
export const GRACHTHOEK: Punt = [35, 81.9];
/** De ronde glazen pui, van de gracht naar de rekken. De deur zit in het rechte stuk. */
export const PUI: readonly Punt[] = [GRACHTHOEK, [20, 85.6], [18.6, 86.2], [17.6, 87.2], [17.1, 88.4], [17, 89.8]];
/** De achterwand, van de gracht naar de rekken. */
export const ACHTER: readonly [Punt, Punt] = [[35, 95], [17, 95]];

const [HOEK, KNIK] = [PUI[0]!, PUI[1]!];
const LANG = Math.hypot(KNIK[0] - HOEK[0], KNIK[1] - HOEK[1]);
/** Punt op het rechte stuk, `m` meter vanaf de bocht en `in_` meter de winkel in. */
function opPui(m: number, in_ = 0): Punt {
  const [dv, du] = [(HOEK[0] - KNIK[0]) / LANG, (HOEK[1] - KNIK[1]) / LANG];
  return [KNIK[0] + dv * m - du * in_, KNIK[1] + du * m + dv * in_];
}

/** Twee glazen deuren die naar binnen openstaan: van en tot, vanaf de bocht. */
const DEUR_M = [0.35, 2.45] as const;
export const DEUR: readonly [Punt, Punt] = [opPui(DEUR_M[0]), opPui(DEUR_M[1])];
export const DEURBLADEN = DEUR_M.map((m): [Punt, Punt] => [opPui(m), opPui(m, 1)]);
/** Vaste ruiten, met de deur ertussenuit. */
export const RUITEN: readonly (readonly [Punt, Punt])[] = [
  [HOEK, DEUR[1]], [DEUR[0], KNIK], ...PUI.slice(2).map((punt, i): [Punt, Punt] => [PUI[i + 1]!, punt]),
];

/** Midden, breedte langs v en diepte langs u. */
export const TOONBANK = { plek: [26, 90.6] as Punt, breed: 3.6, diep: 0.8, hoog: 1.05 };
/** Langs de achterwand hangt links de waar en is rechts de werkplaats. */
export const HAAKWAND = { van: 17.3, tot: 28, hoog: 2.3, diep: 0.4 };
export const WERKBANK = { van: 29, tot: 34.8, u: 94.45, diep: 0.8, hoog: 0.92 };
export const KASTEN = [{ v: 21, u: 91.9, breed: 3.2, diep: 0.8 }] as const;
/** Hier hangt een fiets waaraan gewerkt wordt. */
export const STANDAARDS: readonly Punt[] = [[30.2, 92], [32.9, 92]];
/** De kaart met vaste prijzen, naast de toonbank en in het zicht van de deur. */
export const KAART: Punt = [23.4, 89.6];

const LAK = ['#20262b', '#6f8f86', '#2e4a63', '#b23a2e', '#d8d4c8', '#4c5d44', '#1f7fa8', '#8a5a44'];
const SOORT = ['stadsfiets', 'stadsfiets', 'moederfiets', 'sportfiets', 'stadsfiets', 'vouwfiets'] as const;
/** Hoogte van de pui op deze plek, langs u. */
const puiU = (v: number) => HOEK[1] + ((HOEK[0] - v) * (KNIK[1] - HOEK[1])) / (HOEK[0] - KNIK[0]);

/** Fietsen in de winkel: te koop achter het raam, klaar om op te halen langs de zijwand, en twee in een standaard. */
export const WINKELFIETSEN = [
  ...Array.from({ length: 13 }, (_, i) => ({ v: 26 + i * 0.62, u: puiU(26 + i * 0.62) + 1.15, y: 0, dwars: true })),
  ...Array.from({ length: 5 }, (_, i) => ({ v: 33.85, u: 87.7 + i * 0.6, y: 0, dwars: false })),
  ...STANDAARDS.map(([v, u]) => ({ v, u, y: 0.55, dwars: false })),
].map((plek, i) => ({ ...plek, id: `winkel ${i + 1}`, type: SOORT[i % SOORT.length]!, kleur: LAK[(i * 3) % LAK.length]! }));

/** Waar je niet doorheen loopt, in de maten van de zaal. */
export function winkelvakken(naarZaal: (punt: Punt) => Punt, hoog: number): Hindernis[] {
  const wand = ([a, b]: readonly [Punt, Punt], dik = 0.16) => wandvlak({ van: naarZaal(a), tot: naarZaal(b) }, dik, hoog);
  const blok = (v1: number, u1: number, v2: number, u2: number, tot: number): Hindernis => (
    { vlak: [[v1, u1], [v2, u1], [v2, u2], [v1, u2]].map(([v, u]) => naarZaal([v!, u!])), van: 0, tot });
  const { plek: [v, u], breed, diep } = TOONBANK;
  return [
    ...[...RUITEN, ...DEURBLADEN].map((stuk) => wand(stuk)), wand([PUI.at(-1)!, ACHTER[1]], 0.12),
    blok(v - breed / 2, u - diep / 2, v + breed / 2, u + diep / 2, 1.05),
    blok(HAAKWAND.van, ACHTER[0][1] - HAAKWAND.diep, HAAKWAND.tot + 0.9, ACHTER[0][1], 2.4),
    blok(WERKBANK.van, WERKBANK.u - WERKBANK.diep / 2, WERKBANK.tot, ACHTER[0][1], 2.1),
    ...KASTEN.map((kast) => blok(kast.v - kast.breed / 2, kast.u - kast.diep / 2, kast.v + kast.breed / 2, kast.u + kast.diep / 2, 1.5)),
    ...STANDAARDS.map((plek) => blok(plek[0] - 0.35, plek[1] + 0.15, plek[0] + 0.35, plek[1] + 0.7, 1.8)),
    blok(KAART[0] - 0.36, KAART[1] - 0.18, KAART[0] + 0.36, KAART[1] + 0.18, 1.7),
  ];
}
