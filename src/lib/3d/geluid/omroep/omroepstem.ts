import type { Motor } from '../motor/motor';
import type { Stemmen } from '../stem/stemmen';
import { grapbestand, type Grapje } from './grapjes';
import type { Spreker } from './omroeper';
import { knipZin, type Zinsdeel } from './zinsdelen';

/** Het bestand met alle stukjes, en de stem erin. */
const [PAK, BANK] = ['omroep', 'laag'] as const;
/** Zo lang wacht de omroeper voor de clou. */
const VOOR_CLOU_S = 0.55;

const grapdelen = ({ opzet, clou }: Grapje): Zinsdeel[] =>
  (clou ? [{ naam: opzet, rust: VOOR_CLOU_S }, { naam: clou, rust: 0 }] : [{ naam: opzet, rust: 0 }]);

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

  const heeft = (pak: string, delen: readonly Zinsdeel[]) => delen.every(({ naam }) => stemmen.duur(pak, BANK, naam) !== null);

  function speel(pak: string, delen: readonly Zinsdeel[] | null, ...[, volume, klaar, plek]: Parameters<Spreker['zeg']>): boolean {
    const kaart = motor();
    if (!kaart || !delen || volume <= 0.01 || !heeft(pak, delen)) return false;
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
    void Promise.all(delen.map(({ naam }) => stemmen.pakUit(kaart.ctx, pak, BANK, naam))).then((buffers) => {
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
    zeg: (spraak, volume, klaar, plek) =>
      speel(PAK, knipZin(spraak), spraak, volume, klaar, plek) || toestel.zeg(spraak, volume * schuif(), klaar, plek),
    /** Een grapje klinkt alleen in onze eigen stem: de stem van het toestel kent geen timing. */
    grapje(grapje: Grapje) {
      const [pak, delen] = [grapbestand(grapje), grapdelen(grapje)];
      return {
        laad: () => void stemmen.laad(pak),
        kan: () => heeft(pak, delen),
        zeg: ((...wat) => speel(pak, delen, ...wat)) satisfies Spreker['zeg'],
      };
    },
    /** Praat onze eigen stem nu? Die hoort bij de plek en mag dus doorgaan als je in een trein stapt. */
    praat: () => stopEigen !== null,
    stop() {
      stopEigen?.();
      stopEigen = null;
      toestel.stop();
    },
  } satisfies Spreker & Record<string, unknown>;
}
