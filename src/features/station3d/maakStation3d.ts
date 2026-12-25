import * as THREE from 'three';
import type { Coordinaat, Looproute, Plattegrond, TreinOpPerron, Weer } from '@/services/ov/types';
import { zelfdeSpoor } from '@/lib/spoor';
import { zonnestand } from '@/lib/zon';
import { bouwStation } from './bouwStation';
import { bouwLooproute } from './bouwTrappen';
import { laadTrein, plaatsTrein } from './bouwTrein';
import { maakGrond } from './grond';
import { laadGebouwen } from './gebouwen';
import { maakLampen } from './lampen';
import { maakMaterialen, zetKaartkleuren } from './materialen';
import { maakPadzoeker, maakSpoorpad, middenVanTrein, type Punt } from './spoorpad';
import { bepaalSfeer } from './sfeer';
import { maakToneel } from './toneel';
import { maakBochtlegger } from './treinGeometrie';
import { ligtIn, maakProjectie, PERRON_Y, SPOOR_Y } from './wereld';

export type Kijkpunt = 'route' | 'trein' | 'perron' | 'station';

export interface Opdracht {
  plattegrond: Plattegrond;
  trein: TreinOpPerron | null;
  spoor: string | null;
  /** Volgende stop, om te bepalen welke kant de trein op rijdt. */
  richting: Coordinaat | null;
  looproute: { route: Looproute; naar: string } | null;
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, { plattegrond, trein, spoor, richting, looproute }: Opdracht, bijTrein: (gelukt: boolean) => void) {
  let ververs = () => {};
  const toneel = maakToneel(canvas, () => ververs());
  const { scene, camera, renderer, vraagBeeld } = toneel;
  const naar = maakProjectie(plattegrond.station);
  const materialen = maakMaterialen();
  const station = bouwStation(plattegrond, naar, spoor ? [spoor] : [], materialen);
  const grond = maakGrond(plattegrond.station, station.gaten, vraagBeeld);
  scene.add(grond.groep, station.groep);
  const lampen = maakLampen(scene);
  const wandeling = looproute && bouwLooproute(looproute.route, naar, looproute.naar);
  if (wandeling) scene.add(wandeling.groep);

  const proefpunten = [...station.perrons, ...station.treinsporen].flat();
  const gebouwen = laadGebouwen(plattegrond.station, grond.foto, proefpunten, station.perrons, camera, renderer, vraagBeeld);
  scene.add(gebouwen.tegels.group);
  ververs = gebouwen.ververs;
  // Tegels komen druppelsgewijs binnen; blijf kijken tot alles er is.
  gebouwen.tegels.addEventListener('needs-update', vraagBeeld);
  gebouwen.tegels.addEventListener('needs-render', vraagBeeld);

  const bord = plattegrond.nummers.find(({ soort, nummer }) => soort === 'trein' && spoor && zelfdeSpoor(spoor, nummer));
  const stopplek: Punt = bord ? naar([bord.plek.lat, bord.plek.lng]) : [0, 0];
  const pad = maakSpoorpad(station.treinsporen, stopplek);
  let blik = { midden: new THREE.Vector3(stopplek[0], 0, stopplek[1]), langs: new THREE.Vector3(1, 0, 0), opzij: new THREE.Vector3(0, 0, 1), half: 40 };
  let kijkpunt: Kijkpunt = wandeling ? 'route' : trein ? 'trein' : 'station';
  let gestopt = false;
  let sfeer = bepaalSfeer(zonnestand(Date.now(), plattegrond.station), null);
  toneel.zetHemel(sfeer);

  /** Overzicht en looproute zijn een kaart; bij de trein zie je het echte licht en weer. */
  function pasStijlToe() {
    const alsKaart = kijkpunt === 'station' || kijkpunt === 'route';
    toneel.zetLicht(sfeer, alsKaart);
    grond.alsKaart(alsKaart);
    zetKaartkleuren(materialen, alsKaart);
    gebouwen.zetStijl(alsKaart, sfeer.lampen);
    lampen.zetSterkte(alsKaart ? 0 : sfeer.lampen);
  }

  /** Richt de hulplijnen voor de camera op de trein: naar voren en naar de perronkant. */
  function bepaalBlik(plekOp: ReturnType<typeof maakPadzoeker>, midden: number, half: number) {
    const { x, z, dx, dz } = plekOp(midden);
    const perronkant = [1, -1].find((k) => station.perrons.some((perron) => ligtIn([x - dz * 4 * k, z + dx * 4 * k], perron))) ?? 1;
    blik = {
      midden: new THREE.Vector3(x, 0, z), half,
      langs: new THREE.Vector3(-dx, 0, -dz), opzij: new THREE.Vector3(-dz * perronkant, 0, dx * perronkant),
    };
  }

  function kijkNaar(punt: Kijkpunt) {
    kijkpunt = punt;
    pasStijlToe();
    toneel.zetOnderKap(punt === 'perron');
    gebouwen.toonHal(punt === 'route' ? 'trein' : punt);
    for (const kap of station.kappen) kap.visible = punt === 'perron' || punt === 'station';
    const { midden, langs, opzij, half } = blik;
    const plek = (vooruit: number, zij: number, hoog: number) =>
      midden.clone().addScaledVector(langs, vooruit).addScaledVector(opzij, zij).setY(hoog);
    toneel.belicht(plek(half * 0.4, 0, 0));
    lampen.plaats((langs) => plek(langs, 4, 5), half);
    if (punt === 'route' && wandeling) {
      const hart = new THREE.Box3().setFromPoints(wandeling.punten).getCenter(new THREE.Vector3());
      const heen = wandeling.punten.at(-1)!.clone().sub(wandeling.punten[0]!).setY(0);
      const maat = Math.max(40, heen.length() * 1.3);
      toneel.belicht(hart);
      // Kijk mee in de looprichting: je begint onderaan en komt bovenaan uit.
      toneel.kijk(hart.clone().addScaledVector(heen.normalize(), -maat * 0.7).setY(hart.y + maat * 0.95), hart);
    } else if (punt === 'trein') toneel.kijk(plek(half + 16, 11, 6), plek(half - 9, 0, 2.2));
    else if (punt === 'perron') toneel.kijk(plek(half * 0.35, 4.6, PERRON_Y + 1.7), plek(half * 0.75, 1.8, 2.6));
    else toneel.kijk(new THREE.Vector3(-150, 230, 330), new THREE.Vector3(0, 0, 0));
  }

  async function zetTrein() {
    const geladen = trein && pad ? await laadTrein(trein) : null;
    if (gestopt) return;
    if (geladen && pad) {
      const midden = middenVanTrein(pad, geladen.lengte);
      const heen = maakPadzoeker(pad.punten);
      const doel = richting && naar([richting.lat, richting.lng]);
      const { dx, dz, x, z } = heen(midden);
      // Het pad loopt van voor naar achter, dus keer om als de volgende stop vooruit ligt.
      const omkeren = doel ? (doel[0] - x) * dx + (doel[1] - z) * dz > 0 : false;
      const punten = omkeren ? [...pad.punten].reverse() : pad.punten;
      const plekOp = maakPadzoeker(punten);
      const langsPad = omkeren ? pad.lengte - midden : midden;
      bepaalBlik(plekOp, langsPad, geladen.lengte / 2);
      scene.add(plaatsTrein(geladen, maakBochtlegger(plekOp, SPOOR_Y), langsPad - geladen.lengte / 2));
    }
    kijkNaar(geladen || kijkpunt === 'route' ? kijkpunt : 'station');
    bijTrein(Boolean(geladen));
  }

  if (pad) bepaalBlik(maakPadzoeker(pad.punten), pad.stop, 40);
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
      gebouwen.opruimen();
      grond.opruimen();
      toneel.opruimen();
    },
  };
}
