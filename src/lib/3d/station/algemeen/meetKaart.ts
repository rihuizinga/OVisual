import type { Plattegrond } from '@/services/ov/types';
import { hoogteVanPerron, vloerenVanPlattegrond, type Stationsvloeren } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie, PERRON_Y, type Projectie } from '../../spoor/wereld';
import type { Vloer } from '../../wereld/typen';
import { maakStelsel, rechthoek, type Stelsel } from '../basis/stelsel';
import { zetOpSpoor } from './bron/opSpoor';
import { verdeelSporen } from './bron/spoornummers';
import { herstelPaden, sluitTrappenAan } from './bron/trapherstel';
import { legBordessen, vulPerronsAan } from './perron/aanvullen';
import { metOmtrek } from './helling/helling';
import { lengteas } from '../vorm';
import { isTrein } from '../../navigatie/vloeren/vloerenVanPlattegrond';
import type { Kopgebouw } from './kophal/gebouw';
import type { Kopplan } from './kophal/kopvloer';
import { legKophal } from './kophal/legKophal';
import type { Voorhal } from './voorhal/voorhallen';

/** Kleinere vlakken op de kaart zijn randjes en losse stukjes, geen perron waar een trein stopt. */
export const PERRON_M2 = 300;

export interface Kaartperron {
  id: string;
  vloer: Vloer;
  sporen: string[];
  /** Klein vlak: wel vloer, maar geen perron waar iemand op een trein wacht. */
  klein: boolean;
}

export interface Stationskaart extends Stationsvloeren {
  naar: Projectie;
  stelsel: Stelsel;
  perronY: number;
  perrons: Kaartperron[];
  /** Waar een trein stopt, met het nummer op de borden. */
  stopplekken: readonly Stopplek[];
  /** Omtrek van elke kap op de kaart, in het stelsel van het station. */
  kappen: readonly Punt[][];
  /** Voeten van trappen die op de kaart te kort zijn en die we langer maakten. */
  verlengd: readonly Punt[];
  /** Hal voor de koppen van de perrons, bij een kopstation. */
  kopplan?: Kopplan | null;
}

export interface Stopplek {
  nummer: string;
  plek: Punt;
}

export function oppervlakte(vlak: readonly Punt[]): number {
  return Math.abs(vlak.reduce((som, a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    return som + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2);
}

/** Een stelsel dat met het grootste perron meeloopt. */
function richtOpSporen({ perrons }: Plattegrond, naar: Projectie): Stelsel | null {
  const vlakken = perrons.filter(isTrein).map(({ vlak }) => vlak.map(naar));
  const grootste = vlakken.toSorted((a, b) => oppervlakte(b) - oppervlakte(a))[0];
  if (!grootste) return null;
  const { richting: [x, z] } = lengteas(grootste);
  return maakStelsel([0, 0], z < 0 ? [-x, -z] : [x, z]);
}

/** Meet een station uit de kaart: loopvloeren, perrons met hun sporen en een stelsel dat met de sporen meeloopt. */
export function meetKaart(bron: Plattegrond, voorhal?: Voorhal, kophal?: Kopgebouw): Stationskaart | null {
  const naar = maakProjectie(bron.station);
  const stelsel = richtOpSporen(bron, naar);
  if (!stelsel) return null;
  const { plattegrond, verlengd } = herstelPaden(bron, naar, voorhal && { voorhal, stelsel });
  const alles = vloerenVanPlattegrond(plattegrond, naar);
  sluitTrappenAan(alles);
  if (voorhal?.achterhelling) {
    alles.vloeren = metOmtrek(alles.vloeren, voorhal.achterhelling.map((punt) => stelsel.naarWereld(...punt)));
  }
  const stopplekken = zetOpSpoor(plattegrond.nummers
    .filter(({ soort }) => soort === 'trein')
    .map(({ nummer, plek }) => ({ nummer, plek: naar([plek.lat, plek.lng]) })), alles.treinsporen);
  const vloeren = alles.vloeren.filter(({ soort }) => soort === 'perron');
  const sporen = verdeelSporen(vloeren.map(({ vlak }) => vlak), stopplekken, alles.treinsporen);
  const perrons = vloeren.map((vloer, i): Kaartperron =>
    ({ id: vloer.id, vloer, sporen: sporen[i]!, klein: oppervlakte(vloer.vlak) < PERRON_M2 }));
  const grootste = perrons.toSorted((a, b) => oppervlakte(b.vloer.vlak) - oppervlakte(a.vloer.vlak))[0];
  // Zonder perron of zonder weg ernaartoe is er geen samenhangend station te maken.
  if (!grootste || grootste.klein || alles.vloeren.length === perrons.length) return null;
  const kaart: Stationskaart = {
    ...alles,
    naar,
    stelsel,
    stopplekken,
    verlengd,
    kappen: plattegrond.kappen.map(({ vlak }) => vlak.map((punt) => stelsel.naarLokaal(naar(punt)))),
    perronY: alles.basis === 0 ? hoogteVanPerron(0) : alles.basis + PERRON_Y,
    perrons,
  };
  if (voorhal) {
    const { v, u } = voorhal.hal;
    const vlak = rechthoek(v[0], u[0], v[1], u[1]).map((punt) => stelsel.naarWereld(...punt));
    kaart.vloeren.push({ id: 'hal', soort: 'hal', vlak, hoogte: () => 0 });
  }
  vulPerronsAan(kaart);
  if (kophal) {
    kaart.kopplan = legKophal(kaart, kophal.voorhuis);
    // De eerste kap is het dak van de hal zelf. Dat bouwt `bouwKopgebouw`; op de perrons eronder komt geen tweede kap.
    if (kaart.kopplan) kaart.kappen = kaart.kappen.slice(1);
  }
  legBordessen(kaart, kaart.trappen);
  return kaart;
}
