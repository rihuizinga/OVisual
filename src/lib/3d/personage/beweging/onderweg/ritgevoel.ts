import { klem, kortsteDraai } from '@/lib/rekenen/getal';

/** Hoe de vloer onder je beweegt: de versnelling in de wereld in m/s² en de vaart in m/s. */
export interface Ritgevoel {
  x: number;
  z: number;
  vaart: number;
}

/** Harder trekt of remt een trein niet; een sprong in de meting mag niemand omgooien. */
const MEEST = 2.2;
/** In zoveel seconden volgt het gevoel de rit: metingen van beeld tot beeld zijn hoekig. */
const TRAAG_S = 0.25;

/**
 * Rekent uit vaart en kijkrichting van een voertuig wat reizigers voelen. Maak er één per trein, roep `volg` elk beeld één keer aan,
 * en geef de uitkomst als `rit` aan iedereen aan boord. `hoek` is de rijrichting in de wereld, zoals bij een `Stand`.
 */
export function maakRitgevoel() {
  const gevoel: Ritgevoel = { x: 0, z: 0, vaart: 0 };
  let [vorigeVaart, vorigeHoek, nieuw] = [0, 0, true];
  return {
    volg(sec: number, vaart: number, hoek: number): Ritgevoel {
      if (sec <= 0) return gevoel;
      const langs = nieuw ? 0 : klem((vaart - vorigeVaart) / sec, -MEEST, MEEST);
      const opzij = nieuw ? 0 : klem((vaart * kortsteDraai(hoek - vorigeHoek)) / sec, -MEEST, MEEST);
      const deel = 1 - Math.exp(-sec / TRAAG_S);
      const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
      gevoel.x += (s * langs + c * opzij - gevoel.x) * deel;
      gevoel.z += (-c * langs + s * opzij - gevoel.z) * deel;
      gevoel.vaart = vaart;
      [vorigeVaart, vorigeHoek, nieuw] = [vaart, hoek, false];
      return gevoel;
    },
  };
}
