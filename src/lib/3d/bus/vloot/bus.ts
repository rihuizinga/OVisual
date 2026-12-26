import type { Haltevertrek } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import { naarBus, naarWereld } from '../binnen/ligging';
import { isInBus, maakBusdeel, zakt, type Buszitplek, type Deelstand } from '../binnen/loopdeel';
import { zittersIn } from '../binnen/mensen';
import { bouwBus, type Busvormen } from '../model/bouwBus';
import { BINNEN, DEUREN, HALF } from '../model/maten';
import { maakBusrit, type Busgebeurtenis, type Busstand, type Omstandigheid } from '../rit/busrit';
import type { Lijnweg } from '../rit/lijnen';
import { standOp, type Busweg } from '../weg/busweg';
import type { Snelheidskaart } from '../weg/snelheid';
import type { Kruising } from './oversteken';

/** Zo ver moet een deur open zijn voor je erdoor kunt. */
const OPEN = 0.92;
/** Hoogte van een gewone stoep boven de weg, als we de grond bij een halte nog niet kennen. */
const STOEP_M = 0.07;
const [KNIPPER_S, KNIPPER_VOORAF_M] = [0.7, 16];

/** Een weg met alles wat we er één keer over uitrekenen; bussen op hetzelfde perron delen hem. */
export interface Rijweg {
  weg: Busweg;
  kaart: Snelheidskaart;
  kruisingen: readonly Kruising[];
  /** Halten na het busstation waar hij in onze wereld stopt. */
  verder: readonly string[];
}

export interface Busopzet {
  vertrek: Haltevertrek;
  rijweg: Rijweg;
  lijn: Lijnweg;
  vormen: Busvormen;
  navigatie: RustigeNavigatie;
  bij: (wat: Busgebeurtenis, plek: Plaats) => void;
}

/** Rechts als de weg zo een bocht naar rechts maakt, of als hij bij een halte stopt; links als hij wegrijdt. */
function knipperkant(weg: Busweg, langs: number, stop: number | undefined, rijdt: boolean, vertrekt: boolean): 'links' | 'rechts' | null {
  if (!rijdt) return vertrekt ? 'links' : null;
  if (stop !== undefined && stop - langs < KNIPPER_VOORAF_M) return 'rechts';
  const [hier, straks] = [weg.plekOp(langs), weg.plekOp(langs + KNIPPER_VOORAF_M)];
  const bocht = Math.atan2(hier.dx * straks.dz - hier.dz * straks.dx, hier.dx * straks.dx + hier.dz * straks.dz);
  return Math.abs(bocht) < 0.6 ? null : bocht > 0 ? 'rechts' : 'links';
}

type Toestand = Readonly<Busstand>;
type Busstandplek = Stand & { stuur: number };

/** Zet het beeld van de bus zoals de rit het zegt: plek, wielen, deuren, lampen en schermen. */
function maakBeeld({ vertrek, rijweg: { weg, verder }, lijn, vormen }: Busopzet, rit: Toestand) {
  const beeld = bouwBus(vormen);
  let tijd = 0;
  /** `vorig` is hoe hard hij net nog reed: zakt dat, dan remt hij. */
  function toon(sec: number, stand: Busstandplek, vorig: number, stopt: boolean) {
    const { langs, snel, stop, fase, deuren, kniel, vertrekt } = rit;
    const rijdt = fase === 'rijdt';
    tijd += sec;
    beeld.zetOp(stand);
    beeld.rol(langs, stand.stuur);
    beeld.zetDeuren([deuren, deuren]);
    beeld.kniel(kniel);
    const kant = knipperkant(weg, langs, weg.stops[stop], rijdt, vertrekt);
    const aan = tijd % KNIPPER_S < KNIPPER_S / 2;
    beeld.zetLamp('links', Number(aan && kant === 'links'));
    beeld.zetLamp('rechts', Number(aan && kant === 'rechts'));
    beeld.zetLamp('remmen', Number(!rijdt || snel < vorig - 0.001));
    const volgende = rijdt && stop === 0 ? 'Station Delft' : (verder[Math.max(0, stop - Number(rijdt))] ?? lijn.volgende);
    beeld.toon({ lijn: vertrek.lijn, bestemming: vertrek.bestemming, volgende, stopt });
  }
  return { beeld, toon };
}

