import type { Reisbalie, Gemeentehal } from '../../station/typen';
import type { Verkoopplek } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import { maakKooplui } from '../markt/kooplui';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import type { Plekken } from '../plek/plekken';
import type { Reiziger } from '../typen';
import { maakBalie } from './balie';
import { maakGemeente } from './gemeente';

interface Opzet {
  station: { informatie?: Reisbalie; gemeente?: Gemeentehal };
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
export function maakPersoneel({ station: { informatie, gemeente: hal }, plekken, aantal, zicht, rustig, kramen = [], nu }: Opzet) {
  const balie = maakBalie({ informatie, plekken, aantal, zicht, rustig });
  const gemeente = maakGemeente({ hal, plekken, vanaf: aantal + balie.alle.length, teken: zicht.teken, rustig });
  const kooplui = maakKooplui({ kramen, vanaf: aantal + balie.alle.length + gemeente.alle.length, zicht, nu, rustig });
  return {
    balie, gemeente,
    alle: [...balie.alle, ...gemeente.alle, ...kooplui.alle],
    aanwezig: (): readonly Reiziger[] => [...balie.personeel(), ...gemeente.aanwezig(), ...kooplui.aanwezig()],
    ververs(sec: number, ik: Plaats, reizigers: readonly Reiziger[], beeld: Beeld) {
      balie.ververs(sec, ik, reizigers, beeld);
      gemeente.ververs(sec, ik, reizigers, beeld);
      kooplui.ververs(sec, ik, beeld);
    },
  };
}
