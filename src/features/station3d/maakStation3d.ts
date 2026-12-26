import type * as THREE from 'three';
import type { Vertrekinfo } from '@/lib/3d/borden/vertrekbord';
import { bepaalSfeer } from '@/lib/3d/omgeving/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/zon';
import type { Coordinaat, Plattegrond, TreinOpPerron, Weer } from '@/services/ov/types';
import { bouwLooproute, type Wandeling } from './bouwLooproute';
import { bouwScene } from './bouwScene';
import { camerastand, standBijRoute, type Kijkpunt } from './camerastanden';
import type { Routestap } from './routestappen';
import { maakTreinplek } from './treinplek';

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
  let ververs = () => {};
  const toneel = maakToneel(canvas, {
    beweegt: () => Boolean(wandeling?.groep.visible),
    bijBeeld() {
      ververs();
      wandeling?.zetTijd(performance.now() / 1000);
    },
  });
  const beeld = bouwScene(toneel, plattegrond, spoor);
  ververs = beeld.gebouwen.ververs;
  if (looproute) {
    wandeling = bouwLooproute(looproute.stappen, beeld.naar, looproute);
    toneel.scene.add(wandeling.groep);
  }
  return {
    toneel,
    beeld,
    wandeling,
    opruimen() {
      ververs = () => {};
      beeld.opruimen();
      toneel.opruimen();
    },
  };
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, opdracht: Opdracht, bijTrein: (gelukt: boolean) => void) {
  const { plattegrond, trein, richting } = opdracht;
  const { toneel, beeld, wandeling, opruimen } = zetOpToneel(canvas, opdracht);
  const treinplek = maakTreinplek({ beeld, ...opdracht });
  let kijkpunt: Kijkpunt = wandeling ? 'route' : trein ? 'trein' : 'station';
  let gestopt = false;
  let sfeer = bepaalSfeer(zonnestand(Date.now(), plattegrond.station), null);

  function kijkNaarRoute(punten: THREE.Vector3[], minstens: number) {
    const { van, naar } = standBijRoute(punten, minstens, canvas.clientWidth / canvas.clientHeight || 1);
    toneel.belicht(naar);
    toneel.kijk(van, naar);
  }

  function kijkNaar(punt: Kijkpunt) {
    kijkpunt = punt;
    beeld.zetKijkpunt(punt, sfeer);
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

  toneel.zetHemel(sfeer);
  kijkNaar(kijkpunt);
  laadTrein().catch(() => !gestopt && bijTrein(false));

  return {
    kijkNaar,
    /** Zoomt in op één stap van de looproute. */
    kijkNaarStap(nummer: number) {
      kijkNaar('route');
      const punten = wandeling?.stappen[nummer - 1];
      if (punten && punten.length > 1) kijkNaarRoute(punten, 48);
    },
    /** Zet zon, weer en stationsklok op dit moment. */
    zetMoment(moment: number, weer: Weer | null) {
      sfeer = bepaalSfeer(zonnestand(moment, plattegrond.station), weer);
      toneel.zetHemel(sfeer);
      treinplek.zetTijd(moment);
      beeld.zetKijkpunt(kijkpunt, sfeer);
    },
    opruimen() {
      gestopt = true;
      opruimen();
    },
  };
}
