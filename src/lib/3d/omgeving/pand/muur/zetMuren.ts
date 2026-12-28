import type { Bouwer, Verf } from '../bouwer';
import { vindVoorkanten, zetVoorkant } from '../gevel/voorkant';
import {
  DEUR, KOZIJN, MATERIAAL, PLINT, RAAM, RAAMVORM, type Doorgang, type Kleur, type Pandgegevens, type Pandkenmerk, type Pandstijl,
  type Raam, type Tegelvorm,
} from '../typen';
import { toeval } from '../uiterlijk/toeval';
import type { Muurvlak, Pandvorm } from '../vlakken';
import { zetMuur } from './zetMuur';

/** Zo ver kun je lopen, bijvoorbeeld naar de Markt van Delft. Tot daar kijken we per raam of het past. */
const LOOP_M = 750;
const KAPELKLEUR: Kleur = [206, 203, 194];

export interface Pand {
  nummer: number;
  vorm: Pandvorm;
  gegevens: Pandgegevens;
}

export interface Aankleding {
  stijl: Pandstijl;
  kenmerk: Pandkenmerk | undefined;
  doorgangen: readonly Doorgang[];
}

/** Zijgevels van huizen hebben meestal geen of weinig ramen; kleine muurtjes op een dak zijn dakkapellen. */
function raamBij(m: Muurvlak, { gegevens }: Pand, stijl: Pandstijl, nummer: number): { raam: Raam; goot: number; kapel: boolean } {
  const gevelpunt = m.boven - m.goot;
  const huis = gegevens.grondvlak < 320 && gegevens.schuin > 0.4;
  const hoog = m.boven - m.onder;
  if (m.onder > 2.2 && huis && hoog < 2.6 && hoog > 0.7) {
    const breed = m.tot - m.van;
    return { raam: breed > 1.2 && breed < 7 ? 'dakkapel' : 'geen', goot: m.boven, kapel: true };
  }
  // Een hoger deel van een plat gebouw is gewoon nog een verdieping, geen puntgevel.
  if (!huis || gevelpunt < 1.2) return { raam: stijl.raam, goot: huis ? m.goot : m.boven, kapel: false };
  const blind = !stijl.raamBekend && gegevens.bouwjaar > 1890 && toeval(gegevens.bag, 40 + nummer) < 0.7;
  return { raam: blind ? 'geen' : stijl.raam, goot: m.goot, kapel: false };
}

/** Zet alle muren van een gebouw neer. Kennen we de kant aan straat, dan krijgt alleen die een voordeur of winkel. */
export function zetMuren(bouwer: Bouwer, pand: Pand, { stijl: basis, kenmerk, doorgangen }: Aankleding, { plek, index }: Tegelvorm) {
  const { nummer: gebouw, vorm, gegevens } = pand;
  const { kanten, stijl } = vindVoorkanten(vorm, basis, kenmerk);
  const dichtbij = Math.hypot(vorm.x, vorm.z) < LOOP_M;
  const delen: number[][] = vorm.muren.map(() => []);
  vorm.muur.forEach((muur, i) => delen[muur]?.push(i));
  vorm.muren.forEach((m, nummer) => {
    const voor = kanten.get(nummer);
    const { raam, goot, kapel } = raamBij(m, pand, voor ? { ...stijl, raamBekend: true } : stijl, nummer);
    const opStraat = kanten.size === 0 || voor?.eerste;
    const plint = opStraat ? stijl.plint : 'muur';
    const verf: Verf = {
      gebouw, kleur: kapel ? KAPELKLEUR : stijl.muur,
      materiaal: MATERIAAL[kapel ? 'stuc' : stijl.muurmateriaal] + 32 * (voor?.ramen ?? 0),
      detail: [
        RAAM[raam] + 16 * KOZIJN[stijl.kozijn], PLINT[plint] + 16 * RAAMVORM[stijl.raamvorm] + 64 * DEUR[opStraat ? stijl.deur : 'geen'],
        stijl.zaad, m.onder * 4,
      ],
    };
    const basismuur = { bouwer, vorm, plek, index, nummer, delen: delen[nummer]!, goot, verf, raam, plint, dichtbij, doorgangen };
    zetMuur(!voor ? basismuur : {
      ...basismuur, ramen: voor.ramen,
      zetVoor: (driehoeken) => zetVoorkant({ bouwer, vorm, nummer, gegevens, stijl, voor, verf, driehoeken }),
    });
  });
}
