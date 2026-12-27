import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { PANDEN } from '../../../station/delft/winkels';
import { maakWegzoeker } from '../../mensen/wegzoeker';
import { maakPlaatser } from '../../plaatsWinkel';
import { BIJNA_DICHT, DICHT, maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';

let delft: Delft;
const RUIM = 60_000;
/** Zoveel winkelruimtes heeft de hal, elk met een rolluik. */
const RUIMTES = PANDEN.length;

function open(tijd: string, zaad?: number, drukte?: number) {
  zetKlok(tijd);
  return (delft = maakDelft(zaad, drukte));
}
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const winkel = (naam: string) => delft.winkels.winkels.find((een) => een.naam === naam)!;
const AH = 'winkel-AH to go';
const nogBinnen = (id: string) => delft.station.winkels.find((een) => een.id === id)!.nogBinnen!();
/** Hoe ver het rolluik van deze winkel naar beneden is, van 0 tot 1. */
function luik(id: string): number {
  const { pand: { plek, hoog: open } } = delft.station.winkels.find((een) => een.id === id)!;
  let dichtst = { ver: Infinity, hoog: 0 };
  delft.station.groep.updateMatrixWorld(true);
  delft.station.groep.traverse((deel) => {
    if (!(deel instanceof THREE.InstancedMesh) || deel.count !== RUIMTES) return;
    for (let i = 0; i < deel.count; i++) {
      const [op, stand] = [new THREE.Matrix4(), new THREE.Vector3()];
      deel.getMatrixAt(i, op);
      const hoog = new THREE.Vector3().setFromMatrixScale(op).y / (open - 0.02);
      stand.setFromMatrixPosition(op.premultiply(deel.matrixWorld));
      const ver = Math.hypot(stand.x - plek.x, stand.z - plek.z);
      if (ver < dichtst.ver) dichtst = { ver, hoog };
    }
  });
  expect(dichtst.ver).toBeLessThan(0.2);
  return dichtst.hoog;
}
/** Een vak met iets uit de koeling, en de deur ervoor. */
function broodje() {
  const deuren = delft.winkels.bedienbaar().filter(({ id }) => id.includes('-deur-'));
  for (const deur of deuren) {
    deur.handelingen()[0]!.doe();
    const keuze = deur.handelingen().find(({ naam }) => /^Broodje/.test(naam));
    deur.handelingen().at(-1)!.doe();
    if (keuze) return { deur: deur.id, vak: `${AH}-${keuze.id}` };
  }
  throw new Error('geen broodje in de koeling');
}

function koopBroodje(metBon = true): string[] {
  const { deur, vak } = broodje();
  const kassa = delft.winkels.bedienbaar().find(({ naam }) => naam === 'Zelfscankassa')!.id;
  return [
    delft.doe(deur, 'open'), delft.doe(vak, 'pak'),
    delft.doe(kassa, 'begin', 'scan', 'verder', 'tas-nee', 'pas'), delft.wacht(8) ? '' : null, metBon ? delft.pakBon() : null,
  ].filter((fout) => fout !== null);
}

test.each([0, 1])('vanaf straat, hal en elk perron loop je elke open winkel in en uit (drukte %i)', { timeout: 4 * RUIM }, (drukte) => {
  const { station, winkels, buiten, loop, zetNeer } = open(MIDDAG, 4, drukte);
  const hal = station.plekken.find(({ soort }) => soort === 'kaartautomaat')!;
  const perrons = station.perrons.map(({ id }) => station.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === id)!);
  expect(winkels.winkels.map(({ naam }) => naam).sort()).toEqual(['AH to go', 'Kiosk', 'Smullers', 'Starbucks']);
  expect(perrons).toHaveLength(2);
  const mis: string[] = [];
  for (const [van, begin] of [['straat', buiten], ['hal', hal], ['perron 1', perrons[0]!], ['perron 2', perrons[1]!]] as const) {
    for (const { naam, plekken } of winkels.winkels) {
      zetNeer(begin);
      for (const [waar, plek] of [['binnen', plekken.binnen], ['kassa', plekken.kassa[0]], ['terug', begin]] as const) {
        // Lang niet elke winkel heeft een kassa, zoals de snackmuur.
        if (!plek) continue;
        if (waar === 'terug' && plekken.poort) winkels.bedienbaar().find(({ id }) => id.endsWith('-poort'))?.handelingen()[0]?.doe();
        const over = loop(plek);
        if (over === null || over > 1.3) mis.push(`${van} > ${naam} ${waar}: ${over?.toFixed(1) ?? 'geen weg'}`);
      }
    }
  }
  expect(mis).toEqual([]);
});

