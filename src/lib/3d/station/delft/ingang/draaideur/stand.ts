import { VLEUGELS } from './maten';

/** Iemand in of vlak bij de deur. `hoek` loopt op in de draairichting. */
export interface Loper {
  hoek: number;
  straal: number;
  /** Komt eraan, maar staat nog niet tussen de vleugels. */
  nadert?: boolean;
  /** Dit ben jij: past het niet voor iedereen, dan gaat de vleugel in elk geval niet door jou heen. */
  ik?: boolean;
}

const VAK = (Math.PI * 2) / VLEUGELS;
/** Radialen per seconde: rustig als er niemand is, op looptempo als er iemand langs wil, en hoogstens zo snel. */
const [RUST, LOOP, SNEL] = [0.25, 0.9, 7];
/** Zo snel komt een vleugel weer midden tussen twee mensen in. */
const TREK = 4;
/** Zo veel ruimte houdt een vleugel van het hart van een mens. */
export const VRIJ_M = 0.3;

const rest = (hoek: number) => ((hoek % VAK) + VAK) % VAK;
export const ruimteVan = (straal: number) => Math.asin(Math.min(0.95, VRIJ_M / Math.max(straal, VRIJ_M)));
const klem = (x: number, laag: number, hoog: number) => Math.min(hoog, Math.max(laag, x));

/** Hoe ver de vleugel achter iemand is, met de grenzen waar hij tussen moet blijven. */
const meet = (stand: number, { hoek, straal }: Loper) => ({ achter: rest(hoek - stand), ruimte: ruimteVan(straal) });

/**
 * De stand van de vleugels. Een vleugel raakt niemand: hij wacht op wie stilstaat, loopt mee met wie loopt, en gaat ook terug als
 * iemand zich omdraait. Botsen de wensen van twee mensen, dan blijft hij midden tussen hen in.
 */
export function maakDraaistand(begin = 0) {
  let [stand, snelheid] = [begin, 0];
  return {
    stand: () => stand,
    /** Hoe snel hij nu draait, in radialen per seconde. */
    snelheid: () => snelheid,
    stap(sec: number, lopers: readonly Loper[], bezoek = false) {
      let [min, max] = [-Infinity, Infinity];
      let mijn: readonly [number, number] | null = null;
      let tempo = lopers.length > 0 || bezoek ? LOOP : RUST;
      for (const loper of lopers) {
        const { achter, ruimte } = meet(stand, loper);
        if (loper.nadert) {
          // Staat er straks een vleugel in de weg, dan is die al voorbij voor je er bent.
          if (achter < ruimte + 0.15 || achter > VAK - ruimte - 0.1) tempo = Math.max(tempo, SNEL / 2);
          continue;
        }
        max = Math.min(max, achter - ruimte);
        min = Math.max(min, achter - (VAK - ruimte));
        if (loper.ik) mijn = [achter - (VAK - ruimte), achter - ruimte];
        tempo = Math.max(tempo, (achter - VAK / 2) * TREK);
      }
      const midden = (min + max) / 2;
      const weg = min <= max ? klem(tempo * sec, min, max) : mijn ? klem(tempo * sec, ...mijn) : midden;
      const draai = klem(weg, -SNEL * sec, SNEL * sec);
      if (sec > 0) snelheid = Math.abs(draai) / sec;
      stand = rest(stand + draai);
      return stand;
    },
  };
}
