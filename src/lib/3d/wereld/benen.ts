import { beginRoute, volgRoute, type Loper } from '../navigatie';
import type { Stuur } from './bediening';
import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import { maakCabine } from './cabine';
import type { Meeschuif } from './meeschuif';
import { maakOmheen } from './omheen';
import { maakOntwijk } from './ontwijk';
import { magRijden, ROL_MS, ROL_OP_GANG, STOEL_M, stuurStoel } from './rolstoel/rijden';
import type { Loopwensen, Navigatie, Plaats, Stand, Vloersoort } from './typen';
import type { Spelerwereld } from './speler';
import { draaiNaar } from './vlieg';

/** Je rent altijd; op een trap rustiger, en tegen een roltrap in is het zwoegen. */
export const [REN_MS, TRAP_MS, TEGEN_MS] = [7, 4.2, 1.7];
/** Achteruit stap je rustiger. Tussen deze hoeken gaat rennen over in achteruit stappen. */
export const ACHTERUIT_MS = 3;
const [NOG_VOL, HELEMAAL_ACHTERUIT] = [1.65, 2.2];
/** Een lift is maar twee meter diep. */
const LIFT_MS = 1.5;
/** Zo begin je, en zo snel kom je op gang, in meter per seconde per seconde; stoppen gaat direct. */
const [AANZET_MS, OP_GANG] = [2, 14];

/** Kom je minder dan dit deel vooruit van wat je wilt, dan zit je klem. */
const KLEM_DEEL = 0.2;

interface Richting {
  hoek: number;
  tempo: number;
}

const TREDEN: ReadonlySet<Vloersoort> = new Set<Vloersoort>(['trap', 'roltrap']);

function tempoOp(navigatie: Navigatie, stand: Stand, hoek: number, rijdt: boolean): number {
  const vloer = navigatie.vloerBij(stand);
  if (vloer?.soort === 'lift') return LIFT_MS;
  if (rijdt) return ROL_MS;
  if (!vloer || !TREDEN.has(vloer.soort)) return REN_MS;
  const [x, z] = vloer.stroom ?? [0, 0];
  return Math.sin(hoek) * x - Math.cos(hoek) * z < 0 ? TEGEN_MS : TRAP_MS;
}

/** Hoe hard je hooguit loopt als je zoveel radialen naast je blik loopt. */
function hoogstensBij(koers: number): number {
  const deel = klem((Math.abs(koers) - NOG_VOL) / (HELEMAAL_ACHTERUIT - NOG_VOL), 0, 1);
  return REN_MS + (ACHTERUIT_MS - REN_MS) * deel;
}

/** De kant die je op stuurt; `tempo` is dan nog je kracht, van 0 tot 1. */
function kiesRichting({ opzij, vooruit }: Stuur, kijkhoek: number): Richting | null {
  const kracht = Math.min(1, Math.hypot(opzij, vooruit));
  return kracht > 0 ? { hoek: kijkhoek + Math.atan2(opzij, vooruit), tempo: kracht } : null;
}

interface Koers {
  /** Waar je naar kijkt, en waar je heen loopt. */
  hoek: number;
  heen: number;
  /** Van 0 tot 1. */
  kracht: number;
  /** Te voet en zelf gestuurd: hoeveel je naast je blik loopt. */
  naast?: number;
}

/** Te voet blijf je kijken waar de camera kijkt, en gaan je voeten meteen de kant op die je stuurt. Een rolstoel draait eerst. */
function kiesKoers(
  hoek: number, richting: Richting | null, nu: { kijkhoek: number; blik: number | null; rijdt: boolean; sec: number },
): Koers {
  if (!richting) {
    const stil = draaiNaar(hoek, nu.blik ?? hoek, nu.sec);
    return { hoek: stil, heen: stil, kracht: 0 };
  }
  const { kijkhoek } = nu;
  if (!nu.rijdt) return { hoek: kijkhoek, heen: richting.hoek, kracht: richting.tempo, naast: kortsteDraai(richting.hoek - kijkhoek) };
  const stoel = stuurStoel(hoek, richting, nu.sec);
  return { hoek: stoel.hoek, heen: stoel.hoek, kracht: stoel.tempo };
}

