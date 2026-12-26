import { magBewegen } from '@/lib/beweging';
import type { Loopgebied } from '../lopen/loper';
import type { Punt } from '../spoor/spoorpad';
import { PERRON_Y } from '../spoor/wereld';
import { kiesUit, maakToeval, maakUiterlijk } from './bezetting';
import { beweegMensen, plaatsMensen } from './gedrag';
import { ANTWOORD, BOTSING, type Vraag } from './gesprekken';
import { maakFiguren } from './mensvorm';
import { maakOndertitels, type Gesprekstand } from './ondertitels';

const PRAAT_M = 2.4;
const LUISTER_M = 5;

interface Opzet {
  gebied: Loopgebied;
  aantal: number;
  /** Hier kom je binnen; daar is het levendigst. */
  bij: Punt;
  meld: (stand: Gesprekstand) => void;
}

type Plek = { x: number; z: number };

/** Reizigers die wachten, rondlopen, met elkaar praten en op jou reageren. */
export function maakLeven({ gebied, aantal, bij, meld }: Opzet) {
  const toeval = maakToeval(1234);
  const mensen = plaatsMensen(aantal, gebied, toeval, bij);
  const figuren = maakFiguren(mensen.map(() => maakUiterlijk(toeval)));
  const ondertitels = maakOndertitels(meld, (lijst) => kiesUit(lijst, toeval));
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
      if (geraakt !== null) ondertitels.zeg(kiesUit(BOTSING[mensen[geraakt]!.karakter], toeval));
      else ondertitels.ververs(sec, () => zoekDichtstbij(speler, LUISTER_M, (i) => mensen[i]!.maatje !== null) !== null);
      dichtstbij = zoekDichtstbij(speler, PRAAT_M);
      ondertitels.zetKanPraten(dichtstbij !== null);
    },
    praat(vraag: Vraag, speler: Plek | null) {
      if (dichtstbij === null || !speler) return;
      const mens = mensen[dichtstbij]!;
      Object.assign(mens, { doel: null, tempo: 0, geschrokken: 5, hoek: Math.atan2(speler.x - mens.x, -(speler.z - mens.z)) });
      ondertitels.zeg(ANTWOORD[mens.karakter][vraag]);
    },
  };
}
