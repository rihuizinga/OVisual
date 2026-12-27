import * as THREE from 'three';
import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { metOphoging } from '../../../navigatie/vloeren/straatvloeren';
import { maakNavigatie, rolstoelzekerheid, straatVloeren } from '../../../navigatie';
import { maakProjectie } from '../../../spoor/wereld';
import { STIL } from '../../../wereld/bediening';
import { maakSpeler } from '../../../wereld/speler';
import { maakZitten } from '../../../wereld/gebruik/zitten';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import { zitplekkenBij } from '../../spullen/zitplekken';
import { maakOpgangen } from '../oudstation/opgang';
import { opVlakkeStraat, tuinligging, type Tuinligging } from '../oudstation/ligging';
import { maakStraathoogte } from '../../straat/hoogte/straathoogte';
import { kiesTuin, tuinhindernissen } from '../oudstation/tuin';
import { maakStationsplein } from '.';
import { BRUGMIDDEN, brugbolling } from './brug';
import { naarHoek } from './kies';
import { pleinvloeren } from './pleinvloeren';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const { plattegrond } = bestand;
const midden = plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const tuin = kiesTuin(delen, midden)!;
/** De kade ligt verder van het station dan de 180 meter waar je nu over straat loopt. */
const STRAAL_M = 260;
/** Op het busplein, voor het oude station. */
const BUSPLEIN = { x: 22, y: 0, z: 2 };

const LIGGINGEN: [string, Tuinligging][] = [
  ['vlakke straat', opVlakkeStraat()], ['gemeten straathoogte', tuinligging(midden, maakStraathoogte(midden, 1))],
];

/** Straat en plein zoals de wandelwereld ze neerlegt; `weg` laat vloeren van het plein weg. */
function loopwereld(ligging: Tuinligging, weg: (id: string) => boolean = () => false) {
  const { openingen, vloeren } = pleinvloeren(grond, midden, ligging)!;
  const opStraat = { ...grond, plattegrond, naar: maakProjectie(midden), openingen, straal: STRAAL_M, ophoging: ligging.straat };
  return maakNavigatie({
    vloeren: [...straatVloeren(opStraat), ...vloeren.filter(({ id }) => !weg(id)).map(metOphoging(ligging.straat))],
    hindernissen: tuinhindernissen(tuin, ligging.hoog),
  });
}

test.each(LIGGINGEN)('je kunt overal gaan zitten bij %s: op elke tuinrand en op elke plek aan het water', (_, ligging) => {
  const plein = maakStationsplein({ delen, midden, cirkel: { value: new THREE.Vector3(0, 0, 150) }, maand: 0, ligging })!;
  const { zitplekken } = plein;
  plein.opruimen();
  expect(zitplekken.filter(({ id }) => id.startsWith('kade'))).toHaveLength(16);
  expect(zitplekken.filter(({ id }) => id.startsWith('tuin')).length).toBeGreaterThan(20);
  expect(new Set(zitplekken.map(({ id }) => id)).size).toBe(zitplekken.length);
  const navigatie = loopwereld(ligging);
  for (const plek of zitplekken) {
    const voeten = plek.y;
    expect(plek.zitvlak!.hoog, plek.id).toBeGreaterThan(0.4);
    expect(plek.zitvlak!.hoog, plek.id).toBeLessThan(0.65);
    const voor = { x: plek.x + Math.sin(plek.hoek) * 0.65, y: voeten, z: plek.z - Math.cos(plek.hoek) * 0.65 };
    expect(navigatie.vloerBij(voor)?.hoogte(voor.x, voor.z), plek.id).toBeCloseTo(voeten, 1);
    expect(navigatie.route(BUSPLEIN, voor), plek.id).not.toBeNull();
    const speler = maakSpeler({ ...voor, hoek: plek.hoek });
    const zitten = maakZitten({ stoelen: () => zitplekkenBij(zitplekken, speler.stand()), mensen: () => [], speler, navigatie });
    expect(zitten.dingen().map(({ id }) => id), plek.id).toContain(`zit-${plek.id}`);
  }
});

