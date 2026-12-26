import { beginRoute, volgRoute, type Drukte, type Lift, type Loper } from '../navigatie';
import type { Stuur } from './bediening';
import { maakCabine } from './cabine';
import { maakOmheen } from './omheen';
import type { Gebaar, Houding, Loopwensen, Navigatie, Plaats, Stand, Zitplek } from './typen';
import { draaiNaar, vlieg } from './vlieg';
import { vlieghoogte } from './zoom';

export const [LOOP_MS, REN_MS] = [1.5, 4.2];
/** Zo snel kom je op gang, in meter per seconde per seconde; stoppen gaat direct. */
const OP_GANG = 8;

export type Bezigheid = 'lopen' | 'vliegen' | 'zitten';

export interface Spelerwereld {
  navigatie: Navigatie;
  /** Waar je hier veilig kunt neerkomen; null als er niets bekend is, dan blijf je zweven. */
  landing: (plek: Plaats) => Plaats | null;
  /** Zo laag kun je hier blijven zweven. */
  zweefhoogte: number;
  liften?: readonly Lift[];
  /** Mensen om je heen, om niet doorheen te lopen. */
  drukte?: Drukte;
}

interface Richting {
  hoek: number;
  tempo: number;
}

function gebaarBij(bezig: Bezigheid, snelheid: number): Gebaar {
  if (bezig !== 'lopen') return bezig;
  return snelheid > 2.4 ? 'rennen' : snelheid > 0.1 ? 'lopen' : 'staan';
}

const tempoVan = ({ rennen }: Pick<Stuur, 'rennen'>) => (rennen ? REN_MS : LOOP_MS);

function kiesRichting({ opzij, vooruit, rennen }: Stuur, kijkhoek: number): Richting | null {
  const kracht = Math.min(1, Math.hypot(opzij, vooruit));
  return kracht > 0 ? { hoek: kijkhoek + Math.atan2(opzij, vooruit), tempo: kracht * tempoVan({ rennen }) } : null;
}

const opGang = ({ hoek, tempo }: Richting, snelheid: number, sec: number): Richting =>
  ({ hoek, tempo: Math.min(tempo, Math.max(LOOP_MS, snelheid + OP_GANG * sec)) });

/** Eén stap over de vloer; een roltrap neemt je mee. */
function loopStap(
  stand: Stand, { hoek, tempo }: Richting, sec: number, { navigatie, drukte }: Spelerwereld, omheen: ReturnType<typeof maakOmheen>,
): { stand: Stand; snelheid: number } {
  const [mx, mz] = navigatie.vloerBij(stand)?.stroom ?? [0, 0];
  const [dx, dz] = omheen(stand, Math.sin(hoek) * tempo * sec, -Math.cos(hoek) * tempo * sec, sec, drukte);
  const na = navigatie.stap(stand, dx + mx * sec, dz + mz * sec);
  const gelopen = sec > 0 ? Math.hypot(na.x - stand.x - mx * sec, na.z - stand.z - mz * sec) / sec : 0;
  return { stand: { ...na, hoek: draaiNaar(stand.hoek, hoek, sec) }, snelheid: Math.min(tempo, gelopen) };
}

const zitInRit = (loper: Loper | null) => loper?.lift != null && loper.lift.fase !== 'heen' && loper.lift.fase !== 'wachten';

/** Stopt de route. In een rijdende lift kan dat pas als je er weer uit bent. */
function kapAf(loper: Loper | null): Loper | null {
  if (!loper?.lift || !zitInRit(loper)) return null;
  loper.route = loper.lift.route = loper.route.slice(0, loper.lift.uit + 2);
  return loper;
}

