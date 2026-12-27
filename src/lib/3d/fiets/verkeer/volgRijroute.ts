import { STIL, type Stuur } from '../../wereld/bediening';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { maakPadzoeker, padLengte } from '../../spoor/spoorpad';
import { maakFietser, type Fietsbeeld } from '../rijden/fietser';
import { RUSTIG_MS } from '../rijden/krachten';
import { vanaf, wielen, type Pose } from '../rijden/plaats';
import { WIELBASIS_M, type Rijdbaar } from '../typen';
import { plekOpRoute, stuurNaar } from './koers';

/** Iemand om rekening mee te houden: de speler, een voetganger of een andere fietser. */
export interface Weggebruiker {
  plek: Plaats;
  /** Bij een fietser: waar hij heen rijdt en hoe hard. */
  hoek?: number;
  snelheid?: number;
  /** Afstand tussen de wielen; een bakfiets is langer. */
  basis?: number;
  soort: 'fietser' | 'voetganger' | 'speler';
}

/** Zo ver blijft het midden van een wiel van een ander vandaan. */
const [RUIM_FIETS_M, RUIM_MENS_M] = [0.5, 0.8];
const VOLG_S = 1.3;
const GEDULD_S = 2.5;
const ACHTERUIT_S = 1.8;

/** De plekken op de weg die iemand inneemt. */
function lijfVan({ plek, hoek, soort, basis = WIELBASIS_M }: Weggebruiker): Plaats[] {
  if (hoek === undefined || soort === 'voetganger') return [plek];
  const pose = { ...plek, hoek };
  return [plek, vanaf(pose, basis / 2), vanaf(pose, -basis / 2)];
}

/** De weg, min de plekken waar iemand anders is. Zo kan een fietser niemand raken. */
export function metAnderen(rijdbaar: Rijdbaar, anderen: readonly Weggebruiker[]): Rijdbaar {
  const lijven = anderen.flatMap((ander) => {
    const ruim = ander.soort === 'fietser' ? RUIM_FIETS_M : RUIM_MENS_M;
    return lijfVan(ander).map(({ x, z }) => ({ x, z, ruim }));
  });
  return (plek) => (lijven.some(({ x, z, ruim }) => Math.hypot(x - plek.x, z - plek.z) < ruim) ? null : rijdbaar(plek));
}

/** Hoe hard je veilig door kunt: afstand houden, en stoppen voor een voetganger of de speler. */
function veiligTempo(ik: Fietsbeeld, wens: number, anderen: readonly Weggebruiker[]): number {
  let tempo = wens;
  for (const ander of anderen) {
    const [dx, dz] = [ander.plek.x - ik.x, ander.plek.z - ik.z];
    const langs = dx * Math.sin(ik.hoek) - dz * Math.cos(ik.hoek);
    const opzij = Math.abs(dx * Math.cos(ik.hoek) + dz * Math.sin(ik.hoek));
    const zelfdeKant = ander.hoek !== undefined && Math.cos(ander.hoek - ik.hoek) > 0.5;
    const breed = ander.soort === 'fietser' ? 0.75 : 1.3;
    if (langs < 0.4 || langs > 12 || opzij > breed + (zelfdeKant ? 0 : langs * 0.06)) continue;
    const vrij = Math.max(0, langs - (ander.soort === 'fietser' ? 2 : 2.4));
    // Achter een ander rijd je met hem mee; voor wie stilstaat of kruist, stop je op tijd.
    const mee = zelfdeKant ? Math.max(0, ander.snelheid ?? 0) : 0;
    tempo = Math.min(tempo, mee + vrij / VOLG_S);
  }
  return tempo;
}

interface Ritkeuze {
  tempo?: number;
  begin?: number;
  basis?: number;
  /** Hoogte van de weg waar de rit begint; daarna volgt de fiets de weg zelf. */
  hoogte?: number;
}

/** Andere fietser die een route rijdt: houdt rechts, houdt afstand en stopt voor voetgangers en voor jou. */
export function volgRijroute(route: readonly Punt[], { tempo = 4.4, begin = 0, basis = WIELBASIS_M, hoogte = 0 }: Ritkeuze = {}) {
  const padplek = maakPadzoeker(route);
  const lengte = padLengte(route);
  const start = padplek(begin);
  const stand: Stand = { x: start.x, y: hoogte, z: start.z, hoek: Math.atan2(start.dx, -start.dz) };
  const fietser = maakFietser(stand, basis);
  let [langs, wacht, achteruit] = [begin, 0, 0];

  return {
    stand: fietser.stand,
    /** De route is uitgereden. */
    klaar: () => langs > lengte - 2.5,
    langs: () => langs,
    /** Zo zien anderen deze fietser. */
    alsWeggebruiker(): Weggebruiker {
      const { x, y, z, hoek, snelheid } = fietser.stand();
      return { plek: { x, y, z }, hoek, snelheid, basis, soort: 'fietser' };
    },
    /** `anderen` zonder deze fietser zelf. */
    ververs(sec: number, rijdbaar: Rijdbaar, anderen: readonly Weggebruiker[]): Fietsbeeld {
      const nu = fietser.stand();
      const dichtbij = anderen.filter(({ plek }) => Math.hypot(plek.x - nu.x, plek.z - nu.z) < 14);
      const vrij = metAnderen(rijdbaar, dichtbij);
      const pose: Pose = { x: nu.x, y: nu.y, z: nu.z, hoek: nu.hoek, basis };
      // Staat iemand al tegen je aan, dan blijf je staan tot er weer ruimte is.
      if (!wielen(pose, vrij) && wielen(pose, rijdbaar)) return fietser.ververs(sec, STIL, () => null);
      langs = plekOpRoute(padplek, nu, langs, lengte);
      const { opzij, bocht } = stuurNaar(nu, padplek, langs, rijdbaar);
      const wens = Math.min(tempo, bocht > 0.5 ? 2.6 : tempo);
      const mag = veiligTempo(nu, wens, dichtbij);
      wacht = nu.snelheid < 0.25 ? wacht + sec : 0;
      if (wacht > GEDULD_S + (langs % 1.5) && achteruit <= 0) [achteruit, wacht] = [ACHTERUIT_S, 0];
      achteruit -= sec;
      const spelerVoor = dichtbij.some(({ soort, plek }) => soort !== 'fietser' && Math.hypot(plek.x - nu.x, plek.z - nu.z) < 3.5);
      const terug = achteruit > ACHTERUIT_S / 2;
      const rem = mag < nu.snelheid - 0.3 ? -Math.min(1, (nu.snelheid - mag) * 0.6 + 0.2) : Math.min(1, mag / RUSTIG_MS);
      const stuur: Stuur = achteruit > 0 && !spelerVoor
        ? { vooruit: terug ? -1 : 0.4, opzij: terug ? -0.6 : 1, rennen: false }
        : { opzij, vooruit: rem, rennen: false };
      return fietser.ververs(sec, stuur, vrij);
    },
  };
}

export type Routefietser = ReturnType<typeof volgRijroute>;
