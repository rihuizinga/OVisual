import type { Toeval } from './kies';

/** Zo begin je als je naast of tegenover iemand zit: wat jij zegt, en wat de ander daarop zegt. */
export const NAAST_ELKAAR: readonly (readonly [jij: string, ander: string])[] = [
  ['Is deze plek vrij?', 'Ja hoor, zit lekker.'],
  ['Zit hier al iemand?', 'Nee hoor, ga je gang.'],
  ['Mag ik hier zitten?', 'Tuurlijk, plek genoeg.'],
  ['Zo, even zitten.', 'Groot gelijk.'],
  ['Hoi. Ook even zitten?', 'Ja, mijn benen vonden het tijd.'],
  ['Goed plekje, dit.', 'Vind ik ook. Je ziet hier alles.'],
];

export const kiesNaastElkaar = (toeval: Toeval) => NAAST_ELKAAR[Math.floor(toeval() * NAAST_ELKAAR.length)]!;
