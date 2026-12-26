import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import { voltooi } from '../../navigatie/werk';
import { voegInHapjes } from './samenvoegen';
import { maakToeval } from './tekenvel';
import { ligtBinnen } from './vlakzoeker';
import { doos, stang } from './vormen';

test('snel zoeken geeft overal hetzelfde antwoord als gewoon zoeken', () => {
  const toeval = maakToeval(3);
  for (const hoeken of [4, 7, 40, 200]) {
    const vlak = Array.from({ length: hoeken }, (_, i): Punt => {
      const [hoek, straal] = [(i / hoeken) * Math.PI * 2, 10 + toeval() * 30];
      return [Math.cos(hoek) * straal, Math.sin(hoek) * straal];
    });
    for (let i = 0; i < 3000; i++) {
      const punt: Punt = [toeval() * 90 - 45, toeval() * 90 - 45];
      expect(ligtBinnen(punt, vlak)).toBe(ligtIn(punt, vlak));
    }
    for (const hoek of vlak) expect(ligtBinnen(hoek, vlak)).toBe(ligtIn(hoek, vlak));
  }
});

test('samenvoegen in hapjes geeft dezelfde vorm als in één keer', () => {
  const maak = () => [
    doos([1, 2, 3], [0, 0, 0], { kleur: '#ff0000' }),
    stang([0, 0, 0], [1, 1, 1], 0.1, { kleur: '#00ff00', metaal: 1 }, 6),
  ];
  const [snel, gewoon]: THREE.BufferGeometry[] = [voltooi(voegInHapjes(maak())), mergeGeometries(maak())];
  expect(Object.keys(snel!.attributes).toSorted()).toEqual(Object.keys(gewoon!.attributes).toSorted());
  for (const naam of Object.keys(gewoon!.attributes)) {
    expect([...snel!.getAttribute(naam).array]).toEqual([...gewoon!.getAttribute(naam).array]);
    expect(snel!.getAttribute(naam).normalized).toBe(gewoon!.getAttribute(naam).normalized);
  }
  expect([...snel!.index!.array]).toEqual([...gewoon!.index!.array]);
});
