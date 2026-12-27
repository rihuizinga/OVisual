import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Klankmens } from '@/lib/3d/geluid/typen';
import type { Reiziger } from '@/lib/3d/reizigers/typen';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Houding, Plaats } from '@/lib/3d/wereld/typen';
import { laatPraten, type Prater } from './stemmen';

/** Verder weg hoor je iemand anders niet meer lopen, en mensen op een andere verdieping ook niet. */
const [STAP_HOORBAAR_M, VERDIEPING_M] = [12, 4];
/** Wie alleen is zegt niets, maar een volle hal is nooit helemaal stil. */
const ALLEEN = 0.25;

type Klankreiziger = Pick<Reiziger, 'nr' | 'houding' | 'gezelschap'> & { uiterlijk: { accessoires: { koffer: string | null } } };

/** Een groepje praat; de wieltjes hoor je alleen bij wie echt een koffer trekt. */
const alsKlankmens = ({ nr, houding, gezelschap, uiterlijk }: Klankreiziger): Klankmens => ({
  id: `reiziger-${nr}`, plek: houding, snelheid: houding.snelheid, koffer: uiterlijk.accessoires.koffer !== null, eigenVoeten: true,
  praat: gezelschap && gezelschap.leden.length > 1 ? 1 : ALLEEN,
});

/** Laat de mensen om je heen horen: hun voeten, koffers en stemmen door elkaar. */
export function maakMensenklank(
  geluid: Pick<Geluid, 'voetstap' | 'volgMensen' | 'zeg'>, navigatie: Pick<Stationsplaats['navigatie'], 'vloerBij'>, ik: () => Plaats,
) {
  const opMijnVerdieping = ({ houding }: { houding: Houding }) => Math.abs(houding.y - ik().y) < VERDIEPING_M;
  return {
    /** Geef elk beeld bij wie er net een voet neerkwam. */
    stappen(lopers: readonly { houding: Houding }[]) {
      for (const loper of lopers) {
        const { houding } = loper;
        if (Math.hypot(houding.x - ik().x, houding.z - ik().z) > STAP_HOORBAAR_M || !opMijnVerdieping(loper)) continue;
        const vloer = navigatie.vloerBij(houding);
        if (vloer) geluid.voetstap({ plek: houding, snelheid: houding.snelheid, vloer: vloer.soort, laag: vloer.laag });
      }
    },
    /** Laat reizigers horen, en ook wat ze zeggen. Geeft hoe je daarmee stopt; anders blijft hun station voor altijd in het geheugen. */
    volgReizigers(wie: () => readonly Klankreiziger[], praat?: Prater): () => void {
      if (praat) laatPraten(geluid, praat);
      return geluid.volgMensen(() => wie().filter(opMijnVerdieping).map(alsKlankmens));
    },
  };
}
