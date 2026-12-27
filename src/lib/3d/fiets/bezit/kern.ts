import type { Plaats, Stand } from '../../wereld/typen';
import { maakFietser } from '../rijden/fietser';
import { zoekPose, type Loopbaar } from '../rijden/plaats';
import type { Stallingplek } from '../stalling/bouwStalling';
import { voorPlek } from '../stalling/opstelling';
import type { Huurpunt } from '../stalling/huurrij';
import type { GeplaatsteStalling } from '../stalling/plaatsStalling';
import type { Rijdbaar } from '../typen';
import { bouwFiets } from '../vorm/bouwFiets';
import type { Fietsgeheugen, Fietsplaats } from './opslag';

export type Fietsgeluid = 'bel' | 'slot' | 'standaard' | 'rek' | 'incheck' | 'uitcheck';

export interface Fietswereld {
  station: string;
  /** Hoe het station heet, om te zeggen waar je een fiets huurt. */
  naam?: string;
  stalling: GeplaatsteStalling | null;
  /** Huurfietsen die buiten staan, bij een station zonder verhuur in de stalling. */
  huurpunt?: Huurpunt | null;
  /** Straten rond het station én de vloer van de stalling samen. */
  rijdbaar: Rijdbaar;
  /** Waar je veilig te voet kunt staan. */
  loopbaar: Loopbaar;
  bijGeluid?: (geluid: Fietsgeluid, plek: Plaats) => void;
}

export interface Fietsopzet extends Fietswereld {
  id: string;
  naam: string;
  begin: Fietsgeheugen;
  /** Hij is van iemand anders: pakken heet dan stelen, en op slot zetten kan niet. */
  vanAnder?: boolean;
  /** Je hebt hem net gepakt. */
  bijPak?: () => void;
  /** Elke keer als de fiets ergens anders staat of het slot verandert. */
  bewaar?: (geheugen: Fietsgeheugen) => void;
}

/** Zo dicht bij de fiets sta je als je hem pakt. */
const PAK_M = 4;
const STIL = { snelheid: 0, helling: 0, stuur: 0, trapper: 0.6, gereden: 0 };

/** Waar een fiets staat als niemand hem vasthoudt. */
function standVan(plaats: Fietsplaats, plek: Stallingplek | null, stalling: GeplaatsteStalling | null): Stand & { stijging: number } {
  if (plek && stalling) {
    const { stijging, ...stand } = stalling.stalling.houding(plek);
    return { ...stalling.naarWereld(stand), stijging };
  }
  return { ...('stand' in plaats ? plaats.stand : { x: 0, y: 0, z: 0, hoek: 0 }), stijging: 0 };
}

const beginstand = ({ begin: { plaats, opSlot } }: Fietsopzet) => ({
  plaats, opSlot, mee: false, netNeergezet: false,
  /** Zodra je bent afgestapt, gaat hij op de standaard. */
  straksNeer: false,
  ik: { x: Infinity, y: 0, z: Infinity } as Plaats,
});

/** Waar de fiets is en wat ermee kan gebeuren; de knoppen en het rijden zitten hier bovenop. */
export function maakKern(opzet: Fietsopzet) {
  const { station, stalling, rijdbaar, begin: { type, kleur, huur } } = opzet;
  const fiets = bouwFiets(type, { kleur });
  const fietser = maakFietser({ x: 0, y: 0, z: 0, hoek: 0 }, fiets.soort.basis, true);
  const nu = beginstand(opzet);
  const hier = () => nu.mee || nu.plaats.station === station;
  const klink = (geluid: Fietsgeluid) => opzet.bijGeluid?.(geluid, fiets.groep.position);
  const geheugen = (): Fietsgeheugen => ({ type, kleur, opSlot: nu.opSlot, plaats: nu.plaats, ...(huur && { huur }) });

  function rek(): Stallingplek | null {
    const { plaats } = nu;
    if (!stalling || nu.mee || !hier() || !('rek' in plaats)) return null;
    return stalling.stalling.plekken.find(({ id }) => id === plaats.rek) ?? null;
  }
  const ruststand = () => standVan(nu.plaats, rek(), stalling);
  function toonRust() {
    fiets.groep.visible = hier();
    fiets.zetStand({ ...ruststand(), ...STIL });
    fiets.parkeer(true, nu.opSlot, !rek());
  }
  function zetNeer(plaats: Fietsplaats) {
    Object.assign(nu, { plaats, mee: false, opSlot: false, netNeergezet: true });
    toonRust();
    opzet.bewaar?.(geheugen());
  }
  /** `bij` is waar jij staat, als de fiets dat nog niet weet. */
  function pak(bij: Plaats = nu.ik) {
    const plek = rek();
    if (plek && stalling) {
      // Achteruit het rek uit, tot hij dwars in het gangpad staat met zijn neus naar het hoofdpad.
      const hoek = plek.stand.x < 0 ? Math.PI / 2 : -Math.PI / 2;
      fietser.verplaats(stalling.naarWereld({ ...voorPlek(plek, 2.05), hoek }));
      stalling.stalling.reserveer(plek.id, false);
      stalling.stalling.trekGoot(plek.id, false);
    } else {
      const { x, y, z, hoek } = ruststand();
      // Jij trekt hem naar je toe: waar jij staat is het vrij, ook als hij tegen een reling of muur stond.
      const bijMij = Math.hypot(bij.x - x, bij.z - z) < PAK_M ? { x: bij.x, y: bij.y, z: bij.z, hoek } : { x, y, z, hoek };
      fietser.verplaats(zoekPose(bijMij, rijdbaar) ?? { x, y, z, hoek });
    }
    fietser.houdVast();
    fiets.parkeer(false);
    Object.assign(nu, { mee: true, netNeergezet: false });
    klink('standaard');
    opzet.bijPak?.();
  }
  return {
    opzet, nu, fiets, fietser, hier, rek, klink, geheugen, ruststand, toonRust, zetNeer, pak,
    volgGoot: () => fiets.zetStand({ ...ruststand(), ...STIL }),
    zetSlot(dicht: boolean) {
      Object.assign(nu, { opSlot: dicht, netNeergezet: false });
      toonRust();
      opzet.bewaar?.(geheugen());
      klink('slot');
    },
    zetInRek(id: string) {
      stalling?.stalling.reserveer(id, true);
      zetNeer({ station, rek: id });
      stalling?.stalling.trekGoot(id, false);
      klink('rek');
    },
  };
}

export type Kern = ReturnType<typeof maakKern>;
