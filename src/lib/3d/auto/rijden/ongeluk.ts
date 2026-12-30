import type { RustigeNavigatie } from '../../navigatie';
import { PEILHOOGTE } from '../../omgeving/straat/typen';
import type { Houding, Plaats } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autowolkjes } from '../beeld/wolkjes';
import type { Autosoort } from '../typen';
import { wieRaakt } from './aanrijding';
import { maakDuik, type Duik } from './duik';
import { naast } from './instap';
import type { Autogrond } from './ondergrond';
import type { Autorit, Rijder } from './rijden';
import { GAAF, isStuk, naKlap, rookt, type Schade } from './schade';

const KAPOT = 'Total loss! Deze auto doet het niet meer. Stap uit en pak een andere.';
const PLONS = 'Plons! Je auto ligt in de gracht. Je klimt er snel uit.';
/** Een klap hoor je hooguit zo vaak, en wat je raakt kost zoveel vaart. */
const [STIL_NA_KLAP_S, VAART_NA_MENS] = [0.35, 0.55];
/** Geraakt schuif je een stukje mee, en opzij van de auto. */
const [MEE, OPZIJ_MS, MEEST_MS] = [0.55, 2.4, 7];

export interface Ongelukopzet {
  autogrond: Autogrond;
  navigatie: Pick<RustigeNavigatie, 'botst'>;
  grond: (x: number, z: number) => number;
  mensen: () => readonly Houding[];
  wolkjes?: Pick<Autowolkjes, 'spat' | 'stoot' | 'rook'>;
  speel: (wat: 'klap' | 'plons' | 'bons', plek: Plaats) => void;
  bijBericht: (tekst: string) => void;
}

/** Wat er misgaat met één auto: deuken, rook, mensen die omvallen, en de gracht in. */
export function maakOngeluk(rijder: Rijder, soort: Autosoort, opzet: Ongelukopzet, eerst: Schade = GAAF) {
  const { autogrond, grond, mensen, wolkjes, speel, bijBericht, navigatie } = opzet;
  const { lang, hoog } = MATEN[soort];
  let schade = eerst;
  let duik: Duik | null = null;
  let rust = 0;
  const neus = (rit: Autorit, kant: number) => ({ ...naast(rit, (kant * lang) / 2, 0), y: rit.y + hoog * 0.55 });

  function klap(rit: Autorit, vaart: number) {
    // Hij stuitert net terug: vooruit rijden is nu dus achteruit rollen.
    const kant = rit.snelheid > 0 ? -1 : 1;
    if (rust <= 0) {
      speel('klap', rit);
      wolkjes?.stoot(neus(rit, kant));
    }
    rust = STIL_NA_KLAP_S;
    const was = isStuk(schade);
    schade = naKlap(schade, vaart, kant < 0);
    if (!was && isStuk(schade)) bijBericht(KAPOT);
  }

  function raakMensen(rit: Autorit) {
    const staand = mensen().filter(({ val }) => !val);
    for (const wie of wieRaakt(rit, soort, staand)) {
      const [s, c, vaart] = [Math.sin(rit.hoek), Math.cos(rit.hoek), Math.max(-MEEST_MS, Math.min(MEEST_MS, rit.snelheid * MEE))];
      const kant = Math.sign((wie.x - rit.x) * c + (wie.z - rit.z) * s) || 1;
      wie.val = { sinds: 0, vx: s * vaart + c * kant * OPZIJ_MS, vz: -c * vaart + s * kant * OPZIJ_MS };
      speel('bons', wie);
      rijder.rem(VAART_NA_MENS);
    }
  }

  function valIn(rit: Autorit) {
    const peil = grond(rit.x, rit.z) + PEILHOOGTE.water;
    const nat = ({ x, z }: Plaats) => autogrond.water?.(x, z) ?? false;
    duik = maakDuik(rit, peil, (plek) => {
      const voor = naast({ ...plek, hoek: rit.hoek }, (Math.sign(rit.snelheid) || 1) * (lang / 2), 0);
      return nat({ ...voor, y: 0 }) && !navigatie.botst({ ...voor, y: peil + 0.3 }, 0.3);
    }, nat);
  }

  return {
    schade: () => schade,
    stuk: () => isStuk(schade),
    /** Zolang hij in het water ligt: hoe hij erbij ligt, en waar hij van de kant ging. */
    duik: () => duik,
    /** Elk beeld na het rijden. Geeft waar als de auto gezonken is. */
    ververs(sec: number): boolean {
      rust -= sec;
      if (duik) {
        const wat = duik.ververs(sec);
        if (wat === 'plons') {
          speel('plons', duik.stand());
          wolkjes?.spat({ ...duik.stand(), y: duik.stand().y + 0.7 });
          bijBericht(PLONS);
        }
        return wat === 'weg';
      }
      const [rit, voorval] = [rijder.stand(), rijder.voorval()];
      if (voorval?.soort === 'klap') klap(rit, voorval.vaart);
      if (voorval?.soort === 'water') valIn(rit);
      raakMensen(rit);
      wolkjes?.rook(neus(rit, 0.75), rookt(schade), sec);
      return false;
    },
  };
}
export type Ongeluk = ReturnType<typeof maakOngeluk>;
