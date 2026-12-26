import { euro } from '@/lib/winkel/geld';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { TAS_VOL } from '@/lib/winkel/scherm';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Handeling } from '../../wereld/typen';
import { inWinkel } from '../indeling/stelsel';
import type { Deurplek, Indeling, Vakplek } from '../indeling/typen';

const [SCHAP_BEREIK, DEUR_BEREIK] = [1.25, 1.5];
const HANDEN_VOL = 'Je handen zijn vol. Pak een mandje of reken eerst af.';

/** Wie er pakt, uit welke voorraad, en hoe we zeggen dat het gelukt is. */
export interface Grijper {
  staat: Winkelstaat;
  wie: string;
  /** Waar je in deze winkel betaalt, zoals "bij de zelfscankassa". */
  betaalplek: string;
  zeg?: ((tekst: string) => void) | undefined;
}

/** Je hand zit vaak achter je rug: daarom zeggen we ook dat je iets hebt. */
function pakIets({ staat, wie, betaalplek, zeg }: Grijper, vak: string, id: string) {
  if (staat.pak(wie, vak) === 'gepakt') zeg?.(`${metHoofdletter(product(id).naam)} gepakt. Betalen doe je ${betaalplek}.`);
}

/** Zolang mag je kiezen voordat de deur vanzelf dichtvalt. */
const KIEZEN_SEC = 25;

const openen = (deur: string, staat: Winkelstaat): Handeling =>
  ({ id: 'open', naam: 'Koeling open', gebaar: 'drukken', doe: () => staat.openDeur(deur, KIEZEN_SEC) });

/** Een glazen deur. Is hij open, dan kies je meteen uit wat erachter ligt. */
function deurDing(deur: Deurplek, inhoud: readonly Vakplek[], grijper: Grijper): Bedienbaar {
  const { staat, wie } = grijper;
  const { id, x, y, z, hoek, breed, hoog, kant, sta } = deur;
  // Net voor het glas: zo is de deur dichterbij dan wat erachter staat.
  const [px, pz] = inWinkel({ x, z, hoek }, (kant * breed) / 2, 0.15);
  const open = () => staat.deuren.isOpen(id);
  const vol = () => staat.dingen(wie).length >= staat.ruimte(wie);
  /** Elk product één keer, ook als het op meer planken ligt. */
  const pakken = () => {
    const eerste = new Map(inhoud.filter((vak) => staat.voorraad.aantal(vak.id) > 0).map((vak) => [vak.product, vak] as const));
    return [...eerste.values()].map((vak): Handeling => {
      const { naam, prijs } = product(vak.product);
      const doe = () => pakIets(grijper, vak.id, vak.product);
      return { id: vak.id, naam: `${metHoofdletter(naam)}, ${euro(prijs)}`, gebaar: 'pakken', doe };
    });
  };
  return {
    id, naam: 'Koeling', bereik: DEUR_BEREIK,
    plek: () => ({ x: px, y: y + hoog * 0.5, z: pz }),
    sta: () => sta,
    handelingen() {
      if (!open()) return [openen(id, staat)];
      if (vol()) return [];
      return [...pakken(), { id: 'dicht', naam: 'Koeling dicht', gebaar: 'drukken', doe: () => staat.deuren.dicht(id) }];
    },
    reden: () => (open() && vol() ? HANDEN_VOL : null),
  };
}

/** Eén product op de plank: pakken, of terugleggen wat je hier vandaan hebt. */
function vakDing(vak: Vakplek, grijper: Grijper): Bedienbaar {
  const { staat, wie } = grijper;
  const { naam, prijs, maat } = product(vak.product);
  const [x, y, z] = vak.voor[Math.floor(vak.voor.length / 2)]!;
  const plek = { x, y: y + maat[1] / 2, z };
  const prijsje = euro(prijs);
  const dicht = () => vak.deur !== null && !vak.luik && !staat.deuren.isOpen(vak.deur);
  const vol = () => (vak.luik ? !staat.past(wie, 1) : staat.dingen(wie).length >= staat.ruimte(wie));

  function handelingen(): Handeling[] {
    // Achter glas: eerst de deur open, dan pas pakken.
    if (dicht()) return vol() || staat.voorraad.aantal(vak.id) === 0 ? [] : [openen(vak.deur!, staat)];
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
    id: vak.id,
    // Achter een dichte deur is het gewoon de koeling: anders staat de lijst vol dingen waar je nog niet bij kunt.
    get naam() { return dicht() ? 'Koeling' : metHoofdletter(naam); },
    bereik: SCHAP_BEREIK, plek: () => plek, sta: () => vak.sta, handelingen,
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
  return [
    ...koel.map((deur) => deurDing(deur, vakken.filter((vak) => vak.deur === deur.id), grijper)),
    ...vakken.filter(({ achterBalie }) => !achterBalie).map((vak) => vakDing(vak, grijper)),
  ];
}
