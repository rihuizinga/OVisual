import { rondleidingBij } from '@/lib/rondleiding';
import type { Stationswereld } from '../../station/typen';
import type { Verkoopplek } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import { maakKooplui } from '../markt/kooplui';
import type { Omstander } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import type { Loopwereld } from '../gang/lopen';
import { maakGids } from '../gids/gids';
import type { Spraak } from '../hulp/medewerker';
import { maakPoorthulp, type Poortwacht } from '../hulp/poorthulp';
import { maakPolitie, type Fietswacht } from '../hulp/politie/politie';
import type { Plekken } from '../plek/plekken';
import type { Reiziger } from '../typen';
import { maakBalie } from './balie';
import { maakFietsenmaker } from './fietsenmaker';
import { maakGemeente } from './gemeente';

interface Opzet {
  station: Pick<Stationswereld, 'plekken' | 'informatie' | 'gemeente' | 'fietswinkel'>;
  wereld: Loopwereld;
  speler: Omstander;
  /** Wat er bij de poortjes met jouw kaart gebeurt. */
  poort?: Poortwacht | undefined;
  /** Of je de fiets van een ander hebt. */
  fiets?: Fietswacht | undefined;
  spraak: () => Spraak | undefined;
  plekken: Plekken;
  /** Zoveel reizigers zijn er; het personeel krijgt de nummers daarna. */
  aantal: number;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  rustig: boolean;
  /** De kramen van de weekmarkt, als die hier in de buurt is. */
  kramen?: readonly Verkoopplek[];
  nu: () => number;
  /** Begint er op dit station een rondleiding, dan is er een stadsgids. */
  plaats?: { code: string } | undefined;
}

/** Iedereen die op het station aan een vaste plek werkt. */
export function maakPersoneel(
  { station, wereld, speler, poort, fiets, spraak, plekken, aantal, zicht, rustig, kramen = [], nu, plaats }: Opzet,
) {
  const { informatie, gemeente: hal } = station;
  const balie = maakBalie({ informatie, plekken, aantal, zicht, rustig });
  const gemeente = maakGemeente({ hal, plekken, vanaf: aantal + balie.alle.length, teken: zicht.teken, rustig });
  const kooplui = maakKooplui({ kramen, vanaf: aantal + balie.alle.length + gemeente.alle.length, zicht, nu, rustig });
  const voor = [...balie.alle, ...gemeente.alle, ...kooplui.alle];
  const fietsenmaker = maakFietsenmaker({ winkel: station.fietswinkel, vanaf: aantal + voor.length, zicht, rustig });
  const vast = [...voor, ...fietsenmaker.alle];
  const samen = { station, wereld, speler, zicht, rustig, spraak };
  const hulp = maakPoorthulp({ ...samen, nr: aantal + vast.length, poort });
  const politie = maakPolitie({ ...samen, nr: aantal + vast.length + hulp.alle.length, fiets });
  const nrGids = aantal + vast.length + hulp.alle.length + politie.alle.length;
  const gids = rondleidingBij(plaats?.code) && maakGids({ ...samen, nr: nrGids, teken: zicht.teken });
  const opPad = () => gids?.spreekt() ?? [];
  const naarJouToe = (): readonly Reiziger[] => [...hulp.aanwezig(), ...politie.aanwezig()];
  const opHunPlek = (): readonly Reiziger[] => [...balie.personeel(), ...gemeente.aanwezig(), ...kooplui.aanwezig(),
    ...fietsenmaker.aanwezig()];
  return {
    /** Iedereen die hier werkt, ook wie naar je toe komt. */
    werkers: (): readonly Reiziger[] => [...opHunPlek(), ...naarJouToe(), ...(gids?.aanwezig() ?? [])],
    omstanders: (): Omstander[] => [...balie.omstanders(), ...naarJouToe().map(({ loper }) => loper), ...(gids?.omstanders() ?? [])],
    balie, gemeente, hulp, politie, gids, helpt: kooplui.helpt,
    alle: [...vast, ...hulp.alle, ...politie.alle, ...(gids?.alle ?? [])],
    /** Wie aan een vaste plek werkt, en de gids; met wie naar je toe komt, praat je via zijn eigen knoppen. */
    aanwezig: (): readonly Reiziger[] => [...opHunPlek(), ...opPad()],
    ververs(sec: number, ik: Plaats, reizigers: readonly Reiziger[], beeld: Beeld) {
      balie.ververs(sec, ik, reizigers, beeld);
      gemeente.ververs(sec, ik, reizigers, beeld);
      kooplui.ververs(sec, ik, beeld);
      fietsenmaker.ververs(sec, ik, beeld);
      hulp.ververs(sec, beeld);
      politie.ververs(sec, beeld);
      gids?.ververs(sec, beeld);
    },
  };
}
