import * as THREE from 'three';
import type { Fietsbeeld } from '../rijden/fietser';
import { wielen } from '../rijden/plaats';
import { maakToeval } from '../toeval';
import type { Fietstype } from '../typen';
import { volgRijroute } from '../verkeer/volgRijroute';
import { bouwFiets } from '../vorm/bouwFiets';
import type { Rijvlak } from '../wegen/rijvlak';
import { zoekRijroute } from '../wegen/zoekRijroute';
import { maakPop } from './pop';

const EINDPUNTEN = [[77, -40], [-52, 0], [-35, 160], [-119, -270], [150, 130], [-52, -100], [20, 60]] as const;
const TYPEN: readonly Fietstype[] = ['stadsfiets', 'moederfiets', 'sportfiets', 'bakfiets', 'vouwfiets'];

/** Andere fietsers die door Delft rijden en rekening houden met de speler. Wie er is, begint aan een nieuwe rit. */
export function maakVerkeer(rijvlak: Rijvlak, aantal: number) {
  const groep = new THREE.Group();
  const toeval = maakToeval(7);
  const kies = <T>(uit: readonly T[]) => uit[Math.floor(toeval() * uit.length)]!;
  const routes = aantal ? EINDPUNTEN
    .flatMap((van) => EINDPUNTEN.filter((naar) => naar !== van).map((naar) => zoekRijroute(rijvlak, van, naar)))
    .filter((route) => route !== null) : [];
  const nieuweRit = () => volgRijroute(kies(routes), { begin: 5 + toeval() * 90, tempo: 3.5 + toeval() * 2 });
  type Rijder = { rit: ReturnType<typeof nieuweRit>; fiets: ReturnType<typeof bouwFiets>; pop: ReturnType<typeof maakPop> };
  const rijders: Rijder[] = [];
  const vrij = (rit: Rijder['rit'], behalve?: Rijder) => wielen(rit.stand(), rijvlak.rijdbaar) && rijders.every((ander) =>
    ander === behalve || Math.hypot(ander.rit.stand().x - rit.stand().x, ander.rit.stand().z - rit.stand().z) > 4);

  for (let poging = 0; routes.length && rijders.length < aantal && poging < aantal * 20; poging++) {
    const rit = nieuweRit();
    if (!vrij(rit)) continue;
    const [fiets, pop] = [bouwFiets(TYPEN[rijders.length % TYPEN.length]!), maakPop()];
    groep.add(fiets.groep, pop.groep);
    rijders.push({ rit, fiets, pop });
  }

  return {
    groep,
    standen: () => rijders.map(({ rit }) => rit.stand()),
    ververs(sec: number, { x, y, z, hoek, snelheid }: Fietsbeeld) {
      const speler = { plek: { x, y, z }, hoek, snelheid, soort: 'speler' as const };
      for (const rijder of rijders) {
        const anderen = rijders.filter((ander) => ander !== rijder).map(({ rit }) => rit.alsWeggebruiker());
        rijder.fiets.zetStand(rijder.rit.ververs(sec, rijvlak.rijdbaar, [speler, ...anderen]));
        rijder.pop.ververs(rijder.fiets.grepen());
        if (!rijder.rit.klaar()) continue;
        const rit = nieuweRit();
        if (vrij(rit, rijder)) rijder.rit = rit;
      }
    },
  };
}
