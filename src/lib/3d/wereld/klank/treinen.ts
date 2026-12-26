import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Lusbron, Ruimte } from '@/lib/3d/geluid/typen';
import type { verbindWereld } from '@/lib/3d/geluid/wereldgeluid';
import type { Haltegebeurtenis } from '@/lib/3d/trein/halte/haltegeluid';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Plaats } from '@/lib/3d/wereld/typen';

/** Verder weg hoor je een treindeur niet meer. */
const DEUR_M = 25;
/** Zoveel hoger sta je op een andere verdieping dan de trein. */
const VERDIEPING_M = 4;
/** Wat er door de vloer en de trapgaten komt van een trein in de tunnel. */
const VAN_BENEDEN: Partial<Record<Ruimte, number>> = { hal: 0.22, buiten: 0.03 };
/** Zachter dan dit laten we een deur of fluitje weg. */
const HOORBAAR = 0.1;

type Mijn = Pick<Haltetrein, 'rit' | 'snelheid'> & { trein: { deuren: { readonly dicht: boolean } } };

/** Ook een trein tussen twee stations klinkt zo. */
type Klinkend = Pick<Haltetrein, 'familie' | 'kop' | 'staart' | 'snelheid' | 'ikBinnen'> &
  { trein: Pick<Haltetrein['trein'], 'bijGebeurtenis'> };

interface Omgeving {
  geluid: Pick<Geluid, 'speel' | 'voegToe' | 'voegTreinToe'>;
  /** Alles wat je in een trein aanraakt. */
  bediening: ReturnType<typeof verbindWereld>['trein'];
  ik: () => Plaats;
  ruimte: () => Ruimte;
  /** Liggen de perrons onder de grond? */
  inTunnel: boolean;
  /** De trein waar je in bent. */
  mijn: () => Mijn | null;
}

/** Laat de treinen langs het perron horen: buiten het rijden, remmen en de deuren, binnen de ventilatie en alles wat je aanraakt. */
export function maakTreinklank({ geluid, bediening, ik, ruimte, inTunnel, mijn }: Omgeving) {
  let binnen: { rit: string; weg: () => void } | null = null;
  const doorlaat = ({ y }: Plaats) => (inTunnel && ik().y > y + VERDIEPING_M ? VAN_BENEDEN[ruimte()] ?? 1 : 1);

  /** Ventilatie en trillen horen bij de trein waar je in bent. */
  function volgInterieur(trein: Mijn | null) {
    if (binnen?.rit === trein?.rit) return;
    binnen?.weg();
    binnen = trein && { rit: trein.rit, weg: geluid.voegToe({ soort: 'interieur', sterkte: trein.snelheid } satisfies Lusbron) };
  }

  return {
    /** Een trein die eraan komt. Geeft terug hoe je hem weghaalt als hij weg is. */
    trein(trein: Klinkend) {
      const { familie, kop, staart, snelheid } = trein;
      const weg = [
        geluid.voegTreinToe({ familie, kop, staart, snelheid, doorlaat: () => doorlaat(kop()) }),
        bediening(trein.trein, () => trein.ikBinnen),
      ];
      return () => weg.forEach((stop) => stop());
    },
    /** Een deur of het fluitje. Een lange trein heeft veel deuren: alleen die bij jou in de buurt klinken. */
    halte(wat: Haltegebeurtenis, plek: Plaats, rit: string) {
      const { x, z } = ik();
      if (doorlaat(plek) < HOORBAAR || (wat !== 'fluitje' && Math.hypot(plek.x - x, plek.z - z) > DEUR_M)) return;
      // De conducteur staat op het perron; de deuren van je eigen trein hoor je van binnen.
      geluid.speel(wat, plek, wat !== 'fluitje' && mijn()?.rit === rit ? 'trein' : 'station');
    },
    /** Staan de deuren open, dan hoor je binnen het perron. */
    deurenOpen: () => mijn()?.trein.deuren.dicht === false,
    ververs: () => volgInterieur(mijn()),
    opruimen: () => volgInterieur(null),
  };
}
