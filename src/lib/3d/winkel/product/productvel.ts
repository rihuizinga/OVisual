import { PRODUCTEN } from '@/lib/winkel/producten';
import { Vel, type Beeld } from '../vorm/vel';
import { tekenProduct } from './etiket';

const VAK_PX = 224;
const VEL_PX = 2048;

/** Zo groot is één vakje op het vel, zonder de rand. */
export const CEL = (VAK_PX - 4) / VEL_PX;

export interface Productvel {
  vel: Vel;
  plek: ReadonlyMap<string, Beeld>;
}

let gedeeld: (Productvel & { gebruikers: number }) | null = null;

/** Alle etiketten samen op één vel. Elke winkel gebruikt hetzelfde; de laatste ruimt op. */
export function leenProductvel(): Productvel & { opruimen: () => void } {
  if (!gedeeld) {
    const vel = new Vel(VEL_PX, VEL_PX);
    const plek = new Map(PRODUCTEN.map((product) =>
      [product.id, vel.beeld(product.id, VAK_PX, VAK_PX, (stift) => tekenProduct(stift, product, VAK_PX))]));
    gedeeld = { vel, plek, gebruikers: 0 };
  }
  const mijn = gedeeld;
  mijn.gebruikers++;
  let klaar = false;
  return {
    ...mijn,
    opruimen() {
      if (klaar) return;
      klaar = true;
      if (--mijn.gebruikers > 0) return;
      mijn.vel.kaart.dispose();
      gedeeld = null;
    },
  };
}
