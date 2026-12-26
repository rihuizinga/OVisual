import { metHoofdletter } from '@/lib/winkel/producten';
import { AFVALSOORTEN, type Afval, type Bak } from '../../wereld/afval/afval';
import type { Bedienbaar, Stand } from '../../wereld/typen';

/** Een prullenbak waar je echt iets in gooit. `na` loopt als het gelukt is, bijvoorbeeld om het volgende stuk te pakken. */
export function bakDing(bak: Bak, sta: Stand, afval: Afval, wie: string, na?: () => void): Bedienbaar {
  const vol = () => afval.vulling(bak.id) >= 1;
  return {
    id: bak.id, naam: 'Prullenbak', bereik: 1.4, plek: () => ({ ...bak.plek, y: bak.plek.y + 0.9 }), sta: () => sta,
    handelingen() {
      const stuk = afval.inHand(wie);
      if (!stuk || vol()) return [];
      const doe = () => {
        afval.gooiWeg(wie, bak.id);
        na?.();
      };
      return [{ id: 'weggooien', naam: `${metHoofdletter(AFVALSOORTEN[stuk.soort].naam)} weggooien`, gebaar: 'weggooien', doe }];
    },
    reden: () => (vol() ? 'De bak is vol' : null),
  };
}
