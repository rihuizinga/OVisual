import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { TreinZitplek } from '../../trein/loopvlakken';
import type { Plaats } from '../../wereld/typen';
import { groepVan } from '../gang/gezelschap';
import { ver } from '../plek/meten';
import { nieuweRit } from '../trein/aankomst';
import { leesDeuren, rondDeur } from '../trein/deuren';
import { LAATSTE_SEC, maakKeuze } from '../trein/keuze';
import { houVast } from '../trein/meerijden';
import type { Perronopzet } from '../trein/perrondienst';
import type { Reiziger } from '../typen';
import { zetNeer } from './neerzetten';
import type { Vervagen } from './vervagen';

/** Net binnen de dichtstbijzijnde deur. Bij een korte trein staan de meesten verderop; ook zij stappen in. */
function dichtsteDeur(halte: Haltetrein, plek: Plaats): Plaats {
  const binnen = leesDeuren(halte).map((deur) => rondDeur(halte, deur).binnen);
  return binnen.reduce((beste, een) => (ver(een, plek) < ver(beste, plek) ? een : beste), binnen[0] ?? plek);
}

/** Laat wie op deze trein wacht op het perron vervagen en op een stoel verschijnen. Geeft waar als er iemand aan de beurt was. */
export function maakRustigInstappen(opzet: Perronopzet, vervagen: Vervagen) {
  const { mensen, wereld: { navigatie, plekken }, toeval, ik, bijAfscheid, bestemmingen } = opzet;
  const { kiesStoel } = maakKeuze({ toeval, ik, ritten: () => mensen().filter(({ rit }) => rit) });

  function neemPlaats(r: Reiziger, halte: Haltetrein, zitje: TreinZitplek) {
    r.rit = { ...nieuweRit(halte, '', 'erin'), stoel: zitje.id };
    vervagen.wissel(r, () => {
      plekken.laatLos(r.nr);
      const doel = { ...zitje.gang, hoek: zitje.hoek };
      zetNeer(r, doel, { naam: 'zit in de trein', gebied: '', doel, zitje, duur: Infinity, gebaren: ['zitten', 'telefoon', 'zitten'] });
      r.gezelschap = null;
      houVast(r, r.rit!);
    });
  }

  /** Een groepje gaat samen, of niet. */
  return (halte: Haltetrein): boolean => {
    if (!halte.instappen || halte.nog < LAATSTE_SEC) return false;
    for (const r of mensen()) {
      const leden = groepVan(r);
      const opPerron = leden.every((lid) => !lid.rit && !vervagen.bezig(lid) && navigatie.vloerBij(lid.loper.plek)?.soort === 'perron');
      if (leden[0] !== r || !opPerron || !bestemmingen.past(r, halte)) continue;
      const gekozen: TreinZitplek[] = [];
      for (const lid of leden) {
        const stoel = kiesStoel(halte, dichtsteDeur(halte, lid.loper.plek), gekozen);
        if (stoel) gekozen.push(stoel);
      }
      if (gekozen.length < leden.length) continue;
      const praat = leden.find(({ aandacht }) => aandacht);
      if (praat) bijAfscheid(praat);
      leden.forEach((lid, i) => neemPlaats(lid, halte, gekozen[i]!));
      return true;
    }
    return false;
  };
}
