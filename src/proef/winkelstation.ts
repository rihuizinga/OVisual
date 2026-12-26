import * as THREE from 'three';
import { zetGloed } from '@/lib/3d/licht/lampen';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakNavigatie } from '@/lib/3d/navigatie';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import { maakAfval } from '@/lib/3d/wereld/afval/afval';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { maakPlaatser } from '@/lib/3d/winkel/plaatsWinkel';
import { isWerkendeWinkel, richtWinkelsIn } from '@/lib/3d/winkel/station/richtWinkelsIn';
import { maakTas } from '@/lib/winkel/tas';
import { haalPlattegrond, haalVoorzieningen } from './hulp/plattegrondbron';

/**
 * Station Delft met de werkende winkels: /proef.html?stuk=winkelstation&zaak=AH%20to%20go&van=0,1.7,5&naar=0,1.3,-3
 * `van` en `naar` zijn in maten van die winkel: opzij, hoogte, en naar buiten. `hand=1` zet de tijd stil tot je `proef.tik` aanroept.
 * Met `station=UT` een ander station.
 * Met `rustig=1` worden de winkels stukje bij beetje gebouwd, zoals in de app.
 */
const vraag = new URLSearchParams(location.search);
const CODE = vraag.get('station') ?? 'DT';
const getallen = (naam: string, anders: number[]) => (vraag.get(naam)?.split(',').map(Number) ?? anders) as [number, number, number];

function zetNeer(kaart: Awaited<ReturnType<typeof haalPlattegrond>>, voorzieningen: Awaited<ReturnType<typeof haalVoorzieningen>>) {
  const station = bouwStationswereld(kaart, CODE, { algemeen: true, voorzieningen, eigenInrichting: isWerkendeWinkel })!;
  const berichten: string[] = [];
  const navigatie = maakNavigatie(station);
  const begon = performance.now();
  const winkels = richtWinkelsIn({
    station, navigatie, toeval: maakToeval(Number(vraag.get('zaad') ?? 3)), ik: { x: 0, y: 0, z: 0 }, afval: maakAfval(), tas: maakTas(),
    drukte: Number(vraag.get('drukte') ?? 1),
    bijMelding: (tekst) => berichten.push(tekst),
    bijDienst: ({ actie }) => berichten.push(`personeel: ${actie}`),
  });
  if (vraag.get('rustig') !== '1') winkels.maakAf();
  return { station, navigatie, winkels, berichten, bouwtijd: performance.now() - begon };
}

export async function toon(canvas: HTMLCanvasElement) {
  await document.fonts.ready;
  const [kaart, voorzieningen] = await Promise.all([haalPlattegrond(CODE), haalVoorzieningen(CODE)]);
  const delen = zetNeer(kaart, voorzieningen);
  const { station, winkels } = delen;
  const [ik, hand]: [Plaats, boolean] = [{ x: 0, y: 0, z: 0 }, vraag.get('hand') === '1'];
  let vorige = performance.now();
  const tik = (sec: number) => {
    station.ververs(sec, ik);
    winkels.ververs(sec, ik, { oog: toneel.camera.position });
  };
  const toneel = maakToneel(canvas, {
    beweegt: () => !hand,
    bijBeeld() {
      const nu = performance.now();
      if (!hand) tik(Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
    },
  });
  const grond = maakGrond(kaart.station, station.gaten, toneel.vraagBeeld);
  toneel.scene.add(grond.groep, station.groep, winkels.groep);
  toneel.zetOndergronds(true);
  const sfeer = filmischeSfeer({ hoogte: Number(vraag.get('zon') ?? 18), azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  zetGloed(toneel.scene, 1);
  station.zetLampen(sfeer.lampen);
  Object.assign(toneel.camera, { near: 0.1, fov: 62 }).updateProjectionMatrix();
  toneel.bediening.minDistance = 0.01;
  toneel.bediening.maxPolarAngle = Math.PI - 0.02;

  /** Kijk in maten van een winkel; de speler staat op de plek van de camera. */
  const kijk = (zaak: string, van: [number, number, number], naar: [number, number, number]) => {
    const op = maakPlaatser(station.winkels.find(({ naam }) => naam === zaak)!.pand.plek);
    const [hier, daar] = [van, naar].map(([x, y, z]) => op.plaats({ x, y, z })) as [Plaats, Plaats];
    Object.assign(ik, { ...hier, y: hier.y - van[1] });
    toneel.belicht(new THREE.Vector3(hier.x, 0, hier.z));
    toneel.kijk(new THREE.Vector3(hier.x, hier.y, hier.z), new THREE.Vector3(daar.x, daar.y, daar.z));
    tik(0);
  };
  kijk(vraag.get('zaak') ?? 'AH to go', getallen('van', [0, 1.7, 5]), getallen('naar', [0, 1.3, -3]));
  Object.assign(window, { proef: { ...delen, toneel, kijk, tik, ik } });
}