const opGang = ({ hoek, tempo }: Richting, snelheid: number, sec: number, rijdt: boolean): Richting =>
  ({ hoek, tempo: Math.min(tempo, rijdt ? snelheid + ROL_OP_GANG * sec : Math.max(AANZET_MS, snelheid + OP_GANG * sec)) });

interface Lijf {
  cabine: ReturnType<typeof maakCabine>;
  omheen: ReturnType<typeof maakOmheen>;
  /** In een rolstoel. */
  rijdt: boolean;
}

/** Eén stap over de vloer; een roltrap neemt je mee. */
function loopStap(
  stand: Stand, { hoek, tempo }: Richting, sec: number, { navigatie, drukte }: Spelerwereld, omheen: ReturnType<typeof maakOmheen>,
  straal?: number,
): { stand: Plaats; snelheid: number } {
  const [mx, mz] = navigatie.vloerBij(stand)?.stroom ?? [0, 0];
  const [dx, dz] = omheen(stand, Math.sin(hoek) * tempo * sec, -Math.cos(hoek) * tempo * sec, sec, drukte);
  const na = navigatie.stap(stand, dx + mx * sec, dz + mz * sec, straal);
  const gelopen = sec > 0 ? Math.hypot(na.x - stand.x - mx * sec, na.z - stand.z - mz * sec) / sec : 0;
  return { stand: na, snelheid: Math.min(tempo, gelopen) };
}

/** Eén stap die je zelf stuurt. Null als die niet mag, zoals een lege liftschacht in of met een rolstoel de trap op. */
function zelfStap(
  stand: Stand, wil: Richting, sec: number, wereld: Spelerwereld, { cabine, omheen, rijdt }: Lijf,
): ReturnType<typeof loopStap> | null {
  const { navigatie, liften = [] } = wereld;
  const breed = loopStap(stand, wil, sec, wereld, omheen, rijdt ? STOEL_M : undefined);
  // Klem in een hoek? Dan mag de stoel even strak langs de rand, anders kom je er niet meer uit.
  const klem = rijdt && breed.snelheid < wil.tempo * KLEM_DEEL;
  const na = klem ? loopStap(stand, wil, sec, wereld, omheen) : breed;
  if (rijdt && !magRijden(navigatie, stand, na.stand)) return null;
  // De deur van een lege schacht blijft dicht, en een poortje dat voor een ander openstaat ook.
  return cabine.dicht(navigatie, liften, na.stand) || wereld.magStap?.(stand, na.stand) === false ? null : na;
}

const zitInRit = (loper: Loper | null) => loper?.lift != null && loper.lift.fase !== 'heen' && loper.lift.fase !== 'wachten';

/** Stopt de route. In een rijdende lift kan dat pas als je er weer uit bent. */
function kapAf(loper: Loper | null): Loper | null {
  if (!loper?.lift || !zitInRit(loper)) return null;
  loper.route = loper.lift.route = loper.route.slice(0, loper.lift.uit + 2);
  return loper;
}

