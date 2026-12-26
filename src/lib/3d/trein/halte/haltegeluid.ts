import { maakDeurwacht } from '../../geluid/vertrekgeluid';
import type { Plaats } from '../../wereld/typen';
import { fluitNu } from '../../wereld/vertrek';
import type { Treinwereld } from '../treinwereld';
import type { Haltetrein } from './haltetrein';

export type Haltegebeurtenis = 'fluitje' | 'deurOpen' | 'deurpiep' | 'deurDicht';

/** Iets wat je hoort, en waar. De namen zijn die van het geluid van de wereld. */
export type Haltemelding = (wat: Haltegebeurtenis, plek: Plaats, rit: string) => void;

/** Meldt van één trein het fluitje en elke deur die opengaat, waarschuwt of dichtgaat, precies één keer. */
export function maakHaltewacht(trein: Pick<Treinwereld, 'deuren' | 'deurstaten'>) {
  const wachten = trein.deurstaten().map((_, nummer) => maakDeurwacht(trein.deuren, nummer));
  let was = Infinity;
  return ({ rit, fase, nog, conducteur }: Pick<Haltetrein, 'rit' | 'fase' | 'nog' | 'conducteur'>, meld: Haltemelding) => {
    const nieuws = wachten.map((wacht) => wacht());
    const deuren = nieuws.some(Boolean) ? trein.deurstaten() : [];
    nieuws.forEach((wat, i) => wat && meld(wat, deuren[i]!.plaats, rit));
    if (fase === 'staat' && conducteur && fluitNu(was, nog)) meld('fluitje', conducteur, rit);
    was = fase === 'staat' ? nog : Infinity;
  };
}
