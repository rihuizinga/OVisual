import type { Afval, Afvalsoort } from '../3d/wereld/afval/afval';
import type { Gebaar, Handeling, Plaats } from '../3d/wereld/typen';
import { product } from './producten';
import { deelOver, hapnaam, type Tas } from './tas';

/** Met de hand naar je mond; je personage weet zelf of het een hap of een slok is. */
const GEBAAR: Gebaar = 'koffie';

interface Opzet {
  tas: Tas;
  afval: Afval;
  /** Naam van diegene in de boekhouding van het afval. */
  wie: string;
  /** Waar diegene nu staat. */
  plek: () => Plaats;
}

/** Wat iemand nu in de hand heeft. */
export type Vast = { product: string; deel: number } | { afval: Afvalsoort } | null;

/** Eten en drinken uit je tas, op elke plek in de wereld. Is het op, dan heb je het afval in je hand tot je een bak vindt. */
export function maakOpeten({ tas, afval, wie, plek }: Opzet) {
  /** Waar je aan begonnen bent, blijf je vasthouden. */
  let bezig: number | null = null;
  const dingBezig = () => tas.inhoud().dingen.find(({ id }) => id === bezig) ?? null;

  /** Je houdt één stuk afval tegelijk vast; de rest wacht in je tas. */
  function neemAfval() {
    if (dingBezig() || afval.inHand(wie)) return;
    const soort = tas.pakAfval();
    if (soort) afval.pak(afval.laatVallen(soort, plek()), wie);
  }

  function hap(id: number) {
    const uitkomst = tas.neemHap(id);
    if (!uitkomst) return;
    bezig = uitkomst.op ? null : id;
    neemAfval();
  }

  return {
    vast(): Vast {
      const ding = dingBezig();
      if (ding) return { product: ding.product, deel: deelOver(ding) };
      const soort = afval.inHand(wie)?.soort;
      return soort ? { afval: soort } : null;
    },
    /** Alles wat je nu kunt eten of drinken; waar je aan begonnen bent staat vooraan. */
    handelingen(): Handeling[] {
      const eetbaar = tas.inhoud().dingen.filter((ding) => product(ding.product).manier !== 'bewaren');
      return [...eetbaar].sort((a, b) => Number(b.id === bezig) - Number(a.id === bezig)).map((ding) => ({
        id: `hap-${ding.id}`, naam: hapnaam(ding), doe: () => hap(ding.id),
        gebaar: GEBAAR,
      }));
    },
    /** Bij de plek met suiker: voor elke soort warme drank waar nog geen suiker in zit. Twee koffies geven samen één knop. */
    suikeren: (): Handeling[] => tas.inhoud().dingen.filter((ding) => product(ding.product).schap === 'heet' && !ding.suiker)
      .filter((ding, i, alle) => alle.findIndex((een) => een.product === ding.product) === i)
      .map(({ id, product: soort }) => ({
        id: `suiker-${id}`, naam: `Suiker in je ${product(soort).naam.replace('kop ', '')}`, gebaar: 'koffie', doe: () => tas.zoet(id),
      })),
    /** Na het weggooien: het volgende stuk afval uit je tas in je hand. */
    neemAfval,
    /** Stop het weer weg, om je handen vrij te hebben. */
    bergOp() {
      bezig = null;
      neemAfval();
    },
  };
}

export type Opeten = ReturnType<typeof maakOpeten>;
