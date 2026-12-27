import { IN_DE_HAND, type Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar } from '../../wereld/typen';
import { maakVrij } from '../indeling/plekken';
import { poortglas } from '../indeling/scanners';
import { inWinkel, staVoor } from '../indeling/stelsel';
import type { Indeling } from '../indeling/typen';
import { ALTIJD_AAN_DE_BEURT, type Beurt } from './beurt';
import { HAAL_BON } from './bezoek';
import { kassaBediening } from './kassas';
import { schapBediening } from './schappen';

function mandjesDing(indeling: Indeling, staat: Winkelstaat, wie: string): Bedienbaar[] {
  const { meubels, hindernissen } = indeling;
  const vrij = maakVrij(indeling, hindernissen);
  return meubels.filter(({ soort }) => soort === 'mandjes').map((meubel) => {
    const [x, z] = inWinkel(meubel, 0, meubel.diep / 2);
    const sta = vrij(staVoor(meubel, 0, meubel.diep + 0.45));
    return {
      id: meubel.id, naam: 'Mandjes', bereik: 1.3, plek: () => ({ x, y: 0.65, z }), sta: () => sta,
      handelingen() {
        if (!staat.heeftMandje(wie)) return [{ id: 'pak', naam: 'Mandje pakken', gebaar: 'pakken', doe: () => staat.pakMandje(wie) }];
        if (staat.dingen(wie).length > IN_DE_HAND) return [];
        return [{ id: 'terug', naam: 'Mandje terugzetten', gebaar: 'pakken', doe: () => void staat.zetMandjeWeg(wie) }];
      },
      reden: () => (staat.heeftMandje(wie) && staat.dingen(wie).length > IN_DE_HAND ? 'Er zit nog te veel in je mandje' : null),
    };
  });
}

/** Bonscanner naast de uitgang. Met iets onbetaalds blijft het poortje dicht, maar je zit nooit vast. */
function poortDing({ sluis, plekken }: Indeling, staat: Winkelstaat, wie: string): Bedienbaar[] {
  const { poort } = plekken;
  if (!sluis || !poort) return [];
  return [{
    id: 'poort', naam: 'Uitgang', bereik: 1.3, sta: () => poort,
    plek: () => poortglas(sluis),
    handelingen() {
      if (staat.poortOpen()) return [];
      if (staat.dingen(wie).length > 0) {
        return [{ id: 'terug', naam: 'Toch niets kopen', gebaar: 'praten', doe: () => void staat.help(wie) }];
      }
      // Dan staat er waar het hangt. Je zit niet vast: terug kan altijd, en langs de ingang naar buiten ook.
      if (staat.bonnen.gleuf(wie) !== null) return [];
      const open = () => void staat.scanBon(wie);
      if (!staat.bonnen.inHand(wie)) return [{ id: 'scan', naam: 'Poortje open', gebaar: 'drukken', doe: open }];
      return [{ id: 'scan', naam: 'Bonnetje scannen', gebaar: 'staan', scan: () => ({ ...poortglas(sluis), staand: true }), doe: open }];
    },
    reden() {
      if (staat.poortOpen()) return 'Het poortje is open';
      if (staat.dingen(wie).length > 0) return 'Je hebt nog niet afgerekend';
      return staat.bonnen.gleuf(wie) === null ? null : HAAL_BON;
    },
    // Heb je je bonnetje, dan wil je naar buiten.
    eerst: () => staat.dingen(wie).length === 0 && staat.bonnen.inHand(wie),
  }];
}

/** Alles in de winkel waar je iets mee kunt. */
export const maakBedienbaar = (
  indeling: Indeling, staat: Winkelstaat, wie: string, beurt: Beurt = ALTIJD_AAN_DE_BEURT, zeg?: (tekst: string) => void,
): Bedienbaar[] => [
  ...schapBediening(indeling, { staat, wie, zeg, betaalplek: indeling.zelfscan ? 'bij de zelfscankassa' : 'aan de toonbank' }),
  ...kassaBediening(indeling, staat, wie, { beurt, zeg }),
  ...mandjesDing(indeling, staat, wie),
  ...poortDing(indeling, staat, wie),
];