/** Loopt over vloeren: zelf gestuurd, of langs een route. Onthoudt waar je staat en waar je naar kijkt. */
export function maakBenen(begin: Stand) {
  let stand = { ...begin };
  /** Loopt zelf een route af, net als reizigers dat doen; null als je zelf stuurt of stilstaat. */
  let loper: Loper | null = null;
  /** Hier draait hij naartoe als hij stilstaat, zoals naar een bord. */
  let blik: number | null = null;
  /** `rijdt`: je zit in een rolstoel. */
  let [snelheid, rijdt, hoogstens, koers]: [number, boolean, number, Koers | null] = [0, false, Infinity, null];
  const [cabine, omheen, ontwijk] = [maakCabine(), maakOmheen(), maakOntwijk()];

  function volgVerder(lopend: Loper, sec: number, { navigatie, liften, drukte, poorten }: Spelerwereld) {
    lopend.tempo = Math.min(hoogstens, tempoOp(navigatie, stand, stand.hoek, rijdt));
    const voortgang = volgRoute(navigatie, lopend, sec, drukte, liften, poorten);
    snelheid = Math.hypot(lopend.vx, lopend.vz);
    stand = { ...lopend.plek, hoek: lopend.hoek };
    if (voortgang !== 'onderweg') loper = null;
  }

  return {
    stand: (): Stand => stand,
    snelheid: () => snelheid,
    koers: () => koers?.naast,
    rijdt: () => rijdt,
    /** In een rolstoel, of weer te voet. Een route van daarvoor klopt dan niet meer. */
    zetRolstoel: (aan: boolean) => void ([loper, rijdt] = [rijdt === aan ? loper : kapAf(loper), aan]),
    route: (): readonly Plaats[] => loper?.route.slice(loper.volgende) ?? [],
    onderweg: () => loper !== null,
    /** Ben jij dit, als iemand een route loopt? */
    isLoper: (wie: unknown) => loper !== null && wie === loper,
    stop: () => void (loper = kapAf(loper)),
    volg(nieuw: readonly Plaats[], { tempo = Infinity, ...wensen }: Loopwensen = {}) {
      cabine.vergeet();
      hoogstens = tempo;
      const mijn = { ...wensen, overGrond: true as const, ...(rijdt && { rolstoel: true as const }) };
      [blik, loper] = [null, beginRoute(stand, [stand, ...nieuw], rijdt ? ROL_MS : REN_MS, stand.hoek, mijn)];
    },
    kijkNaar: (hoek: number) => void (blik = hoek),
    draai: (hoek: number) => void (!loper && ([stand, blik] = [{ ...stand, hoek: stand.hoek + hoek }, null])),
    /** Ergens anders neer, zonder te lopen. */
    zet(nieuw: Stand, vaart = 0) {
      cabine.vergeet();
      [stand, loper, blik, snelheid] = [{ ...nieuw }, null, null, vaart];
    },
    /** Je staat in een rijdende trein: die neemt je mee, en je loopt binnen gewoon door. */
    schuif(mee: Meeschuif, draai: number) {
      stand = mee(stand);
      if (blik !== null) blik += draai;
      if (!loper) return;
      const [s, c, { vx, vz }] = [Math.sin(draai), Math.cos(draai), loper];
      loper.plek = mee(loper.plek);
      loper.route = loper.route.map((punt) => mee(punt));
      [loper.hoek, loper.vx, loper.vz] = [loper.hoek + draai, vx * c - vz * s, vx * s + vz * c];
    },
    loop(sec: number, stuur: Stuur, kijkhoek: number, wereld: Spelerwereld) {
      const [{ navigatie, liften = [] }, richting] = [wereld, kiesRichting(stuur, kijkhoek)];
      // Zelf sturen gaat voor op de route, behalve in de lift: die rit maak je af.
      if (richting) [loper, blik] = [zitInRit(loper) ? loper : null, null];
      koers = loper ? null : kiesKoers(stand.hoek, richting, { kijkhoek, blik, rijdt, sec });
      if (loper || !koers) return loper ? volgVerder(loper, sec, wereld) : undefined;
      const { hoek, heen, kracht, naast } = koers;
      stand = { ...stand, hoek };
      const hoogte = cabine.hoogte(navigatie, liften, stand, richting !== null);
      if (hoogte !== null) return void ([stand, snelheid] = [{ ...stand, y: hoogte }, 0]);
      const voeten = ontwijk(navigatie, stand, { hoek: heen, sec, stuurt: naast !== undefined });
      const wil = { hoek: voeten, tempo: kracht * Math.min(tempoOp(navigatie, stand, heen, rijdt), hoogstensBij(naast ?? 0)) };
      const na = zelfStap(stand, richting ? opGang(wil, snelheid, sec, rijdt) : wil, sec, wereld, { cabine, omheen, rijdt });
      [stand, snelheid] = na ? [{ ...na.stand, hoek }, na.snelheid] : [stand, 0];
    },
  };
}
