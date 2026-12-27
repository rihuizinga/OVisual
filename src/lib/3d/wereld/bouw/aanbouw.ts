import { haalAanbouw, type Stadsstuk } from '@/services/omgeving/vasteKaart';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Aarde } from '@/lib/3d/wereld/aarde/aarde';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { huizengebied } from '../plaats/aanbouw';

/** Lukt het ophalen niet, dan proberen we het na zoveel seconden nog eens. */
const OPNIEUW_S = 15;
/** Pas zo ver voorbij de laatste huizen gaat het weg, zodat je het niet ziet verdwijnen. */
const VOORBIJ_M = 150;

interface Opzet {
  code: string;
  station: Pick<Stationsplaats, 'midden' | 'straat'>;
  aarde: Pick<Aarde, 'breidUit'>;
  /** Ligt het station onder je? Vlieg je ver weg, dan ligt er andere grond en is het stuk daar ook weg. */
  thuis: () => boolean;
  haal?: (code: string) => Promise<Stadsstuk | null>;
}

/**
 * Legt een ver stuk stad neer als je er met de tram heen gaat, en haalt het weer weg als je er niet meer bent. Zo kost het alleen
 * geheugen zolang je er iets aan hebt.
 */
export function maakAanbouwer({ code, station: { midden, straat }, aarde, thuis, haal = haalAanbouw }: Opzet) {
  let stuk: (Stadsstuk & { erin: (ik: Plaats) => boolean }) | null = null;
  let [ligt, bezig, wacht] = [false, false, 0];

  async function laad() {
    bezig = true;
    const nieuw = await haal(code);
    bezig = false;
    wacht = OPNIEUW_S;
    if (!nieuw) return;
    const [x1, z1, x2, z2] = huizengebied(nieuw.grond.terrein, maakProjectie(midden), [Infinity, Infinity, -Infinity, -Infinity]);
    stuk = { ...nieuw, erin: ({ x, z }) => Math.max(x1 - x, x - x2, z1 - z, z - z2) < VOORBIJ_M };
  }
  function leg({ grond, spullen }: Stadsstuk) {
    if (!straat.ligt()) return;
    const stukken = [...grond.wegdelen, ...grond.terrein];
    ligt = aarde.breidUit({ stukken, spullen, bijHindernissen: straat.aanbouw.zetSpullen }) && straat.aanbouw.zet(grond);
  }
  function haalWeg() {
    if (ligt) {
      aarde.breidUit(null);
      straat.aanbouw.zet(null);
    }
    [stuk, ligt, wacht] = [null, false, 0];
  }

  /** Elk beeld; `gaatErheen` is waar zolang je in een tram zit die zo ver rijdt. */
  return (sec: number, ik: Plaats, gaatErheen: boolean) => {
    wacht = Math.max(0, wacht - sec);
    if (stuk && !gaatErheen && !(thuis() && stuk.erin(ik))) haalWeg();
    else if (stuk && !ligt) leg(stuk);
    else if (!stuk && gaatErheen && !bezig && wacht === 0) void laad();
  };
}
