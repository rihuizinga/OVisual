import { ONBEKENDE_HELLING } from '@/lib/3d/wereld/rolstoel/rijden';
import type { Stuur } from '@/lib/3d/wereld/bediening';
import type { Meeschuif } from '@/lib/3d/wereld/meeschuif';
import type { Tocht } from '@/lib/3d/wereld/plaats/verreweg';
import type { Speler } from '@/lib/3d/wereld/speler';
import type { Loopwensen, Plaats, Stand } from '@/lib/3d/wereld/typen';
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
  /** Is al gezegd dat we niet weten hoe steil het is? */
  gewaarschuwd?: boolean;
}

const wensen = ({ doel, zonderTrappen }: Opdracht): Loopwensen =>
  ({ zonderTrappen, metKaart: true, ...(doel?.tempo && { tempo: doel.tempo }) });

/** Hoeveel meter er nog te lopen is. */
const over = (speler: Speler): number => {
  let [som, vorige]: [number, Plaats] = [0, speler.stand()];
  for (const plek of speler.route()) [som, vorige] = [som + ver(vorige, plek), plek];
  return som;
};

/**
 * Volgt een wandeling naar een gekozen plek, en zegt wanneer je vertrekt en aankomt.
 * `isZeker` zegt of van een hele weg bekend is hoe steil hij is; dat telt alleen in een rolstoel.
 */
export function maakWandeling(
  speler: Speler, bijBericht: Luisteraars['bijBericht'], bijAankomst: (doel: Doel, plek: Stand) => void,
  isZeker: (route: readonly Plaats[]) => boolean = () => true,
) {
  let bezig: Opdracht | null = null;
  let verder: Tocht['verder'] = null;
  /** Wordt het volgende stuk al gezocht? */
  let zoekt = false;

  /** Wat je over de helling moet weten; hooguit één keer per wandeling. */
  function helling(opdracht: Opdracht, route: readonly Plaats[]): string[] {
    if (opdracht.gewaarschuwd || !speler.rijdt() || isZeker(route)) return [];
    opdracht.gewaarschuwd = true;
    return [ONBEKENDE_HELLING];
  }

  async function zoekVerder(opdracht: Opdracht, vraag: NonNullable<Tocht['verder']>) {
    [zoekt, verder] = [true, null];
    const tocht = await vraag();
    // Intussen gestopt, of een ander doel gekozen.
    if (bezig !== opdracht) return;
    zoekt = false;
    if (!tocht) return;
    const bekend = speler.route();
    speler.volg([...bekend, ...tocht.route], wensen(opdracht));
    verder = tocht.verder;
    for (const zin of helling(opdracht, [bekend.at(-1) ?? speler.stand(), ...tocht.route])) bijBericht(zin);
  }

  return {
    begin(tocht: Tocht, opdracht: Opdracht) {
      const { doel } = opdracht;
      speler.volg(tocht.route, wensen(opdracht));
      [bezig, verder, zoekt] = [opdracht, tocht.verder, false];
      const vertrek = doel && !doel.na ? [`Je ${speler.rijdt() ? 'rijdt' : 'loopt'} naar: ${doel.naam}.`] : [];
      const zinnen = [...vertrek, ...helling(opdracht, [speler.stand(), ...tocht.route])];
      if (zinnen.length) bijBericht(zinnen.join(' '));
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
