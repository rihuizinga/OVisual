import type { Coordinaat } from '@/services/ov/types';
import { dichtstOpLijn, type Punt } from '../../spoor/spoorpad';
import type { Busstationskaart, Eigenplek } from '../halte/delft';
import { MATEN } from '../halte/indeling';
import { maakBusstelsel, type Busstelsel } from '../stelsel';
import { alleDeuren } from './maten';
import { TRAMHALTES } from './weg';

interface Tramperron {
  letter: string;
  /** De perronrand, met het perron rechts als je van het eerste naar het tweede punt kijkt. */
  rand: readonly [Punt, Punt];
  /** Leeg als een ander perron deze vloer al legt. */
  vlak: readonly Punt[];
  /** Rijdt de tram andersom, dan ligt het perron links van hem. */
  links?: true;
  eigen: Eigenplek;
  lijnen: readonly string[];
}

/**
 * De tramperrons op de Westvest, uit de Basisregistratie Grootschalige Topografie van 26 december 2026. De letters en lijnen komen
 * uit de dienstregeling van die week. Waar de palen en abri's staan, is geschat.
 */
const PERRONS: readonly Tramperron[] = [
  {
    // Tussen de bomen en lantaarns past hier geen abri.
    letter: 'A', eigen: { abri: null }, lijnen: ['1', '19'], rand: [[36.08, -153.1], [76.84, -76.35]],
    vlak: [
      [36.08, -153.1], [33.56, -151.7], [36.86, -145.55], [39, -141.56], [75.06, -73.59], [76.84, -70.03], [79.21, -71.84], [76.84, -76.35],
      [47.41, -131.77],
    ],
  },
  {
    letter: 'B', eigen: { abri: { langs: -6.3, opzij: 1.7 } }, lijnen: ['1', '19'], rand: [[82.83, -79.5], [42.1, -156.27]],
    vlak: [
      [93.93, -58.28], [93.3, -62.01], [92.39, -65.69], [91.2, -69.28], [89.82, -72.64], [78.43, -95.17],
      [66.58, -117.88], [52.92, -143.22],
      [43.66, -159.98], [40.95, -164.61], [39.31, -167.07], [37.55, -169.31], [31.91, -175.18], [42.1, -156.27], [82.83, -79.5],
      [85.47, -74.72],
    ],
  },
  // De andere kant van hetzelfde eilandperron.
  {
    letter: 'C', rand: [[52.92, -143.22], [78.43, -95.17]], vlak: [], links: true, lijnen: ['19'],
    // Vlak naast de voordeur staat een boom: de paal komt ervoor, het scherm en jij erachter.
    eigen: { abri: null, paal: { langs: 3.2, opzij: 1.75 }, scherm: { langs: -1.1, opzij: 1.3 }, naastDeur: -0.42 },
  },
];

export interface Halteplaats {
  kaart: Busstationskaart;
  stelsel: Busstelsel;
}

/** De tramhalte als een klein busstation: hetzelfde bord, scherm en abri, met de maten van de tram. */
export const tramhaltes = ({ naam, midden }: Busstationskaart, station: Coordinaat): Halteplaats[] =>
  PERRONS.map(({ letter, rand: [van, naar], vlak, links, lijnen, eigen }) => {
    const stelsel = maakBusstelsel(midden, [naar[0] - van[0], naar[1] - van[1]], station);
    const eerste = alleDeuren(links ? -1 : 1)[0]!;
    const naarDeur = (eerste.van + eerste.tot) / 2;
    const neus = dichtstOpLijn([van, naar], TRAMHALTES[letter]!).langs + stelsel.terug(van).langs;
    const perron = {
      letter, lijnen, eigen, langs: neus - (naarDeur + MATEN.voordeur) * (links ? -1 : 1), rand: stelsel.terug(van).opzij,
      vlak: vlak.map((punt): Punt => {
        const { langs, opzij } = stelsel.terug(punt);
        return [langs, opzij];
      }),
    };
    const tram = { naarDeur, links };
    return { stelsel, kaart: { naam, midden, vooruit: [0, -1], perrons: [perron], tram } };
  });
