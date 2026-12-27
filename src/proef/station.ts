import type { Stationswereld, Stationswinkel, UitgewerktStation } from '@/lib/3d/station/typen';
import * as THREE from 'three';
import { haalPlattegrond, haalVoorzieningen } from './hulp/plattegrondbron';
import { bepaalSfeer, filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { zetGloed } from '@/lib/3d/licht/lampen';
import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakBuitengrond, type Kaartstuk } from '@/lib/3d/omgeving/straat';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { ligtIn } from '@/lib/3d/spoor/wereld';
import { nummerVanafStraat } from '@/lib/3d/station/algemeen/bron/verdiepingen';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { zetProefwinkels } from './hulp/stationwinkels';
import type { Coordinaat } from '@/services/ov/types';
import { standenVoor } from './hulp/stationstanden';

type Grond = ReturnType<typeof maakGrond>;

/** `&straat=1` legt de echte straat tot aan de vloer van het station. */
async function legStraat(code: string, midden: Coordinaat, grond: Grond, station: Stationswereld, vraagBeeld: () => void) {
  const haal = async (soort: string) => (await (await fetch(`/api/${soort}?station=${code}`)).json()) as Kaartstuk[];
  const [wegdelen, terrein] = await Promise.all([haal('wegdelen'), haal('terrein')]);
  const openingen = [...station.gaten, ...station.vervangt];
  const straat = maakBuitengrond({ grond, midden, kaart: [...wegdelen, ...terrein], openingen, vraagBeeld });
  return straat.groep;
}

/**
 * Bekijk een station: /proef.html?stuk=station&code=DT&plek=hal
 * In de panden staan werkende winkels; `nagemaakt=1` toont onze eigen eenvoudige inrichting.
 * `sta=dwars,hoogte,langs,dwars,hoogte,langs` is een eigen plek in stationsmaten.
 * Extra: `uur` voor de zonhoogte in graden, `kaal=1` zonder gebouwen eromheen, `x,y,z,naarx,naary,naarz` voor een eigen plek.
 */
export async function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const code = vraag.get('code') ?? 'DT';
  const [bron, voorzieningen] = await Promise.all([haalPlattegrond(code), haalVoorzieningen(code)]);
  // `hoog=1` telt de verdiepingen vanaf de straat, voor een station met het spoor erboven.
  const kaart = vraag.has('hoog') ? nummerVanafStraat(bron, code) : bron;
  const eigenInrichting = ({ soort }: Stationswinkel) => soort !== null && !vraag.has('nagemaakt');
  const station = bouwStationswereld(kaart, code, { voorzieningen, eigenInrichting, algemeen: true, poortjesDicht: true });
  if (!station) throw new Error(`Station ${code} is nog niet uitgewerkt`);
  let [winkels, vorige]: [ReturnType<typeof zetProefwinkels> | null, number] = [null, performance.now()];
  const ik: Plaats = { x: 0, y: 0, z: 0 };
  const toneel = maakToneel(canvas, {
    bijBeeld() {
      const nu = performance.now();
      Object.assign(ik, { x: toneel.camera.position.x, y: toneel.camera.position.y - 1.7, z: toneel.camera.position.z });
      const sec = Math.min(0.1, (nu - vorige) / 1000);
      station.ververs(sec, ik);
      winkels?.ververs(sec, ik);
      vorige = nu;
      gebouwen?.ververs();
    },
    beweegt: () => true,
  });
  const grond = maakGrond(kaart.station, station.gaten, toneel.vraagBeeld);
  const eigen = station.vervangt.flat();
  const midden = station.vervangt.map(
    (vlak) => vlak.reduce((s, p) => [s[0] + p[0] / vlak.length, s[1] + p[1] / vlak.length], [0, 0]) as [number, number],
  );
  const gebouwen = vraag.get('kaal')
    ? null
    : laadGebouwen({ midden: kaart.station, luchtfoto: grond.foto, spoorpunten: () => midden, perrons: [], toneel });
  gebouwen?.toonHal(false);
  toneel.scene.add(grond.groep, station.groep);
  if (vraag.has('straat')) toneel.scene.add(await legStraat(code, kaart.station, grond, station, toneel.vraagBeeld));
  if (!vraag.has('nagemaakt')) winkels = zetProefwinkels(station);
  if (gebouwen) toneel.scene.add(gebouwen.tegels.group);
  toneel.zetOndergronds(true);
  const zon = { hoogte: Number(vraag.get('zon') ?? 18), azimut: Number(vraag.get('azimut') ?? 215) };
  // Een lage zon of nacht zie je alleen in het echte licht; de filmische sfeer laat de zon nooit zo laag staan.
  const sfeer = zon.hoogte < 10 ? bepaalSfeer(zon, null) : filmischeSfeer(zon, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  zetGloed(toneel.scene, 1);
  station.zetLampen(sfeer.lampen);
  zetPoortjes(station, vraag);
  const plek = vraag.has('sta') ? 'eigen' : (vraag.get('plek') ?? 'hal');
  const eigenPlek = kijkNaarDing(station, vraag) ?? eigenStand(station, vraag) ?? vraag.get('kijk')?.split(',').map(Number);
  const { van, naar, hoek = 62 } = eigenPlek
    ? { van: eigenPlek.slice(0, 3), naar: eigenPlek.slice(3, 6) }
    : standenVoor(kaart, vraag.get('sta'))[plek]!;
  toneel.camera.fov = hoek;
  toneel.camera.near = 0.1;
  toneel.camera.updateProjectionMatrix();
  toneel.bediening.minDistance = 0.01;
  // Omhoog kijken mag; anders schuift de camera omhoog.
  toneel.bediening.maxPolarAngle = Math.PI - 0.02;
  toneel.belicht(new THREE.Vector3(van[0], 0, van[2]));
  toneel.kijk(new THREE.Vector3(...(van as [number, number, number])), new THREE.Vector3(...(naar as [number, number, number])));
  // `borden=onbekend` laat de borden zien voordat er gegevens zijn, `borden=leeg` zonder treinen.
  if (vraag.get('borden') === 'leeg') station.zetVertrekken([]);
  else if (vraag.get('borden') !== 'onbekend') zetVoorbeeldtijden(station);
  Object.assign(window, { station, ligtIn, eigen, THREE });
}

