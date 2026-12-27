import type { Omstander } from '../../../navigatie';
import type { Stand } from '../../../wereld/typen';
import type { Beeld } from '../../beeld';
import type { Loopwereld } from '../../gang/lopen';
import { ver } from '../../plek/meten';
import type { Medewerker } from '../medewerker';

/** Waar de collega het liefst staat, gezien vanaf de ander: links ernaast en dus niet voor jouw neus, anders rechts of erachter. */
const PLEKKEN = [[-0.95, 0.2], [0.95, 0.2], [-0.45, 0.9], [0, 1.1]] as const;
const [ER_M, WEG_M, HAAST] = [0.3, 0.7, 1.15];
/** Zo dicht bij jou staat de collega nooit. */
const RUIMTE_M = 1.2;
/** Zo lang schuift de collega nog door als het gesprek al loopt; op een smal bruggetje past het niet altijd. */
const SCHIKT_S = 2.5;

interface Opzet {
  /** Wie het woord doet. */
  spreker: Medewerker;
  zelf: Medewerker;
  wereld: Pick<Loopwereld, 'navigatie'>;
  speler: Omstander;
  /** Weinig beweging: de collega staat er gewoon bij. */
  rustig: boolean;
}

/** De collega die meeloopt, erbij komt staan en luistert. */
export function maakCollega({ spreker, zelf, wereld: { navigatie }, speler, rustig }: Opzet) {
  let [staat, praat] = [false, 0];

  function naast(): Stand {
    const { hoek } = spreker.r.houding;
    const { plek } = spreker.r.loper;
    const kansen = PLEKKEN.map(([naast, achter]) => {
      const op = { x: Math.cos(hoek) * naast - Math.sin(hoek) * achter, z: Math.sin(hoek) * naast + Math.cos(hoek) * achter };
      const kan = navigatie.stap(plek, op.x, op.z);
      const past = Math.hypot(kan.x - plek.x - op.x, kan.z - plek.z - op.z) < 0.15 && ver(kan, speler.plek) > RUIMTE_M;
      return { past, stand: { ...kan, hoek } };
    });
    return (kansen.find(({ past }) => past) ?? kansen.at(-1)!).stand;
  }
  function loopMee(sec: number) {
    const doel = naast();
    const afstand = ver(zelf.r.loper.plek, doel);
    // Pas weer lopen als de ander echt weg is: anders schuifelt de collega bij elke draai.
    praat = spreker.r.aandacht ? praat + sec : 0;
    staat = rustig || praat > SCHIKT_S || afstand < (staat ? WEG_M : ER_M);
    if (staat) {
      zelf.loper.stop();
      if (spreker.r.aandacht) zelf.kijkAan('luisteren');
      else zelf.laatLos();
      return;
    }
    if (zelf.r.aandacht) zelf.laatLos();
    zelf.r.tempo = spreker.r.tempo * HAAST;
    zelf.loper.ververs(sec, doel);
  }

  return {
    r: zelf.r,
    /** Elk beeld, na de spreker. */
    ververs(sec: number, beeld: Beeld) {
      const er = spreker.r.aanwezig;
      if (er && !zelf.r.aanwezig) {
        staat = false;
        zelf.verschijn(naast());
      }
      if (!zelf.r.aanwezig) return;
      if (er) loopMee(sec);
      else zelf.vervaag(sec);
      zelf.toon(sec, beeld, !er);
    },
  };
}
