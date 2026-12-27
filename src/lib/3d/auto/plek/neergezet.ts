import type { Punt } from '../../spoor/spoorpad';
import type { Houding, Plaats } from '../../wereld/typen';
import type { Geparkeerd } from '../typen';
import { punten, ROUTE_M, voetVan, zonderBotsing } from './parkeer';
import { inRechthoek, raken, type Rechthoek } from './rechthoek';

/** Dichterbij zie je een auto verdwijnen of verschijnen. */
const UIT_BEELD_M = 90;

/** De rand van een auto, als plekken waar anderen omheen lopen en voor remmen. */
export function randVan(auto: Geparkeerd, snelheid = 0): { houding: Houding }[] {
  const { x, z, langs: [lx, lz], halfLang, halfBreed }: Rechthoek = voetVan(auto);
  const { y, hoek } = auto;
  return [-1, -0.34, 0.34, 1].flatMap((voor) => [-1, 1].map((opzij): { houding: Houding } => {
    const [v, r] = [voor * halfLang, opzij * halfBreed];
    return { houding: { x: x + v * lx - r * lz, y, z: z + v * lz + r * lx, hoek, gebaar: 'staan', snelheid: Math.abs(snelheid) } };
  }));
}

/** De auto's die jij ergens neerzette. Ze blijven daar staan, ook als de lijst opnieuw wordt gemaakt. */
export function maakNeergezet(routes: readonly (readonly Punt[])[]) {
  const langs = punten(routes);
  const zelf = new Map<string, Geparkeerd>();
  /** Waar ze vandaan komen. */
  const vakken = new Map<string, Geparkeerd>();
  let inDeWeg: Geparkeerd[] = [];
  let rand: { houding: Houding }[] = [];

  function kijk() {
    const vrij = new Set(zonderBotsing([...zelf.values()], langs, ROUTE_M));
    inDeWeg = [...zelf.values()].filter((auto) => !vrij.has(auto));
    rand = inDeWeg.flatMap((auto) => randVan(auto));
  }

  return {
    pak(auto: Geparkeerd) {
      if (!vakken.has(auto.id)) vakken.set(auto.id, auto);
      zelf.delete(auto.id);
      kijk();
    },
    zet(auto: Geparkeerd) {
      zelf.set(auto.id, auto);
      kijk();
    },
    alle: () => [...zelf.values()],
    /** Wat op de weg van een bus of tram staat. */
    rondom: () => rand,
    /** Wat er in een vak zou komen waar al een auto van jou staat, blijft weg. In `mijn` rijd je nu. */
    verwerk(autos: readonly Geparkeerd[], mijn: Geparkeerd | null): Geparkeerd[] {
      const mijne = [...zelf.values()];
      const bezet = (mijn ? [...mijne, mijn] : mijne).map((auto) => ({ id: auto.id, voet: voetVan(auto) }));
      return [...autos.filter((auto) => !bezet.some(({ id, voet }) => id === auto.id || raken(voet, voetVan(auto)))), ...mijne];
    },
    /** Welke auto's de bus of tram ophouden en terug kunnen, met hun vak. Zonder vak verdwijnt hij: daar staat al een andere. */
    terug(ik: Plaats, inBus: boolean): Map<string, Geparkeerd | null> {
      // Zit je zelf in de bus, dan kun je hem niet meer wegzetten. Dan gaat hij meteen.
      const ver = (auto: Geparkeerd) => inBus || Math.hypot(auto.x - ik.x, auto.z - ik.z) > UIT_BEELD_M;
      const weg = new Map<string, Geparkeerd | null>();
      for (const { id } of inDeWeg.filter((auto) => ver(auto) && ver(vakken.get(auto.id) ?? auto))) {
        const vak = vakken.get(id);
        const vrij = vak && [...zelf.values()].every((een) => een.id === id || !raken(voetVan(een), voetVan(vak)))
          && Math.max(...inRechthoek(voetVan(vak), [ik.x, ik.z]).map(Math.abs)) > 3;
        weg.set(id, vrij ? vak : null);
      }
      if (weg.size === 0) return weg;
      for (const id of weg.keys()) [zelf, vakken].forEach((lijst) => lijst.delete(id));
      kijk();
      return weg;
    },
  };
}
