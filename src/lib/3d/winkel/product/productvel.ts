import { PRODUCTEN } from '@/lib/winkel/producten';
import { Vel, type Beeld } from '../vorm/vel';
import type { Werk } from '../werk';
import { tekenProduct } from './etiket';

const VAK_PX = 224;
const VEL_PX = 2048;

/** Zo groot is één vakje op het vel, zonder de rand. */
export const CEL = (VAK_PX - 4) / VEL_PX;

export interface Productvel {
  vel: Vel;
  plek: ReadonlyMap<string, Beeld>;
}

let gedeeld: { vel: Vel; plek: Map<string, Beeld>; gebruikers: number } | null = null;

/** Alle etiketten samen op één vel. Elke winkel gebruikt hetzelfde; de laatste ruimt op. */
export function* leenProductvel(): Werk<Productvel & { opruimen: () => void }> {
  gedeeld ??= { vel: new Vel(VEL_PX, VEL_PX), plek: new Map(), gebruikers: 0 };
  const mijn = gedeeld;
  mijn.gebruikers++;
  // Is een andere winkel nog aan het tekenen, dan gaan we samen verder waar hij was.
  for (const product of PRODUCTEN) {
    if (mijn.plek.has(product.id)) continue;
    mijn.plek.set(product.id, mijn.vel.beeld(product.id, VAK_PX, VAK_PX, (stift) => tekenProduct(stift, product, VAK_PX)));
    yield;
  }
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
