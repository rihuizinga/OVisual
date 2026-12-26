import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { ligtIn } from '@/lib/3d/spoor/wereld';
import { maakBediening, STIL, type Stuur } from '@/lib/3d/wereld/bediening';
import type { Bedienbaar, Plaats, Stand } from '@/lib/3d/wereld/typen';
import { maakVolgcamera } from '@/lib/3d/wereld/volgcamera';
import { draaiNaar } from '@/lib/3d/wereld/vlieg';
import { maakFietsen } from '../bezit/fietsen';
import { bouwStalling } from '../stalling/bouwStalling';
import { plaatsStalling } from '../stalling/plaatsStalling';
import { maakToeval } from '../toeval';
import type { Rijdbaar } from '../typen';
import { maakPop, staandeGrepen } from './pop';

const vraag = new URLSearchParams(location.search);
const getal = (naam: string, anders: number) => Number(vraag.get(naam) ?? anders);

/** Straat voor de deur: eerst stoep, dan een fietspad, zodat je kunt opstappen en wegrijden. */
const straat: Rijdbaar = ({ x, z }) =>
  (Math.abs(x) > 60 || z < 0 || z > 40 ? null : { soort: z < 6 ? 'voetgebied' : 'fietspad', hoogte: 0 });

function vlak(kleur: string, breed: number, diep: number, z: number, y: number) {
  const steen = new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.95 });
  const deel = new THREE.Mesh(new THREE.PlaneGeometry(breed, diep).rotateX(-Math.PI / 2), steen);
  deel.position.set(0, y, z);
  return deel;
}

/** Eén knop per handeling, alleen voor deze proefbank. */
function toonKnoppen(dingen: () => Bedienbaar[], ik: () => Plaats) {
  const balk = document.body.appendChild(document.createElement('div'));
  balk.style.cssText = 'position:fixed;left:12px;bottom:12px;display:flex;gap:8px;flex-wrap:wrap;font:600 16px system-ui';
  let laatst = '';
  return () => {
    const { x, z } = ik();
    const bij = dingen().filter((ding) => Math.hypot(ding.plek().x - x, ding.plek().z - z) < ding.bereik + 0.4);
    const knoppen = bij.flatMap((ding) => ding.handelingen().map((doe) => ({ ding, doe })));
    const sleutel = knoppen.map(({ ding, doe }) => ding.id + doe.naam).join() + bij.map((ding) => ding.reden?.() ?? '').join();
    if (sleutel === laatst) return;
    laatst = sleutel;
    balk.replaceChildren(...knoppen.map(({ doe: { naam, doe } }) =>
      Object.assign(document.createElement('button'), { textContent: naam, onclick: doe })));
    for (const ding of bij) if (ding.reden?.()) balk.append(ding.reden()!);
  };
}

type Punt3 = [number, number, number];
const punt = (naam: string, anders: Punt3) => new THREE.Vector3(...((vraag.get(naam)?.split(',').map(Number) ?? anders) as Punt3));

/** De speler, met of zonder fiets, in een proefstalling met een straat voor de deur. */
function maakProefwereld() {
  const [breed, diep, hoog] = [getal('breed', 24), getal('diep', 26), getal('hoog', 3.1)];
  const [toeval, bezetting] = [maakToeval(getal('zaad', 4)), getal('bezet', 0.8)];
  const stalling = plaatsStalling(bouwStalling({ breed, diep, hoog, toeval, bezetting, huur: true }), { x: 0, y: 0, z: 0, hoek: 0 });
  const rijdbaar: Rijdbaar = (plek) => stalling.rijdbaar(plek) ?? straat(plek);
  const loopbaar = (plek: Plaats) => (rijdbaar(plek) ? { ...plek, y: 0 } : null);
  const fietsen = maakFietsen({ station: 'proef', stalling, rijdbaar, loopbaar, opslag: vraag.has('onthoud') ? undefined : null });
  const pop = maakPop();
  let ik: Stand = { x: getal('x', 0), y: 0, z: getal('z', 4), hoek: (getal('hoek', 0) * Math.PI) / 180 };

  function loop(sec: number, { opzij, vooruit }: Stuur) {
    const hoek = ik.hoek + opzij * sec * 2.2;
    const naar = { x: ik.x + Math.sin(hoek) * vooruit * 1.5 * sec, y: 0, z: ik.z - Math.cos(hoek) * vooruit * 1.5 * sec };
    ik = rijdbaar(naar) ? { ...naar, hoek } : { ...ik, hoek };
  }
  return {
    stalling, fietsen, pop, hoog,
    ik: () => ik,
    zet: (plek: Plaats) => void (ik = { ...ik, ...plek }),
    stap(sec: number, stuur: Stuur, kijker: Plaats | null) {
      const houding = fietsen.ververs(sec, stuur, ik);
      if (houding) ik = { x: houding.x, y: houding.y, z: houding.z, hoek: houding.hoek };
      else loop(sec, stuur);
      stalling.ververs(sec, kijker ?? ik);
      const [actief, grepen] = [fietsen.actief(), fietsen.actief()?.grepen() ?? null];
      pop.ververs(actief?.modus() === 'rijden' && grepen ? grepen : staandeGrepen(ik, grepen?.handen ?? null));
    },
  };
}

