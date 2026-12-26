import { rolBij, sleutelUit, verhuisdUit } from '../../logica/computers.ts';
import { SAMEN } from '../../logica/drukte.ts';
import { keurComputer } from '../../logica/keuring.ts';
import type { Computer, Stand, Verhuisd } from '../../typen.ts';
import type { Database } from '../live/meelezen.ts';

const rollen = ({ taken }: Stand) => [...new Set(taken.map(({ rol }) => rol))];

/**
 * Bewaart van elke computer de nieuwste meting. De gezamenlijke zit in de stand; de andere melden zich zelf.
 * Welke dat zijn weten we niet vooraf: elke computer die in de database verschijnt, telt mee.
 */
export function maakComputers(bijNieuws: () => void) {
  let metingen = new Map<string, Computer>();
  /** Pas na een bevestigd antwoord weten we zeker welke computers er niet meer zijn. */
  let volledig = false;

  return {
    lees(stand: Stand): Map<string, Computer> {
      const namen = rollen(stand);
      const eigen = [...metingen].map(([sleutel, meting]) => [rolBij(sleutel, namen), meting] as const);
      return new Map([...(stand.computer ? [[SAMEN, stand.computer] as const] : []), ...eigen]);
    },
    /** De stand, met wie er volgens de database zelf nu op een eigen computer werkt. */
    metEigen(stand: Stand): Stand {
      const namen = rollen(stand);
      const bekend = new Map((stand.eigen ?? []).map((een) => [een.rol, een]));
      const nieuw = [...metingen].map(([sleutel, meting]): Verhuisd => {
        const rol = rolBij(sleutel, namen);
        return verhuisdUit(rol, meting, bekend.get(rol));
      });
      const eerder = [...bekend.values()].map((een) => (volledig ? { ...een, kaal: true } : een));
      const eigen = [...new Map([...eerder, ...nieuw].map((een) => [een.rol, een])).values()];
      return { ...stand, eigen };
    },
    luister(db: Database): void {
      try {
        // Alleen metingen hebben kernen; de grote stand komt zo niet nog een keer binnen.
        db.collection('kamer')
          .where('kernen', '>', 0)
          .onSnapshot(
            ({ docs, metadata }) => {
              const nieuw = docs.flatMap((deel) => {
                const sleutel = sleutelUit(deel.id ?? '');
                if (!sleutel || !deel.exists) return [];
                const meting = keurComputer(deel.data(), Date.now()) ?? metingen.get(sleutel);
                return meting ? [[sleutel, meting] as const] : [];
              });
              const zeker = !metadata?.fromCache;
              metingen = new Map(zeker ? nieuw : [...metingen, ...nieuw]);
              volledig ||= zeker;
              bijNieuws();
            },
            () => undefined,
          );
      } catch {
        // Geen verbinding: de computers houden de laatste meting, of "Geen info".
      }
    },
  };
}
