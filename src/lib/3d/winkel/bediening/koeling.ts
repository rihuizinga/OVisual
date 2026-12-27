import { euro } from '@/lib/winkel/geld';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import type { Bedienbaar, Handeling } from '../../wereld/typen';
import { inWinkel } from '../indeling/stelsel';
import type { Deurplek, Vakplek } from '../indeling/typen';
import { maakMeer } from './meer';
import { HANDEN_VOL, pakIets, type Grijper } from './grijper';

const BEREIK = 1.5;
/** Zolang mag je kiezen voordat de deur vanzelf dichtvalt. */
const KIEZEN_SEC = 25;

/** Eerst de deur open, en dan kiezen uit alles wat erachter ligt. Wat je aanwees staat bovenaan. */
function maakKeuze({ id }: Deurplek, inhoud: readonly Vakplek[], grijper: Grijper, aangewezen?: Vakplek) {
  const { staat, wie } = grijper;
  const open = () => staat.deuren.isOpen(id);
  const vol = () => staat.dingen(wie).length >= staat.ruimte(wie);
  // Wie nog bladert, is nog aan het kiezen: dan valt de deur niet dicht.
  const meer = maakMeer(() => staat.openDeur(id, KIEZEN_SEC));
  const volgorde = aangewezen ? [aangewezen, ...inhoud.filter((vak) => vak !== aangewezen)] : inhoud;

  /** Elk product één keer, ook als het op meer planken ligt. */
  function pakken(): Handeling[] {
    const gehad = new Set<string>();
    return volgorde.flatMap((vak) => {
      if (gehad.has(vak.product) || staat.voorraad.aantal(vak.id) === 0) return [];
      gehad.add(vak.product);
      const { naam, prijs } = product(vak.product);
      const doe = () => pakIets(grijper, vak.id, vak.product);
      return [{ id: vak === aangewezen ? 'pak' : vak.id, naam: `${metHoofdletter(naam)}, ${euro(prijs)}`, gebaar: 'pakken', doe }];
    });
  }

  const terugleggen = (): Handeling[] => staat.dingen(wie)
    .filter(({ vak }) => inhoud.some((een) => een.id === vak))
    .map((ding) => ({
      id: ding.vak === aangewezen?.id ? 'terug' : `terug-${ding.id}`, naam: `${metHoofdletter(product(ding.product).naam)} terugleggen`,
      gebaar: 'pakken', doe: () => void staat.legTerug(wie, ding.id),
    }));

  return {
    handelingen(): Handeling[] {
      if (!open()) return [{ id: 'open', naam: 'Koeling open', gebaar: 'drukken', doe: () => staat.openDeur(id, KIEZEN_SEC) }];
      if (vol()) return meer(terugleggen());
      const dicht: Handeling = { id: 'dicht', naam: 'Koeling dicht', gebaar: 'drukken', doe: () => staat.deuren.dicht(id) };
      // Wat je net pakte, leg je zonder bladeren weer terug.
      const [eerste, ...rest] = pakken();
      return meer([...(eerste ? [eerste] : []), ...terugleggen(), ...rest, dicht]);
    },
    reden: () => (open() && vol() ? HANDEN_VOL : null),
  };
}

/** Een glazen deur en alles erachter. Het heet allemaal "Koeling", zodat die maar één keer in een lijst staat. */
export function koelingDingen(deur: Deurplek, inhoud: readonly Vakplek[], grijper: Grijper): Bedienbaar[] {
  const { id, x, y, z, hoek, breed, hoog, kant, sta } = deur;
  // De greep, net voor het glas: zo is de deur dichterbij dan wat erachter staat.
  const [px, pz] = inWinkel({ x, z, hoek }, kant * (breed - 0.05), 0.15);
  const plek = { x: px, y: y + hoog * 0.5, z: pz };
  return [
    { id, naam: 'Koeling', bereik: BEREIK, plek: () => plek, sta: () => sta, ...maakKeuze(deur, inhoud, grijper) },
    ...inhoud.map((vak): Bedienbaar => {
      const [vx, vy, vz] = vak.voor[Math.floor(vak.voor.length / 2)]!;
      const hier = { x: vx, y: vy + product(vak.product).maat[1] / 2, z: vz };
      const keuze = maakKeuze(deur, inhoud, grijper, vak);
      return { id: vak.id, naam: 'Koeling', bereik: BEREIK, plek: () => hier, sta: () => vak.sta, ...keuze };
    }),
  ];
}
