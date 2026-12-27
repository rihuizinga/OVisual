import type { Vertrek } from '@/services/ov/types';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import { isBinnen } from '../trein/meerijden';
import type { Gezelschap, Reiziger } from '../typen';

/** Kijkt mee bij de treinen: eerst eruit, dan erin, niemand na het fluitje, en een groepje blijft bij elkaar. */
export function maakTreinkeuring(klachten: string[], vertrekken: readonly Pick<Vertrek, 'rit' | 'bestemming' | 'via'>[]) {
  const vorige = new Map<number, Haltetrein | null>();
  const telling = { eruit: 0, erin: 0, mee: 0 };
  const groepen = new Map<Gezelschap, readonly Reiziger[]>();
  const meld = (sec: number, r: Reiziger, wat: string) => {
    const doet = `${r.fase}, ${r.stap?.naam}, ${r.rit?.wil} ${r.rit?.fase}, nog ${r.rit?.halte.nog.toFixed(1)}`;
    klachten.push(`${sec.toFixed(1)} s: ${r.nr} ${wat} (${doet}, ${JSON.stringify(r.loper.plek)})`);
  };

  function keurDeur(r: Reiziger, halte: Haltetrein, mensen: readonly Reiziger[], sec: number) {
    // Wie net uitstapt, staat soms nog even op de drempel.
    if (r.reisdoel !== 'vertrekt') return;
    telling.erin++;
    if (!halte.instappen) meld(sec, r, 'stapt in na het fluitje');
    const { bestemming, via } = vertrekken.find(({ rit }) => rit === halte.rit)!;
    const naar = (r.gezelschap?.leden[0] ?? r).naar;
    if (![bestemming, ...via].includes(naar!)) meld(sec, r, `moet naar ${naar}, maar stapt in de trein naar ${bestemming}`);
    const nogErin = mensen.some(({ rit, loper }) =>
      rit?.halte === halte && rit.wil === 'eruit' && rit.deur === r.rit?.deur && isBinnen(halte, loper.plek));
    if (nogErin) meld(sec, r, 'stapt in terwijl er nog iemand uit moet');
  }

  function keurGroepen(mensen: readonly Reiziger[], sec: number) {
    for (const [groep, leden] of groepen) {
      // Wie weg is, maakt plaats voor een ander op hetzelfde nummer.
      if (leden.some(({ gezelschap }) => gezelschap !== groep)) {
        groepen.delete(groep);
        continue;
      }
      const weg = leden.filter(({ rit }) => rit?.mee);
      if (weg.length === 0) continue;
      groepen.delete(groep);
      if (weg.length < leden.length) meld(sec, leden.find(({ rit }) => !rit?.mee)!, 'blijft alleen achter');
    }
    for (const { gezelschap, rit } of mensen) if (gezelschap && rit?.wil === 'erin') groepen.set(gezelschap, [...gezelschap.leden]);
  }

  return {
    telling,
    keur(mensen: readonly Reiziger[], treinen: readonly Haltetrein[], sec: number) {
      keurGroepen(mensen, sec);
      const nu = new Map<number, Haltetrein | null>();
      for (const r of mensen) {
        const halte = r.rit?.mee ? r.rit.halte : (treinen.find((een) => isBinnen(een, r.loper.plek)) ?? null);
        nu.set(r.wie, halte);
        const was = vorige.get(r.wie);
        // Net in een trein die nog moet komen.
        if (was === undefined || r.rit?.mee || was === halte) continue;
        if (halte) keurDeur(r, halte, mensen, sec);
        else if (was?.fase === 'staat') telling.eruit++;
        else meld(sec, r, 'valt uit een rijdende trein');
      }
      telling.mee += [...vorige].filter(([wie, trein]) => trein && !nu.has(wie)).length;
      vorige.clear();
      nu.forEach((trein, wie) => vorige.set(wie, trein));
    },
  };
}
