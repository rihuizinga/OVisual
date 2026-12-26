import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { maakBediening, STIL, type Stuur } from '@/lib/3d/wereld/bediening';
import { maakVolgcamera } from '@/lib/3d/wereld/volgcamera';
import { draaiNaar } from '@/lib/3d/wereld/vlieg';
import { maakFietser } from '../rijden/fietser';
import kaart from '../test/delft.json';
import type { Fietstype } from '../typen';
import { bouwFiets } from '../vorm/bouwFiets';
import { maakRijvlak } from '../wegen/rijvlak';
import type { Wegvlak } from '@/lib/wegen/wegdelen';
import { maakPop } from './pop';
import { maakVerkeer } from './verkeer';

const vraag = new URLSearchParams(location.search);
const getal = (naam: string, anders: number) => Number(vraag.get(naam) ?? anders);

export function delftsRijvlak() {
  const wegen = kaart.wegen as unknown as Wegvlak[];
  return maakRijvlak({ wegen, naarMeters: maakProjectie(kaart.station), straal: 340 });
}

/** Laat op de grond zien waar je mag rijden, om de kaart te controleren. */
function tekenRijvlak(rijvlak: ReturnType<typeof delftsRijvlak>) {
  const maat = 1360;
  const doek = Object.assign(document.createElement('canvas'), { width: maat, height: maat });
  const pen = doek.getContext('2d')!;
  const kleuren = { fietspad: '#e0302a', straat: '#3a6fe0', 'drukke weg': '#7030c0', parkeervak: '#30b0c0', voetgebied: '#e8c040' };
  for (let rij = 0; rij < maat; rij++) for (let kolom = 0; kolom < maat; kolom++) {
    const soort = rijvlak.soort((kolom + 0.5) / 2 - 340, (rij + 0.5) / 2 - 340);
    if (!soort) continue;
    pen.fillStyle = kleuren[soort];
    pen.fillRect(kolom, rij, 1, 1);
  }
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(680, 680).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(doek), transparent: true, opacity: 0.45 }));
  vlak.position.y = 0.06;
  return vlak;
}

/** `&toon=rijden`: fiets met pijltjes of duim door Delft. Verder `x`, `z`, `hoek` (graden), `type`, `zon`, `kaart=1`, `verkeer=12`. */
export function toonRijden(canvas: HTMLCanvasElement) {
  const rijvlak = delftsRijvlak();
  const type = (vraag.get('type') ?? 'stadsfiets') as Fietstype;
  const fiets = bouwFiets(type, { kleur: vraag.get('kleur') ?? undefined });
  const begin = { x: getal('x', 77), y: 0, z: getal('z', -40), hoek: (getal('hoek', -25) * Math.PI) / 180 };
  const fietser = maakFietser(begin, fiets.soort.basis);
  const [pop, verkeer] = [maakPop(), maakVerkeer(rijvlak, getal('verkeer', 0))];
  let [stuur, zoom, vorige]: [Stuur, number, number] = [STIL, getal('zoom', 5), performance.now()];
  const kijk = { hoek: begin.hoek + (getal('kijk', 0) * Math.PI) / 180, helling: getal('helling', 0) };
  let los = vraag.has('kijk');

  const stap = (sec: number) => {
    const nu = fietser.ververs(sec, stuur, rijvlak.rijdbaar);
    fiets.zetStand(nu);
    pop.ververs(fiets.grepen());
    verkeer.ververs(sec, nu);
    if (!los) kijk.hoek = draaiNaar(kijk.hoek, nu.hoek, sec * 0.25);
    return nu;
  };
  const toneel = maakToneel(canvas, {
    beweegt: () => true,
    bijBeeld() {
      const nu = performance.now();
      const stand = stap(Math.min(0.1, (nu - vorige) / 1000));
      camera.ververs(Math.min(0.1, (nu - vorige) / 1000), stand, zoom, kijk, { dicht: [], hoogtes: () => [0, 99] });
      vorige = nu;
      gebouwen.ververs();
      toneel.belicht(new THREE.Vector3(stand.x, 1, stand.z));
    },
  });
  toneel.bediening.enabled = false;
  const camera = maakVolgcamera(toneel.camera);
  const grond = maakGrond(kaart.station, [], toneel.vraagBeeld);
  const gebouwen = laadGebouwen({ midden: kaart.station, luchtfoto: grond.foto, spoorpunten: () => [], perrons: [], toneel });
  toneel.scene.add(grond.groep, gebouwen.tegels.group, fiets.groep, pop.groep, verkeer.groep);
  if (vraag.has('kaart')) toneel.scene.add(tekenRijvlak(rijvlak));
  const sfeer = bepaalSfeer({ hoogte: getal('zon', 30), azimut: getal('azimut', 200) }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  gebouwen.zetLampen(sfeer.lampen);
  fiets.zetLicht(sfeer.lampen);
  Object.assign(canvas, { tabIndex: 0 }).focus();
  maakBediening(canvas, {
    bijStuur: (nieuw) => void (stuur = nieuw),
    bijKijk(hoek, helling) {
      los = true;
      [kijk.hoek, kijk.helling] = [kijk.hoek + hoek, kijk.helling + helling];
    },
    bijZoom: (factor) => void (zoom = Math.max(1, Math.min(60, zoom * factor))),
    bijTik: () => void (los = false),
    bijDuim: () => undefined,
  });
  /** Speelt vooruit zonder te wachten, voor schermfoto's op een trage computer. */
  const speel = (sec: number, met: Partial<Stuur>) => {
    stuur = { ...STIL, ...met };
    for (let t = 0; t < sec; t += 1 / 60) stap(1 / 60);
    camera.las();
    const { x, z, hoek, snelheid, modus, soort } = fietser.stand();
    return JSON.stringify({ x, z, hoek, kmu: snelheid * 3.6, modus, soort });
  };
  Object.assign(window, { proef: { toneel, fietser, fiets, speel, kijk, verkeer } });
}
