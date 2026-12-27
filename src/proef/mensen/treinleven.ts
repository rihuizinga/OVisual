import * as THREE from 'three';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { paalgreep, paalplek } from '@/lib/3d/personage/beweging/onderweg/paal';
import { tafelVoor } from '@/lib/3d/personage/beweging/onderweg/tafel';
import { zetStaleven, zetZitleven, type Zitleven } from '@/lib/3d/personage/beweging/onderweg/treinleven';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { SPOOR_Y } from '@/lib/3d/spoor/wereld';
import { proefdeel } from '@/lib/3d/trein/plan/proeftrein';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import { GANG_FOV, maakGangcamera } from '@/lib/3d/wereld/halte/gangcamera';
import { HELLING } from '@/lib/3d/wereld/meekijken';
import { BEGIN_M } from '@/lib/3d/wereld/zoom';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';

const vraag = new URLSearchParams(location.search);
const LEVENS: Zitleven[] = ['lezen', 'raam', 'dommelen', 'telefoon', 'koffie', 'rust'];
/** Zo ver zet de trein zijn zitters van de rugleuning, en zoveel mensen zitten er. */
const [VOORUIT_M, AANTAL] = [0.07, 14];

/** Iedereen op de stoelen die het dichtst bij `langs` zijn. */
function zetZitters(trein: Treinwereld, beeld: string) {
  const [bij, dek] = [Number(vraag.get('langs') ?? 20), Number(vraag.get('dek') ?? 0)];
  const ver = ({ langs }: { langs: number }) => Math.abs(langs - bij);
  const { tafels } = proefdeel(beeld).plan;
  return trein.zitplekken.map((stoel) => ({ stoel, lokaal: trein.naarTrein(stoel) }))
    .filter(({ lokaal }) => dek === 0 || Math.abs(lokaal.hoogte - dek) < 0.4)
    .sort((a, b) => ver(a.lokaal) - ver(b.lokaal)).slice(0, AANTAL)
    .map(({ stoel: { x, y, z, hoek }, lokaal }, i) => {
      const voor = { x: x + Math.sin(hoek) * VOORUIT_M, y, z: z - Math.cos(hoek) * VOORUIT_M };
      const kijkt = Math.sign(trein.naarTrein(voor).langs - lokaal.langs);
      const naarRaam = trein.hoekInWereld(lokaal.langs, lokaal.opzij > 0 ? Math.PI / 2 : -Math.PI / 2);
      const h: Personagehouding = { ...voor, hoek, gebaar: 'zitten', zit: true, snelheid: 0 };
      h.tafel = tafelVoor({ ...lokaal, kijk: [kijkt, 0] }, tafels, VOORUIT_M);
      return { h, raam: kortsteDraai(naarRaam - hoek) > 0 ? 1 as const : -1 as const, leven: LEVENS[i % LEVENS.length]!, lokaal };
    });
}

/** `palen=[[langs,opzij,hoogte,hoek],...]`: bij elke paal staat iemand, om en om met een telefoon. */
function zetStaanders(trein: Treinwereld): Personagehouding[] {
  const palen = JSON.parse(vraag.get('palen') ?? '[]') as [langs: number, opzij: number, hoogte: number, hoek: number][];
  return palen.map(([langs, opzij, hoogte, hoek], i) => {
    const voet = trein.naarWereld({ langs, opzij, hoogte });
    return { ...paalplek(voet, hoek, i % 2 === 0), snelheid: 0, gebaar: 'staan', paal: paalgreep(voet) };
  });
}