test.each([1, 4, 9])('in de AH to go koop je een broodje uit de koeling en eet je het op (toeval %i)', { timeout: RUIM }, (zaad) => {
  const { winkels, loop, doe, tas, buiten, wacht, afval } = open(MIDDAG, zaad);
  expect(loop(winkel('AH to go').plekken.binnen)).toBeLessThan(1.3);
  expect(koopBroodje()).toEqual([]);
  expect(tas.inhoud().dingen).toHaveLength(1);
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  expect(tas.inhoud().afval).toEqual([]);
  expect(doe(`${AH}-poort`, 'scan')).toBeNull();
  expect(afval.inHand('ik')?.soort).toBe('bonnetje');
  expect(loop(buiten)).toBeLessThan(1.3);
  winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
});

test('laat je je bonnetje hangen, dan zit je niet vast: terug kan, en langs de ingang naar buiten ook', { timeout: RUIM }, () => {
  const { winkels, loop, doe, pakBon, buiten, wacht, meldingen, tas } = open(MIDDAG, 4, 0);
  loop(winkel('AH to go').plekken.binnen);
  expect(koopBroodje(false)).toEqual([]);
  const { poort } = winkel('AH to go').plekken;
  expect(loop(poort!)).toBeLessThan(1);
  wacht(1);
  expect(meldingen.at(-1)).toContain('Je bonnetje hangt nog uit de kassa');
  expect(pakBon()).toBeNull();
  expect(doe(`${AH}-poort`, 'scan')).toBeNull();
  // Tot de koeling vanzelf weer dicht is.
  wacht(30);
  loop(winkel('AH to go').plekken.binnen);
  expect(koopBroodje(false)).toEqual([]);
  expect(winkels.bedienbaar().some(({ naam, handelingen }) => naam === 'Bonnetje' && handelingen().length > 0)).toBe(true);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(tas.inhoud().dingen).toHaveLength(2);
});

test('vertrek je met de trein, dan gaan de winkels weg en houd je wat je in je hand hebt', { timeout: RUIM }, () => {
  const { winkels, loop, wacht, tas, navigatie, buiten } = open(MIDDAG);
  const heen = winkel('AH to go').plekken.binnen;
  loop(heen);
  expect(koopBroodje(false)).toEqual([]);
  winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  winkels.ontruim();
  const { mensen, hindernissen, zitplekken, bedienbaar, vloeren, inHand } = winkels;
  expect([mensen, hindernissen, zitplekken, bedienbaar, vloeren].flatMap((lijst): unknown[] => [...lijst()])).toEqual([]);
  expect(navigatie.route(buiten, heen, { metKaart: true })).toBeNull();
  expect(winkels.beweegt()).toBe(false);
  expect(inHand()).not.toBeNull();
  while (winkels.tashandelingen().length > 0) winkels.tashandelingen()[0]!.doe();
  expect(tas.inhoud().dingen).toEqual([]);
  winkels.opruimen();
});

test('wat je binnen opeet gooi je daar weg, en het personeel ziet dat', { timeout: RUIM }, () => {
  const { winkels, loop, wacht, doe, tas, diensten } = open(MIDDAG);
  loop(winkel('AH to go').plekken.binnen);
  expect(koopBroodje()).toEqual([]);
  while (tas.inhoud().dingen.length > 0) winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  const bak = winkels.bedienbaar().find(({ naam }) => naam === 'Prullenbak')!;
  expect(doe(bak.id, 'weggooien')).toBeNull();
  expect(diensten.map(({ actie }) => actie)).toContain('afvalWeg');
});

