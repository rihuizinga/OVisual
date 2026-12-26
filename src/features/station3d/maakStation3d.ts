import type * as THREE from 'three';
import { magBewegen } from '@/lib/beweging';
import type { Vertrekinfo } from '@/lib/3d/borden/vertrekbord';
import { bepaalSfeer, filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { beginVanWandeling } from '@/lib/3d/lopen/loper';
import { maakWandelaar } from '@/lib/3d/lopen/wandelaar';
import { schatMensen } from '@/lib/3d/mensen/bezetting';
import type { Vraag } from '@/lib/3d/mensen/gesprekken';
import { maakLeven } from '@/lib/3d/mensen/leven';
import type { Gesprekstand } from '@/lib/3d/mensen/ondertitels';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { lengteas } from '@/lib/3d/station/vorm';
import { zonnestand } from '@/lib/zon';
import type { Coordinaat, Drukte, Plattegrond, TreinOpPerron, Vertrek, Weer } from '@/services/ov/types';
import { bouwLooproute } from './bouwLooproute';
import { bouwScene } from './bouwScene';
import { camerastand, isVanBoven, standBijRoute, type Kijkpunt } from './camerastanden';
import { maakMeeloper } from './meeloper';
import type { Routestap } from './routestappen';
import { maakTreinplek } from './treinplek';
import { maakVerkeer } from './verkeer';

export interface Opdracht {
  /** Stationscode. */
  station: string;
  plattegrond: Plattegrond;
  trein: TreinOpPerron | null;
  spoor: string | null;
  /** Volgende stop, om te bepalen welke kant de trein op rijdt. */
  richting: Coordinaat | null;
  vertrek: Vertrekinfo | null;
  looproute: { stappen: Routestap[]; van: string; naar: string } | null;
  drukte: Drukte;
}

interface Luisteraars {
  bijTrein: (gelukt: boolean) => void;
  bijGesprek: (stand: Gesprekstand) => void;
  bijKies: (vertrek: Vertrek) => void;
}

/** Alles wat elk beeld een stukje verder gaat. */
interface Verloop {
  beweegt: () => boolean;
  ververs: (sec: number) => void;
}

function maakKlok(): () => number {
  let vorige = performance.now();
  return () => {
    const nu = performance.now();
    const sec = Math.min(0.1, (nu - vorige) / 1000);
    vorige = nu;
    return sec;
  };
}

function zetOpToneel(canvas: HTMLCanvasElement, opdracht: Opdracht, luisteraars: Luisteraars) {
  const { plattegrond, trein, spoor, looproute, drukte } = opdracht;
  let verloop: Verloop = { beweegt: () => false, ververs: () => {} };
  const klok = maakKlok();
  const toneel = maakToneel(canvas, { beweegt: () => verloop.beweegt(), bijBeeld: () => verloop.ververs(klok()) });
  const beeld = bouwScene(toneel, plattegrond, spoor);
  const { station, naar } = beeld;
  const gebied = { perrons: station.perrons, gaten: station.gaten };
  const treinplek = maakTreinplek({ beeld, ...opdracht });
  const loper = maakWandelaar(canvas, toneel, gebied);
  const wandeling = looproute && bouwLooproute(looproute.stappen, naar, looproute);
  const meeloper = wandeling && maakMeeloper(wandeling, toneel);
  const perronmeters = station.perrons.reduce((som, perron) => som + lengteas(perron).half * 2, 0);
  const aantal = schatMensen({ drukte, moment: new Date(), perronmeters });
  const leven = maakLeven({ gebied, aantal, bij: treinplek.begin, meld: luisteraars.bijGesprek });
  station.groep.add(leven.groep);
  const verkeer = maakVerkeer({
    toneel, beeld, plattegrond, station: opdracht.station, eigenSpoor: trein ? spoor : null, bijKies: luisteraars.bijKies,
  });
  if (wandeling && meeloper) toneel.scene.add(wandeling.groep, meeloper.groep);
  let inGang = false;

  verloop = {
    beweegt: () =>
      (magBewegen() && Boolean(wandeling?.groep.visible)) || loper.beweegt() || Boolean(meeloper?.groep.visible) || leven.beweegt(),
    ververs(sec) {
      beeld.gebouwen.ververs();
      loper.ververs();
      leven.ververs(sec, loper.plek());
      wandeling?.zetTijd(performance.now() / 1000);
      if (!meeloper?.groep.visible) return;
      const gang = meeloper.ververs(sec);
      if (gang !== inGang) beeld.zetInGang((inGang = gang));
    },
  };
  return {
    toneel, beeld, treinplek, wandeling, meeloper, loper, leven, verkeer, gebied,
    opruimen() {
      verloop = { beweegt: () => false, ververs: () => {} };
      loper.opruimen();
      verkeer.opruimen();
      beeld.opruimen();
      toneel.opruimen();
    },
  };
}

type Delen = Pick<ReturnType<typeof zetOpToneel>, 'toneel' | 'treinplek'>;

function kijkNaarRoute({ toneel }: Delen, punten: THREE.Vector3[], minstens: number) {
  const { clientWidth, clientHeight } = toneel.renderer.domElement;
  const { van, naar } = standBijRoute(punten, minstens, clientWidth / clientHeight || 1);
  toneel.belicht(naar);
  toneel.kijk(van, naar);
}

function kijkNaarPlek({ toneel, treinplek }: Delen, punt: 'trein' | 'station') {
  const { plek, half } = treinplek.stand;
  const { van, naar } = camerastand(punt, plek, half);
  toneel.belicht(plek(half * 0.4, 0, 0));
  toneel.kijk(van, naar);
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, opdracht: Opdracht, luisteraars: Luisteraars) {
  const { plattegrond, trein, richting } = opdracht;
  const delen = zetOpToneel(canvas, opdracht, luisteraars);
  const { toneel, beeld, treinplek, wandeling, meeloper, loper, leven, verkeer, gebied, opruimen } = delen;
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

  /** Bij je eigen trein, of anders bij de eerstvolgende. */
  function beginBinnen() {
    const eerste = trein ? null : verkeer.begin();
    return beginVanWandeling(gebied, eerste?.plek ?? treinplek.begin, eerste?.bord);
  }

  function kijkNaar(punt: Kijkpunt) {
    kijkpunt = punt;
    zetSfeer();
    if (wandeling) wandeling.groep.visible = isVanBoven(punt);
    treinplek.toonBord(!isVanBoven(punt));
    loper.zet(punt === 'binnen' ? beginBinnen() : null);
    meeloper?.zet(punt === 'loop');
    verkeer.groep.visible = !isVanBoven(punt) || punt === 'station';
    if (punt === 'binnen' || punt === 'loop') return;
    if (punt === 'route') return wandeling && kijkNaarRoute(delen, wandeling.stappen.flat(), 30);
    kijkNaarPlek(delen, punt);
  }

  async function laadTrein() {
    const gelukt = await treinplek.zetTrein(trein, richting, () => gestopt);
    if (gestopt) return;
    if (kijkpunt === 'trein') kijkNaar(gelukt ? 'trein' : 'station');
    luisteraars.bijTrein(gelukt);
  }

  kijkNaar(kijkpunt);
  laadTrein().catch(() => !gestopt && luisteraars.bijTrein(false));

  return {
    kijkNaar,
    stuur: loper.stuur,
    zetVertrekken: verkeer.zet,
    praat: (vraag: Vraag) => leven.praat(vraag, loper.plek()),
    /** Zoomt in op één stap van de looproute. */
    kijkNaarStap(nummer: number) {
      kijkNaar('route');
      const punten = wandeling?.stappen[nummer - 1];
      if (punten && punten.length > 1) kijkNaarRoute(delen, punten, 48);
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
