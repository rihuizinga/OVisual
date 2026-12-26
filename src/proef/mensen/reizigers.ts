import * as THREE from 'three';
import { zetGloed } from '@/lib/3d/licht/lampen';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakNavigatie, type RustigeNavigatie } from '@/lib/3d/navigatie';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakReizigers } from '@/lib/3d/reizigers';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import type { Stationsplek, Stationswereld } from '@/lib/3d/station/typen';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakHalte, type Halte } from '@/lib/3d/wereld/halte/halte';
import type { Plattegrond } from '@/services/ov/types';
import { ovService } from '@/services/ov/ovService';
import { haalPlattegrond, haalVoorzieningen } from '../hulp/plattegrondbron';

type Drie = [number, number, number];
/** Op ooghoogte: waar je staat, en waar je naar kijkt. */
const STANDEN: Record<string, [van: Drie, naar: Drie]> = {
  hal: [[31, 1.7, -86], [44, 0.9, -66]],
  hal2: [[38, 1.7, -62], [31, 0.9, -84]],
  poortjes: [[13, 1.7, -98], [15, 0.9, -84]],
  west: [[1, 1.7, -86], [7, 0.9, -55]],
  automaat: [[21, 1.7, -86.5], [25.5, 1, -92.5]],
  tussen: [[29, -2.5, -52], [14, -3.4, -66]],
  roltrap: [[21, -2.5, -61], [21, -2, -72]],
  perron: [[8, -7.3, -95], [13, -8, -60]],
  perron2: [[41, -7.3, -30], [34, -8, -62]],
  ingang: [[34, 1.7, -76], [48, 1, -74]],
};

/** Alles van één beeld meetellen, met en zonder de reizigers. */
function telTekenwerk({ renderer, scene, camera }: ReturnType<typeof maakToneel>, groep: THREE.Group) {
  const { info } = renderer;
  const tel = (aan: boolean) => {
    groep.visible = aan;
    info.reset();
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    return [info.render.calls, info.render.triangles] as const;
  };
  info.autoReset = false;
  const [zonder, met] = [tel(false), tel(true)];
  info.autoReset = true;
  return { opdrachten: met[0] - zonder[0], driehoeken: met[1] - zonder[1] };
}

/** Voor elke deur een stuk stoep; in de wereld ligt daar de echte straat. */
function stoepen(plekken: readonly Stationsplek[]) {
  return plekken.filter(({ soort }) => soort === 'ingang').map(({ id, x, z, hoek }) => {
    const [vx, vz] = [-Math.sin(hoek), Math.cos(hoek)];
    const punt = (ver: number, opzij: number) => [x + vx * ver - vz * opzij, z + vz * ver + vx * opzij] as const;
    return { id: `stoep-${id}`, soort: 'straat' as const, vlak: [punt(0.2, -4), punt(0.2, 4), punt(45, 9), punt(45, -9)], hoogte: () => 0 };
  });
}