/** `sta` in stationsmaten, voor elk station: de groep staat al gedraaid op zijn plek. */
function eigenStand({ groep }: UitgewerktStation, vraag: URLSearchParams): number[] | undefined {
  const maten = vraag.get('sta')?.split(',').map(Number);
  if (maten?.length !== 6) return undefined;
  groep.updateMatrixWorld();
  const inWereld = (punt: number[]) => new THREE.Vector3().fromArray(punt).applyMatrix4(groep.matrixWorld).toArray();
  return [...inWereld(maten.slice(0, 3)), ...inWereld(maten.slice(3))];
}

/** `ding=Kluisje&doe=open,erin` zet je voor een ding en voert die handelingen uit; `ver` is de afstand in meters. */
function kijkNaarDing(station: UitgewerktStation, vraag: URLSearchParams): number[] | undefined {
  const ding = station.bedienbaar.find(({ naam }) => naam === vraag.get('ding'));
  if (!ding?.sta) return undefined;
  for (const id of vraag.get('doe')?.split(',') ?? []) ding.handelingen().find((keuze) => keuze.id === id)?.doe();
  const [hier, doel, ver] = [ding.sta(), ding.plek(), Number(vraag.get('ver') ?? 1.2)];
  return [doel.x - Math.sin(hier.hoek) * ver + 0.25, hier.y + 1.6, doel.z + Math.cos(hier.hoek) * ver, doel.x, doel.y, doel.z];
}

/** `poort=poortje-3-in,poortje-9-uit` laat daar iemand zijn kaart voor de lezer houden. */
function zetPoortjes({ bedienbaar, vloeren, poorten }: UitgewerktStation, vraag: URLSearchParams) {
  for (const naam of vraag.get('poort')?.split(',') ?? []) {
    const plek = bedienbaar.find(({ id }) => id === naam)?.sta?.();
    const poort = vloeren.find(({ id }) => id === naam.replace(/-(in|uit)$/, ''));
    if (plek && poort) poorten.gaDoor(poort, { plek });
  }
}

/** Alleen voor de proefbank: verzonnen tijden om de borden te kunnen beoordelen. */
function zetVoorbeeldtijden(station: Stationswereld) {
  const sporen = [...new Set(station.perrons.flatMap((perron) => perron.sporen))];
  const doelen = [
    ['Proefstad', 'Voorbeelddorp, Testhaven'],
    ['Testhaven', 'Proefstad'],
    ['Voorbeelddorp', 'Testhaven Zuid'],
  ] as const;
  const begin = Math.floor(Date.now() / 60_000) * 60_000;
  station.zetVertrekken(
    sporen.flatMap((spoor, i) =>
      [3, 18].map((straks, k) => {
        const tijd = new Date(begin + (straks + i * 4) * 60_000).toISOString();
        const [bestemming, via] = doelen[(i + k) % 3]!;
        const verwacht = i === 1 && k === 0 ? new Date(Date.parse(tijd) + 240_000).toISOString() : tijd;
        return { spoor, gepland: tijd, verwacht, bestemming, via: via.split(', '), treinsoort: i % 2 ? 'Sprinter' : 'Intercity' };
      }),
    ),
  );
}
