import * as THREE from 'three';
import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { maakNavigatie, straatVloeren } from '../../../navigatie';
import { maakProjectie } from '../../../spoor/wereld';
import { maakSpeler } from '../../../wereld/speler';
import { maakZitten } from '../../../wereld/gebruik/zitten';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { zitplekkenBij } from '../../spullen/zitplekken';
import { kiesTuin, tuinhindernissen } from '../oudstation/tuin';
import { maakStationsplein } from '.';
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

function loopwereld(tuinhoog: number) {
  const { openingen, vloeren } = pleinvloeren(grond, midden, tuinhoog)!;
  const straat = straatVloeren({ ...grond, plattegrond, naar: maakProjectie(midden), openingen, straal: STRAAL_M });
  return maakNavigatie({ vloeren: [...straat, ...vloeren], hindernissen: tuinhindernissen(tuin, tuinhoog) });
}

test('je kunt overal gaan zitten: op elke tuinrand en op elke plek aan het water', () => {
  const plein = maakStationsplein({ delen, midden, cirkel: { value: new THREE.Vector3(0, 0, 150) }, maand: 0 })!;
  const { zitplekken } = plein;
  plein.opruimen();
  expect(zitplekken.filter(({ id }) => id.startsWith('kade'))).toHaveLength(16);
  expect(zitplekken.filter(({ id }) => id.startsWith('tuin')).length).toBeGreaterThan(20);
  expect(new Set(zitplekken.map(({ id }) => id)).size).toBe(zitplekken.length);
  const navigatie = loopwereld(0);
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

test('ligt de tuin hoger, dan kom je er over beide trappen en over de helling', () => {
  const { vloeren } = pleinvloeren(grond, midden, 1.1)!;
  const navigatie = loopwereld(1.1);
  // De strook langs het kantoor, aan de overkant van het fietspad, hoort niet bij de tuin en blijft op straathoogte.
  expect(navigatie.vloerBij({ x: 2, y: 0, z: 67 })?.hoogte(2, 67)).toBe(0);
  expect(vloeren.filter(({ id }) => id.startsWith('tuinpad'))).toHaveLength(2);
  const terras = { x: tuin.hoek[0] - 4, y: 1.1, z: tuin.hoek[1] + 30 };
  expect(navigatie.vloerBij(terras)?.hoogte(terras.x, terras.z)).toBe(1.1);
  const route = navigatie.route(BUSPLEIN, terras);
  expect(route).not.toBeNull();
  for (const soort of ['tuintrap-noord', 'tuintrap-zuid', 'tuinhelling']) {
    const zonder = vloeren.filter(({ id }) => id === soort || !/^tuin(trap|helling)/.test(id));
    const { openingen } = pleinvloeren(grond, midden, 1.1)!;
    const straat = straatVloeren({ ...grond, plattegrond, naar: maakProjectie(midden), openingen, straal: STRAAL_M });
    const alleen = maakNavigatie({ vloeren: [...straat, ...zonder], hindernissen: tuinhindernissen(tuin, 1.1) });
    expect(alleen.route(BUSPLEIN, terras), soort).not.toBeNull();
  }
});
