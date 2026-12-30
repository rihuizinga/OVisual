import { maakPiano } from '../../piano/maakPiano';
import type { Plaats } from '../../wereld/typen';
import type { Tekstbron } from '../praat/maakPraat';
import { maakProef } from './proefdelft';

export const [LIEDJE, LUISTERT] = ['kortjakje', 'luistert naar muziek'];

/** Station Delft met reizigers rond de piano, en jij die erop kunt spelen. */
export function maakZaal(zaad: number, opties: { rustig?: boolean; meeste?: number; teksten?: Tekstbron } = {}, beeld?: string) {
  const klappen: { hand: number; plek: Plaats }[] = [];
  const berichten: string[] = [];
  const geluid = { aan() {}, uit() {}, stil() {}, zetKlaar() {} };
  const klap = (hand: number, _hard: number, plek: Plaats) => void klappen.push({ hand, plek });
  let piano!: ReturnType<typeof maakPiano>;
  const proef = maakProef(zaad, ({ station, speler }) => {
    piano = maakPiano({ piano: station.piano!, speler, geluid, klap, bijBericht: (tekst) => void berichten.push(tekst) });
    return { muziek: { piano, klap }, ...opties };
  }, beeld);
  return {
    ...proef, klappen, berichten, piano,
    /** Gaat zitten zonder het liedje dat klaarligt; de proef kiest zelf wat er klinkt. */
    zit() {
      piano.dingen[0]!.handelingen()[0]!.doe();
      piano.stopLied();
    },
    /** Er klinkt nu niets: het liedje is uit, of het volgende wacht op jouw eerste noot. */
    stil: () => !piano.stand().lied?.loopt,
    speel: (sec: number, bij?: (tijd: number) => void) => proef.speel(sec, (tijd) => {
      piano.ververs(0.1);
      bij?.(tijd);
    }),
    luisteraars: () => proef.reizigers.mensen().filter(({ stap, aandacht }) => stap?.naam === LUISTERT || aandacht),
  };
}
