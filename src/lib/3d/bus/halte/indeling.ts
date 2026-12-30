import type { Punt } from '../../spoor/spoorpad';
import { OPEN } from '../../navigatie/vloeren/open';
import type { Hindernis, Plaats, Stand, Vloer, Zitplek } from '../../wereld/typen';
import type { Busstelsel } from '../stelsel';
import type { Busstationskaart, Perronkaart } from './delft';

/** De maten op elk perron, `langs` vanaf het perron en `opzij` vanaf de stoeprand. Gemeten op de kaart, behalve de maat van de abri. */
export const MATEN = {
  paal: { langs: 2.41, opzij: 1.83 },
  scherm: { langs: -0.02, opzij: 1.83 },
  abri: { langs: -3.75, opzij: 1.7, lang: 4.4, diep: 1.05 },
  /** Hier ligt de tegel waar de voordeur van de bus hoort te stoppen. */
  voordeur: 1.32,
} as const;

/** Zo ver naast de voordeur wacht je. */
const NAAST_DEUR_M = 0.75;

/** De maten voor dit perron. Ligt het links van de tram, dan ligt alles in spiegelbeeld. */
export function matenVan({ tram }: Pick<Busstationskaart, 'tram'>, { eigen = {} }: Pick<Perronkaart, 'eigen'>) {
  const kant = tram?.links ? -1 : 1;
  const keer = <T extends { langs: number }>(plek: T) => ({ ...plek, langs: plek.langs * kant });
  const { paal, scherm, abri, voordeur } = MATEN;
  return {
    kant, voordeur: voordeur * kant, naastDeur: (eigen.naastDeur ?? NAAST_DEUR_M) * kant,
    paal: keer({ ...paal, ...eigen.paal }), scherm: keer({ ...scherm, ...eigen.scherm }),
    abri: eigen.abri === null ? null : keer({ ...abri, ...eigen.abri }),
  };
}

/** De oversteek loopt vlak voor de neus van de bus langs, van kop naar kop. De vorige kop ligt iets verder terug; daar is hij smaller. */
const OVERSTEEK = { van: 2.9, tot: 4.6, totVorig: 5.2 } as const;
/** Zo diep ligt de rijbaan onder de stoep, net als overal op straat. */
const RIJBAAN_Y = -0.07;
/** Zo ver loopt de oversteek onder de stoep door, zodat er geen kier is. */
const OVER_STOEP_M = 0.6;
/** De stoep ten westen van het busplein. */
const WESTRAND = 30.4;
const PERRON_BREED = 2.5;

export type Oversteekvraag = (oversteek: string) => boolean;

/** Rechthoekig ding op een perron, met `langs` en `opzij` als midden. */
function blok({ naar }: Busstelsel, langs: number, opzij: number, lang: number, breed: number): Punt[] {
  const [l, b] = [lang / 2, breed / 2];
  return [naar(langs - l, opzij - b), naar(langs + l, opzij - b), naar(langs + l, opzij + b), naar(langs - l, opzij + b)];
}

function oversteekVan({ naar }: Busstelsel, perrons: readonly Perronkaart[], i: number): Punt[] {
  const { langs, rand } = perrons[i]!;
  const vorig = perrons[i - 1];
  const west = (vorig ? vorig.rand + PERRON_BREED : WESTRAND) - OVER_STOEP_M;
  const [van, tot, oost] = [langs + OVERSTEEK.van, langs + OVERSTEEK.tot, rand + OVER_STOEP_M];
  return [naar(van, west), naar(vorig ? vorig.langs + OVERSTEEK.totVorig : tot, west), naar(tot, oost), naar(van, oost)];
}

/** Een haar lager dan de oversteek, zodat die voorgaat. */
const BAAN_Y = RIJBAAN_Y - 0.005;

/**
 * Perrons, oversteken en de busbanen ertussen als vloer. Een route gaat over de oversteek en wacht daar op de bus; zelf mag je overal
 * lopen, fietsen en rijden.
 */
export function busvloeren(kaart: Busstationskaart, stelsel: Busstelsel, vrij: Oversteekvraag = () => true): Vloer[] {
  const perrons = kaart.perrons.map(({ letter, vlak }): Vloer =>
    ({ id: `stoep:busperron-${letter}`, soort: 'straat', laag: 'steen', hoogte: () => 0, vlak: vlak.map(([l, o]) => stelsel.naar(l, o)) }));
  if (kaart.tram) return perrons.filter(({ vlak }) => vlak.length > 0);
  const banen = busbanen(kaart, stelsel);
  return kaart.perrons.flatMap(({ letter }, i): Vloer[] => [
    perrons[i]!,
    { id: `${OPEN}busbaan-${letter}`, soort: 'straat', laag: 'asfalt', hoogte: () => BAAN_Y, vlak: banen[i]! },
    {
      id: `busoversteek-${letter}`, soort: 'straat', laag: 'asfalt', hoogte: () => RIJBAAN_Y, vlak: oversteekVan(stelsel, kaart.perrons, i),
      open: () => vrij(`busoversteek-${letter}`), wachtbaar: true,
    },
  ]);
}

