import { beginRoute, volgRoute, type Loper } from '../navigatie/volgRoute';
import type { Stuur } from './bediening';
import type { Liftdienst } from './plaats/liftdienst';
import type { Gebaar, Houding, Navigatie, Plaats, Stand, Zitplek } from './typen';
import { draaiNaar, vlieg } from './vlieg';
import { vlieghoogte } from './zoom';

const [LOOP_MS, REN_MS] = [1.5, 4.2];

export type Bezigheid = 'lopen' | 'vliegen' | 'zitten';

export interface Spelerwereld {
  navigatie: Navigatie;
  /** Waar je hier veilig kunt neerkomen; null als er niets bekend is, dan blijf je zweven. */
  landing: (plek: Plaats) => Plaats | null;
  /** Zo laag kun je hier blijven zweven. */
  zweefhoogte: number;
  liften?: Liftdienst;
}

interface Richting {
  hoek: number;
  tempo: number;
}

function gebaarBij(bezig: Bezigheid, snelheid: number): Gebaar {
  if (bezig !== 'lopen') return bezig;
  return snelheid > 2.4 ? 'rennen' : snelheid > 0.1 ? 'lopen' : 'staan';
}

function kiesRichting({ opzij, vooruit, rennen }: Stuur, kijkhoek: number): Richting | null {
  const kracht = Math.min(1, Math.hypot(opzij, vooruit));
  return kracht > 0 ? { hoek: kijkhoek + Math.atan2(opzij, vooruit), tempo: kracht * (rennen ? REN_MS : LOOP_MS) } : null;
}

/** Eén stap over de vloer; een roltrap neemt je mee. */
function loopStap(stand: Stand, richting: Richting | null, sec: number, navigatie: Navigatie): { stand: Stand; snelheid: number } {
  const [mx, mz] = navigatie.vloerBij(stand)?.stroom ?? [0, 0];
  const { hoek, tempo } = richting ?? { hoek: stand.hoek, tempo: 0 };
  const na = navigatie.stap(stand, (Math.sin(hoek) * tempo + mx) * sec, (mz - Math.cos(hoek) * tempo) * sec);
  const gelopen = sec > 0 ? Math.hypot(na.x - stand.x - mx * sec, na.z - stand.z - mz * sec) / sec : 0;
  return { stand: { ...na, hoek: draaiNaar(stand.hoek, hoek, sec) }, snelheid: Math.min(tempo, gelopen) };
}

const [GEDULD_S, VOORUIT_M] = [8, 0.6];

/** Merkt dat iemand op zijn route heen en weer blijft schuiven zonder vooruit te komen. */
function maakGeduld() {
  let [x, z, stil] = [Infinity, Infinity, 0];
  return (plek: Plaats, sec: number): boolean => {
    if (Math.hypot(plek.x - x, plek.z - z) > VOORUIT_M) [x, z, stil] = [plek.x, plek.z, 0];
    else stil += sec;
    return stil > GEDULD_S;
  };
}

/** Jouw personage: loopt over vloeren, volgt een route, vliegt en zit. Weet niets van beeld of camera. */
export function maakSpeler(begin: Stand) {
  let stand = { ...begin };
  let bezig: Bezigheid = 'lopen';
  /** Loopt zelf een route af, net als reizigers dat doen; null als je zelf stuurt of stilstaat. */
  let loper: Loper | null = null;
  let stoel: Zitplek | null = null;
  let [snelheid, isOp] = [0, maakGeduld()];

  /** Wacht op de lift, of rijd mee. Geeft terug of dat nu zo is. */
  function inLift({ liften }: Spelerwereld): boolean {
    const beurt = liften?.beurt(stand, loper?.route[loper.volgende]);
    if (!beurt || beurt.mag) return false;
    [stand, snelheid] = [{ ...stand, y: beurt.y }, 0];
    if (loper) loper.plek = stand;
    return true;
  }

  function volgVerder(lopend: Loper, sec: number, navigatie: Navigatie) {
    const voortgang = volgRoute(navigatie, lopend, sec);
    snelheid = Math.hypot(lopend.vx, lopend.vz);
    stand = { ...lopend.plek, hoek: lopend.hoek };
    // Kom je niet verder, dan stopt hij; duwen tegen een muur heeft geen zin.
    if (voortgang !== 'onderweg' || isOp(stand, sec)) loper = null;
  }

  function loop(sec: number, stuur: Stuur, kijkhoek: number, wereld: Spelerwereld) {
    const { navigatie, liften } = wereld;
    const richting = kiesRichting(stuur, kijkhoek);
    // Zelf sturen gaat voor op de route.
    if (richting) loper = null;
    if (inLift(wereld)) return;
    if (loper) return volgVerder(loper, sec, navigatie);
    const na = loopStap(stand, richting, sec, navigatie);
    // De deur van een lege schacht blijft dicht.
    if (liften?.dicht(na.stand)) return void (snelheid = 0);
    [stand, snelheid] = [na.stand, na.snelheid];
  }

  return {
    stand: (): Stand => stand,
    bezig: () => bezig,
    route: (): readonly Plaats[] => loper?.route.slice(loper.volgende) ?? [],
    onderweg: () => loper !== null,
    volg(nieuw: readonly Plaats[]) {
      if (bezig === 'lopen') [loper, isOp] = [beginRoute(stand, [stand, ...nieuw], LOOP_MS, stand.hoek), maakGeduld()];
    },
    verplaats(nieuw: Stand) {
      [stand, loper, stoel, bezig] = [{ ...nieuw }, null, null, bezig === 'vliegen' ? 'vliegen' : 'lopen'];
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
      } else if (bezig === 'lopen') loop(sec, stuur, kijkhoek, wereld);
      if (stoel) stand = { x: stoel.x, y: stoel.y, z: stoel.z, hoek: stoel.hoek };
      return { ...stand, gebaar: gebaarBij(bezig, snelheid), snelheid };
    },
  };
}

export type Speler = ReturnType<typeof maakSpeler>;
