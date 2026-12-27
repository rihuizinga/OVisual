import type { Coordinaat } from '@/services/ov/types';
import { klankplekken } from '@/lib/3d/omgeving/bijzonder/markt/klinkt';
import { orgelNu } from '@/lib/3d/omgeving/bijzonder/markt/orgel/stand';
import type { Straatklank } from './straat';

/** Zo hoog hangen de klokken van de Nieuwe Kerk ongeveer. */
const KLOK_M = 50;

/** De klokken van de Nieuwe Kerk en het draaiorgel; bij een ander station gebeurt er niets. Geeft terug hoe je het weghaalt. */
export function zetMarktklank(klank: Pick<Straatklank, 'voegTorenToe' | 'voegOrgelToe'>, midden: Coordinaat): () => void {
  const plekken = klankplekken(midden);
  if (!plekken) return () => {};
  const { toren, orgel, hoek } = plekken;
  const weg = [
    klank.voegTorenToe({ x: toren[0], y: KLOK_M, z: toren[1] }),
    klank.voegOrgelToe({
      plek: { x: orgel[0], y: 0, z: orgel[1] }, hoek,
      speelt: () => orgelNu().speelt, maat: () => orgelNu().maat, wijsje: () => orgelNu().wijsje,
    }),
  ];
  return () => weg.forEach((stop) => stop());
}