function zetSfeer(toneel: ReturnType<typeof maakToneel>, station: Stationswereld) {
  toneel.zetOndergronds(true);
  const sfeer = filmischeSfeer({ hoogte: 18, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  zetGloed(toneel.scene, 1);
  station.zetLampen(sfeer.lampen);
  Object.assign(toneel.camera, { near: 0.1, fov: 62 }).updateProjectionMatrix();
  toneel.bediening.maxPolarAngle = Math.PI - 0.02;
}

const zetHalte = (station: Stationswereld, navigatie: RustigeNavigatie, plattegrond: Plattegrond) => maakHalte({
  station, navigatie, plattegrond, loop: () => {}, bijBericht: () => {},
  haalTrein: ({ rit, gepland }) => ovService.treinOpPerron(rit, 'DT', gepland),
});

/** De treinen van nu, met alle tijden zo verschoven dat de eerste op dit spoor over `sec` seconden vertrekt. */
async function laatRijden(halte: Halte, spoor: string, vertrekOm: number) {
  const alle = await ovService.vertrekken('DT');
  const eerste = alle.find((een) => een.spoor === spoor && !een.vervalt);
  if (!eerste) throw new Error(`Er gaat nu geen trein van spoor ${spoor}`);
  const verschil = vertrekOm - Date.parse(eerste.verwacht);
  const tijden = alle.map((een) => ({ ...een, verwacht: new Date(Date.parse(een.verwacht) + verschil).toISOString() }));
  halte.zetVertrekken(tijden);
  return tijden.flatMap(({ spoor: nummer, ...een }) => (nummer ? [{ ...een, spoor: nummer }] : []));
}

/**
 * Reizigers in station Delft: /proef.html?stuk=reizigers&plek=hal&uur=8
 * `trein=150&spoor=1` laat de echte treinen rijden; de eerste op dat spoor vertrekt over zoveel seconden.
 * `zwart=1` geeft om de paar seconden een zwartrijder.
 * `hand=1` zet de tijd stil tot je `proef.speel(seconden)` aanroept; `proef.meet()` geeft rekentijd en tekenwerk.
 */
export async function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  await document.fonts.ready;
  const [kaart, voorzieningen] = await Promise.all([haalPlattegrond('DT'), haalVoorzieningen('DT')]);
  const station = bouwStationswereld(kaart, 'DT', { voorzieningen, poortjesDicht: true })!;
  const navigatie = maakNavigatie(station);
  navigatie.voegToe({ vloeren: stoepen(station.plekken) });
  // Op de kijkplek beginnen, zodat de mensen om je heen staan.
  const begin = STANDEN[vraag.get('plek') ?? 'hal']!;
  const ik = { x: begin[0][0], y: begin[0][1] - 1.7, z: begin[0][2] };
  let vorige = performance.now();
  const toneel = maakToneel(canvas, {
    beweegt: () => !vraag.has('hand'),
    bijBeeld() {
      const nu = performance.now();
      if (!vraag.has('hand')) stap(Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
    },
  });
  const uur = Number(vraag.get('uur') ?? 8);
  let tijd = new Date(2026, 11, 28, uur, 15).getTime();
  const halte = vraag.has('trein') ? zetHalte(station, navigatie, kaart) : null;
  const reizigers = maakReizigers({
    station, navigatie, ik, treinen: halte?.treinen, camera: toneel.camera, toeval: maakToeval(Number(vraag.get('zaad') ?? 5)),
    nu: () => tijd, rustig: vraag.has('rustig'), ...(vraag.has('zwart') && { zwart: { omDe: [2, 4] as const } }),
  });
  function stap(sec: number) {
    tijd += sec * 1000;
    halte?.ververs(sec, tijd, ik, toneel.camera.position, reizigers.bijTreinen());
    station.ververs(sec, ik);
    navigatie.werk(4);
    const klok = performance.now();
    reizigers.ververs(sec, ik, { oog: toneel.camera.position });
    return performance.now() - klok;
  }
  toneel.scene.add(maakGrond(kaart.station, station.gaten, toneel.vraagBeeld).groep, station.groep, reizigers.groep);
  if (halte) {
    toneel.scene.add(halte.groep);
    reizigers.zetVertrekken(await laatRijden(halte, vraag.get('spoor') ?? '1', tijd + Number(vraag.get('trein')) * 1000));
  }
  zetSfeer(toneel, station);

  function kijk(van: Drie, naar: Drie) {
    Object.assign(ik, { x: van[0], y: van[1] - 1.7, z: van[2] });
    toneel.belicht(new THREE.Vector3(...van));
    toneel.kijk(new THREE.Vector3(...van), new THREE.Vector3(...naar));
  }
  kijk(...begin);
  /** Tijd vooruit, met tussendoor even ruimte voor het zoeken van wegen. */
  async function speel(sec: number, per = 0.05) {
    for (let t = 0; t < sec - 1e-6; t += per) {
      stap(per);
      await Promise.resolve();
    }
    toneel.vraagBeeld();
  }
  function meet() {
    const tijden = Array.from({ length: 600 }, () => stap(1 / 60)).sort((a, b) => a - b);
    return { ms: tijden[300], msTraag: tijden[570], ...telTekenwerk(toneel, reizigers.groep) };
  }
  Object.assign(window, { proef: { halte, station, navigatie, reizigers, toneel, ik, kijk, speel, meet, standen: STANDEN } });
}
