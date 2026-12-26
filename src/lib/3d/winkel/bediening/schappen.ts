import { euro } from '@/lib/winkel/geld';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { TAS_VOL } from '@/lib/winkel/scherm';
import type { Bedienbaar, Handeling } from '../../wereld/typen';
import type { Indeling, Vakplek } from '../indeling/typen';
import { HANDEN_VOL, pakIets, type Grijper } from './grijper';
import { koelingDingen } from './koeling';

const SCHAP_BEREIK = 1.25;

/** Eén product op de plank: pakken, of terugleggen wat je hier vandaan hebt. */
function vakDing(vak: Vakplek, grijper: Grijper): Bedienbaar {
  const { staat, wie } = grijper;
  const { naam, prijs, maat } = product(vak.product);
  const [x, y, z] = vak.voor[Math.floor(vak.voor.length / 2)]!;
  const plek = { x, y: y + maat[1] / 2, z };
  const prijsje = euro(prijs);
  const vol = () => (vak.luik ? !staat.past(wie, 1) : staat.dingen(wie).length >= staat.ruimte(wie));

  function handelingen(): Handeling[] {
    const mijn = staat.dingen(wie).find((ding) => ding.vak === vak.id);
    const lijst: Handeling[] = [];
    if (vak.luik && !vol() && staat.voorraad.aantal(vak.id) > 0) {
      const doe = () => {
        staat.openDeur(vak.deur!);
        staat.pak(wie, vak.id);
      };
      lijst.push({ id: 'pak', naam: `${metHoofdletter(naam)} kopen voor ${prijsje}`, gebaar: 'pakken', doe });
    } else if (!vol() && staat.voorraad.aantal(vak.id) > 0) {
      const doe = () => pakIets(grijper, vak.id, vak.product);
      lijst.push({ id: 'pak', naam: `${metHoofdletter(naam)} pakken, ${prijsje}`, gebaar: 'pakken', doe });
    }
    if (mijn) lijst.push({ id: 'terug', naam: 'Terugleggen', gebaar: 'pakken', doe: () => void staat.legTerug(wie, mijn.id) });
    return lijst;
  }

  return {
    id: vak.id, naam: metHoofdletter(naam), bereik: SCHAP_BEREIK, plek: () => plek, sta: () => vak.sta, handelingen,
    reden() {
      if (staat.voorraad.aantal(vak.id) === 0) return 'Uitverkocht';
      if (!vol()) return null;
      return vak.luik ? `Je tas is vol. ${TAS_VOL}` : HANDEN_VOL;
    },
  };
}

/** Alles wat je zelf van een plank kunt pakken, met de deuren ervoor. */
export function schapBediening({ vakken, deuren }: Indeling, grijper: Grijper): Bedienbaar[] {
  const koel = deuren.filter(({ id }) => !id.startsWith('luik'));
  const achterGlas = new Set(koel.map(({ id }) => id));
  return [
    ...koel.flatMap((deur) => koelingDingen(deur, vakken.filter((vak) => vak.deur === deur.id), grijper)),
    ...vakken.filter(({ achterBalie, deur }) => !achterBalie && !achterGlas.has(deur ?? '')).map((vak) => vakDing(vak, grijper)),
  ];
}
