import { stemkleurVan } from '@/lib/3d/geluid/bron/kort';
import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Stemkleur } from '@/lib/3d/geluid/typen';
import { kruin } from '@/lib/3d/reizigers/praat/wie';
import type { Praat } from '@/lib/3d/reizigers/praat/maakPraat';
import type { Reiziger } from '@/lib/3d/reizigers/typen';

/** De mond zit iets onder de kruin. */
const MOND_M = 0.2;
const GEWOON_M = 1.72;
/** Keer zo hoog en keer zo snel als een volwassene. */
const LEEFTIJD: Record<Reiziger['uiterlijk']['lijf']['leeftijd'], readonly [hoogte: number, tempo: number]> = {
  kind: [1.5, 1.1], tiener: [1.12, 1.12], volwassen: [1, 1], oud: [0.92, 0.78],
};

type Sprekend = Pick<Reiziger, 'wie' | 'uiterlijk'>;

/** Ieder houdt zijn eigen stem: een kind praat hoog, wie groot is wat lager, en wie oud is rustiger. */
export function stemVanReiziger({ wie, uiterlijk: { lijf } }: Sprekend): Stemkleur {
  const { hoogte, tempo, zang } = stemkleurVan(wie);
  const [hoger, sneller] = LEEFTIJD[lijf.leeftijd];
  // Het toeval blijft klein, anders klinkt een kind soms lager dan zijn ouder.
  const lengte = lijf.leeftijd === 'kind' ? 1 : 1 - (lijf.lengte - GEWOON_M) * 0.9;
  return { hoogte: (0.78 + (hoogte - 0.62) * 0.5) * hoger * lengte, tempo: tempo * sneller, zang };
}

export type Prater = Pick<Praat, 'bijZeg'>;

/** Laat elke zin klinken vanaf de mond van wie hem zegt. Zonder opname is dat zacht gemompel; de tekst staat in beeld. */
export function laatPraten(geluid: Pick<Geluid, 'zeg'>, praat: Prater) {
  praat.bijZeg((r, tekst, voorJou) => {
    // Wie iets tegen je zegt zonder dat jullie praten, is iemand waar je net tegenaan liep.
    const kleur = { ...stemVanReiziger(r), schrikt: voorJou && !r.aandacht };
    geluid.zeg(tekst, { id: r.wie, kleur }, () => {
      const { x, y, z } = kruin(r);
      return { x, y: y - MOND_M, z };
    });
  });
}
