import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { leesUiterlijk, STANDAARD, type Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { maakToeval } from '@/lib/3d/mensen/bezetting';

type Los = Record<string, unknown>;
/** Standaard met een paar wijzigingen. */
const met = (lijf: Los, gezicht: Los, haar: Los, kleding: Los, accessoires: Los = {}): Uiterlijk =>
  leesUiterlijk({
    versie: 1,
    lijf: { ...STANDAARD.lijf, ...lijf },
    gezicht: { ...STANDAARD.gezicht, ...gezicht },
    haar: { ...STANDAARD.haar, ...haar },
    kleding: { ...STANDAARD.kleding, ...kleding },
    accessoires: { ...STANDAARD.accessoires, tas: { soort: 'geen', kleur: '#333333' }, ...accessoires },
  })!;
const s = (soort: string, kleur: string, patroon = 'effen') => ({ soort, kleur, patroon });
const geen = s('geen', '#000000');

const ROL: [Uiterlijk, Partial<Personagehouding>][] = [
  [STANDAARD, { gebaar: 'staan', gezicht: 'blij' }],
  [
    met(
      { vorm: 0.95, lengte: 1.68, bouw: 0.3 },
      { huid: '#8d5a3b', ogen: '#3b2416', vorm: 'hart' },
      { soort: 'krullen', kleur: '#1d1310' },
      {
        jas: s('mantel', '#b5895a'),
        boven: s('coltrui', '#2b2a2f'),
        onder: s('jeans', '#26324a'),
        schoenen: s('enkellaarsjes', '#3a2419'),
      },
      { sjaal: '#b8412f' },
    ),
    { gebaar: 'praten', gezicht: 'blij' },
  ],
  [
    met(
      { bouw: 0.6, lengte: 1.84, vorm: 0.1 },
      { vorm: 'hoekig', ogen: '#46607a' },
      { soort: 'kort', kleur: '#8a5a33', baard: 'vol' },
      { jas: geen, boven: s('overhemd', '#8c2f2b', 'ruit'), onder: s('jeans', '#34496b'), schoenen: s('laarzen', '#5a3a22') },
    ),
    { gebaar: 'luisteren' },
  ],
  [
    met(
      { vorm: 0.9, lengte: 1.7 },
      { huid: '#c98f63', ogen: '#4a2e1b' },
      { soort: 'hoofddoek' },
      { jas: s('blazer', '#4b5d52'), boven: s('jurk', '#d8b9a0'), schoenen: s('nette', '#2b2024') },
      { hoed: s('geen', '#d98f7a'), tas: s('schoudertas', '#6b3f28') },
    ),
    { gebaar: 'telefoon' },
  ],
  [
    met(
      { leeftijd: 'oud', lengte: 1.66, bouw: 0.45, vorm: 0.3 },
      { huid: '#efc6a8', vorm: 'smal' },
      { soort: 'opgeschoren', kleur: '#d9d6d0', baard: 'snor' },
      { jas: s('mantel', '#5c6470'), boven: s('overhemd', '#dfe6ee'), onder: s('recht', '#57503f'), schoenen: s('nette', '#4a2c1a') },
      { stok: true, hoed: s('hoed', '#4a4038'), bril: 'rond' },
    ),
    { gebaar: 'staan' },
  ],
  [
    met(
      { leeftijd: 'kind', lengte: 1.24, bouw: 0.3 },
      { ogen: '#4d7a4f', huid: '#f0c9a8' },
      { soort: 'vlechten', kleur: '#c98a3f' },
      { jas: s('winterjas', '#e0a020'), boven: s('trui', '#ffffff'), onder: s('jeans', '#3c5a86'), schoenen: s('laarzen', '#c23b52') },
    ),
    { gebaar: 'zwaaien', gezicht: 'blij' },
  ],
  [
    met(
      { leeftijd: 'tiener', lengte: 1.72, bouw: 0.15 },
      { huid: '#5b3826', ogen: '#23150e' },
      { soort: 'afro', kleur: '#17100d' },
      { jas: geen, boven: s('hoodie', '#5a4fcf'), onder: s('wijd', '#2a2a30'), schoenen: s('sneakers', '#f0ece2') },
      { koptelefoon: true, tas: s('rugzak', '#22252e') },
    ),
    { gebaar: 'wachten' },
  ],
  [
    met(
      { vorm: 1, lengte: 1.74 },
      { huid: '#f1cdb4', ogen: '#5d8a74', vorm: 'rond' },
      { soort: 'lang', kleur: '#a8472a' },
      { jas: geen, boven: s('shirt', '#f2efe6', 'strepen'), onder: s('rok', '#33513f'), schoenen: s('sneakers', '#c23b3b') },
      { koffer: '#2f8f83' },
    ),
    { gebaar: 'lopen', snelheid: 1.35 },
  ],
  [
    met(
      { bouw: 0.9, lengte: 1.78, vorm: 0.2 },
      { huid: '#e6b893', vorm: 'rond' },
      { soort: 'kaal', kleur: '#4a3020', baard: 'kort' },
      {
        jas: s('jack', '#3b3f35'),
        boven: s('trui', '#a7492f', 'brei'),
        onder: s('recht', '#3a3d45'),
        schoenen: s('sneakers', '#3a3d45'),
      },
    ),
    { gebaar: 'koffie' },
  ],
  [
    met(
      { vorm: 0.85, lengte: 1.66 },
      { huid: '#e8bf9a', ogen: '#2f1d12' },
      { soort: 'bob', kleur: '#141012' },
      { jas: geen, boven: s('trui', '#7fa7c9', 'brei'), onder: s('jeans', '#2b2f3a'), schoenen: s('enkellaarsjes', '#1f1c20') },
      { bril: 'recht' },
    ),
    { gebaar: 'zitten' },
  ],
  [
    met(
      { vorm: 0.05, lengte: 1.86, bouw: 0.4 },
      { huid: '#a86f47' },
      { soort: 'opgeschoren', kleur: '#1a1412', baard: 'stoppels' },
      { jas: s('hesje', '#ff6a13'), boven: s('trui', '#2d3340'), onder: s('recht', '#2d3340'), schoenen: s('laarzen', '#3a2a1c') },
      { hoed: s('helm', '#f4f4f0') },
    ),
    { gebaar: 'rennen', snelheid: 3.6 },
  ],
  [
    met(
      { vorm: 0.9, lengte: 1.72 },
      { huid: '#d9a57c' },
      { soort: 'staart', kleur: '#3a2618' },
      { jas: s('mantel', '#a63446'), boven: s('coltrui', '#e8dcc4'), onder: s('jeans', '#26324a'), schoenen: s('laarzen', '#2b2024') },
      { sjaal: '#e8c15a' },
    ),
    { gebaar: 'vliegen', snelheid: 6 },
  ],
  [conducteurUiterlijk(maakToeval(4)), { gebaar: 'fluiten' }],
  [conducteurUiterlijk(maakToeval(9)), { gebaar: 'kijken' }],
  [conducteurUiterlijk(maakToeval(12)), { gebaar: 'zwaaien' }],
];

const AFSTAND = 1.25;
const FEESTEN = [null, 'kerst', 'koningsdag'] as const;

/** Vijftien mensen op een rij, met drie conducteurs; `?wie=2` zoomt in, `?stel=1` laat willekeurige mensen zien. */
export function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const stel = Number(vraag.get('stel') ?? 0);
  const toeval = maakToeval(stel * 7919);
  const mensen = stel
    ? ROL.map(() => willekeurigUiterlijk(toeval, { feest: FEESTEN[Number(vraag.get('feest') ?? 0)] ?? null }))
    : ROL.map(([u]) => u);
  const figuren = maakPersonages(mensen);
  const stil = vraag.has('stil');
  let vorige = performance.now();
  const stap = (sec: number) => {
    ROL.forEach(([, houding], i) => {
      const doen = stel ? { gebaar: 'staan' as const, snelheid: 0 } : houding;
      figuren.zet(
        i,
        { x: (i - 5.5) * AFSTAND, y: doen.gebaar === 'vliegen' ? 0.5 : 0, z: 0, hoek: Math.PI, snelheid: 0, gebaar: 'staan', ...doen },
        sec,
      );
    });
  };
  const toneel = maakToneel(canvas, {
    beweegt: () => !stil,
    bijBeeld() {
      const nu = performance.now();
      if (!stil) stap(Math.min(0.1, (nu - vorige) / 1000));
      vorige = nu;
      figuren.klaar(toneel.camera.position);
    },
  });
  const vloer = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#a39d92', roughness: 0.95 }),
  );
  vloer.receiveShadow = true;
  toneel.scene.add(vloer, figuren.groep);
  const sfeer = filmischeSfeer({ hoogte: 24, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.bediening.minDistance = 0.3;
  toneel.zetOndergronds(true);
  for (let i = 0; i < 40; i++) stap(0.05);
  toneel.kijk(new THREE.Vector3(0, 1.9, 12), new THREE.Vector3(0, 0.95, 0));
  // Voor schermfoto's: camera op een plek ten opzichte van persoon `wie`, en de tijd met de hand vooruit.
  Object.assign(window, {
    /** Laat persoon `wie` iets anders doen. */
    doe: (wie: number, houding: Partial<Personagehouding>) => {
      ROL[wie]![1] = houding;
    },
    proef: (wie: number, van: [number, number, number], naar: number, sec = 0) => {
      const x = (wie - 5.5) * AFSTAND;
      for (let t = 0; t < sec; t += 0.02) stap(0.02);
      figuren.klaar(new THREE.Vector3(x, 1, 0));
      toneel.camera.near = 0.05;
      toneel.camera.updateProjectionMatrix();
      toneel.kijk(new THREE.Vector3(x + van[0], van[1], van[2]), new THREE.Vector3(x, naar, 0));
      return toneel.renderer.info.render.calls;
    },
  });
}
