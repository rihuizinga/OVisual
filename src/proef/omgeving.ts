import * as THREE from 'three';
import { fotoIsEr } from '@/lib/3d/omgeving/luchtfoto';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { maakGrond } from '@/lib/3d/omgeving/grond';
import { maakBuitengrond, type Gronddeel, type Kaartstuk } from '@/lib/3d/omgeving/straat';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { zonnestand } from '@/lib/tijd/zon';
import { omgevingService } from '@/services/omgeving/omgevingService';
import { ovService } from '@/services/ov/ovService';
import type { Coordinaat, Weer } from '@/services/ov/types';

/**
 * /proef.html?stuk=omgeving&code=DT. Verder: `uur=12` (zomertijd, 21 juni), `maand=6` (blad aan de bomen),
 * `weer=droog|regen|sneeuw|mist|bewolkt`,
 * `kijk=plein|laag|hoog` of precies: `van=x,y,z&naar=x,y,z` in meters rond het station.
 * `grond=<adres>` legt straten uit een los bestand met `Kaartstuk[]`, om te proeven zonder de server.
 * `straat=ja` legt de straten, bomen en lantaarns neer die de app zelf ook gebruikt.
 * `spullen=<adres>` zet er bomen, lantaarns en bankjes op, uit een los bestand of `/api/buitenspullen?station=DT`.
 */
const vraag = new URLSearchParams(location.search);
const tekst = (naam: string, anders: string) => vraag.get(naam) ?? anders;
const code = () => tekst('code', 'DT').toUpperCase();

const STANDEN: Record<string, [number[], number[]]> = {
  plein: [[45, 1.7, 45], [-20, 9, -20]],
  laag: [[90, 40, 90], [0, 4, 0]],
  hoog: [[190, 190, 230], [0, 0, 0]],
};

const DROOG: Weer = { omschrijving: '', neerslag: 'geen', sterkte: 0, temperatuur: 15, bewolking: 0.2, mist: false, wind: 3 };
const WEER: Record<string, Weer> = {
  droog: DROOG,
  bewolkt: { ...DROOG, bewolking: 1 },
  regen: { ...DROOG, neerslag: 'regen', sterkte: 0.6, bewolking: 1 },
  sneeuw: { ...DROOG, neerslag: 'sneeuw', sterkte: 0.6, bewolking: 1, temperatuur: -1 },
  mist: { ...DROOG, mist: true, bewolking: 1 },
};

function stand(): [THREE.Vector3, THREE.Vector3] {
  const [van, naar] = STANDEN[tekst('kijk', 'laag')] ?? STANDEN.laag!;
  const punt = (naam: string, anders: number[]) =>
    new THREE.Vector3().fromArray(vraag.get(naam)?.split(',').map(Number) ?? anders);
  return [punt('van', van), punt('naar', naar)];
}

async function eigenKaart(): Promise<Kaartstuk[]> {
  const { wegdelen, terrein } = await ovService.grond(code());
  return [...wegdelen, ...terrein];
}

async function legStraat(grond: ReturnType<typeof maakGrond>, midden: Coordinaat, vraagBeeld: () => void) {
  const adres = vraag.get('grond');
  const eigen = vraag.has('straat');
  if (!adres && !eigen) return null;
  const kaart = adres ? (await (await fetch(adres)).json()) as Kaartstuk[] | { delen: Gronddeel[] } : await eigenKaart();
  while (!fotoIsEr(grond.foto)) await new Promise((klaar) => setTimeout(klaar, 50));
  const begin = performance.now();
  const { x, z } = stand()[0];
  const maand = vraag.has('maand') ? Number(vraag.get('maand')) - 1 : undefined;
  const straat = maakBuitengrond({ grond, midden, kaart, openingen: [], begin: [x, z], maand, vraagBeeld });
  await straat.klaar;
  const spullen = vraag.get('spullen');
  const los = spullen ? (await (await fetch(spullen)).json()) as Buitenspullen : {};
  const plekken = eigen ? await omgevingService.buitenspullen(code()) : los;
  const hindernissen = straat.spullen.zet(plekken);
  vraagBeeld();
  console.info(`${hindernissen.length} obstakels`);
  console.info(`straat gebouwd in ${Math.round(performance.now() - begin)} ms`);
  return straat;
}

/** Gebouwen, grond en licht rond een station, zonder treinen en mensen. */
export async function toon(canvas: HTMLCanvasElement) {
  const plattegrond = await ovService.plattegrond(code());
  if (!plattegrond) throw new Error('Dit station ken ik niet');
  const midden = plattegrond.station;
  const naar = maakProjectie(midden);
  // Het stationsscherm snijdt gebouwen op een perron open; in de wandelwereld blijven ze heel.
  const boven = vraag.has('straat') ? [] : plattegrond.perrons.filter(({ hoogte }) => hoogte >= 0);
  const perrons: Punt[][] = boven.map(({ vlak }) => vlak.map(naar));
  let ververs = () => {};
  const toneel = maakToneel(canvas, { bijBeeld: () => ververs(), beweegt: () => false });
  const grond = maakGrond(midden, [], toneel.vraagBeeld);
  const gebouwen = laadGebouwen({ midden, luchtfoto: grond.foto, spoorpunten: () => [], perrons, toneel });
  toneel.scene.add(grond.groep, gebouwen.tegels.group);
  const straat = await legStraat(grond, midden, toneel.vraagBeeld);
  if (straat) toneel.scene.add(straat.groep);
  ververs = () => {
    gebouwen.ververs();
    straat?.spullen.ververs(toneel.camera.position);
  };

  const zetTijd = (uur: number, weer: string) => {
    const moment = Date.UTC(2026, 5, 21, uur - 2, (uur % 1) * 60);
    const sfeer = bepaalSfeer(zonnestand(moment, midden), WEER[weer] ?? DROOG);
    toneel.zetHemel(sfeer);
    toneel.zetLicht(sfeer, false);
    gebouwen.zetLampen(sfeer.lampen);
    straat?.spullen.zetLampen(sfeer.lampen);
  };
  zetTijd(Number(tekst('uur', '12')), tekst('weer', 'droog'));
  const kijk = (van: THREE.Vector3, doel: THREE.Vector3) => {
    toneel.belicht(doel);
    toneel.kijk(van, doel);
    straat?.volg([van.x, van.z]);
  };
  kijk(...stand());
  const vanaf = (van: number[], doel: number[]) => kijk(new THREE.Vector3().fromArray(van), new THREE.Vector3().fromArray(doel));
  Object.assign(window, { proef: { toneel, gebouwen, grond, straat, zetTijd, kijk: vanaf, STANDEN } });
}
