import type * as THREE from 'three';
import type { Vertrekinfo } from '@/lib/3d/borden/vertrekbord';
import { bepaalSfeer, filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/zon';
import type { Coordinaat, Plattegrond, TreinOpPerron, Weer } from '@/services/ov/types';
import { bouwLooproute, type Wandeling } from './bouwLooproute';
import { bouwScene } from './bouwScene';
import { camerastand, isVanBoven, standBijRoute, type Kijkpunt } from './camerastanden';
import { beginVanWandeling } from './loper';
import type { Routestap } from './routestappen';
import { maakTreinplek } from './treinplek';
import { maakWandelaar } from './wandelaar';

export interface Opdracht {
  plattegrond: Plattegrond;
  trein: TreinOpPerron | null;
  spoor: string | null;
  /** Volgende stop, om te bepalen welke kant de trein op rijdt. */
  richting: Coordinaat | null;
  vertrek: Vertrekinfo | null;
  looproute: { stappen: Routestap[]; van: string; naar: string } | null;
}

function zetOpToneel(canvas: HTMLCanvasElement, { plattegrond, spoor, looproute }: Opdracht) {
  let wandeling: Wandeling | null = null;
  let wandelaar: ReturnType<typeof maakWandelaar> | null = null;
  let ververs = () => {};
  const toneel = maakToneel(canvas, {
    beweegt: () => Boolean(wandeling?.groep.visible) || Boolean(wandelaar?.beweegt()),
    bijBeeld() {
      ververs();
      wandelaar?.ververs();
      wandeling?.zetTijd(performance.now() / 1000);
    },
  });
  const beeld = bouwScene(toneel, plattegrond, spoor);
  ververs = beeld.gebouwen.ververs;
  const gebied = { perrons: beeld.station.perrons, gaten: beeld.station.gaten };
  const loper = (wandelaar = maakWandelaar(canvas, toneel, gebied));
  if (looproute) {
    wandeling = bouwLooproute(looproute.stappen, beeld.naar, looproute);
    toneel.scene.add(wandeling.groep);
  }
  return {
    toneel,
    beeld,
    wandeling,
    loper,
    gebied,
    opruimen() {
      ververs = () => {};
      loper.opruimen();
      beeld.opruimen();
      toneel.opruimen();
    },
  };
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, opdracht: Opdracht, bijTrein: (gelukt: boolean) => void) {
  const { plattegrond, trein, richting } = opdracht;
  const { toneel, beeld, wandeling, loper, gebied, opruimen } = zetOpToneel(canvas, opdracht);
  const treinplek = maakTreinplek({ beeld, ...opdracht });
  let kijkpunt: Kijkpunt = wandeling ? 'route' : trein ? 'trein' : 'station';
  let gestopt = false;
  let [moment, weer]: [number, Weer | null] = [Date.now(), null];

  /** Van bovenaf is het altijd licht genoeg; op de grond zie je het echte licht van nu. */
  function zetSfeer() {
    const maakSfeer = isVanBoven(kijkpunt) ? filmischeSfeer : bepaalSfeer;
    const sfeer = maakSfeer(zonnestand(moment, plattegrond.station), weer);
    toneel.zetHemel(sfeer);
    beeld.zetKijkpunt(kijkpunt, sfeer);
  }

  function kijkNaarRoute(punten: THREE.Vector3[], minstens: number) {
    const { van, naar } = standBijRoute(punten, minstens, canvas.clientWidth / canvas.clientHeight || 1);
    toneel.belicht(naar);
    toneel.kijk(van, naar);
  }

  function kijkNaar(punt: Kijkpunt) {
    kijkpunt = punt;
    zetSfeer();
    if (punt === 'binnen') return loper.zet(beginVanWandeling(gebied, treinplek.begin));
    loper.zet(null);
    treinplek.toonBord(punt === 'trein' || punt === 'perron');
    if (wandeling) wandeling.groep.visible = punt === 'route' || punt === 'station';
    if (punt === 'route') return wandeling && kijkNaarRoute(wandeling.stappen.flat(), 30);
    const { plek, half } = treinplek.stand;
    const { van, naar } = camerastand(punt, plek, half);
    toneel.belicht(plek(half * 0.4, 0, 0));
    toneel.kijk(van, naar);
  }

  async function laadTrein() {
    const gelukt = await treinplek.zetTrein(trein, richting, () => gestopt);
    if (gestopt) return;
    kijkNaar(gelukt || kijkpunt === 'route' ? kijkpunt : 'station');
    bijTrein(gelukt);
  }

  kijkNaar(kijkpunt);
  laadTrein().catch(() => !gestopt && bijTrein(false));

  return {
    kijkNaar,
    stuur: loper.stuur,
    /** Zoomt in op één stap van de looproute. */
    kijkNaarStap(nummer: number) {
      kijkNaar('route');
      const punten = wandeling?.stappen[nummer - 1];
      if (punten && punten.length > 1) kijkNaarRoute(punten, 48);
    },
    /** Zet zon, weer en stationsklok op dit moment. */
    zetMoment(nieuwMoment: number, nieuwWeer: Weer | null) {
      [moment, weer] = [nieuwMoment, nieuwWeer];
      treinplek.zetTijd(moment);
      zetSfeer();
    },
    opruimen() {
      gestopt = true;
      opruimen();
    },
  };
}
