import * as THREE from 'three';
import type { Coordinaat, Looproute, Plattegrond, TreinOpPerron } from '@/services/ov/types';
import { zelfdeSpoor } from '@/lib/spoor';
import { bouwStation, maakVorm } from './bouwStation';
import { bouwLooproute } from './bouwTrappen';
import { laadTrein, plaatsTrein } from './bouwTrein';
import { laadGebouwen } from './gebouwen';
import { maakMaterialen } from './materialen';
import { maakPadzoeker, maakSpoorpad, middenVanTrein, type Punt } from './spoorpad';
import { maakToneel } from './toneel';
import { maakBochtlegger } from './treinGeometrie';
import { ligtIn, maakProjectie, PERRON_Y, SPOOR_Y, STRAAL_M } from './wereld';

export type Kijkpunt = 'route' | 'trein' | 'perron' | 'station';

export interface Opdracht {
  plattegrond: Plattegrond;
  trein: TreinOpPerron | null;
  spoor: string | null;
  /** Volgende stop, om te bepalen welke kant de trein op rijdt. */
  richting: Coordinaat | null;
  looproute: { route: Looproute; naar: string } | null;
}

function luchtfotoAdres({ lat, lng }: Coordinaat): string {
  const breedte = STRAAL_M / 111_320;
  const lengte = breedte / Math.cos((lat * Math.PI) / 180);
  const vraag = new URLSearchParams({
    service: 'WMS', version: '1.3.0', request: 'GetMap', layers: 'Actueel_orthoHR', styles: '', crs: 'EPSG:4326',
    bbox: [lat - breedte, lng - lengte, lat + breedte, lng + lengte].join(','), width: '2048', height: '2048', format: 'image/jpeg',
  });
  return `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?${vraag}`;
}

const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Luchtfoto als grond, met openingen waar trappen naar beneden gaan. */
function maakGrond(foto: THREE.Texture, gaten: Punt[][]): THREE.Mesh {
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(STRAAL_M), gaten));
  const [plek, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < plek.count; i++) uv.setXY(i, plek.getX(i) / (STRAAL_M * 2) + 0.5, plek.getY(i) / (STRAAL_M * 2) + 0.5);
  const grond = new THREE.Mesh(vorm, new THREE.MeshStandardMaterial({ map: foto, roughness: 0.85 }));
  grond.rotation.x = -Math.PI / 2;
  grond.receiveShadow = true;
  return grond;
}

/** Bouwt het station op en geeft de knoppen terug waarmee het scherm het bedient. */
export function maakStation3d(canvas: HTMLCanvasElement, { plattegrond, trein, spoor, richting, looproute }: Opdracht, bijTrein: (gelukt: boolean) => void) {
  let ververs = () => {};
  const toneel = maakToneel(canvas, () => ververs());
  const { scene, camera, renderer, vraagBeeld } = toneel;
  const naar = maakProjectie(plattegrond.station);
  const foto = new THREE.TextureLoader().setCrossOrigin('anonymous').load(luchtfotoAdres(plattegrond.station), vraagBeeld);
  foto.colorSpace = THREE.SRGBColorSpace;
  foto.anisotropy = 8;

  const station = bouwStation(plattegrond, naar, spoor ? [spoor] : [], maakMaterialen());
  const buiten = new THREE.Mesh(new THREE.ShapeGeometry(maakVorm(vierkant(3000), [vierkant(STRAAL_M - 1)])), new THREE.MeshStandardMaterial({ color: '#4d4a48', roughness: 1 }));
  buiten.rotation.x = -Math.PI / 2;
  buiten.position.y = -0.3;
  scene.add(maakGrond(foto, station.gaten), buiten, station.groep);
  const wandeling = looproute && bouwLooproute(looproute.route, naar, looproute.naar);
  if (wandeling) scene.add(wandeling.groep);

  const proefpunten = [...station.perrons, ...station.treinsporen].flat();
  const gebouwen = laadGebouwen(plattegrond.station, foto, proefpunten, station.perrons, camera, renderer, vraagBeeld);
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
    gebouwen.toonHal(punt === 'route' ? 'trein' : punt);
    for (const kap of station.kappen) kap.visible = punt === 'perron' || punt === 'station';
    const { midden, langs, opzij, half } = blik;
    const plek = (vooruit: number, zij: number, hoog: number) =>
      midden.clone().addScaledVector(langs, vooruit).addScaledVector(opzij, zij).setY(hoog);
    toneel.belicht(plek(half * 0.4, 0, 0));
    if (punt === 'route' && wandeling) {
      const doos = new THREE.Box3().setFromPoints(wandeling.punten);
      const hart = doos.getCenter(new THREE.Vector3());
      const maat = Math.max(35, doos.getSize(new THREE.Vector3()).length());
      toneel.belicht(hart);
      toneel.kijk(hart.clone().add(new THREE.Vector3(maat * 0.35, maat * 0.75, maat * 0.75)), hart);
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
    opruimen() {
      gestopt = true;
      ververs = () => {};
      gebouwen.opruimen();
      foto.dispose();
      toneel.opruimen();
    },
  };
}