function maakMensen(trein: Treinwereld, beeld: string) {
  const toeval = maakToeval(Number(vraag.get('stel') ?? 5) * 7919);
  const mens = () => {
    const u = willekeurigUiterlijk(toeval, { feest: null, leeftijd: 'volwassen' });
    const kaal = { koffer: null, stok: false, inHand: 'niets', koptelefoon: false, tas: { ...u.accessoires.tas, soort: 'geen' } };
    Object.assign(u.accessoires, kaal);
    return u;
  };
  const [zitters, staanders] = [zetZitters(trein, beeld), zetStaanders(trein)];
  const figuren = maakPersonages([...zitters, ...staanders].map(mens));
  let tijd = 0;
  return {
    figuren, zitters,
    stap(sec: number) {
      tijd += sec;
      zitters.forEach(({ h, raam, leven }, i) => {
        zetZitleven(h, leven, tijd, 0.13 + i * 0.07, raam);
        figuren.zet(i, h, sec);
      });
      staanders.forEach((h, i) => {
        zetStaleven(h, i % 2 === 0 ? 'telefoon' : 'raam', tijd, 0.2 + i * 0.3);
        figuren.zet(zitters.length + i, h, sec);
      });
    },
  };
}

/**
 * Echte trein met op elke stoel rond `langs` iemand: `?type=virm_4&langs=20&dek=0.42`. In de console: `kijk(van, naar)` in meters
 * in de trein, `ga(sec)`, en `stoelen` met wat iedereen doet.
 */
export async function toon(canvas: HTMLCanvasElement) {
  const beeld = vraag.get('type') ?? 'virm_4';
  const gegevens = { delen: [{ beeld, rijtuigen: Number(beeld.at(-1)) }], voorkant: 'links' };
  const trein = await laadTreinwereld(gegevens as unknown as Parameters<typeof laadTreinwereld>[0], { kant: 1 });
  if (!trein) throw new Error('Deze trein heeft geen tekening');
  trein.parkeer({ punten: [[0, 0], [300, 0]], lengte: 300, stop: 150 }, null);
  const { figuren, zitters, stap } = maakMensen(trein, beeld);
  const toneel = maakToneel(canvas, {
    beweegt: () => false,
    bijBeeld() {
      const { x, y, z } = toneel.camera.position;
      trein.ververs(0.016, { x, y, z });
      figuren.klaar({ x, y, z });
    },
  });
  const gras = new THREE.MeshStandardMaterial({ color: '#77805f' });
  const grond = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), gras).translateY(SPOOR_Y - 0.3);
  toneel.scene.add(trein.groep, figuren.groep, grond);
  const sfeer = bepaalSfeer({ hoogte: 35, azimut: 160 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.zetOndergronds(true);
  toneel.bediening.minDistance = toneel.camera.near = 0.05;
  const plek = ([langs = 0, opzij = 0, hoogte = 0]: number[]) => {
    const { x, y, z } = trein.naarWereld({ langs, opzij, hoogte });
    return new THREE.Vector3(x, y, z);
  };
  const ga = (sec: number) => {
    for (let t = 0; t < sec; t += 1 / 30) stap(1 / 30);
  };
  ga(3);
  Object.assign(window, {
    ga, stoelen: zitters.map(({ lokaal, leven, h: { hoek, tafel } }) => ({ ...lokaal, leven, hoek, tafel })),
    /** Vanachter zitter `i`, met de camera waarmee je in de wereld meekijkt. */
    achter(i: number) {
      const [camera, { h }] = [toneel.camera, zitters[i]!];
      const gang = maakGangcamera(camera);
      camera.fov = GANG_FOV;
      camera.updateProjectionMatrix();
      const { x, y, z } = h;
      for (let k = 0; k < 60; k++) gang.ververs(1 / 30, trein, { x, y, z }, { hoek: h.hoek, helling: HELLING }, BEGIN_M);
      toneel.belicht(camera.position);
      const naar = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(3).add(camera.position);
      toneel.kijk(camera.position.clone(), naar);
      return trein.naarTrein(camera.position);
    },
    kijk(van: number[], naar: number[]) {
      toneel.belicht(plek(van));
      toneel.camera.updateProjectionMatrix();
      toneel.kijk(plek(van), plek(naar));
    },
  });
}
