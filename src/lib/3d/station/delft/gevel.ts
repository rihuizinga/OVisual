import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Punt } from '../../spoor/spoorpad';
import { plaat } from '../../spoor/vlakken';
import { nsLogo } from '../../merken/ns';
import type { Bouwplaats } from '../basis/bouwplaats';
import { opLijn } from '../basis/lijnwerk';
import { Oppervlak } from '../basis/oppervlak';
import { maakToeval, patroon } from '../basis/tekenvel';
import { doos } from '../basis/vormen';
import type { Deurwerk } from '../bewegend/deuren';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { WEGWIJZERBLAUW } from '../../borden/tekenWegwijzer';
import { DONKERSTAAL, STAAL } from '../onderdelen/verven';
import { zetIngang } from './ingang/deur';
import { DEUR_HALF, DEUR_HOOG, DEUREN, SCHUIN, type Deur } from './ingang/deuren';
import { openingHalf } from './ingang/draaideur/maten';
import { KANTOORDELEN } from './ingang/gangplan';
import { GEBOUW, GEVEL_Y, HAL } from './plan';

/** Hoogte van het kantoor; een schatting, zie de documentatie. */
export const DAK_Y = 21.5;

/** Gevelpanelen van gesmolten glas: ramen, dichte stroken en ronde lenzen in het glas. */
function gevelglas(): THREE.CanvasTexture {
  return patroon([1024, 1024], [14.4, 12.2], (stift) => {
    const toeval = maakToeval(41);
    const [kolommen, lagen] = [16, 3];
    const [b, h] = [1024 / kolommen, 1024 / lagen];
    for (let rij = 0; rij < lagen; rij++) {
      for (let k = 0; k < kolommen; k++) {
        const [x, y] = [k * b, rij * h];
        const raam = toeval() > 0.42;
        const verloop = stift.createLinearGradient(x, y, x + b, y + h);
        const [van, tot] = raam
          ? ['#31424d', '#5a7281']
          : [
              ['#a9b9bf', '#c4d0d3'],
              ['#8fa3ab', '#b3c2c7'],
              ['#bcc9cb', '#dbe3e3'],
            ][Math.floor(toeval() * 3)]!;
        verloop.addColorStop(0, van!);
        verloop.addColorStop(1, tot!);
        stift.fillStyle = verloop;
        stift.fillRect(x, y, b, h);
        if (!raam) {
          stift.fillStyle = 'rgba(255,255,255,0.2)';
          for (let p = 0; p < 26; p++) {
            stift.beginPath();
            stift.arc(x + 8 + (p % 4) * 16, y + 14 + Math.floor(p / 4) * 48, 5, 0, 7);
            stift.fill();
          }
        } else if (toeval() > 0.6) {
          stift.fillStyle = 'rgba(255, 214, 150, 0.35)';
          stift.fillRect(x + 4, y + h * 0.12, b - 8, h * 0.62);
        }
        stift.fillStyle = 'rgba(25,32,38,0.75)';
        stift.fillRect(x, y, 3, h);
      }
      stift.fillStyle = 'rgba(210,216,218,0.95)';
      stift.fillRect(0, rij * h, 1024, 9);
    }
  });
}

/** Gesloten gevel met openingen voor de deuren; erboven loopt hij door. */
function gevelMetDeuren(wand: (lijn: readonly Punt[], onder?: number) => void, [a, b]: readonly [Punt, Punt], deuren: readonly Deur[]) {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [rv, ru] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
  const op = (weg: number): Punt => [a[0] + rv * weg, a[1] + ru * weg];
  let vanaf = 0;
  for (const midden of deuren.map(({ v, u }) => (v - a[0]) * rv + (u - a[1]) * ru).toSorted((x, y) => x - y)) {
    wand([op(vanaf), op(midden - DEUR_HALF)]);
    wand([op(midden - DEUR_HALF), op(midden + DEUR_HALF)], DEUR_HOOG);
    vanaf = midden + DEUR_HALF;
  }
  wand([op(vanaf), b]);
}