function richtLicht(toneel: ReturnType<typeof maakToneel>) {
  const sfeer = bepaalSfeer({ hoogte: getal('zon', 30), azimut: 200 }, null);
  toneel.zetOndergronds(true);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3(0, 1, 0));
}

/** `&toon=stalling`: rondlopen in de stalling, je fiets zoeken en ermee naar buiten. Met `van` en `naar` staat de camera vast. */
export function toonStalling(canvas: HTMLCanvasElement) {
  const wereld = maakProefwereld();
  const { stalling, fietsen, pop, hoog } = wereld;
  let [stuur, zoom, vorige]: [Stuur, number, number] = [STIL, getal('zoom', 4), performance.now()];
  const kijk = { hoek: wereld.ik().hoek, helling: getal('helling', 0) };
  const vast = vraag.has('van');
  const stap = (sec: number) => {
    const { x, z } = toneel.camera.position;
    wereld.stap(sec, stuur, vast ? { x, y: 0, z } : null);
    kijk.hoek = draaiNaar(kijk.hoek, wereld.ik().hoek, sec * 0.3);
  };
  const knoppen = toonKnoppen(() => [...fietsen.bedienbaar(), ...stalling.bedienbaar], wereld.ik);
  const muren = stalling.hindernissen.filter(({ tot }) => tot > 3);
  const binnen = ({ x, z }: Plaats) => ligtIn([x, z], stalling.vloeren[0]!.vlak);
  const omgeving = { dicht: muren, hoogtes: (plek: Plaats): [number, number] => [0, binnen(plek) ? hoog : 99] };
  const toneel = maakToneel(canvas, {
    beweegt: () => true,
    bijBeeld() {
      const sec = Math.min(0.1, (performance.now() - vorige) / 1000);
      vorige = performance.now();
      stap(sec);
      knoppen();
      if (!vast) camera.ververs(sec, wereld.ik(), zoom, kijk, omgeving);
    },
  });
  const camera = maakVolgcamera(toneel.camera);
  toneel.bediening.enabled = vast;
  toneel.bediening.minDistance = 0.1;
  pop.groep.visible = !vast;
  const straten = [vlak('#8d8982', 130, 6, 3, -0.02), vlak('#8c4a40', 130, 34, 23, -0.02)];
  toneel.scene.add(stalling.stalling.groep, fietsen.groep, pop.groep, ...straten);
  richtLicht(toneel);
  if (vast) toneel.kijk(punt('van', [0, 1.7, 5]), punt('naar', [0, 1.4, -8]));
  canvas.tabIndex = 0;
  canvas.focus();
  maakBediening(canvas, {
    bijStuur: (nieuw) => void (stuur = nieuw),
    bijKijk: (hoek, helling) => void ([kijk.hoek, kijk.helling] = [kijk.hoek + hoek, kijk.helling + helling]),
    bijZoom: (factor) => void (zoom = Math.max(1, Math.min(20, zoom * factor))),
    bijTik: () => undefined, bijDuim: () => undefined,
  });
  const speel = (sec: number, met: Partial<Stuur>) => {
    stuur = { ...STIL, ...met };
    for (let t = 0; t < sec; t += 1 / 60) stap(1 / 60);
    camera.las();
    stuur = STIL;
  };
  Object.assign(window, { proef: proefknoppen(wereld, toneel, speel) });
}

/** Om de stalling vanuit een test of schermfoto te bedienen. */
function proefknoppen(
  { fietsen, stalling, ik, zet }: ReturnType<typeof maakProefwereld>, toneel: ReturnType<typeof maakToneel>,
  speel: (sec: number, met: Partial<Stuur>) => void,
) {
  const alle = () => fietsen.bedienbaar().flatMap((ding) => ding.handelingen());
  return {
    toneel, stalling, fietsen, speel,
    doe: (id: string) => alle().find((handeling) => handeling.id.startsWith(id))?.doe(),
    naarFiets: () => zet(fietsen.eigen()!.zoek()!.doel),
    stand: () => JSON.stringify({ ik: ik(), kan: alle().map(({ naam }) => naam), beeld: toneel.renderer.info.render }),
  };
}
