import type { Stuur } from './bediening';
import type { Gebaar, Houding, Navigatie, Plaats, Stand, Zitplek } from './typen';
import { draaiNaar, vlieg } from './vlieg';
import { vlieghoogte } from './zoom';

const [LOOP_MS, REN_MS] = [1.5, 4.2];
const BIJ_PUNT_M = 0.35;
const GEDULD_S = 1.2;

export type Bezigheid = 'lopen' | 'vliegen' | 'zitten';

export interface Spelerwereld {
  navigatie: Navigatie;
  /** Waar je hier veilig kunt neerkomen; null als er niets bekend is, dan blijf je zweven. */
  landing: (plek: Plaats) => Plaats | null;
  /** Zo laag kun je hier blijven zweven. */
  zweefhoogte: number;
}

interface Richting {
  hoek: number;
  tempo: number;
}

function gebaarBij(bezig: Bezigheid, snelheid: number): Gebaar {
  if (bezig !== 'lopen') return bezig;
  return snelheid > 2.4 ? 'rennen' : snelheid > 0.1 ? 'lopen' : 'staan';
}

function zonderBereikt(route: Plaats[], { x, z }: Plaats): Plaats[] {
  const volgende = route.findIndex((punt) => Math.hypot(punt.x - x, punt.z - z) >= BIJ_PUNT_M);
  return volgende < 0 ? [] : route.slice(volgende);
}

/** Zelf sturen gaat voor; anders loop je naar het volgende punt van de route. */
function kiesRichting({ x, z }: Plaats, { opzij, vooruit, rennen }: Stuur, kijkhoek: number, doel?: Plaats): Richting | null {
  const kracht = Math.min(1, Math.hypot(opzij, vooruit));
  if (kracht > 0) return { hoek: kijkhoek + Math.atan2(opzij, vooruit), tempo: kracht * (rennen ? REN_MS : LOOP_MS) };
  return doel ? { hoek: Math.atan2(doel.x - x, z - doel.z), tempo: LOOP_MS } : null;
}

/** Eén stap over de vloer; een roltrap neemt je mee. */
function loopStap(stand: Stand, richting: Richting | null, sec: number, navigatie: Navigatie): { stand: Stand; snelheid: number } {
  const [mx, mz] = navigatie.vloerBij(stand)?.stroom ?? [0, 0];
  const { hoek, tempo } = richting ?? { hoek: stand.hoek, tempo: 0 };
  const na = navigatie.stap(stand, (Math.sin(hoek) * tempo + mx) * sec, (mz - Math.cos(hoek) * tempo) * sec);
  const gelopen = sec > 0 ? Math.hypot(na.x - stand.x - mx * sec, na.z - stand.z - mz * sec) / sec : 0;
  return { stand: { ...na, hoek: draaiNaar(stand.hoek, hoek, sec) }, snelheid: Math.min(tempo, gelopen) };
}

/** Jouw personage: loopt over vloeren, volgt een route, vliegt en zit. Weet niets van beeld of camera. */
export function maakSpeler(begin: Stand) {
  let stand = { ...begin };
  let bezig: Bezigheid = 'lopen';
  let route: Plaats[] = [];
  let stoel: Zitplek | null = null;
  let snelheid = 0;
  let vast = 0;

  function loop(sec: number, stuur: Stuur, kijkhoek: number, { navigatie }: Spelerwereld) {
    if (stuur.opzij || stuur.vooruit) route = [];
    route = zonderBereikt(route, stand);
    const na = loopStap(stand, kiesRichting(stand, stuur, kijkhoek, route[0]), sec, navigatie);
    [stand, snelheid] = [na.stand, na.snelheid];
    // Kom je op een route niet verder, dan stopt hij; duwen tegen een muur heeft geen zin.
    vast = route.length > 0 && snelheid < 0.2 ? vast + sec : 0;
    if (vast > GEDULD_S) route = [];
  }

  return {
    stand: (): Stand => stand,
    bezig: () => bezig,
    route: (): readonly Plaats[] => route,
    onderweg: () => route.length > 0,
    volg(nieuw: readonly Plaats[]) {
      if (bezig === 'lopen') [route, vast] = [[...nieuw], 0];
    },
    verplaats(nieuw: Stand) {
      [stand, route, stoel, bezig] = [{ ...nieuw }, [], null, bezig === 'vliegen' ? 'vliegen' : 'lopen'];
    },
    gaZitten(plek: Zitplek) {
      [stoel, bezig, route, snelheid] = [plek, 'zitten', [], 0];
    },
    /** Staat op naast de stoel. */
    staOp(naast: Plaats) {
      if (!stoel) return;
      stand = { ...naast, hoek: stand.hoek };
      [stoel, bezig] = [null, 'lopen'];
    },
    stoel: () => stoel,
    ververs(sec: number, stuur: Stuur, kijkhoek: number, zoom: number, wereld: Spelerwereld): Houding {
      const hoogte = vlieghoogte(zoom);
      if (hoogte > 0 && bezig !== 'vliegen') [bezig, route, stoel] = ['vliegen', [], null];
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
