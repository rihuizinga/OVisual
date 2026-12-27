import type { Omstander } from '../../navigatie';
import type { Stappenkiezer } from '../plannen';
import { verOverDeGrond } from '../plek/voorkeur';
import type { Perrondienst } from '../trein/perrondienst';
import type { Zicht } from '../plek/zicht';
import { BUITEN, type Gebied, type Reiziger } from '../typen';
import { praatSamen } from './gebaren';
import { letOp } from './aandacht';
import { groepVan, isSamen, volgEerste } from './gezelschap';
import { begin, leef, type Loopwereld } from './lopen';

/** Zo ver van de speler heeft niemand iets aan een reiziger. */
const VER_WEG_M = 85;

interface Opzet {
  wereld: Loopwereld;
  kies: Stappenkiezer;
  zicht: Zicht;
  hal: Gebied;
  speler: Omstander;
  /** Niemand loopt rond; iedereen blijft doen wat die deed. */
  rustig: boolean;
  bijWeg: (r: Reiziger) => void;
  /** In- en uitstappen; null als hier geen treinen rijden. */
  perron: () => Pick<Perrondienst, 'verder' | 'wachtOpTrein'> | null;
}

/** Laat iemand doen wat die van plan is, het ene na het andere, tot die ongezien weg kan. */
export function maakLeven({ wereld, kies, zicht, hal, speler, rustig, bijWeg, perron }: Opzet) {
  const { navigatie, plekken, toeval } = wereld;
  const inBeeld = (r: Reiziger) => groepVan(r).some(({ loper }) => zicht(loper.plek));

  function weg(r: Reiziger) {
    for (const lid of groepVan(r)) {
      plekken.laatLos(lid.nr);
      bijWeg(lid);
      Object.assign(lid, { aanwezig: false, stap: null, gezelschap: null });
    }
  }

  /** Klaar met dit: iets nieuws, of weg als niemand het ziet. */
  function verder(r: Reiziger) {
    if (perron()?.verder(r)) return;
    // Eerst moet het hele gezelschap uit de trein zijn.
    if (groepVan(r).some(({ rit }) => rit)) return void (r.nog = 0.4);
    if (r.stap?.weg) {
      if (!inBeeld(r) && !perron()?.wachtOpTrein(r)) return weg(r);
      if (r.stap.gebied !== BUITEN) return void (r.nog = 5 + toeval() * 10);
    }
    const stap = kies(r);
    if (stap) return begin(r, stap, wereld);
    // Even niets vrij: straks nog eens proberen.
    const doel = { ...r.loper.plek, hoek: r.loper.hoek };
    const wachten = { naam: 'wacht even', gebied: hal, doel, duur: 4, gebaren: ['staan', 'kijken'] as const };
    Object.assign(r, { stap: wachten, fase: 'is er', nog: wachten.duur, thuis: r.loper.plek });
  }

  function leefVerder(r: Reiziger, sec: number) {
    const { gezelschap } = r;
    if (r.rit?.mee) return;
    if (gezelschap && gezelschap.leden[0] !== r && !r.rit) return;
    if (letOp(groepVan(r), sec)) return;
    // Wie opzij is geduwd, blijft dan daar staan en loopt niet terug.
    if (rustig) [r.nog, r.thuis] = [Infinity, r.loper.plek];
    if (!r.loper.lift && !navigatie.vloerBij(r.loper.plek) && !inBeeld(r)) return weg(r);
    if (leef(r, sec, wereld, speler.plek)) verder(r);
    if (!gezelschap || !r.aanwezig || gezelschap.leden[0] !== r) return;
    if (!rustig) volgEerste(gezelschap, sec, wereld);
    if (isSamen(gezelschap)) praatSamen(gezelschap, sec, toeval);
    else for (const lid of gezelschap.leden.slice(1)) lid.gebaar = 'staan';
  }

  return {
    leef: leefVerder,
    weg,
    /** Wie ver weg en uit beeld is, maakt plaats voor iemand in jouw buurt. */
    ruimVerWeg(mensen: readonly Reiziger[]) {
      const ver = mensen.find((r) => r.fase === 'is er' && !r.rit && verOverDeGrond(r.loper.plek, speler.plek) > VER_WEG_M && !inBeeld(r));
      if (ver) weg(ver.gezelschap?.leden[0] ?? ver);
    },
  };
}