test('klanten komen uit het station, gaan de winkel in en lopen weer weg', { timeout: RUIM }, () => {
  const { winkels, navigatie, loop, wacht, station } = open(MIDDAG);
  loop(station.plekken.find(({ id }) => id === AH)!);
  const { binnen } = winkel('AH to go').plekken;
  const ver = ({ x, z }: Plaats) => Math.hypot(x - binnen.x, z - binnen.z);
  const [weg, erbij] = [new Set<string>(), new Set<string>()];
  for (let sec = 0; sec < 240; sec++) {
    wacht(1);
    for (const { id, soort, houding } of winkels.mensen()) {
      expect(navigatie.vloerBij(houding), `${id} staat niet op de vloer`).not.toBeNull();
      if (soort !== 'klant' || !id.startsWith(AH)) continue;
      if (ver(houding) > 12) weg.add(id);
      else if (ver(houding) < 2) erbij.add(id);
    }
  }
  expect([...weg].filter((id) => erbij.has(id)).length).toBeGreaterThan(2);
});

test('dicht is dicht: geen weg naar binnen en niets te zien', () => {
  const { winkels, navigatie, buiten, wacht, station } = open(DICHT);
  wacht(1);
  expect(winkels.groep.children.filter(({ visible }) => visible)).toEqual([]);
  expect(winkels.mensen()).toEqual([]);
  for (const { id, naam, plekken } of winkels.winkels) {
    // Voor de snackmuur sta je altijd in de hal.
    if (naam !== 'Smullers') expect(navigatie.route(buiten, plekken.binnen), id).toBeNull();
    expect(navigatie.route(buiten, station.plekken.find((plek) => plek.id === id)!), id).not.toBeNull();
    expect(nogBinnen(id)).toBe(false);
    expect(luik(id)).toBeCloseTo(1, 1);
  }
});

test('om een dicht rolluik heen kom je niet, en geen route gaat door een dichte winkel', { timeout: RUIM }, () => {
  const { navigatie, station } = open(DICHT);
  const panden = station.winkels.filter(({ soort }) => soort !== null).map(({ id, pand }) => ({ id, pand, op: maakPlaatser(pand.plek) }));
  const erin = (plek: Plaats) => panden.find(({ pand, op }) => {
    const { x, y, z } = op.naarBinnen(plek);
    return Math.abs(y) < 1 && Math.abs(x) < pand.breed / 2 && z < -0.1 && z > -pand.diep;
  })?.id;
  const mis: string[] = [];
  for (const { id, pand, op } of panden) {
    // Over de hele breedte: duw tegen het rolluik.
    for (let x = -pand.breed / 2 - 0.5; x <= pand.breed / 2 + 0.5; x += 0.25) {
      let plek = op.plaats({ x, y: 0, z: 0.8 });
      for (let i = 0; i < 40; i++) plek = navigatie.stap(plek, Math.sin(pand.plek.hoek) * 0.1, -Math.cos(pand.plek.hoek) * 0.1);
      if (erin(plek)) mis.push(`${id}: door het rolluik bij ${x}`);
    }
  }
  const hal = station.plekken.filter(({ y, soort }) => Math.abs(y) < 0.5 && soort !== 'instap');
  for (const van of hal.filter(({ soort }) => soort === 'ingang' || soort === 'winkel')) {
    for (const naar of hal) {
      const route = navigatie.route(van, naar) ?? [];
      route.slice(1).forEach((punt, i) => {
        for (let deel = 0; deel <= 1; deel += 0.1) {
          const vorige = route[i]!;
          const zaak = erin({ x: vorige.x + (punt.x - vorige.x) * deel, y: 0, z: vorige.z + (punt.z - vorige.z) * deel });
          if (zaak) mis.push(`${van.id} > ${naar.id} door ${zaak}`);
        }
      });
    }
  }
  expect(mis).toEqual([]);
});

test('gaat de winkel dicht terwijl jij binnen bent, dan mag je nog betalen en laat het personeel je eruit', { timeout: RUIM }, () => {
  const { loop, buiten, wacht, meldingen, tas, zetNeer, station, navigatie } = open(BIJNA_DICHT);
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  expect(loop(winkel('AH to go').plekken.binnen)).toBeLessThan(1.3);
  wacht(40);
  expect(winkel('AH to go').open()).toBe(false);
  expect(meldingen).toContain('De winkel gaat dicht. Wat je hebt, mag je nog afrekenen.');
  expect(luik(AH)).toBeLessThan(0.05);
  expect(koopBroodje()).toEqual([]);
  expect(tas.inhoud().dingen).toHaveLength(1);
  // Bij het poortje hoef je niets te doen: het gaat vanzelf open.
  expect(loop(winkel('AH to go').plekken.poort!)).toBeLessThan(1);
  wacht(1);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(wacht(120, () => !nogBinnen(AH))).toBe(true);
  wacht(1);
  wacht(6);
  expect(luik(AH)).toBeCloseTo(1, 1);
  expect(navigatie.route(buiten, winkel('AH to go').plekken.binnen)).toBeNull();
});

