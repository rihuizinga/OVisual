import type { Motor } from '../motor/motor';
import type { Stemmen } from '../stem/stemmen';
import type { Spreker } from './omroeper';
import { knipZin } from './zinsdelen';

/** Het bestand met alle stukjes, en de stem erin. */
const [PAK, BANK] = ['omroep', 'laag'] as const;

interface Omgeving {
  motor: () => Motor | null;
  stemmen: Pick<Stemmen, 'laad' | 'duur' | 'pakUit'>;
  /** De stem van het toestel, voor zinnen die niet zijn ingesproken. */
  toestel: Spreker;
  /** Volume van de omroep volgens de speler, van 0 tot 1; bij onze eigen stem regelt de mengtafel dat al. */
  schuif: () => number;
}

/** Leest omroepen voor door de luidsprekers van het station of de trein. Zo klinken ze mee in de galm, en door de treinwand heen dof. */
export function maakOmroepstem({ motor, stemmen, toestel, schuif }: Omgeving) {
  let stopEigen: (() => void) | null = null;

  function zegZelf(...[spraak, volume, klaar, plek]: Parameters<Spreker['zeg']>): boolean {
    const [kaart, delen] = [motor(), knipZin(spraak)];
    if (!kaart || !delen || volume <= 0.01 || delen.some(({ naam }) => stemmen.duur(PAK, BANK, naam) === null)) return false;
    let gestopt = false;
    const af = () => {
      if (!gestopt) stopEigen = null;
      klaar();
    };
    let breekAf = () => {};
    stopEigen = () => {
      gestopt = true;
      breekAf();
    };
    void Promise.all(delen.map(({ naam }) => stemmen.pakUit(kaart.ctx, PAK, BANK, naam))).then((buffers) => {
      if (gestopt) return;
      const zin = buffers.flatMap((buffer, i) => (buffer ? [{ buffer, rust: delen[i]!.rust }] : []));
      // Met een gat in de zin versta je het verkeerde; dan liever alleen de tekst.
      if (zin.length === delen.length) breekAf = kaart.omroep(zin, plek, volume, af);
      else stopEigen = null;
    });
    return true;
  }

  return {
    /** Doe dit als er iets om te roepen is; tijdens de gong is er tijd om het op te halen. */
    laad: () => void stemmen.laad(PAK),
    zeg: (spraak, volume, klaar, plek) => zegZelf(spraak, volume, klaar, plek) || toestel.zeg(spraak, volume * schuif(), klaar, plek),
    /** Praat onze eigen stem nu? Die hoort bij de plek en mag dus doorgaan als je in een trein stapt. */
    praat: () => stopEigen !== null,
    stop() {
      stopEigen?.();
      stopEigen = null;
      toestel.stop();
    },
  } satisfies Spreker & Record<string, unknown>;
}
