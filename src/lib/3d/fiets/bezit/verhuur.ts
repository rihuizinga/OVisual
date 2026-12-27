import type * as THREE from 'three';
import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import { vanaf } from '../rijden/plaats';
import type { Huurpunt } from '../stalling/huurrij';
import type { Fietswereld } from './kern';
import { huurtElders, maakHuurkaart } from './huurkaart';
import type { Fietsgeheugen } from './opslag';
import { maakMijnFiets, NAAST, type MijnFiets } from './mijnFiets';

/** Zo ver voor zijn plek zet je een gehuurde fiets neer. */
const ERVOOR_M = 1.9;
/** Zo dichtbij moet de fiets staan om hem in te leveren. */
const INLEVEREN_M = 5;
/** Als alle huurfietsen weg zijn. */
const LEGE_PLEK = { x: -3, z: -4.6 };

interface Huurregels {
  magHuren: () => boolean;
  /** De huurfiets die je de vorige keer nog had. */
  begin: Fietsgeheugen | null;
  /** De huurfiets die nog bij een ander station staat. */
  elders: () => Fietsgeheugen | null;
  /** Met `null` is hij ingeleverd. */
  bewaar: (geheugen: Fietsgeheugen | null) => void;
}

/** Buiten op de stoep, of in de stalling als die ze volgens de bron heeft. */
function kiesHuurpunt({ huurpunt, stalling }: Fietswereld): Huurpunt | null {
  if (huurpunt || !stalling?.stalling.huur) return huurpunt ?? null;
  return { ...stalling.stalling, naarWereld: stalling.naarWereld };
}

/** Waar de huurfietsen staan, en waar jij dan staat. */
function maakHuurplek(punt: Huurpunt | null) {
  const voorste = () => punt?.huurfietsen()[0] ?? null;
  const midden = () => voorste()?.houding ?? LEGE_PLEK;
  /** Hier staat de fiets zodra je hem hebt: met zijn neus naar buiten. */
  const klaarzet = ({ x, z }: { x: number; z: number }): Stand =>
    punt!.naarWereld({ x, y: 0, z: z + ERVOOR_M, hoek: Math.PI });
  return {
    voorste,
    klaarzet,
    plek(): Plaats {
      const { x, z } = midden();
      return punt!.naarWereld({ x, y: 0.9, z, hoek: 0 });
    },
    sta(): Stand {
      const stand = klaarzet(midden());
      return { ...vanaf(stand, ...NAAST), hoek: stand.hoek };
    },
  };
}

/** Huurfietsen: doen alsof, zonder account of betaling, en alleen waar ze volgens de bron zijn. */
export function maakVerhuur(wereld: Fietswereld, groep: THREE.Object3D, { magHuren, begin, elders, bewaar }: Huurregels) {
  const { station } = wereld;
  const punt = kiesHuurpunt(wereld);
  let gehuurd: { id: string; fiets: MijnFiets } | null = null;
  const { voorste, klaarzet, plek, sta } = maakHuurplek(punt);
  const kaart = maakHuurkaart((soort) => wereld.bijGeluid?.(soort, plek()));
  function leen(id: string, geheugen: Fietsgeheugen): MijnFiets {
    punt?.leen(id);
    const fiets = maakMijnFiets({ ...wereld, id: 'huurfiets', naam: 'Huurfiets', begin: geheugen, bewaar });
    gehuurd = { id, fiets };
    groep.add(fiets.groep);
    return fiets;
  }
  function huur() {
    const keuze = voorste();
    if (!keuze || gehuurd) return;
    const huurt = { sinds: Date.now(), waar: wereld.naam ?? station };
    const plaats = { station, stand: klaarzet(keuze.houding) };
    const fiets = leen(keuze.id, { type: 'huurfiets', kleur: '#e8b51c', opSlot: false, plaats, huur: huurt });
    fiets.pak();
    kaart.neemFiets();
    bewaar(fiets.geheugen());
  }
  function leverIn() {
    if (!gehuurd) return;
    kaart.checkUit(gehuurd.fiets.geheugen().huur?.sinds);
    gehuurd.fiets.opruimen();
    punt?.brengTerug(gehuurd.id);
    gehuurd = null;
    bewaar(null);
  }
  // Na herladen staat je huurfiets waar je hem liet, en is er in de verhuur een minder.
  const vorige = voorste();
  if (begin?.type === 'huurfiets' && begin.plaats.station === station && vorige) leen(vorige.id, begin);
  const inleveren: Handeling = { id: 'inleveren', naam: 'Fiets inleveren', gebaar: 'pakken', doe: leverIn };
  function dichtbij(): boolean {
    if (!gehuurd) return false;
    const [{ x, y, z }, hier] = [gehuurd.fiets.groep.position, plek()];
    return Math.hypot(x - hier.x, z - hier.z) < INLEVEREN_M && Math.abs(y - hier.y) < 2;
  }
  const rek: Bedienbaar = {
    id: 'huurfietsen', naam: 'Huurfietsen', bereik: 2.6, plek, sta, eerst: () => !gehuurd,
    handelingen() {
      if (gehuurd) return dichtbij() ? [inleveren] : [];
      if (!magHuren() || !voorste() || kaart.groet() || elders()) return [];
      return [kaart.isIn() ? { id: 'huur', naam: 'Fiets huren', gebaar: 'pakken', doe: huur } : kaart.inchecken];
    },
    reden() {
      if (gehuurd) return 'Breng eerst je huurfiets terug';
      const waarom = magHuren() ? 'Alle huurfietsen zijn weg' : 'Zet eerst je eigen fiets weg';
      return kaart.groet() ?? huurtElders(elders()) ?? waarom;
    },
  };
  return {
    fiets: () => gehuurd?.fiets ?? null,
    /** Hier ga je staan om te huren; `null` als dat hier niet kan of als je al een huurfiets hebt. */
    plek: () => (!gehuurd && voorste() ? { ...sta(), hoek: sta().hoek - Math.PI } : null),
    dingen: () => (punt ? [rek] : []),
    /** Sta je met de huurfiets bij de verhuur, dan lever je hem daar in. */
    inleverbalie: () => (dichtbij() ? [{ ...rek, bereik: INLEVEREN_M }] : null),
    opruimen: () => gehuurd?.fiets.opruimen(),
  };
}
