import { euro } from '@/lib/winkel/geld';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { TAS_VOL } from '@/lib/winkel/scherm';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Handeling } from '../../wereld/typen';
import { inWinkel } from '../indeling/stelsel';
import type { Deurplek, Indeling, Vakplek } from '../indeling/typen';

const [SCHAP_BEREIK, DEUR_BEREIK] = [1.25, 1.5];
const HANDEN_VOL = 'Je handen zijn vol. Pak een mandje of reken eerst af.';

function deurDing({ id, x, y, z, hoek, breed, hoog, kant, sta }: Deurplek, staat: Winkelstaat): Bedienbaar {
  const [px, pz] = inWinkel({ x, z, hoek }, kant * breed * 0.85, 0.05);
  const open = () => staat.deuren.isOpen(id);
  return {
    id, naam: 'Koeling', bereik: DEUR_BEREIK,
    plek: () => ({ x: px, y: y + hoog * 0.5, z: pz }),
    sta: () => sta,
    handelingen: () => [open()
      ? { id: 'dicht', naam: 'Koeling dicht', gebaar: 'drukken', doe: () => staat.deuren.dicht(id) }
      : { id: 'open', naam: 'Koeling open', gebaar: 'drukken', doe: () => staat.openDeur(id) }],
  };
}

/** Eén product op de plank: pakken, of terugleggen wat je hier vandaan hebt. */
function vakDing(vak: Vakplek, staat: Winkelstaat, wie: string): Bedienbaar {
  const { naam, prijs, maat } = product(vak.product);
  const [x, y, z] = vak.voor[Math.floor(vak.voor.length / 2)]!;
  const plek = { x, y: y + maat[1] / 2, z };
  const prijsje = euro(prijs);
  const dicht = () => vak.deur !== null && !vak.luik && !staat.deuren.isOpen(vak.deur);
  const vol = () => (vak.luik ? !staat.past(wie, 1) : staat.dingen(wie).length >= staat.ruimte(wie));

  function handelingen(): Handeling[] {
    if (dicht()) return [];
    const mijn = staat.dingen(wie).find((ding) => ding.vak === vak.id);
    const lijst: Handeling[] = [];
    if (vak.luik && !vol() && staat.voorraad.aantal(vak.id) > 0) {
      const doe = () => {
        staat.openDeur(vak.deur!);
        staat.pak(wie, vak.id);
      };
      lijst.push({ id: 'pak', naam: `${metHoofdletter(naam)} kopen voor ${prijsje}`, gebaar: 'pakken', doe });
    } else if (!vol() && staat.voorraad.aantal(vak.id) > 0) {
      const doe = () => void staat.pak(wie, vak.id);
      lijst.push({ id: 'pak', naam: `${metHoofdletter(naam)} pakken, ${prijsje}`, gebaar: 'pakken', doe });
    }
    if (mijn) lijst.push({ id: 'terug', naam: 'Terugleggen', gebaar: 'pakken', doe: () => void staat.legTerug(wie, mijn.id) });
    return lijst;
  }

  return {
    id: vak.id, naam: metHoofdletter(naam), bereik: SCHAP_BEREIK, plek: () => plek, sta: () => vak.sta, handelingen,
    reden() {
      if (dicht()) return 'De deur van de koeling is dicht';
      if (staat.voorraad.aantal(vak.id) === 0) return 'Uitverkocht';
      if (!vol()) return null;
      return vak.luik ? `Je tas is vol. ${TAS_VOL}` : HANDEN_VOL;
    },
  };
}

/** Alles wat je zelf van een plank kunt pakken, met de deuren ervoor. */
export function schapBediening({ vakken, deuren }: Indeling, staat: Winkelstaat, wie: string): Bedienbaar[] {
  const koel = deuren.filter(({ id }) => !id.startsWith('luik'));
  return [
    ...koel.map((deur) => deurDing(deur, staat)),
    ...vakken.filter(({ achterBalie }) => !achterBalie).map((vak) => vakDing(vak, staat, wie)),
  ];
}
