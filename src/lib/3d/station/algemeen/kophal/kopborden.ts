import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos, type Verf } from '../../basis/vormen';
import type { Schermen } from '../../bewegend/schermen';
import { hangSpoornummer } from '../../onderdelen/bewegwijzering';
import type { Stationskaart } from '../meetKaart';

/** Onderkant van de balk, en de dikte van balk en palen. */
const [BALK_Y, DIK_M] = [3.5, 0.18];
const SPOORBORD_M = 0.75;
/** Vanaf deze breedte passen er schermen tussen de spoornummers. */
const RUIM_M = 7;

/** Welk spoor links en rechts van een kop ligt voor wie vanuit de hal komt; daar liggen ze op volgorde van de kaart. */
export function sporenBijKop({ perrons, stopplekken, stelsel }: Pick<Stationskaart, 'perrons' | 'stopplekken' | 'stelsel'>, id: string) {
  const sporen = perrons.find((perron) => perron.id === id)?.sporen ?? [];
  const waar = (nummer: string) => stelsel.naarLokaal(stopplekken.find((plek) => plek.nummer === nummer)!.plek)[0];
  return sporen.filter((nummer) => stopplekken.some((plek) => plek.nummer === nummer)).toSorted((a, b) => waar(a) - waar(b));
}

/** Een poort van staal aan de voet van elke helling, met de spoornummers en wat er vertrekt. De vorm is een schatting. */
export function zetKopborden(plaats: Bouwplaats, kaart: Stationskaart, schermen: Schermen, staal: string) {
  const stijl: Verf = { kleur: staal, ruw: 0.4, metaal: 0.2 };
  plaats.laag = 'boven';
  for (const { perron, vak: [v0, u0, v1] } of kaart.kopplan?.hellingen ?? []) {
    const u = u0 - 0.4;
    for (const v of [v0, v1]) {
      plaats.lak(doos([DIK_M, BALK_Y + DIK_M, DIK_M], [v, 0, u], stijl));
      plaats.hindernis(rechthoek(v - DIK_M / 2, u - DIK_M / 2, v + DIK_M / 2, u + DIK_M / 2), 0, BALK_Y);
    }
    plaats.lak(doos([v1 - v0, DIK_M, DIK_M], [(v0 + v1) / 2, BALK_Y, u], stijl));
    const sporen = sporenBijKop(kaart, perron);
    sporen.forEach((spoor, i) => {
      const deel = sporen.length === 1 ? 0.5 : i / (sporen.length - 1);
      const op = v0 + 0.7 + (v1 - v0 - 1.4) * deel;
      hangSpoornummer(plaats, { laag: 'boven', v: op, y: BALK_Y - SPOORBORD_M, u, graden: 0 }, spoor);
      if (v1 - v0 > RUIM_M && sporen.length < 3) {
        schermen.perronscherm('boven', spoor, [op + (deel === 0.5 ? 1.6 : (0.5 - deel) * 3), BALK_Y - 0.3, u], 0);
      }
    });
  }
}
