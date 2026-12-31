import { samen } from '@/services/omgeving/centrum';
import { stadsdelen, verVan, type Stadsdeel } from '@/services/omgeving/stadsdelen';
import { haalAanbouw, type Stadsstuk } from '@/services/omgeving/vasteKaart';
import type { Grond } from '@/lib/wegen/grond';
import type { Aarde } from '@/lib/3d/wereld/aarde/aarde';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Plaats } from '@/lib/3d/wereld/typen';

/** Lukt het ophalen niet, dan proberen we het na zoveel seconden nog eens. */
const OPNIEUW_S = 5;
/** Zo dichtbij komt een stuk stad, ruim voor je de straten ervan ziet, en pas zo ver weg gaat het weer. */
export const [KOMT_M, GAAT_M] = [220, 380];
/**
 * Elke wissel bouwt alle straten opnieuw en kost even veel geheugen. Blijft er nog een ander stuk liggen, dan gaat een oud stuk daarom
 * pas weg als er toch een nieuw bij komt, of als je zo ver weg bent.
 */
const UITERLIJK_M = 700;

interface Opzet {
  code: string;
  station: Pick<Stationsplaats, 'straat'>;
  aarde: Pick<Aarde, 'breidUit'>;
  /** Ligt het station onder je? Vlieg je ver weg, dan ligt er andere grond en zijn de stukken daar ook weg. */
  thuis: () => boolean;
  /** Hoort wat er nu bij ligt, zodat er ook auto's staan en kunnen rijden. */
  bijStukken?: (stukken: readonly Stadsstuk[]) => void;
  haal?: (code: string, naam: string) => Promise<Stadsstuk | null>;
}

/** Een paar stukken stad als één stuk. */
export const voegSamen = (stukken: readonly Stadsstuk[]): Stadsstuk => ({
  grond: {
    wegdelen: stukken.flatMap(({ grond }) => grond.wegdelen),
    terrein: stukken.flatMap(({ grond }) => grond.terrein),
    paden: stukken.flatMap(({ grond }) => grond.paden ?? []),
  },
  spullen: stukken.reduce((al, { spullen }) => samen(al, spullen), {}),
});

/** Legt de stukken stad om je heen neer, en haalt ze weer weg als je verder bent. Zo kost de stad niet meer geheugen dan nodig. */
export function maakAanbouwer({ code, station: { straat }, aarde, thuis, bijStukken, haal = haalAanbouw }: Opzet) {
  const delen = stadsdelen(code);
  const binnen = new Map<Stadsdeel, Stadsstuk>();
  const bezig = new Set<Stadsdeel>();
  let ligt = '';
  const wacht = new Map<Stadsdeel, number>();
  /** De straten die er nu bij liggen, voor het kaartje. */
  let grond: Grond | null = null;

  async function laad(deel: Stadsdeel) {
    bezig.add(deel);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const grens = new Promise<null>(los => { timer = setTimeout(() => los(null), 9000); });
      const stuk = await Promise.race([haal(code, deel.naam), grens]);
      if (stuk) binnen.set(deel, stuk);
      else wacht.set(deel, OPNIEUW_S);
    } catch {
      wacht.set(deel, OPNIEUW_S);
    } finally {
      clearTimeout(timer);
      bezig.delete(deel);
    }
  }
  function leg(namen: string) {
    if (!straat.ligt()) return;
    const nieuw = binnen.size > 0 ? voegSamen([...binnen.values()]) : null;
    const opStraat = nieuw && {
      stukken: [...nieuw.grond.wegdelen, ...nieuw.grond.terrein], spullen: nieuw.spullen, bijHindernissen: straat.aanbouw.zetSpullen,
    };
    if (!aarde.breidUit(opStraat) || !straat.aanbouw.zet(nieuw && nieuw.grond)) return;
    [ligt, grond] = [namen, nieuw && nieuw.grond];
    bijStukken?.([...binnen.values()]);
  }

  return {
    grond: () => grond,
    /** Elk beeld; `gaatErheen` is waar zolang je in een tram zit die verder rijdt dan het centrum. */
    ververs(sec: number, ik: Plaats, gaatErheen: boolean) {
      for (const [deel, tijd] of wacht) {
        if (tijd <= sec) wacht.delete(deel);
        else wacht.set(deel, tijd - sec);
      }
      const hier = thuis();
      const nodig = (deel: Stadsdeel, tot: number) => (gaatErheen && deel.tram) || (hier && verVan(deel, ik) < tot);
      const nieuw = delen.filter((deel) => !binnen.has(deel) && !bezig.has(deel) && !wacht.has(deel) && nodig(deel, KOMT_M));
      const over = [...binnen.keys()].filter((deel) => nodig(deel, GAAT_M));
      const tot = nieuw.length > 0 || over.length === 0 ? GAAT_M : UITERLIJK_M;
      for (const deel of binnen.keys()) if (!nodig(deel, tot)) binnen.delete(deel);
      for (const deel of nieuw) void laad(deel);
      const namen = delen.filter((deel) => binnen.has(deel)).map(({ naam }) => naam).join();
      // Komen er meer tegelijk, dan leggen we ze in één keer neer.
      if (namen !== ligt && ![...bezig].some(deel => nodig(deel, KOMT_M))) leg(namen);
    },
  };
}