/** Een bus van twaalf meter, met wat ruimte. */
const BAAN = { achter: 16, voor: 7 } as const;

/** Hier staan en rijden bussen. De kaart kent er looppaden dwars overheen; die vervallen, want wij hebben eigen oversteken. */
export const busbanen = ({ perrons }: Busstationskaart, { naar }: Busstelsel): Punt[][] =>
  perrons.map(({ langs, rand }, i) => {
    const west = i > 0 ? perrons[i - 1]!.rand + PERRON_BREED : WESTRAND;
    const [achter, voor] = [langs - BAAN.achter, langs + BAAN.voor];
    return [naar(achter, west), naar(voor, west), naar(voor, rand), naar(achter, rand)];
  });

/** Palen, schermen en abri's. De open kant van een abri blijft vrij, zodat je erin kunt schuilen. */
export function bushindernissen(kaart: Busstationskaart, stelsel: Busstelsel): Hindernis[] {
  return kaart.perrons.flatMap((perron) => {
    const [{ langs, rand }, { paal, scherm, abri }] = [perron, matenVan(kaart, perron)];
    const palen = [
      { vlak: blok(stelsel, langs + paal.langs, rand + paal.opzij, 0.14, 0.14), van: 0, tot: 3 },
      { vlak: blok(stelsel, langs + scherm.langs, rand + scherm.opzij, 0.16, 0.16), van: 0, tot: 3 },
    ];
    if (!abri) return palen;
    const [midden, achter] = [langs + abri.langs, rand + abri.opzij + abri.diep / 2];
    return [
      ...palen,
      { vlak: blok(stelsel, midden, achter - 0.3, 2.2, 0.55), van: 0, tot: 1 },
      { vlak: blok(stelsel, midden, achter, abri.lang, 0.08), van: 0, tot: 2.4 },
      ...[-1, 1].map((kant) => ({
        vlak: blok(stelsel, midden + (kant * abri.lang) / 2, achter - 0.35, 0.08, 0.7), van: 0, tot: 2.4,
      })),
    ];
  });
}

export interface Bushalte {
  soort: 'bus' | 'tram';
  letter: string;
  lijnen: readonly string[];
  /** Waar je wacht: naast de voordeur, met je gezicht naar het scherm en naar waar de bus vandaan komt. */
  wacht: Stand;
  /** Midden van de voorkant van een bus die hier staat, op de rijbaan. */
  neus: Plaats;
  /** Kijkrichting van die bus. */
  hoek: number;
}

/** Vrije ruimte tussen de bus en de stoeprand, en de halve breedte van een bus. */
const [KIER_M, HALF_M] = [0.12, 1.275];
/** Van de voorkant tot het midden van de voordeur. */
export const NEUS_TOT_DEUR = 1.35;

export function bushaltes({ perrons, tram }: Busstationskaart, { naar, hoek }: Busstelsel): Bushalte[] {
  const heen = tram?.links ? hoek + Math.PI : hoek;
  return perrons.map((perron) => {
    const [{ letter, langs, rand, lijnen }, { kant, voordeur, naastDeur }] = [perron, matenVan({ tram }, perron)];
    const [wx, wz] = naar(langs + voordeur + naastDeur, rand + 1);
    const [nx, nz] = naar(langs + voordeur + kant * (tram?.naarDeur ?? NEUS_TOT_DEUR), rand - KIER_M - HALF_M);
    return {
      soort: tram ? 'tram' : 'bus', letter, lijnen, hoek: heen,
      wacht: { x: wx, y: 0, z: wz, hoek: heen + kant * Math.PI * 0.93 },
      neus: { x: nx, y: RIJBAAN_Y, z: nz },
    };
  });
}

/** Drie plekken op het bankje in elke abri. */
export function buszitplekken({ perrons, tram }: Busstationskaart, { naar, hoek }: Busstelsel): Zitplek[] {
  return perrons.flatMap((perron) => {
    const { abri } = matenVan({ tram }, perron);
    return !abri ? [] : [-0.7, 0, 0.7].map((langs, i) => {
      const [x, z] = naar(perron.langs + abri.langs + langs, perron.rand + abri.opzij + 0.22);
      return { id: `abri-${perron.letter}-${i}`, x, y: 0, z, hoek: hoek - Math.PI / 2 };
    });
  });
}
