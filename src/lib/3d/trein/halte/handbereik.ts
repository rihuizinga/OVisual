import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { TreinZitplek } from '../loopvlakken';
import { isBuiten, spullenBij, stoelenBij } from './binnen';
import type { Haltetrein } from './haltetrein';
import { instapknop } from './instapdeur';
import type { Treinopzet } from './sporen';

type Instap = Pick<Treinopzet, 'loop' | 'inRolstoel' | 'dicht'>;

/** Wat de speler nu in handbereik heeft. */
function dingenBij({ trein, naam, ikBinnen, instappen, fase }: Haltetrein, ik: Plaats, { loop, inRolstoel, dicht }: Instap): Bedienbaar[] {
  const wens = { trein, naam, ikBinnen, instappen, inRolstoel: inRolstoel?.() ?? false, dicht, loop };
  const knop = fase === 'staat' ? instapknop(wens, ik) : null;
  return [...(knop ? [knop] : []), ...spullenBij(trein, ik)];
}

/** Wat de speler rond zich heeft in de treinen van dit station. */
export function maakHandbereik(treinen: () => Haltetrein[], ik: () => Plaats, instap: Instap) {
  /** De trein waar de speler in is. */
  const mijn = () => treinen().find(({ ikBinnen }) => ikBinnen) ?? null;
  return {
    mijn,
    /** Knoppen en spullen om je heen, met "Instappen" of "Uitstappen" bij een open deur. */
    bedienbaar: (): Bedienbaar[] => treinen().flatMap((trein) => dingenBij(trein, ik(), instap)),
    /** Stoelen vlak bij je in de trein waar je in staat; de dichtstbijzijnde eerst. */
    zitplekken: (): TreinZitplek[] => stoelenBij(mijn()?.trein.zitplekken ?? [], ik()),
    ruimte: {
      /** Is deze plek buiten de trein waar je in bent? Houd de camera daar weg. */
      dicht(x: number, y: number, z: number): boolean {
        const eigen = mijn();
        return eigen !== null && isBuiten(eigen.trein, { x, y, z });
      },
    },
  };
}
