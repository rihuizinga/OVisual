import type { Personagehouding } from '../../../personage/beweging/beweger';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Spoorbocht } from '../../vorm/spoorbocht';
import type { Inzittende } from '../figuren';
import { draai, hoekNaar, inWereld, ver, type Ganger } from '../gang';
import type { Benen } from './benen';
import { maakBeurt, type Beurt, type Controleopzet, type Klant } from './beurt';
import { kiesVolgende, staBij, staBijSpeler } from './volgorde';

/** Zo dichtbij kan de conducteur de speler vanuit het gangpad helpen, ook als die er zelf staat. */
const BIJ_M = 1.1;
/** Verschuift de speler zoveel, dan loopt hij naar de nieuwe plek. */
const VERPLAATST_M = 0.6;

/** Bij jou staat hij wat verder weg; is daar geen plaats, dan toch vlak naast je stoel. */
function gaNaar({ passagier, zit }: Klant, klant: Stand, { plek }: Ganger, benen: Benen): Stand | null {
  const ruim = !passagier && zit ? [staBijSpeler(klant, plek)] : [];
  return [...ruim, staBij(klant, plek)].find((kans) => benen.ga(kans)) ?? null;
}

/** De ronde: van stoel naar stoel, tot iedereen in de buurt geweest is. */
export function maakRonde(wie: Ganger, opzet: Controleopzet, benen: Benen, bocht: Spoorbocht) {
  const gehad = new Set<Klant['passagier']>();
  let spelend: Partial<Personagehouding> = {};
  let [richting, doel, plek, beurt]: [number, Klant | null, Stand | null, Beurt | null] = [0, null, null, null];

  /** Waar de klant was toen hij erheen ging. */
  let bij: Plaats = wie.plek;

  const spelerInTrein = (): Stand | null => {
    const ik = opzet.speler();
    if (!ik) return null;
    const { langs, opzij, hoogte } = bocht.naarTrein(ik);
    // De hoek in de trein: draai terug wat de bocht erbij doet.
    return { x: langs, y: hoogte, z: opzij, hoek: ik.hoek - bocht.hoek(langs, [0, -1]) };
  };
  const waar = (klant: Klant) => klant.stand() ?? { ...wie.plek, hoek: wie.hoek };

  function klanten(mensen: readonly Inzittende[]): Klant[] {
    const ik = opzet.speler();
    const anderen = mensen.filter(({ passagier }) => !passagier.aandacht() && !passagier.dienst && passagier.houding.snelheid === 0);
    return [
      ...(ik ? [{ passagier: null, stand: spelerInTrein, zit: ik.zit }] : []),
      ...anderen.map(({ passagier, stand }): Klant => ({ passagier, stand, zit: passagier.houding.zit === true })),
    ].filter(({ passagier }) => !gehad.has(passagier));
  }

  function klaar() {
    if (doel) gehad.add(doel.passagier);
    if (doel?.passagier) doel.passagier.controle = null;
    if (beurt) opzet.bijKlaar();
    [doel, plek, beurt] = [null, null, null];
  }

  /** Loopt naar de volgende; niet te bereiken, zoals op het toilet, is overslaan. False als iedereen geweest is. */
  function zoek(mensen: readonly Inzittende[]): boolean {
    doel = kiesVolgende(klanten(mensen), waar, wie.plek, richting);
    if (!doel) return false;
    [plek, bij] = [gaNaar(doel, waar(doel), wie, benen), waar(doel)];
    if (!plek) return (klaar(), true);
    if (Math.abs(plek.x - wie.plek.x) > 0.5) richting = Math.sign(plek.x - wie.plek.x);
    if (doel.passagier) doel.passagier.controle = {};
    return true;
  }

  /** Is de speler intussen ergens anders, of staat die al voor zijn neus? */
  function volgSpeler() {
    if (!doel || doel.passagier || !plek) return;
    const ik = doel.stand();
    if (!ik) return klaar();
    if (!doel.zit && ver(ik, wie.plek) < BIJ_M) return void ([wie.weg, plek] = [[], { ...wie.plek, hoek: hoekNaar(wie.plek, ik) }]);
    if (ver(ik, bij) > VERPLAATST_M) [plek, bij] = [gaNaar(doel, waar(doel), wie, benen) ?? plek, ik];
  }

  return {
    klaar,
    speler: spelerInTrein,
    /** Eén beeld; geeft wat de conducteur doet, of null als de ronde klaar is. */
    ververs(sec: number, mensen: readonly Inzittende[]): (Partial<Personagehouding> & { piept?: boolean | null }) | null {
      if (!doel && !zoek(mensen)) return null;
      if (!beurt) volgSpeler();
      if (!doel || !plek || wie.weg.length > 0 || benen.zichtbaar() < 1 || (!beurt && !draai(wie, plek.hoek, sec))) return {};
      if (!beurt && !doel.passagier && opzet.wacht?.()) return {};
      beurt ??= maakBeurt(doel, () => ({ ...wie.plek, hoek: wie.hoek }), (stand) => inWereld(bocht, stand), opzet);
      const beeld = beurt.volg(sec);
      if (!beeld) return (klaar(), {});
      if (doel.passagier) doel.passagier.controle = beeld.klant;
      else spelend = beeld.klant;
      return { ...beeld.conducteur, piept: beeld.piept };
    },
    /** Wat de speler doet zolang hij zijn pas laat zien. */
    houding: () => (beurt && !beurt.klant.passagier ? spelend : null),
  };
}
