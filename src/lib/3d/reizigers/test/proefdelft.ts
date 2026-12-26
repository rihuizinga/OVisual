import * as THREE from 'three';
import { vi } from 'vitest';
import type { Toeval } from '@/lib/rekenen/toeval';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { maakDrukte } from '../../navigatie';
import { STIL } from '../../wereld/bediening';
import { maakPoortgang } from '../../wereld/gebruik/poortgang';
import { opzij, poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import type { Plaats } from '../../wereld/typen';
import { maakDelft, type Delft } from '../../winkel/station/test/delfthulp';
import { maakReizigers, type Reizigers } from '../index';
import type { Reiziger } from '../typen';
import { laatTreinenRijden } from './proeftrein';
import { maakTreinkeuring } from './treinkeuring';

export const STAP_S = 0.1;
/** Zo dicht op elkaar is altijd fout; schouder langs schouder mag even, zoals in een deur. */
const [IN_ELKAAR_M, RAAKT_M, EVEN_SEC, METEEN_SEC] = [0.2, 0.33, 0.75, 0.15];
const DICHTBIJ_M = 30;
const [IN_JE_M, OP_SCHOOT_M] = [0.5, 0.3];
/** Zo lang mag een rij voor een poortje stilstaan; achteraan een lange rij wachten mag wel. */
const [VAST_SEC, VOORUIT_M, RIJ_SEC] = [20, 0.7, 25];

const ver = (a: Plaats, b: Plaats) => (Math.abs(a.y - b.y) > 1.2 ? Infinity : Math.hypot(a.x - b.x, a.z - b.z));

type Teller = Map<number, number>;
type Tellers = [Teller, Teller, Teller, Teller];

/** Houdt bij wat nooit mag gebeuren, en vertelt wie en wanneer. */
function maakKeuring(delft: Delft) {
  const klachten: string[] = [];
  const [vorige, wacht, door] = [new Map<number, Plaats>(), new Map<number, { nummer: number; sec: number }>(), new Map<number, number>()];
  const poortjes = delft.station.vloeren.filter(({ poort }) => poort).map((vloer) => ({ vloer, maat: poortmaat(vloer) }));
  const onderweg = new Map<number, { plek: Plaats; stap: unknown; sinds: number }>();
  const [geraakt, erin, inJou, opJou] = Array.from({ length: 4 }, () => new Map<number, number>()) as Tellers;
  const duur = (lijst: Teller, nr: number, raak: boolean) => {
    lijst.set(nr, raak ? (lijst.get(nr) ?? 0) + STAP_S : 0);
    return lijst.get(nr)!;
  };
  const meld = (sec: number, wat: string, r: Reiziger) => {
    const doet = r.stap?.naam ?? `loopt mee, haalt in: ${r.haaltIn}`;
    klachten.push(`${sec.toFixed(1)} s: ${r.nr} ${wat} (${r.fase}, ${doet}, ${JSON.stringify(r.loper.plek)})`);
  };

  function staatVast(r: Reiziger, sec: number): boolean {
    const { plek, lift, poort } = r.loper;
    const vorig = onderweg.get(r.nr);
    const verder = !vorig || vorig.stap !== r.stap || Math.hypot(vorig.plek.x - plek.x, vorig.plek.z - plek.z) > VOORUIT_M;
    // Wachten op de lift, in de rij voor een poortje of ergens staan is geen vastzitten.
    if (verder || r.fase === 'is er' || lift || poort || r.rit?.mee) onderweg.set(r.nr, { plek, stap: r.stap, sinds: sec });
    return sec - onderweg.get(r.nr)!.sinds > VAST_SEC;
  }

  /** Door elk poortje: alleen als het open is, en nooit tegen het rode kruis in. */
  function keurPoort(r: Reiziger, sec: number) {
    const { plek, poort } = r.loper;
    const van = vorige.get(r.wie) ?? plek;
    vorige.set(r.wie, plek);
    const nummer = poort ? poort.poort.rij.indexOf(poort.beurt) : -1;
    const stond = wacht.get(r.wie);
    wacht.set(r.wie, { nummer, sec: nummer >= 0 && stond?.nummer === nummer ? stond.sec + STAP_S : 0 });
    if (wacht.get(r.wie)!.sec > RIJ_SEC) meld(sec, 'staat in een rij die niet opschiet', r);
    for (const { vloer, maat } of poortjes) {
      const [a, b] = [voorbij(maat, van), voorbij(maat, plek)];
      if (Math.abs(plek.y - vloer.hoogte(maat.x, maat.z)) > 1 || Math.abs(opzij(maat, plek)) > maat.breed || a * b >= 0) continue;
      door.set(r.wie, (door.get(r.wie) ?? 0) + 1);
      if (!vloer.open!()) meld(sec, `loopt door een dicht poortje (${vloer.id})`, r);
      if (b < 0 && !vloer.poort!.beide) meld(sec, `loopt tegen het kruis in (${vloer.id})`, r);
    }
  }

  return {
    klachten, door,
    keur(mensen: readonly Reiziger[], ik: Plaats, sec: number) {
      for (const r of mensen) {
        // In een rijdende trein zit of staat iedereen stil.
        if (r.rit?.mee) continue;
        const vloer = delft.navigatie.vloerBij(r.loper.plek);
        if (!vloer && !r.loper.lift) meld(sec, 'staat niet op een vloer', r);
        // Op een roltrap is het nu eenmaal smal.
        const bijJou = vloer?.soort === 'roltrap' ? Infinity : ver(r.houding, ik);
        const lang = duur(inJou, r.nr, r.zit === 0 && bijJou < IN_JE_M);
        const meteen = duur(opJou, r.nr, r.zit === 0 && bijJou < OP_SCHOOT_M);
        if (meteen > METEEN_SEC || lang > EVEN_SEC) meld(sec, `staat in de speler op ${bijJou.toFixed(2)} m`, r);
        const dichtst = Math.min(...mensen.filter((a) => a.nr > r.nr && !a.zit && !r.zit).map((a) => ver(a.houding, r.houding)));
        const samen = duur(geraakt, r.nr, dichtst < RAAKT_M);
        // Ver weg bewegen mensen in grotere stappen; daar telt alleen wat blijft duren.
        const inElkaar = duur(erin, r.nr, dichtst < IN_ELKAAR_M && ver(r.houding, ik) < DICHTBIJ_M);
        if (inElkaar > METEEN_SEC || samen > EVEN_SEC) meld(sec, `staat in een ander op ${dichtst.toFixed(2)} m`, r);
        if (staatVast(r, sec)) meld(sec, 'zit vast', r);
        keurPoort(r, sec);
      }
    },
  };
}

/** Station Delft met reizigers, en een speler die zelf ook rondloopt en om zich heen kijkt. */
export function maakProef(zaad: number, opties: Partial<Parameters<typeof maakReizigers>[0]> = {}, beeld?: string) {
  const delft = maakDelft(zaad, 1, false, true);
  const toeval: Toeval = maakGemengdToeval(zaad);
  const camera = new THREE.PerspectiveCamera(62, 390 / 844, 0.1, 400);
  const { speler, navigatie, station } = delft;
  const poortgang = maakPoortgang({ station, speler, bijBericht: () => {} });
  const { poorten, magStap } = poortgang;
  const rijden = beeld ? laatTreinenRijden(delft, beeld) : null;
  const reizigers: Reizigers = maakReizigers({
    station, navigatie, ik: speler.stand(), camera, toeval, poorten, treinen: rijden?.treinen.treinen, ...opties,
  });
  if (rijden) reizigers.zetVertrekken(rijden.vertrekken);
  const keuring = maakKeuring(delft);
  const treinkeuring = maakTreinkeuring(keuring.klachten);
  const drukte = maakDrukte();
  const wereld = { navigatie, drukte, liften: station.liften, landing: () => null, zweefhoogte: 45, poorten, magStap };
  let tijd = 0;

  function wandel() {
    const doel = station.plekken[Math.floor(toeval() * station.plekken.length)]!;
    const route = speler.onderweg() ? null : navigatie.route(speler.stand(), doel, { metKaart: true });
    if (route) speler.volg(route, { metKaart: true });
  }

  /** Speelt zoveel seconden; `bij` kijkt na elke stap mee. */
  async function speel(sec: number, bij?: (tijd: number) => void) {
    for (const eind = tijd + sec; tijd < eind; tijd += STAP_S) {
      vi.setSystemTime(Date.now() + STAP_S * 1000);
      if (Math.round(tijd / STAP_S) % 100 === 0) wandel();
      // Net als in de app loopt ook de speler om mensen heen.
      drukte.zet(reizigers.omstanders());
      const { snelheid } = speler.ververs(STAP_S, STIL, 0, 5, wereld);
      poortgang.ververs(STAP_S, snelheid, false);
      const ik = speler.stand();
      station.ververs(STAP_S, ik);
      camera.position.set(ik.x - Math.sin(ik.hoek) * 3, ik.y + 2, ik.z + Math.cos(ik.hoek) * 3);
      camera.lookAt(ik.x, ik.y + 1.4, ik.z);
      navigatie.werk(4);
      rijden?.treinen.ververs(STAP_S, Date.now(), ik, { oog: camera.position, mensen: reizigers.bijTreinen() });
      // Gevonden wegen komen als belofte binnen.
      await Promise.resolve().then(() => {}).then(() => {});
      reizigers.ververs(STAP_S, ik, { oog: camera.position });
      keuring.keur(reizigers.mensen(), ik, tijd);
      if (rijden) treinkeuring.keur(reizigers.mensen(), rijden.treinen.treinen(), tijd);
      bij?.(tijd);
    }
  }

  return {
    delft, reizigers, camera, speel, klachten: keuring.klachten, door: keuring.door,
    treinen: rijden?.treinen.treinen, instap: treinkeuring.telling,
    opruimen() {
      reizigers.opruimen();
      delft.opruimen();
    },
  };
}
