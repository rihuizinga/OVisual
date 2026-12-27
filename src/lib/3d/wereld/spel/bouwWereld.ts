import type { Werk } from '@/lib/3d/navigatie/werk';
import { isOndergronds } from '@/lib/3d/station/lagen';
import { bouwStationsplaats, werkStationsplaats, type Stationsgegevens, type Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakDoek, maakLeegToneel, plekOpKaart, type Doek, type Doekopties } from '../bouw/doek';
import { maakOpruimlijst, type Opruimlijst } from '../bouw/opruimlijst';
import { maakStationsdeel, type Deelopties } from '../bouw/stationsdeel';

function maakBouw(doek: Doek, station: Stationsplaats, gegevens: Stationsgegevens, opties: Deelopties, lijst: Opruimlijst) {
  const deel = maakStationsdeel(doek, station, gegevens, opties, lijst);
  return {
    ...doek, ...deel, gegevens, code: gegevens.code, ondergronds: isOndergronds(gegevens.plattegrond),
    opKaart: plekOpKaart(station), opruimen: lijst.opruimen,
  };
}

/** Een station met jou erin. */
export type Wereldbouw = ReturnType<typeof maakBouw>;

/** Hier ben je nu: het station komt in beeld, en de camera let op zijn muren. */
export function zetInBeeld({ anker, hier, toneel, zetHier, kijker }: Wereldbouw) {
  toneel.scene.add(anker);
  zetHier(hier);
  kijker.richtLicht();
}

/** Alles wat er in de wereld staat, nog zonder tijd en bediening. Lukt het niet, dan blijft er niets achter. */
export function bouwWereld(canvas: HTMLCanvasElement, gegevens: Stationsgegevens, opties: Doekopties & Deelopties) {
  const [vast, los] = [maakOpruimlijst(), maakOpruimlijst()];
  try {
    const toneel = vast.bewaar(maakLeegToneel(canvas, opties));
    const station = bouwStationsplaats(gegevens);
    los.bewaar(station.wereld);
    const doek = maakDoek(toneel, station, vast);
    const bouw = maakBouw(doek, station, gegevens, opties, los);
    zetInBeeld(bouw);
    return { doek, bouw, opruimen: vast.opruimen };
  } catch (fout) {
    los.opruimen();
    vast.opruimen();
    throw fout;
  }
}

/** Zoekt of je van dit spoor naar buiten kunt; null zolang we dat nog niet weten. */
function zoekUitgang({ station: { navigatie, wereld: { plekken } } }: Wereldbouw) {
  let uitgang: boolean | null = null;
  const van = plekken.find(({ soort }) => soort === 'wachtplek');
  const deuren = plekken.filter(({ soort }) => soort === 'ingang');
  async function zoek() {
    for (const deur of van ? deuren : []) if (await navigatie.vraagRoute(van!, deur, { metKaart: true })) return true;
    return false;
  }
  zoek().then((kan) => (uitgang = kan), () => (uitgang = false));
  return () => uitgang;
}

/** Bouwt een ander station vast, in kleine hapjes en buiten beeld, met de grond en de gebouwen eromheen. */
export function* werkVolgende(doek: Doek, gegevens: Stationsgegevens, opties: Deelopties) {
  const lijst = maakOpruimlijst();
  let af = false;
  try {
    const station = yield* werkStationsplaats(gegevens);
    lijst.bewaar(station.wereld);
    const grond = lijst.bewaar(doek.aarde.bereid(plekOpKaart(station)));
    yield;
    const bouw = maakBouw(doek, station, gegevens, opties, lijst);
    af = true;
    return {
      bouw, grond,
      uitgang: zoekUitgang(bouw),
      kent: bouw.halte.kent,
      ververs() {
        grond.ververs();
        // Wegen zoeken voor de reizigers gebeurt ook in hapjes.
        station.navigatie.werk(2);
      },
      opruimen: lijst.opruimen,
    };
  } finally {
    if (!af) lijst.opruimen();
  }
}

export type Volgendstation = ReturnType<typeof werkVolgende> extends Werk<infer T> ? T : never;
