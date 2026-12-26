import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakAarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakBediening, STIL, type Opzet as Bediening, type Stuur } from '@/lib/3d/wereld/bediening';
import { dichtstbij } from '@/lib/3d/wereld/plaats/landing';
import { bouwStationsplaats, type Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import { maakSpeler, type Spelerwereld } from '@/lib/3d/wereld/speler';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import { maakBestemmingen, opAfstand } from './bestemmingen';
import { maakHemel } from './hemel';
import { maakIk } from './ik';
import { maakKijker } from './kijker';
import { waarBenIk } from './waarBenIk';

export interface Wereldmelding {
  /** Waar je bent, in één zin. */
  waar: string;
  vliegt: boolean;
}

export interface Luisteraars {
  bijMelding: (melding: Wereldmelding) => void;
  /** Kort bericht, bijvoorbeeld als er geen weg is. */
  bijBericht: (tekst: string) => void;
  bijDuim: Bediening['bijDuim'];
  /** Even een zacht scherm bij een sprong, zoals door het dak naar buiten. */
  bijSprong: () => void;
}

const ZWEEF_M = 45;
/** Hoe hoog je boven het dak uitkomt als je binnen uitzoomt. */
const BOVEN_DAK_M = 34;
const GEEN_WEG = 'Daar weet ik geen veilige weg naartoe.';

function maakKlok() {
  let vorige = performance.now();
  return () => {
    const nu = performance.now();
    const sec = Math.min(0.1, (nu - vorige) / 1000);
    vorige = nu;
    return sec;
  };
}

/** Eén doorlopende wereld met jouw personage erin. */
export function maakWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, luister: Luisteraars) {
  const station = bouwStationsplaats(gegevens);
  const { navigatie, wereld, ruimte } = station;
  const klok = maakKlok();
  let gestopt = false;
  let stuur: Stuur = STIL;
  let draaien = 0;
  let melding: Wereldmelding = { waar: '', vliegt: false };

  const toneel = maakToneel(canvas, { bijBeeld: () => beeld(), beweegt: () => !gestopt });
  toneel.bediening.enabled = false;
  toneel.zetOndergronds(true);
  const aarde = maakAarde(toneel, { midden: station.midden, gaten: wereld.gaten, vervangt: wereld.vervangt }, () => {});
  toneel.scene.add(wereld.groep);
  const hemel = maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond });
  const ik = maakIk(toneel.scene);
  const speler = maakSpeler(station.begin);
  const kijker = maakKijker(toneel, () => ruimte);
  kijker.kijk.hoek = station.begin.hoek;
  const omgeving: Spelerwereld = { navigatie, landing: (plek) => dichtstbij(station.landingsplekken, plek), zweefhoogte: ZWEEF_M };

  function meld(plek: Plaats) {
    const vliegt = speler.bezig() === 'vliegen';
    const waar = vliegt ? `Je vliegt boven ${station.naam}.` : (waarBenIk(station, plek) ?? melding.waar);
    if (waar !== melding.waar || vliegt !== melding.vliegt) luister.bijMelding((melding = { waar, vliegt }));
  }

  /** Alles een klein stukje verder in de tijd; het tekenen gebeurt daarna. */
  function stap(sec: number) {
    if (draaien) kijker.draai(draaien * sec, 0);
    const houding = speler.ververs(sec, stuur, kijker.kijk.hoek, kijker.zoom(), omgeving);
    kijker.ververs(sec, houding);
    ik.toon(houding, sec, speler.route(), toneel.camera.position, kijker.doorEigenOgen());
    wereld.ververs(sec, houding);
    hemel.ververs(houding);
    meld(houding);
  }

  function beeld() {
    stap(klok());
    aarde.ververs();
    if (!gestopt) toneel.vraagBeeld();
  }

  function zoom(factor: number) {
    const nieuw = kijker.zoomMet(factor);
    const stand = speler.stand();
    if (nieuw <= OPSTIJG_M || speler.bezig() === 'vliegen' || !station.binnen(stand)) return;
    // Onder een dak kun je niet opstijgen; dan sta je ineens erboven.
    luister.bijSprong();
    speler.verplaats({ ...stand, y: BOVEN_DAK_M });
    kijker.zetZoom(OPSTIJG_M + BOVEN_DAK_M);
    kijker.las();
  }

  /** Loopt naar de eerste plek waar een veilige weg naartoe is. */
  function loopNaar(plekken: readonly Plaats[]): boolean {
    if (speler.bezig() !== 'lopen') return false;
    for (const plek of plekken) {
      const route = navigatie.route(speler.stand(), plek);
      if (!route) continue;
      speler.volg(route);
      return true;
    }
    luister.bijBericht(GEEN_WEG);
    return false;
  }

  const bediening = maakBediening(canvas, {
    bijStuur: (nieuw) => void (stuur = nieuw),
    bijKijk: kijker.draai,
    bijZoom: zoom,
    bijDuim: luister.bijDuim,
    bijTik(x, y) {
      const plek = speler.bezig() === 'lopen' && zoekTikplek(toneel.camera.position, kijker.richting(x, y), navigatie, ruimte);
      if (plek) loopNaar([plek]);
    },
  });
  if (import.meta.env.DEV) {
    // Voor speelproeven op een trage computer: de tijd vooruitzetten zonder elk beeld te tekenen.
    const speel = (sec: number) => {
      for (let t = 0; t < sec; t += 0.05) stap(0.05);
    };
    Object.assign(window, { wereld: { speler, kijker, station, toneel, loopNaar, zoom, navigatie, speel } });
  }

  return {
    klaar: aarde.klaar(),
    bestemmingen: maakBestemmingen(wereld),
    zoom,
    /** Voor wie knoppen gebruikt: vooruit en achteruit, en draaien. */
    stuur({ vooruit, draai }: { vooruit: number; draai: number }) {
      stuur = { opzij: 0, vooruit, rennen: false };
      draaien = draai * 1.4;
    },
    loopNaar: (plekken: readonly Plaats[]) => loopNaar(opAfstand(plekken, speler.stand())),
    zetWeer: hemel.zetWeer,
    opruimen() {
      gestopt = true;
      bediening.opruimen();
      ik.opruimen();
      wereld.opruimen();
      aarde.opruimen();
      toneel.opruimen();
    },
  };
}

export type Wereld = ReturnType<typeof maakWereld>;
