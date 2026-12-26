import type { Nakijkwerk } from '../typen.ts';
import { commits, HOOFDTAK } from './git.ts';
import { schoneTekst } from './schoon.ts';

/** Op deze tak zet de hoofdarchitect werk klaar; GitHub controleert het voordat het naar de hoofdversie gaat. */
const CONTROLETAK = 'origin/controle/samen';
const MAX = 12;

/** Werk op de controletak dat nog niet in de hoofdversie zit. De uitslag van GitHub zelf kennen we hier niet. */
export const leesNakijkwerk = (project: string): Nakijkwerk[] =>
  commits(project, `${HOOFDTAK}..${CONTROLETAK}`)
    .slice(0, MAX)
    .map(({ tijd, onderwerp }) => ({ tijd, onderwerp: schoneTekst(onderwerp, 120) }));