test('met iets onbetaalds legt het personeel het na sluitingstijd terug, en kun je naar buiten', { timeout: RUIM }, () => {
  const { loop, buiten, wacht, tas, zetNeer, station, doe, diensten } = open(BIJNA_DICHT);
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  loop(winkel('AH to go').plekken.binnen);
  const { deur, vak } = broodje();
  expect([doe(deur, 'open'), doe(vak, 'pak')]).toEqual([null, null]);
  wacht(40);
  expect(delft.winkels.inHand()).not.toBeNull();
  expect(loop(winkel('AH to go').plekken.poort!)).toBeLessThan(1);
  wacht(60, () => delft.winkels.inHand() === null);
  expect(diensten.map(({ actie }) => actie)).toContain('nietBetaald');
  wacht(1);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(tas.inhoud().dingen).toHaveLength(0);
});

test.each([5, 8])('nooit staat iemand buiten een vloer, ook niet als het poortje dichtgaat (toeval %i)', { timeout: RUIM }, (zaad) => {
  const { winkels, navigatie, loop, wacht, station } = open(MIDDAG, zaad, 1);
  loop(station.plekken.find(({ id }) => id === AH)!);
  const mis: string[] = [];
  for (let keer = 0; keer < 900; keer++) {
    wacht(0.1);
    for (const { id, bezigheid, houding } of winkels.mensen()) if (!navigatie.vloerBij(houding)) mis.push(`${id} ${bezigheid}`);
  }
  expect(mis).toEqual([]);
});

test('midden in het poortje vindt een klant altijd de weg naar buiten', { timeout: RUIM }, () => {
  const { winkels, navigatie, station } = open(MIDDAG);
  const ingang = winkels.vloeren().find(({ id }) => id === `${AH}-winkel-ingang`)!;
  const midden = (as: 0 | 1) => ingang.vlak.reduce((som, punt) => som + punt[as], 0) / ingang.vlak.length;
  const plek = { x: midden(0), y: ingang.hoogte(midden(0), midden(1)), z: midden(1) };
  const straat = station.plekken.find(({ soort }) => soort === 'ingang')!;
  let weg: Plaats[] | null = null;
  maakWegzoeker({ ...navigatie, vraagRoute: undefined }).zoek(plek, straat, (route) => void (weg = route));
  expect(navigatie.vloerBij(plek)?.id).toBe(ingang.id);
  expect(weg).not.toBeNull();
});

test.each([4, 11])('klanten checken in en uit, en blijven niet voor een dicht poortje staan (toeval %i)', { timeout: 2 * RUIM }, (zaad) => {
  zetKlok(MIDDAG);
  delft = maakDelft(zaad, 1, false, true);
  const { station, winkels, wacht, zetNeer } = delft;
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  const gangen = { in: 0, uit: 0, geweigerd: 0 };
  station.poorten!.luister((wat) => void gangen[wat]++);
  const stil = new Map<string, { plek: Plaats; sec: number }>();
  let langst = 0;
  for (let sec = 0; sec < 400; sec++) {
    wacht(1);
    for (const { id, bezigheid, houding: { x, y, z } } of winkels.mensen()) {
      const vorige = stil.get(id);
      const zelfde = bezigheid === 'weglopen' && vorige && Math.hypot(vorige.plek.x - x, vorige.plek.z - z) < 0.3;
      stil.set(id, zelfde ? { ...vorige, sec: vorige.sec + 1 } : { plek: { x, y, z }, sec: 0 });
      langst = Math.max(langst, stil.get(id)!.sec);
    }
  }
  expect(gangen.in).toBeGreaterThan(3);
  expect(gangen.uit).toBeGreaterThan(3);
  expect(gangen.geweigerd).toBe(0);
  expect(langst).toBeLessThan(25);
});