/** Staat hij stil, dan hoort de bus bij de vloeren van de wereld en kun je erin en eruit. */
function maakVloerplek(navigatie: RustigeNavigatie, rit: Toestand, opties: Pick<Deelstand, 'naam' | 'open' | 'bezet'>) {
  let haalWeg: (() => void) | null = null;
  let zitplekken: readonly Buszitplek[] = [];
  return {
    ligt: () => haalWeg !== null,
    zitplekken: () => zitplekken,
    leg(stand: Stand) {
      const plek = naarWereld(stand, { x: HALF + 0.7, y: STOEP_M, z: (DEUREN[0]!.van + DEUREN[0]!.tot) / 2 });
      const buiten = navigatie.vloerBij(plek);
      const stoep = buiten ? buiten.hoogte(plek.x, plek.z) - stand.y : STOEP_M;
      const deel = maakBusdeel(stand, { ...opties, kniel: () => rit.kniel, stoep });
      [haalWeg, zitplekken] = [navigatie.voegToe(deel), deel.zitplekken];
    },
    haalWeg() {
      haalWeg?.();
      haalWeg = null;
    },
  };
}

/** Sta je in een deur? Dan kan die niet dicht. */
function staatInDeur(stand: Stand, plek: Plaats): boolean {
  const { x, y, z } = naarBus(stand, plek);
  return x > BINNEN - 0.22 && x < HALF + 0.35 && y > -0.2 && y < 1 && DEUREN.some(({ van, tot }) => z > van && z < tot);
}

/** Eén bus in de wereld: het beeld, de vloer waar je op loopt en de rit die hij rijdt. */
export function maakBus(opzet: Busopzet, nu: number) {
  const { vertrek, rijweg, lijn, navigatie, bij } = opzet;
  const { weg, kaart } = rijweg;
  const { stand: rit, stap } = maakBusrit(weg, kaart, Date.parse(vertrek.verwacht), nu,
    (wat) => bij(wat, naarWereld(stand, { x: HALF, y: 1, z: 1.3 })));
  let [stand, stopt] = [standOp(weg, rit.langs), false];
  const zitters = zittersIn(vertrek.rit, nu);
  const bezet = new Set(zitters.map(({ stoel }) => stoel));
  const open = () => rit.fase === 'staat' && rit.deuren >= OPEN && !rit.vertrekt;
  const vloer = maakVloerplek(navigatie, rit, { naam: `bus-${vertrek.rit}`, open, bezet });
  const { beeld, toon } = maakBeeld(opzet, rit);

  if (rit.fase === 'staat') vloer.leg(stand);
  toon(0, stand, 0, false);
  return {
    vertrek, lijn, rijweg, beeld, zitters, bezet, rit, open,
    stand: (): Stand => stand,
    zitplekken: vloer.zitplekken,
    /** Rijdt hij, dan loop je over zijn eigen vloer; anders over die van de wereld. */
    los: () => !vloer.ligt(),
    binnen: (plek: Plaats) => isInBus(naarBus(stand, plek)),
    inDeur: (plek: Plaats) => staatInDeur(stand, plek),
    drukStop: () => void (stopt = true),
    stopt: () => stopt,
    /** Rijdt een stukje verder. Geeft hoe iemand die erin staat meegaat. */
    ververs(sec: number, nu: number, om: Omstandigheid) {
      const [was, { kniel, snel, fase }] = [stand, { ...rit }];
      stap(sec, nu, om);
      stand = standOp(weg, rit.langs);
      if (rit.fase !== fase) {
        if (rit.fase === 'staat') vloer.leg(stand);
        else vloer.haalWeg();
        stopt = false;
      }
      toon(sec, stand, snel, stopt);
      return (ik: Plaats): { plaats: Plaats; draai: number } => {
        const plek = naarBus(was, ik);
        const y = plek.y + zakt(plek.x, kniel) - zakt(plek.x, rit.kniel);
        return { plaats: naarWereld(stand, { ...plek, y }), draai: stand.hoek - was.hoek };
      };
    },
    opruimen() {
      vloer.haalWeg();
      beeld.opruimen();
    },
  };
}

export type RijdendeBus = ReturnType<typeof maakBus>;
