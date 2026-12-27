import type { Stationswereld } from '../../station/typen';
import type { Verkoopplek } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import { maakKooplui } from '../markt/kooplui';
import type { Omstander } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import type { Loopwereld } from '../gang/lopen';
import type { Spraak } from '../hulp/medewerker';
import { maakPoorthulp, type Poortwacht } from '../hulp/poorthulp';
import type { Plekken } from '../plek/plekken';
import type { Reiziger } from '../typen';
import { maakBalie } from './balie';
import { maakGemeente } from './gemeente';

interface Opzet {
  station: Pick<Stationswereld, 'plekken' | 'informatie' | 'gemeente'>;
  wereld: Loopwereld;
  speler: Omstander;
  /** Wat er bij de poortjes met jouw kaart gebeurt. */
  poort?: Poortwacht | undefined;
  spraak: () => Spraak | undefined;
  plekken: Plekken;
  /** Zoveel reizigers zijn er; het personeel krijgt de nummers daarna. */
  aantal: number;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  rustig: boolean;
  /** De kramen van de weekmarkt, als die hier in de buurt is. */
  kramen?: readonly Verkoopplek[];
  nu: () => number;
}

/** Iedereen die op het station aan een vaste plek werkt. */
export function maakPersoneel({ station, wereld, speler, poort, spraak, plekken, aantal, zicht, rustig, kramen = [], nu }: Opzet) {
  const { informatie, gemeente: hal } = station;
  const balie = maakBalie({ informatie, plekken, aantal, zicht, rustig });
  const gemeente = maakGemeente({ hal, plekken, vanaf: aantal + balie.alle.length, teken: zicht.teken, rustig });
  const kooplui = maakKooplui({ kramen, vanaf: aantal + balie.alle.length + gemeente.alle.length, zicht, nu, rustig });
  const vast = [...balie.alle, ...gemeente.alle, ...kooplui.alle];
  const hulp = maakPoorthulp({ nr: aantal + vast.length, station, wereld, speler, zicht, poort, rustig, spraak });
  const opHunPlek = (): readonly Reiziger[] => [...balie.personeel(), ...gemeente.aanwezig(), ...kooplui.aanwezig()];
  return {
    /** Iedereen die hier werkt, ook wie naar je toe komt. */
    werkers: (): readonly Reiziger[] => [...opHunPlek(), ...hulp.aanwezig()],
    omstanders: (): Omstander[] => [...balie.omstanders(), ...hulp.aanwezig().map(({ loper }) => loper)],
    balie, gemeente, hulp, helpt: kooplui.helpt,
    alle: [...vast, ...hulp.alle],
    /** Wie aan een vaste plek werkt; met wie naar je toe komt, praat je via zijn eigen knoppen. */
    aanwezig: opHunPlek,
    ververs(sec: number, ik: Plaats, reizigers: readonly Reiziger[], beeld: Beeld) {
      balie.ververs(sec, ik, reizigers, beeld);
      gemeente.ververs(sec, ik, reizigers, beeld);
      kooplui.ververs(sec, ik, beeld);
      hulp.ververs(sec, beeld);
    },
  };
}
