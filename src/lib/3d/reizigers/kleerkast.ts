import type { Toeval } from '@/lib/rekenen/toeval';
import type { Uiterlijk } from '../personage/uiterlijk';
import { willekeurigUiterlijk } from '../personage/willekeurig';
import { gelijkenis, isDubbelganger } from './gelijkenis';

/** Naast de gewone reizigers een paar kinderen, mensen met een koffer en mensen met een stok. */
const SOORTEN = { gewoon: 1.15, kind: 0.1, koffer: 0.12, stok: 0.05 };
export type Voorkomen = keyof typeof SOORTEN;
const KOFFERS = ['#8a2f3b', '#2f4a63', '#4b5a4a', '#33323a', '#b0803a'];

/** Elke vorm die dichtbij in beeld is, kost een tekenopdracht. Daarom per bezoek een paar vormen, in alle kleuren. */
const VORMEN = { haar: 9, baard: 3, boven: 4, jas: 5, onder: 4, schoenen: 2, hoed: 2, tas: 3, das: 1 };
/** Geen, kaal en stoppels hebben geen eigen vorm. */
const GRATIS = 3;
const MEESTE_POGINGEN = 60;
const KEUZE = 8;

/** Laat alleen iemand door met vormen die er al zijn, of waar nog plaats voor is. */
function maakVormenteller() {
  const gezien = new Map<string, Set<string>>(Object.keys(VORMEN).map((deel) => [deel, new Set<string>(['geen', 'kaal', 'stoppels'])]));
  return ({ haar, kleding, accessoires }: Uiterlijk): boolean => {
    const delen: [keyof typeof VORMEN, string][] = [
      ['haar', haar.soort], ['baard', haar.baard], ['hoed', accessoires.hoed.soort],
      ['boven', kleding.boven.soort], ['jas', kleding.jas.soort], ['das', accessoires.das.soort],
      ['onder', kleding.onder.soort], ['schoenen', kleding.schoenen.soort], ['tas', accessoires.tas.soort],
    ];
    const past = delen.every(([deel, vorm]) => gezien.get(deel)!.has(vorm) || gezien.get(deel)!.size - GRATIS < VORMEN[deel]);
    if (past) for (const [deel, vorm] of delen) gezien.get(deel)!.add(vorm);
    return past;
  };
}

function kleedAan(soort: Voorkomen, toeval: Toeval, koud: boolean): Uiterlijk {
  if (soort === 'stok') {
    const uiterlijk = willekeurigUiterlijk(toeval, { koud, leeftijd: 'oud' });
    Object.assign(uiterlijk.accessoires, { stok: true, koffer: null });
    return uiterlijk;
  }
  if (soort === 'kind') return willekeurigUiterlijk(toeval, { koud, leeftijd: 'kind' });
  let uiterlijk = willekeurigUiterlijk(toeval, { koud });
  // Kinderen lopen hier niet alleen rond.
  if (uiterlijk.lijf.leeftijd === 'kind') uiterlijk = willekeurigUiterlijk(toeval, { koud, leeftijd: 'tiener' });
  const { accessoires } = uiterlijk;
  accessoires.stok = false;
  if (soort === 'koffer') Object.assign(accessoires, { koffer: KOFFERS[Math.floor(toeval() * KOFFERS.length)]!, inHand: 'niets' });
  return uiterlijk;
}

/**
 * Een vaste groep mensen om uit te kiezen. Kleren maken kost even tijd; zo gebeurt dat alleen bij het begin,
 * en niet midden in beeld als er iemand bij komt.
 */
export function maakKleerkast(aantal: number, koud: boolean, toeval: Toeval) {
  const past = maakVormenteller();
  const gekozen: Uiterlijk[] = [];
  function kies(soort: Voorkomen): Uiterlijk {
    let uiterlijk = kleedAan(soort, toeval, koud);
    // Eerst kijken naar dubbelgangers: `past` onthoudt meteen de vormen.
    const goed = () => !gekozen.some((ander) => isDubbelganger(uiterlijk, ander)) && past(uiterlijk);
    for (let i = 0; i < MEESTE_POGINGEN && !goed(); i++) uiterlijk = kleedAan(soort, toeval, koud);
    gekozen.push(uiterlijk);
    return uiterlijk;
  }
  const kast = (Object.keys(SOORTEN) as Voorkomen[]).map((soort) => ({
    soort, vrij: Array.from({ length: Math.ceil(aantal * SOORTEN[soort]) }, () => kies(soort)),
  }));
  const vind = (soort: Voorkomen) => kast.find((een) => een.soort === soort)!.vrij;
  const alles = kast.flatMap(({ vrij }) => vrij);
  const soortVan = new Map(kast.flatMap(({ soort, vrij }) => vrij.map((uiterlijk) => [uiterlijk, soort] as const)));
  const buiten = new Set<Uiterlijk>();
  /** Van wie vooraan hangt degene die het minst lijkt op wie er al rondloopt. */
  function haal(vrij: Uiterlijk[]): Uiterlijk | undefined {
    const lijkt = (een: Uiterlijk) => [...buiten].reduce((som, ander) => som + gelijkenis(een, ander), 0);
    const kansen = vrij.slice(0, KEUZE).map((een) => ({ een, lijkt: lijkt(een) }));
    const beste = kansen.reduce<(typeof kansen)[number] | null>((a, b) => (a && a.lijkt <= b.lijkt ? a : b), null)?.een;
    if (beste) vrij.splice(vrij.indexOf(beste), 1);
    return beste;
  }
  return {
    alles,
    /** Iemand die nu niet op het station is. Is het gevraagde op, dan een gewone reiziger. */
    pak(soort: Voorkomen): Uiterlijk {
      const uiterlijk = (haal(vind(soort)) ?? haal(vind('gewoon')))!;
      buiten.add(uiterlijk);
      return uiterlijk;
    },
    /** Weg van het station: later kan er weer zo iemand komen. */
    geefTerug(uiterlijk: Uiterlijk) {
      buiten.delete(uiterlijk);
      const soort = soortVan.get(uiterlijk);
      if (soort) vind(soort).push(uiterlijk);
    },
  };
}

export type Kleerkast = ReturnType<typeof maakKleerkast>;
