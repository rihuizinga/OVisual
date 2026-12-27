import { PRODUCTEN } from '@/lib/winkel/producten';
import { maakScherpte } from '../vorm/scherpte';
import { Vel, type Beeld } from '../vorm/vel';
import type { Werk } from '../werk';
import { tekenProduct } from './etiket';

/** Twaalf naast elkaar en twaalf onder elkaar: er passen 144 producten op. */
const VAK_PX = 160;
const VEL_PX = 2048;

/** Zo groot is één vakje op het vel, zonder de rand. */
export const CEL = (VAK_PX - 4) / VEL_PX;

/** Vlak voor het schap lees je de etiketten; van verder weg is de helft genoeg. Ook wat iemand in de hand heeft blijft zo leesbaar. */
const TREDEN = [{ schaal: 1, tot: 2.5 }, { schaal: 0.65, tot: Infinity }];

export interface Productvel {
  vel: Vel;
  plek: ReadonlyMap<string, Beeld>;
}

interface Geleend extends Productvel {
  /** Hoe ver je van deze winkel bent; het vel volgt de dichtstbijzijnde. */
  volg: (meter: number) => void;
  opruimen: () => void;
}

function maakGedeeld() {
  const vel = new Vel(VEL_PX, VEL_PX, false);
  const plek = new Map(PRODUCTEN.map((product) =>
    [product.id, vel.beeld(product.id, VAK_PX, VAK_PX, (stift) => tekenProduct(stift, product, VAK_PX))]));
  const scherpte = maakScherpte(vel, TREDEN);
  return { vel, plek, scherpte, begin: scherpte.begin(), afstanden: new Map<object, number>() };
}

let gedeeld: ReturnType<typeof maakGedeeld> | null = null;

/** Alle etiketten samen op één vel. Elke winkel gebruikt hetzelfde; de laatste ruimt op. */
export function* leenProductvel(): Werk<Geleend> {
  gedeeld ??= maakGedeeld();
  const [mijn, ik] = [gedeeld, {}];
  const { vel, plek, scherpte, afstanden } = mijn;
  afstanden.set(ik, Infinity);
  // Is een andere winkel nog aan het tekenen, dan gaan we samen verder waar hij was.
  yield* mijn.begin;
  return {
    vel, plek,
    volg(meter) {
      afstanden.set(ik, meter);
      if (meter <= Math.min(...afstanden.values())) scherpte.volg(meter);
    },
    opruimen() {
      if (!afstanden.delete(ik) || afstanden.size > 0) return;
      vel.kaart.dispose();
      gedeeld = null;
    },
  };
}