/** Jouw personage: loopt over vloeren, volgt een route, vliegt en zit. Weet niets van beeld of camera. */
export function maakSpeler(begin: Stand) {
  let stand = { ...begin };
  let bezig: Bezigheid = 'lopen';
  /** Loopt zelf een route af, net als reizigers dat doen; null als je zelf stuurt of stilstaat. */
  let loper: Loper | null = null;
  let stoel: Zitplek | null = null;
  /** Hier draait hij naartoe als hij stilstaat, zoals naar een bord. */
  let blik: number | null = null;
  let snelheid = 0;
  const [cabine, omheen] = [maakCabine(), maakOmheen()];

  function volgVerder(lopend: Loper, sec: number, { navigatie, liften, drukte }: Spelerwereld) {
    const voortgang = volgRoute(navigatie, lopend, sec, drukte, liften);
    snelheid = Math.hypot(lopend.vx, lopend.vz);
    stand = { ...lopend.plek, hoek: lopend.hoek };
    if (voortgang !== 'onderweg') loper = null;
  }

  function loop(sec: number, richting: Richting | null, tempo: number, wereld: Spelerwereld) {
    const { navigatie, liften = [] } = wereld;
    // Zelf sturen gaat voor op de route, behalve in de lift: die rit maak je af.
    if (richting) [loper, blik] = [zitInRit(loper) ? loper : null, null];
    if (loper) return volgVerder(Object.assign(loper, { tempo }), sec, wereld);
    const hoogte = cabine.hoogte(navigatie, liften, stand, richting !== null);
    if (hoogte !== null) return void ([stand, snelheid] = [{ ...stand, y: hoogte }, 0]);
    const na = loopStap(stand, richting ? opGang(richting, snelheid, sec) : { hoek: blik ?? stand.hoek, tempo: 0 }, sec, wereld, omheen);
    // De deur van een lege schacht blijft dicht.
    if (cabine.dicht(navigatie, liften, na.stand)) return void (snelheid = 0);
    [stand, snelheid] = [na.stand, na.snelheid];
  }

  return {
    stand: (): Stand => stand,
    bezig: () => bezig,
    route: (): readonly Plaats[] => loper?.route.slice(loper.volgende) ?? [],
    onderweg: () => loper !== null,
    stop: () => void (loper = kapAf(loper)),
    volg(nieuw: readonly Plaats[], wensen?: Loopwensen) {
      if (bezig !== 'lopen') return;
      cabine.vergeet();
      [blik, loper] = [null, beginRoute(stand, [stand, ...nieuw], LOOP_MS, stand.hoek, wensen)];
    },
    kijkNaar: (hoek: number) => void (blik = hoek),
    verplaats(nieuw: Stand) {
      cabine.vergeet();
      [stand, loper, stoel, blik, bezig] = [{ ...nieuw }, null, null, null, bezig === 'vliegen' ? 'vliegen' : 'lopen'];
    },
    gaZitten(plek: Zitplek) {
      [stoel, bezig, loper, snelheid] = [plek, 'zitten', null, 0];
    },
    /** Staat op naast de stoel. */
    staOp(naast: Plaats) {
      if (stoel) [stand, stoel, bezig] = [{ ...naast, hoek: stand.hoek }, null, 'lopen'];
    },
    stoel: () => stoel,
    ververs(sec: number, stuur: Stuur, kijkhoek: number, zoom: number, wereld: Spelerwereld): Houding {
      const hoogte = vlieghoogte(zoom);
      if (hoogte > 0 && bezig !== 'vliegen') [bezig, loper, stoel] = ['vliegen', null, null];
      if (bezig === 'vliegen') {
        const na = vlieg(stand, { sec, stuur, kijkhoek, hoogte }, wereld);
        [stand, snelheid] = [na.stand, na.snelheid];
        if (na.geland) bezig = 'lopen';
      } else if (bezig === 'lopen') loop(sec, kiesRichting(stuur, kijkhoek), tempoVan(stuur), wereld);
      if (stoel) stand = { x: stoel.x, y: stoel.y, z: stoel.z, hoek: stoel.hoek };
      return { ...stand, gebaar: gebaarBij(bezig, snelheid), snelheid };
    },
  };
}

export type Speler = ReturnType<typeof maakSpeler>;
