import { rolstoelobstakel, type Obstakel } from '../../navigatie';
import type { Loopwensen, Navigatie, Plaats } from '../typen';
import { GEEN_WEG_ROLSTOEL } from './rijden';

const REDEN: Record<Obstakel, string> = {
  rand: 'De kortste weg gaat over een stoeprand.', steil: 'De kortste weg is te steil.',
};

type Zoeker = (van: Plaats, naar: Plaats, wensen: Loopwensen) => Promise<{ route: readonly Plaats[] } | null>;

/** Er is met een rolstoel geen weg. Kun je er zonder trappen wel lopen, dan zeggen we erbij wat je onderweg tegenhoudt. */
export async function waaromGeenWeg(navigatie: Pick<Navigatie, 'vloerBij'>, zoek: Zoeker, van: Plaats, naar: Plaats): Promise<string> {
  const lopend = await zoek(van, naar, { zonderTrappen: true, metKaart: true });
  const obstakel = lopend && rolstoelobstakel(navigatie, van, lopend.route);
  return obstakel ? `${GEEN_WEG_ROLSTOEL} ${REDEN[obstakel]}` : GEEN_WEG_ROLSTOEL;
}
