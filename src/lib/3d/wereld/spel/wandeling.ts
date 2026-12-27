import type { Stuur } from '@/lib/3d/wereld/bediening';
import type { Meeschuif } from '@/lib/3d/wereld/meeschuif';
import type { Tocht } from '@/lib/3d/wereld/plaats/verreweg';
import type { Speler } from '@/lib/3d/wereld/speler';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';
import type { Doel } from './bestemmingen';
import type { Luisteraars } from '../bouw/luisteraars';

const AANGEKOMEN_M = 1.5;
/** Is er nog zoveel van dit stuk over, dan zoeken we het volgende alvast; zo loop je door zonder te stoppen. */
const VERDER_M = 45;
const STAAT_STIL = 'Je staat stil.';
const IN_LIFT = 'Je stopt zodra je uit de lift bent.';
/** Als je op de grond tikte. */
const EIGEN_PLEK = 'de plek die je aantikte';
const KOMT_NIET_VERDER = 'Hier kom ik niet verder. Loop zelf een stukje, of kies opnieuw.';

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

interface Opdracht {
  plek: Stand;
  /** Null als je op de grond tikte. */
  doel: Doel | null;
  zonderTrappen: boolean;
}

/** Hoeveel meter er nog te lopen is. */
const over = (speler: Speler): number => {
  let [som, vorige]: [number, Plaats] = [0, speler.stand()];
  for (const plek of speler.route()) [som, vorige] = [som + ver(vorige, plek), plek];
  return som;
};

/** Volgt een wandeling naar een gekozen plek, en zegt wanneer je vertrekt en aankomt. */
export function maakWandeling(speler: Speler, bijBericht: Luisteraars['bijBericht'], bijAankomst: (doel: Doel, plek: Stand) => void) {
  let bezig: Opdracht | null = null;
  let verder: Tocht['verder'] = null;
  /** Wordt het volgende stuk al gezocht? */
  let zoekt = false;

  async function zoekVerder(opdracht: Opdracht, vraag: NonNullable<Tocht['verder']>) {
    [zoekt, verder] = [true, null];
    const tocht = await vraag();
    // Intussen gestopt, of een ander doel gekozen.
    if (bezig !== opdracht) return;
    zoekt = false;
    if (!tocht) return;
    speler.volg([...speler.route(), ...tocht.route], { zonderTrappen: opdracht.zonderTrappen, metKaart: true });
    verder = tocht.verder;
  }

  return {
    begin(tocht: Tocht, opdracht: Opdracht) {
      const { doel, zonderTrappen } = opdracht;
      speler.volg(tocht.route, { zonderTrappen, metKaart: true });
      [bezig, verder, zoekt] = [opdracht, tocht.verder, false];
      if (doel && !doel.na) bijBericht(`Je ${speler.rijdt() ? 'rijdt' : 'loopt'} naar: ${doel.naam}.`);
    },
    /** Waar je nu heen loopt, om te tonen; null als je niet vanzelf loopt. */
    doel: () => (bezig ? (bezig.doel?.naam ?? EIGEN_PLEK) : null),
    stop() {
      if (!bezig) return;
      bezig = null;
      speler.stop();
      bijBericht(speler.onderweg() ? IN_LIFT : STAAT_STIL);
    },
    /** Je koos iets anders: blijf hier staan tot de nieuwe weg bekend is. */
    laatLos() {
      bezig = null;
      speler.stop();
    },
    /** Je bent in een rijdende trein: waar je heen loopt, rijdt met je mee. */
    schuif: (mee: Meeschuif) => void (bezig &&= { ...bezig, plek: mee(bezig.plek) }),
    /** Na elke stap: ben je er, of ben je zelf gaan sturen? */
    ververs({ opzij, vooruit }: Stuur) {
      if (!bezig) return;
      const zelf = opzij !== 0 || vooruit !== 0 || speler.bezig() !== 'lopen';
      if (!zelf && verder && over(speler) < VERDER_M) void zoekVerder(bezig, verder);
      if (speler.onderweg() || (zoekt && !zelf)) return;
      const { plek, doel } = bezig;
      bezig = null;
      if (zelf) return;
      if (ver(plek, speler.stand()) > AANGEKOMEN_M) return bijBericht(KOMT_NIET_VERDER);
      if (!doel) return;
      if (doel.na) return doel.na();
      bijBericht(`Je bent er: ${doel.naam}.`);
      bijAankomst(doel, plek);
    },
  };
}
