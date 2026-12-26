import { feestdag } from '@/lib/tijd/feestdagen';
import { HAARKLEUREN, HUIDEN, kleuren, OOGKLEUREN } from './kleuren';
import { kiesAccessoires, kiesKleding, PALETTEN, uit, weeg, type Toeval } from './outfit';
import { GEZICHTSVORMEN, type Uiterlijk } from './uiterlijk';

type Lijf = Uiterlijk['lijf'];
type Leeftijd = Lijf['leeftijd'];
type Haarsoort = Uiterlijk['haar']['soort'];

export interface Wensen {
  /** Zonder opgave telt de dag van vandaag. */
  feest?: 'kerst' | 'koningsdag' | null;
  /** Koud genoeg voor een dikke jas, sjaal en muts. */
  koud?: boolean;
  leeftijd?: Leeftijd;
}

const tussen = (toeval: Toeval, [van, tot]: readonly [number, number]) => van + toeval() * (tot - van);

const LENGTE: Record<Leeftijd, readonly [number, number]> = {
  kind: [1.08, 1.45],
  tiener: [1.52, 1.84],
  volwassen: [1.58, 1.93],
  oud: [1.52, 1.82],
};
const BOUW: Record<Leeftijd, readonly [number, number]> = {
  kind: [0.1, 0.55],
  tiener: [0, 0.6],
  volwassen: [0, 0.7],
  oud: [0.1, 0.8],
};

function kiesLijf(toeval: Toeval, wens?: Leeftijd): Lijf {
  const leeftijd = wens ?? weeg(toeval, { volwassen: 68, tiener: 14, oud: 12, kind: 6 });
  const vorm = (toeval() < 0.5 ? 0.15 : 0.88) + tussen(toeval, [-0.12, 0.12]);
  const volwassen = leeftijd === 'volwassen' || leeftijd === 'oud';
  return {
    leeftijd,
    vorm,
    // Twee keer gooien: de meesten zijn ongeveer gemiddeld, en af en toe is iemand echt lang of klein.
    lengte: (tussen(toeval, LENGTE[leeftijd]) + tussen(toeval, LENGTE[leeftijd])) / 2 + (leeftijd === 'kind' ? 0 : (0.5 - vorm) * 0.12),
    bouw: Math.min(1, tussen(toeval, BOUW[leeftijd]) + (volwassen && toeval() < 0.22 ? 0.35 : 0)),
  };
}

/** Haarkleur die bij de huid past, met af en toe een geverfde kop; ouderen worden grijs. */
function kiesHaarkleur(toeval: Toeval, huid: number, leeftijd: Leeftijd): string {
  if (leeftijd === 'oud') return uit(toeval, kleuren(HAARKLEUREN, 'Grijs', 'Wit'));
  if (leeftijd !== 'kind' && toeval() < 0.04) return uit(toeval, kleuren(HAARKLEUREN, 'Roze', 'Blauw', 'Koper'));
  if (huid >= 4) return uit(toeval, kleuren(HAARKLEUREN, 'Zwart', 'Donkerbruin'));
  return uit(toeval, HAARKLEUREN.slice(0, 8)).kleur;
}

const KORT_HAAR = { kort: 30, scheiding: 26, opgeschoren: 24, krullen: 10, kaal: 7, knot: 3 };
const LANG_HAAR = { lang: 20, golvend: 14, bob: 16, staart: 18, dubbeleknot: 2, knot: 12, krullen: 10, vlechten: 4, kort: 6 };
const KROES_KORT = { opgeschoren: 44, afro: 18, krullen: 18, dreads: 8, kaal: 12 };
const KROES_LANG = { krullen: 34, afro: 22, vlechten: 14, dreads: 12, knot: 15, dubbeleknot: 4, staart: 8 };

function kiesHaar(toeval: Toeval, huid: number, { leeftijd, vorm }: Lijf): Uiterlijk['haar'] {
  const vrouwelijk = vorm > 0.5;
  const kroes = huid >= 6;
  let soort = weeg<Haarsoort>(toeval, vrouwelijk ? (kroes ? KROES_LANG : LANG_HAAR) : kroes ? KROES_KORT : KORT_HAAR);
  if (vrouwelijk && leeftijd !== 'kind' && huid >= 2 && toeval() < 0.13) soort = 'hoofddoek';
  if (leeftijd === 'kind' && soort === 'kaal') soort = 'kort';
  const metBaard = !vrouwelijk && (leeftijd === 'volwassen' || leeftijd === 'oud');
  return {
    soort,
    kleur: kiesHaarkleur(toeval, huid, leeftijd),
    baard: metBaard ? weeg(toeval, { geen: 46, stoppels: 24, kort: 16, vol: 8, snor: 6 }) : 'geen',
  };
}

const ORANJE = '#f06a00';
/** Hoeveel mensen iets feestelijks dragen. */
const MEEDOEN = { kerst: 0.03, koningsdag: 0.4 } as const;

/** Een kerstmuts, of iets oranjes. */
function verkleed({ kleding, accessoires }: Uiterlijk, feest: 'kerst' | 'koningsdag', toeval: Toeval) {
  if (feest === 'kerst') {
    accessoires.hoed = { soort: 'kerstmuts', kleur: '#c4142b' };
    return;
  }
  if (kleding.jas.soort === 'geen') kleding.boven = { ...kleding.boven, kleur: ORANJE, patroon: 'effen' };
  else kleding.jas.kleur = ORANJE;
  if (toeval() < 0.35) accessoires.sjaal = ORANJE;
}

/** Een geloofwaardige reiziger. Hetzelfde toeval geeft altijd dezelfde persoon. */
export function willekeurigUiterlijk(toeval: Toeval, wensen: Wensen = {}): Uiterlijk {
  const { feest = feestdag(Date.now()), koud = false, leeftijd } = wensen;
  const lijf = kiesLijf(toeval, leeftijd);
  const huid = Math.floor(toeval() * HUIDEN.length);
  const haar = kiesHaar(toeval, huid, lijf);
  const palet = uit(toeval, PALETTEN);
  const bedekt = haar.soort === 'hoofddoek';
  const ogen = huid >= 4 ? OOGKLEUREN.slice(0, 2) : OOGKLEUREN;
  const uiterlijk: Uiterlijk = {
    versie: 1,
    lijf,
    gezicht: { vorm: uit(toeval, GEZICHTSVORMEN), huid: HUIDEN[huid]!.kleur, ogen: uit(toeval, ogen).kleur },
    haar,
    kleding: kiesKleding(toeval, lijf, bedekt, { koud }, palet),
    accessoires: kiesAccessoires(toeval, lijf, { koud }, palet),
  };
  if (bedekt) uiterlijk.accessoires.hoed.soort = 'geen';
  if (feest && !bedekt && toeval() < MEEDOEN[feest]) verkleed(uiterlijk, feest, toeval);
  return uiterlijk;
}
