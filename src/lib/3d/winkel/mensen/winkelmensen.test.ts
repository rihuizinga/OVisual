import { describe, expect, it } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { Winkelstaat } from '@/lib/winkel/winkelstaat';
import { maakNavigatie } from '../../navigatie';
import { maakIndeling } from '../indeling';
import type { Winkelsoort } from '../indeling/typen';
import { maakWinkelmensen } from './winkelmensen';

const WINKELS: [Winkelsoort, number, number, number][] = [
  ['supermarkt', 14.1, 6.6, 8], ['supermarkt', 6, 9, 5], ['kiosk', 7.7, 6.6, 4], ['koffie', 14, 6, 6], ['bakker', 6, 5, 3],
];
const [MINUTEN, STAP_SEC] = [6, 0.05];
/** Langer dan dit doet niemand over één loopje, ook niet als het druk is. */
const LANGST_SEC = 60;

describe.each(WINKELS)('klanten in een %s van %f bij %f', (soort, breed, diep, klanten) => {
  it.each([2, 5, 7, 34])('kopen iets, komen weer buiten en lopen niet vast (toeval %i)', (zaad) => {
    const toeval = vastToeval(zaad);
    const indeling = maakIndeling({ soort, breed, diep, hoog: 3 }, toeval, { ingang: () => true, uitgang: () => staat.poortOpen() });
    let gekocht = 0;
    const staat: Winkelstaat = new Winkelstaat({
      vakken: indeling.vakken, deuren: indeling.deuren.map(({ id }) => id), kassas: indeling.plekken.kassa.map((_, i) => `k${i}`),
      poort: indeling.sluis !== null, rijplekken: indeling.plekken.rij.length, bijGekocht: () => gekocht++,
    });
    const navigatie = maakNavigatie();
    navigatie.voegToe({
      vloeren: [...indeling.vloeren, { id: 'hal', soort: 'hal', vlak: [[-20, 0.4], [20, 0.4], [20, 6], [-20, 6]], hoogte: () => 0 }],
      hindernissen: indeling.hindernissen,
    });
    const vakken = indeling.vakken.filter(({ achterBalie }) => !achterBalie);
    const ruimte = { ...indeling, staat, vakken };
    const winkel = maakWinkelmensen({ ruimte, navigatie, toeval, klanten, personeel: 2, naam: 'proef' });
    const langst = new Map<string, { naam: string; sec: number }>();
    let [vast, gescand] = [0, 0];
    for (let tijd = 0; tijd < MINUTEN * 60; tijd += STAP_SEC) {
      winkel.stap(STAP_SEC);
      staat.tik(STAP_SEC);
      for (const { id, aanwezig, bezigheid, houding, scan } of winkel.mensen) {
        if (scan) gescand = Math.max(gescand, Math.hypot(scan.x - houding.x, scan.z - houding.z));
        const vorige = langst.get(id);
        const loopt = aanwezig && ['staan', 'lopen'].includes(houding.gebaar) && bezigheid !== 'klaarstaan';
        const sec = loopt && vorige?.naam === bezigheid ? vorige.sec + STAP_SEC : 0;
        langst.set(id, { naam: bezigheid, sec });
        vast = Math.max(vast, sec);
      }
    }
    expect(gekocht).toBeGreaterThan(klanten * 2.5);
    expect(vast).toBeLessThan(LANGST_SEC);
    // Wie iets scant staat zo dichtbij dat een arm er ook bij kan.
    if (indeling.zelfscan) expect(gescand).toBeGreaterThan(0.2);
    expect(gescand).toBeLessThan(0.95);
  });
});
