import * as THREE from 'three';
import { zetGloed } from '@/lib/3d/licht/lampen';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakNavigatie } from '@/lib/3d/navigatie';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { STANDAARD } from '@/lib/3d/personage/uiterlijk';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import { maakTreinen, type Treinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Houding, Plaats } from '@/lib/3d/wereld/typen';
import { ovService } from '@/services/ov/ovService';
import type { Vertrek } from '@/services/ov/types';
import { maakReiziger, stapIn, type Reiziger } from './hulp/reiziger';
import { haalPlattegrond } from './hulp/plattegrondbron';

const VERVERS_MS = 30_000;
const MAX_CONDUCTEURS = 4;
/** Waar een personage staat dat even niet nodig is. */
const WEG: Houding = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };

/** Alleen voor de proefbank: dezelfde echte treinen, met alle tijden evenveel verschoven, steeds hetzelfde stuk. */
function maakVerschuiver(vertrekken: Vertrek[], om: number, eigenSpoor: string) {
  const eerste = vertrekken.find(({ spoor, vervalt }) => spoor === eigenSpoor && !vervalt);
  const verschil = eerste ? om - Date.parse(eerste.verwacht) : 0;
  return (lijst: Vertrek[]) => lijst.map((een) => ({ ...een, verwacht: new Date(Date.parse(een.verwacht) + verschil).toISOString() }));
}

/** Achter de reiziger; in de trein door zijn eigen ogen. */
function kijkMee(camera: THREE.PerspectiveCamera, { x, y, z, hoek, gebaar }: Houding) {
  const zit = gebaar === 'zitten';
  const [achter, hoog] = zit ? [0, 1.2] : [3, 2];
  camera.position.set(x - Math.sin(hoek) * achter, y + hoog, z + Math.cos(hoek) * achter);
  camera.lookAt(x + Math.sin(hoek) * 5, y + (zit ? 1.05 : 1), z - Math.cos(hoek) * 5);
}

/** Alles wat een wereld elk beeld met de halte moet doen. */
function maakStap(halte: Treinen, ik: Reiziger, eigenSpoor: string) {
  const mensen = maakPersonages([STANDAARD, ...Array.from({ length: MAX_CONDUCTEURS }, (_, i) => conducteurUiterlijk(maakToeval(i + 1)))]);
  function stap(sec: number, oog: Plaats) {
    const conducteurs = halte.treinen().flatMap(({ conducteur }) => (conducteur ? [conducteur] : []));
    const aanwezig = conducteurs.map((conducteur, i) => ({ ...conducteur, wie: `conducteur-${i}` }));
    for (const { wie, plaats, draai } of halte.ververs(sec, Date.now(), ik.houding(), { oog, mensen: aanwezig })) {
      if (wie === null) ik.zetNeer(plaats, draai);
    }
    for (const trein of halte.treinen()) if (trein.spoor === eigenSpoor) stapIn(ik, trein);
    ik.stap(sec);
    mensen.zet(0, ik.houding().gebaar === 'zitten' ? WEG : ik.houding(), sec);
    for (let i = 0; i < MAX_CONDUCTEURS; i++) mensen.zet(i + 1, conducteurs[i] ?? WEG, sec);
  }
  return { mensen, stap };
}

/** Tekent alles, en laat de camera de reiziger volgen tot je hem met `kijk` ergens neerzet. */
function maakBeeld(canvas: HTMLCanvasElement, ik: Reiziger, { mensen, stap }: ReturnType<typeof maakStap>) {
  let [vorige, volg] = [performance.now(), true];
  const toneel = maakToneel(canvas, {
    beweegt: () => true,
    bijBeeld() {
      const nu = performance.now();
      stap(Math.min(1, (nu - vorige) / 1000), toneel.camera.position);
      vorige = nu;
      if (volg) kijkMee(toneel.camera, ik.houding());
      mensen.klaar(toneel.camera.position);
    },
  });
  toneel.camera.near = 0.05;
  toneel.camera.updateProjectionMatrix();
  toneel.zetOndergronds(true);
  const sfeer = filmischeSfeer({ hoogte: 18, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  function kijk(van: [number, number, number], naar: [number, number, number]) {
    volg = false;
    toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
  }
  return { toneel, kijk };
}

/**
 * Instappen: /proef.html?stuk=instappen&code=DT&spoor=1
 * Treinen komen op de echte vertrektijden van nu. Met `over=95` verschuiven die zo dat de eerste trein op jouw spoor over
 * zoveel seconden vertrekt. Met `wacht` vertrekt hij niet zolang je erin zit.
 */
export async function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const [code, eigenSpoor] = [vraag.get('code') ?? 'DT', vraag.get('spoor') ?? '1'];
  const plattegrond = await haalPlattegrond(code);
  const station = bouwStationswereld(plattegrond, code, { algemeen: true });
  if (!station) throw new Error(`Station ${code} is nog niet uitgewerkt`);
  const navigatie = maakNavigatie(station);
  const wacht = station.plekken.find(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes(eigenSpoor));
  const ik = maakReiziger(navigatie, wacht ?? { x: 0, y: station.basis, z: 0 });
  const halte = maakTreinen({
    station, plattegrond, navigatie, magMee: !vraag.has('wacht'),
    haalTrein: ({ rit, gepland }) => ovService.treinOpPerron(rit, code, gepland),
    loop: (doel) => void ik.loopNaar(doel, null),
  });
  halte.bijGebeurtenis((wat, _, rit) => console.info(rit, wat));
  const wereld = maakStap(halte, ik, eigenSpoor);
  const { toneel, kijk } = maakBeeld(canvas, ik, {
    ...wereld,
    stap(sec, oog) {
      wereld.stap(sec, oog);
      station.ververs(sec, ik.houding());
    },
  });
  toneel.scene.add(station.groep, halte.groep, wereld.mensen.groep);
  zetGloed(toneel.scene, 1);
  station.zetLampen(1);

  const om = vraag.has('over') ? Date.now() + Number(vraag.get('over')) * 1000 : null;
  let verschuif: ((lijst: Vertrek[]) => Vertrek[]) | null = null;
  async function haalTijden() {
    const vertrekken = await ovService.vertrekken(code);
    verschuif ??= om === null ? (lijst) => lijst : maakVerschuiver(vertrekken, om, eigenSpoor);
    halte.zetVertrekken(verschuif(vertrekken));
  }
  await haalTijden();
  setInterval(() => void haalTijden().catch(() => {}), VERVERS_MS);
  Object.assign(window, { halte, ik, station, toneel, THREE, kijk });
}
