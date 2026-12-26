import { bepaalSfeer } from '@/lib/3d/omgeving/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakPadzoeker, maakSpoorpad, type Punt } from '@/lib/3d/spoor/spoorpad';
import { laadTrein } from '@/lib/3d/trein/bouwTrein';
import { zetOpPad } from '@/lib/3d/trein/zetOpPad';
import { zelfdeSpoor } from '@/lib/spoor';
import { zonnestand } from '@/lib/zon';
import type { Coordinaat, Looproute, Plattegrond, TreinOpPerron, Weer } from '@/services/ov/types';
import { bouwLooproute } from './bouwLooproute';
import { bouwScene } from './bouwScene';
import { camerastand, maakPlekBijTrein, type Kijkpunt } from './camerastanden';

const HALVE_TREIN_M = 40;

export interface Opdracht {
  plattegrond: Plattegrond;
  trein: TreinOpPerron | null;
  spoor: string | null;
  /** Volgende stop, om te bepalen welke kant de trein op rijdt. */
  richting: Coordinaat | null;
  looproute: { route: Looproute; naar: string } | null;
}

function zoekStopplek({ nummers }: Plattegrond, spoor: string | null): Coordinaat | null {
  return nummers.find(({ soort, nummer }) => soort === 'trein' && spoor && zelfdeSpoor(spoor, nummer))?.plek ?? null;
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, opdracht: Opdracht, bijTrein: (gelukt: boolean) => void) {
  const { plattegrond, trein, spoor, richting, looproute } = opdracht;
  let ververs = () => {};
  const toneel = maakToneel(canvas, () => ververs());
  const beeld = bouwScene(toneel, plattegrond, spoor);
  const { naar, station, gebouwen, lampen } = beeld;
  ververs = gebouwen.ververs;
  const wandeling = looproute && bouwLooproute(looproute.route, naar, looproute.naar);
  if (wandeling) toneel.scene.add(wandeling.groep);

  const bord = zoekStopplek(plattegrond, spoor);
  const stopplek: Punt = bord ? naar([bord.lat, bord.lng]) : [0, 0];
  const pad = maakSpoorpad(station.treinsporen, stopplek);
  const beginplek = pad ? maakPadzoeker(pad.punten)(pad.stop) : { x: stopplek[0], z: stopplek[1], dx: -1, dz: 0 };
  let plek = maakPlekBijTrein(beginplek, station.perrons);
  let half = HALVE_TREIN_M;
  let kijkpunt: Kijkpunt = wandeling ? 'route' : trein ? 'trein' : 'station';
  let gestopt = false;
  let sfeer = bepaalSfeer(zonnestand(Date.now(), plattegrond.station), null);

  /** Overzicht en looproute zijn een kaart; bij de trein zie je het echte licht en weer. */
  const pasStijlToe = () => beeld.zetStijl(sfeer, kijkpunt === 'station' || kijkpunt === 'route');

  function kijkNaar(punt: Kijkpunt) {
    kijkpunt = punt;
    pasStijlToe();
    toneel.zetOnderKap(punt === 'perron');
    gebouwen.toonHal(punt === 'route' ? 'trein' : punt);
    for (const kap of station.kappen) kap.visible = punt === 'perron' || punt === 'station';
    lampen.plaats((langs) => plek(langs, 4, 5), half);
    const { van, naar: doel } = camerastand(punt, plek, half, wandeling?.punten ?? []);
    toneel.belicht(punt === 'route' ? doel : plek(half * 0.4, 0, 0));
    toneel.kijk(van, doel);
  }

  async function zetTrein() {
    const geladen = trein && pad ? await laadTrein(trein) : null;
    if (gestopt) return;
    if (geladen && pad) {
      const { groep, plekOp, midden } = zetOpPad(geladen, pad, richting && naar([richting.lat, richting.lng]));
      toneel.scene.add(groep);
      half = geladen.lengte / 2;
      plek = maakPlekBijTrein(plekOp(midden), station.perrons);
    }
    kijkNaar(geladen || kijkpunt === 'route' ? kijkpunt : 'station');
    bijTrein(Boolean(geladen));
  }

  toneel.zetHemel(sfeer);
  kijkNaar(kijkpunt);
  zetTrein().catch(() => !gestopt && bijTrein(false));

  return {
    kijkNaar,
    /** Zet zon en weer op dit moment. */
    zetMoment(moment: number, weer: Weer | null) {
      sfeer = bepaalSfeer(zonnestand(moment, plattegrond.station), weer);
      toneel.zetHemel(sfeer);
      pasStijlToe();
    },
    opruimen() {
      gestopt = true;
      ververs = () => {};
      beeld.opruimen();
      toneel.opruimen();
    },
  };
}
