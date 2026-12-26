import { magBewegen } from '@/lib/beweging';
import type { Loopgebied } from '../lopen/loper';
import { PERRON_Y } from '../spoor/wereld';
import { maakToeval, maakUiterlijk } from './bezetting';
import { beweegMensen, type Mens } from './gedrag';
import { ANTWOORD, BOTSING, VOORVALLEN, type Plaats, type Vraag } from './gesprekken';
import { maakFiguren } from './mensvorm';
import { maakOndertitels, type Gesprekstand } from './ondertitels';

const PRAAT_M = 2.4;
const LUISTER_M = 5;

interface Opzet {
  gebied: Loopgebied;
  mensen: Mens[];
  waar: Plaats;
  kies: <T>(lijst: readonly T[]) => T;
  meld: (stand: Gesprekstand) => void;
}

type Plek = { x: number; z: number };

/** Reizigers die wachten, rondlopen, met elkaar praten en op jou reageren. */
export function maakLeven({ gebied, mensen, waar, kies, meld }: Opzet) {
  const toeval = maakToeval(1234);
  const figuren = maakFiguren(mensen.map(() => maakUiterlijk(toeval)));
  const ondertitels = maakOndertitels(meld, kies, VOORVALLEN[waar]);
  let dichtstbij: number | null = null;

  function zoekDichtstbij(speler: Plek, binnen: number, mag: (i: number) => boolean = () => true): number | null {
    let [beste, afstand]: [number | null, number] = [null, binnen];
    mensen.forEach((mens, i) => {
      const ver = Math.hypot(mens.x - speler.x, mens.z - speler.z);
      if (ver < afstand && mag(i)) [beste, afstand] = [i, ver];
    });
    return beste;
  }

  function teken() {
    mensen.forEach((mens, i) => figuren.zet(i, { ...mens, y: PERRON_Y }));
    figuren.klaar();
  }
  teken();

  return {
    groep: figuren.groep,
    beweegt: () => mensen.length > 0 && magBewegen(),
    ververs(sec: number, speler: Plek | null) {
      const geraakt = beweegMensen(mensen, magBewegen() ? sec : 0, gebied, speler, toeval);
      teken();
      if (!speler) return;
      if (geraakt !== null) ondertitels.zeg(kies(BOTSING[mensen[geraakt]!.karakter]));
      else ondertitels.ververs(sec, () => zoekDichtstbij(speler, LUISTER_M, (i) => mensen[i]!.maatje !== null) !== null);
      dichtstbij = zoekDichtstbij(speler, PRAAT_M);
      ondertitels.zetKanPraten(dichtstbij !== null);
    },
    /** Zet iedereen ergens anders neer, zodat het levendig is waar jij binnenkomt. */
    verplaats(nieuw: readonly Mens[]) {
      nieuw.slice(0, mensen.length).forEach((mens, i) => (mensen[i] = mens));
      teken();
    },
    praat(vraag: Vraag, speler: Plek | null) {
      if (dichtstbij === null || !speler) return;
      const mens = mensen[dichtstbij]!;
      const hoek = Math.atan2(speler.x - mens.x, -(speler.z - mens.z));
      if (!mens.zit) Object.assign(mens, { doel: null, tempo: 0, geschrokken: 5, hoek });
      ondertitels.zeg(ANTWOORD[mens.karakter][vraag]);
    },
  };
}

export type Leven = ReturnType<typeof maakLeven>;
