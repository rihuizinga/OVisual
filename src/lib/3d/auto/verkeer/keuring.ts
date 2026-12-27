import type { Autogrond } from '../rijden/ondergrond';
import { zoekOversteken, type Oversteek } from './oversteek';
import { plekIn, type Rijnet, type Stuk } from './rijnet';

const STAP_M = 1.5;
/** Zover om je heen keuren we alvast, en zoveel stroken bekijken we daarvoor per beeld. */
const [BUURT_M, KIJK_PER_KEER] = [260, 12];
/** Zo breed moet de weg vrij zijn van bomen, palen en geparkeerde auto's. */
const STRAAL_M = 0.85;
/** Mist er meer van de weg, dan is daar een gat of een gebouw. */
const MAG_MISSEN = 0.1;

export interface Keuring { vrij: boolean; oversteken: Oversteek[] }

/** Kijkt één keer per stuk weg of een auto er in de wereld echt langs kan, en waar mensen oversteken. */
export function maakKeuring(net: Rijnet, { hoogte, botst }: Autogrond, isOversteek: (x: number, z: number) => boolean) {
  const bekend = new Map<string, Keuring>();
  function kijk(stuk: Stuk): Keuring {
    const aantal = Math.ceil(stuk.lengte / STAP_M);
    let mist = 0;
    for (let i = 0; i <= aantal; i++) {
      const { x, z } = plekIn(stuk.punten, (i / aantal) * stuk.lengte);
      if (botst(x, z, STRAAL_M)) return { vrij: false, oversteken: [] };
      if (hoogte(x, z) === null) mist++;
    }
    return { vrij: mist / (aantal + 1) <= MAG_MISSEN, oversteken: zoekOversteken(stuk, isOversteek) };
  }
  const keur = (stuk: Stuk): Keuring => {
    const oud = bekend.get(stuk.id) ?? kijk(stuk);
    bekend.set(stuk.id, oud);
    return oud;
  };
  /** Waar je na deze strook heen kunt. */
  const verder = (strook: number) =>
    net.verder(strook).filter((naar) => keur(net.stroken[naar]!).vrij && keur(net.bocht(strook, naar)).vrij);
  let beurt = 0;
  /** Keurt per beeld hooguit één stuk weg in de buurt alvast, zodat het klaar is voordat er een auto komt. */
  function vooruit({ x, z }: { x: number; z: number }): void {
    for (let i = 0; i < KIJK_PER_KEER; i++) {
      const strook = net.stroken[beurt++ % net.stroken.length];
      const punt = strook?.punten[0];
      if (!strook || !punt || Math.hypot(punt[0] - x, punt[1] - z) > BUURT_M) continue;
      const nieuw = [strook, ...net.verder(strook.naar).map((naar) => net.bocht(strook.naar, naar))].find(({ id }) => !bekend.has(id));
      if (!nieuw) continue;
      keur(nieuw);
      beurt--;
      return;
    }
  }
  return { keur, verder, vooruit, opnieuw: () => bekend.clear() };
}
export type Keurmeester = ReturnType<typeof maakKeuring>;
