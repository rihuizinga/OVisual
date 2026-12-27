import type { Overdracht } from '@/lib/3d/trein/halte/sporen';
import { maakOnderweg } from '@/lib/3d/trein/meerijden/onderweg';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Houding, Plaats, Stand } from '../typen';
import { uitstappenIn } from './berichten';
import { betereStoel, naastStoelen, vanuitTrein } from './inTrein';

type Onderweg = Parameters<typeof maakOnderweg>[0];

interface Opzet extends Onderweg {
  overdracht: Overdracht;
  /** Zit de speler in een rolstoel? */
  inRolstoel?: () => boolean;
}

/**
 * De rit naar het volgende station, te gebruiken als een halte. Jij en de trein blijven op hun plek, in de meters van het vertrekstation;
 * buiten schuift alles voorbij. Zegt `ververs` ja, geef dan `stop()` aan `ontvang` van het volgende station.
 */
export function maakMeerijden(opzet: Opzet) {
  const onderweg = maakOnderweg(opzet);
  let gestopt = false;
  const stop = () => {
    gestopt = true;
    return onderweg.stop();
  };
  const { groep, trein, bron, volgende, naam, zitplekken, bedienbaar, ruimte, stoelen, rolstoelplekken } = onderweg;
  return {
    groep, trein, bron, volgende, naam, bedienbaar, zitplekken,
    midden: onderweg.midden,
    nogMeters: onderweg.nogMeters,
    /** Seconden tot de verwachte aankomst. */
    nogSec: onderweg.nogSec,
    zetLampen: onderweg.zetLampen,
    /** Een nieuwere verwachte aankomsttijd, in milliseconden. */
    zetAankomst: onderweg.zetAankomst,
    bijStoel: (ik: Plaats): Stand | null => naastStoelen(stoelen(), ik)[0] ?? null,
    betereStoel: (stoel: Plaats & { id: string }, ik: Plaats) => betereStoel(stoelen(), stoel, ik, opzet.navigatie),
    bestemmingen: (ik: Plaats, gaZitten: () => void): Bestemmingsgroep[] =>
      vanuitTrein(stoelen(), ik, gaZitten, null, uitstappenIn(volgende.naam), opzet.inRolstoel?.() ? rolstoelplekken : undefined),
    mensen: (): { houding: Houding }[] => [],
    binnen: () => true,
    dicht: ruimte.dicht,
    /**
     * Elk beeld, met de tijd in milliseconden, net als bij een halte. `klaar`: het volgende station staat er; anders wacht de trein
     * ervoor. True als dat station het nu moet overnemen.
     */
    ververs: (sec: number, nu: number, ik: Plaats, _oog: Plaats, klaar: boolean): boolean => onderweg.ververs(sec, nu, ik, klaar),
    /** Ruimt het landschap op en geeft de trein, met jou erin, door aan `ontvang`. */
    stop,
    /** Sluit de wereld onderweg, dan gaat ook de trein weg. Na `stop` is de trein van het volgende station en blijft hij heel. */
    opruimen() {
      if (!gestopt) stop().trein.opruimen();
      groep.removeFromParent();
    },
  };
}

export type Meerijden = ReturnType<typeof maakMeerijden>;