test.each(LIGGINGEN)('de tuin ligt hoger bij %s, en je komt er over beide trappen en over de helling', (_, ligging) => {
  const { vloeren } = pleinvloeren(grond, midden, ligging)!;
  const navigatie = loopwereld(ligging);
  // De strook langs het kantoor, aan de overkant van het fietspad, hoort niet bij de tuin en blijft op straathoogte.
  expect(navigatie.vloerBij({ x: 2, y: ligging.straat(2, 67), z: 67 })?.hoogte(2, 67)).toBeCloseTo(ligging.straat(2, 67), 5);
  expect(vloeren.filter(({ id }) => id.startsWith('tuinpad'))).toHaveLength(2);
  const terras = { x: tuin.hoek[0] - 4, y: ligging.hoog, z: tuin.hoek[1] + 30 };
  expect(navigatie.vloerBij(terras)?.hoogte(terras.x, terras.z)).toBeCloseTo(ligging.hoog, 5);
  expect(navigatie.route(BUSPLEIN, terras)).not.toBeNull();
  // Met een rolstoel kan het alleen over de helling, en die is geschat.
  const rolstoel = navigatie.route(BUSPLEIN, terras, { rolstoel: true });
  expect(rolstoel && rolstoelzekerheid(navigatie, rolstoel).zeker).toBe(false);
  // Over de hele breedte sluit de onderkant zonder kier aan op de stoep.
  for (const { breed, loop, plek } of maakOpgangen(tuin, ligging)) {
    for (let weg = loop.at(-1)![0] - 0.3; weg < loop.at(-1)![0] + 0.6; weg += 0.02) {
      const [x, z] = plek(breed / 2, weg);
      expect(navigatie.vloerBij({ x, y: loop.at(-1)![1], z }), `${x.toFixed(2)}, ${z.toFixed(2)}`).not.toBeNull();
    }
  }
  for (const soort of ['tuintrap-noord', 'tuintrap-zuid', 'tuinhelling']) {
    const alleen = loopwereld(ligging, (id) => id !== soort && /^tuin(trap|helling)/.test(id));
    expect(alleen.route(BUSPLEIN, terras), soort).not.toBeNull();
  }
});

test('van de boogbrug kun je niet in het water lopen', () => {
  const [hoek, bolling] = [naarHoek(midden), brugbolling(naarHoek(midden))];
  const { openingen, vloeren } = pleinvloeren(grond, midden)!;
  const straat = straatVloeren({ ...grond, plattegrond, naar: maakProjectie(midden), openingen, ophoging: bolling, straal: 300 });
  const navigatie = maakNavigatie({ vloeren: [...straat, ...vloeren] });
  const wereld = { navigatie, landing: () => null, zweefhoogte: 45 };
  const water = delen.filter(({ peil }) => peil === 'water');
  const [x, z] = [BRUGMIDDEN[0] + hoek[0], BRUGMIDDEN[1] + hoek[1]];
  for (let graden = 0; graden < 360; graden += 15) {
    const speler = maakSpeler({ x, y: bolling(x, z), z, hoek: 0 });
    for (let i = 0; i < 120; i++) {
      speler.ververs(0.05, { ...STIL, vooruit: 1 }, (graden * Math.PI) / 180, 5, wereld);
      const { x: px, y, z: pz } = speler.stand();
      const opBrug = delen.some(({ brug, ringen }) => brug && ligtOp([px, pz], ringen));
      expect(opBrug || !water.some(({ ringen }) => ligtOp([px, pz], ringen)), `${graden}°: ${px.toFixed(1)}, ${pz.toFixed(1)}`).toBe(true);
      expect(y).toBeGreaterThan(-0.1);
    }
    const { x: px, z: pz } = speler.stand();
    expect(Math.hypot(px - x, pz - z), `${graden}°`).toBeGreaterThan(2);
  }
});