/** Kantoor boven de hal en de rest van het gebouw, met een teruggelegde bovenlaag. */
function kantoor(plaats: Bouwplaats) {
  const glas = new Oppervlak();
  const rond = [...GEBOUW, GEBOUW[0]!];
  const naarBinnen = ([v, u]: Punt, deel: number): Punt => [-18 + (v + 18) * deel, -36 + (u + 36) * deel];
  glas.wand(rond, GEVEL_Y, DAK_Y - 3.6, { onder: 1 });
  // Onder het kantoor staat alleen om de rest van het gebouw een gevel; de hal heeft een eigen glaswand.
  const wand = (lijn: readonly Punt[], onder = 0) => glas.wand(lijn, onder, GEVEL_Y, { onder: 0.9 });
  wand([[15.6, -46], SCHUIN[0]]);
  gevelMetDeuren(wand, SCHUIN, DEUREN.filter(({ id }) => id.startsWith('zij')));
  gevelMetDeuren(wand, [SCHUIN[1], [-19.7, -91.2]], DEUREN.filter(({ id }) => id === 'noord'));
  wand([[-19.7, -91.2], [-35.6, -84.7], [-53.2, -9.9], [-49.4, 6.7], [-45, 25.5], [-27, 18]]);
  const boven = GEBOUW.map((punt) => naarBinnen(punt, 0.86));
  glas.wand([...boven, boven[0]!], DAK_Y - 3.6, DAK_Y, { onder: 1 });
  const materiaal = new THREE.MeshStandardMaterial({
    map: gevelglas(),
    // Gladder, en de laagstaande zon maakt het bord met de naam onleesbaar.
    roughness: 0.45,
    metalness: 0.35,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const muur = new THREE.Mesh(glas.bouw(), materiaal);
  muur.castShadow = muur.receiveShadow = true;
  plaats.los(muur);
  const dak = new THREE.MeshStandardMaterial({ color: '#8a8f8c', roughness: 0.9 });
  const platen = ([[GEBOUW, DAK_Y - 3.6], [boven, DAK_Y]] as const).map(([vlak, y]) => {
    const deel = plaat(vlak, { onder: y - 0.4, dikte: 0.45, materiaal: dak });
    deel.updateMatrix();
    return deel.geometry.applyMatrix4(deel.matrix);
  });
  const dakvlak = new THREE.Mesh(mergeGeometries(platen), dak);
  dakvlak.castShadow = true;
  plaats.los(dakvlak);
  zonnepanelen(plaats, boven);
}

function zonnepanelen(plaats: Bouwplaats, dak: readonly Punt[]) {
  const [vs, us] = [dak.map(([v]) => v), dak.map(([, u]) => u)];
  for (let u = Math.min(...us) + 16; u < Math.max(...us) - 12; u += 4) {
    for (let v = Math.min(...vs) + 16; v < Math.max(...vs) - 12; v += 11) {
      plaats.lak(doos([9.6, 0.05, 1.7], [v, DAK_Y + 0.42, u], { kleur: '#18263f', ruw: 0.2, metaal: 0.4 }, { draai: [14, 0, 0] }));
    }
  }
}

/** Glaswand van de hal met staanders, regels en openingen voor de deuren. */
function glasgevel(plaats: Bouwplaats, a: Punt, b: Punt, deuren: readonly Deur[]) {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const op = (weg: number): Punt => [a[0] + ((b[0] - a[0]) * weg) / lengte, a[1] + ((b[1] - a[1]) * weg) / lengte];
  const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const openingen = deuren
    .map((deur) => [((deur.v - a[0]) * (b[0] - a[0]) + (deur.u - a[1]) * (b[1] - a[1])) / lengte, openingHalf(deur)] as const)
    .sort(([x], [y]) => x - y)
    .map(([midden, half]) => [midden - half, midden + half] as const);
  const glas = plaats.vlak('glas');
  glas.wand([a, b], DEUR_HOOG, GEVEL_Y, { onder: 1 });
  let vanaf = 0;
  for (const [van, tot] of [...openingen, [lengte, lengte] as const]) {
    if (van - vanaf > 0.05) {
      glas.wand([op(vanaf), op(van)], 0, DEUR_HOOG, { onder: 1 });
      const [p, q] = [op(vanaf), op(van)];
      const [nv, nu] = [((b[1] - a[1]) / lengte) * 0.1, (-(b[0] - a[0]) / lengte) * 0.1];
      plaats.hindernis(
        [
          [p[0] - nv, p[1] - nu],
          [q[0] - nv, q[1] - nu],
          [q[0] + nv, q[1] + nu],
          [p[0] + nv, p[1] + nu],
        ],
        0,
        GEVEL_Y,
      );
    }
    vanaf = tot;
  }
  for (const { v, u, weg } of opLijn([a, b], lengte / Math.round(lengte / 1.8))) {
    const inDeur = openingen.some(([van, tot]) => weg > van - 0.1 && weg < tot + 0.1);
    const onder = inDeur ? DEUR_HOOG : 0;
    plaats.lak(doos([0.16, GEVEL_Y - onder, 0.06], [v, (GEVEL_Y + onder) / 2, u], DONKERSTAAL, { draai: [0, graden, 0] }));
  }
  for (const y of [DEUR_HOOG, 6]) {
    const [v, u] = op(lengte / 2);
    plaats.lak(doos([0.12, 0.08, lengte], [v, y, u], DONKERSTAAL, { draai: [0, graden, 0] }));
  }
  const [v, u] = op(lengte / 2);
  plaats.lak(
    doos([0.5, 0.5, lengte + 0.3], [v, GEVEL_Y - 0.1, u], { kleur: '#cfd6d8', ruw: 0.4, metaal: 0.4 }, { draai: [0, graden, 0] }),
  );
}

/** Grote naam op de gevel, van ver te lezen. */
function gevelnaam(plaats: Bouwplaats, v: number, u: number, graden: number) {
  const beeld = plaats.borden.beeld('grote naam', 820, 128, (stift) => {
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.fillRect(0, 0, 820, 128);
    stift.fillStyle = '#ffffff';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 92px ${BORDLETTER}`;
    stift.fillText('Station Delft', 506, 68);
    stift.translate(28, 30);
    nsLogo('#ffffff')(stift, 176, 68);
  });
  const hoek = THREE.MathUtils.degToRad(graden);
  const [x, z] = [v + Math.sin(hoek) * 0.26, u - Math.cos(hoek) * 0.26];
  plaats.lak(
    doos([9.1, 1.45, 0.16], [v + Math.sin(hoek) * 0.16, 7.75, u - Math.cos(hoek) * 0.16], DONKERSTAAL, { draai: [0, 180 - graden, 0] }),
  );
  plaats.borden.hang('boven', beeld, [8.97, 1.4], { x, y: 7.75, z, graden });
}

export function bouwGevel(plaats: Bouwplaats, deurwerk: Deurwerk) {
  plaats.laag = 'boven';
  kantoor(plaats);
  const zuid = DEUREN.filter(({ uit }) => uit === 180);
  const oost = DEUREN.filter(({ uit }) => uit === 90);
  glasgevel(plaats, HAL[0]!, HAL[1]!, []);
  glasgevel(plaats, HAL[1]!, HAL[2]!, zuid);
  glasgevel(plaats, HAL[2]!, HAL[3]!, oost);
  glasgevel(plaats, HAL[3]!, HAL[4]!, []);
  gevelnaam(plaats, 23.2, 4.1, 90);
  gevelnaam(plaats, 10.4, 13.62, 180);
  gevelnaam(plaats, -7.35, -91.2, 0);
  for (const deur of DEUREN) zetIngang(plaats, deur, deurwerk);
  plaats.lak(doos([0.12, 0.12, 0.12], [HAL[3]![0], 0, HAL[3]![1]], STAAL));
  // De rest van het gebouw is kantoor: daar kun je niet in, behalve door de gang naar het noorden.
  for (const deel of KANTOORDELEN) plaats.hindernis(deel, 0, DAK_Y);
}
