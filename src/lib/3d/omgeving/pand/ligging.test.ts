import * as THREE from 'three';
import { beforeEach, describe, expect, test } from 'vitest';
import { maakLigging, type Ligging } from './ligging';
import { knipInVakken } from '../vakken';

const plek = (x: number, y: number, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);
const kaal = () => {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 5, 0], 3));
  vorm.setIndex([0, 1, 2]);
  return vorm;
};

/** Doet wat de tegelbibliotheek doet: die geeft een nieuwe plek alleen door als de groep zelf verschoof. */
class Tegelgroep extends THREE.Group {
  override updateMatrixWorld() {
    if (this.matrixWorld.equals(this.matrix)) return;
    this.matrixWorld.copy(this.matrix);
    this.children.forEach((kind) => kind.updateMatrixWorld(true));
  }
}

let groep: Tegelgroep;
let ligging: Ligging;
let delen: THREE.Mesh[];
beforeEach(() => {
  groep = new Tegelgroep();
  ligging = maakLigging(groep);
  delen = [];
  ligging.verplaats(new THREE.Matrix4());
});

/** Een tegel op `x` met zijn straat op deze hoogte boven de ellipsoïde. */
function laad(x: number, hoogte: number) {
  const deel = new THREE.Mesh(kaal(), new THREE.MeshBasicMaterial());
  groep.add(deel);
  delen.push(deel);
  kleur(deel, x, hoogte);
}
function kleur(deel: THREE.Mesh, x: number, hoogte: number) {
  const naarStation = ligging.wereldNaarStation().clone();
  const nu = new THREE.Vector3(x, hoogte, 0).applyMatrix4(naarStation);
  ligging.zet(deel, { naarStation, ouder: new THREE.Matrix4(), midden: nu });
  knipInVakken(deel);
  ligging.plaats();
}
/** De voet van alles wat echt getekend wordt, in de wereld. */
const voeten = () => delen.flatMap(({ children }) => children.map(({ matrixWorld }) => matrixWorld.elements[13]!));
const verwachtOpStraat = () => {
  expect(voeten()).toHaveLength(delen.length);
  for (const y of voeten()) expect(y).toBeCloseTo(0, 6);
};

describe('gebouwen zweven nooit', () => {
  test('ook niet als de eerste tegel een verkeerde hoogte heeft, en de volgende tegels zetten de hoogte recht', () => {
    laad(0, 63);
    verwachtOpStraat();
    for (const x of [100, 200, 300]) {
      laad(x, 43.5);
      verwachtOpStraat();
    }
    expect(ligging.maaiveld()).toBe(43.5);
  });

  test('één tegel met een fout of een onmogelijke hoogte verandert de straat niet, waar hij ook komt', () => {
    for (const fout of [63, 20, -500, 9000, NaN]) {
      for (const wanneer of [0, 1, 2, 3]) {
        const los = maakLigging(new Tegelgroep());
        los.verplaats(new THREE.Matrix4());
        [0, 1, 2, 3].forEach((i) => los.zet(new THREE.Group(), {
          naarStation: new THREE.Matrix4(), ouder: new THREE.Matrix4(), midden: { x: i * 100, y: i === wanneer ? fout : 43.5, z: 0 },
        }));
        los.plaats();
        expect(los.maaiveld()).toBe(43.5);
      }
    }
  });

  test('niet na laden, verschuiven, terugkomen en opnieuw kleuren, in elke volgorde', () => {
    const stappen: Record<string, () => void> = {
      laden: () => laad(50 * delen.length, delen.length === 0 ? 63 : 43),
      weg: () => ligging.verplaats(plek(-1500, 0, 300)),
      terug: () => ligging.verplaats(new THREE.Matrix4()),
      kleuren: () => delen.forEach((deel, i) => kleur(deel, 50 * i, i === 0 ? 63 : 43)),
    };
    const volgorden = (rest: string[]): string[][] => rest.length === 0 ? [[]]
      : rest.flatMap((naam, i) => volgorden(rest.toSpliced(i, 1)).map((staart) => [naam, ...staart]));
    for (const volgorde of volgorden(['laden', 'laden', 'weg', 'terug', 'kleuren', 'kleuren'])) {
      groep = new Tegelgroep();
      ligging = maakLigging(groep);
      delen = [];
      ligging.verplaats(new THREE.Matrix4());
      for (const naam of volgorde) {
        stappen[naam]!();
        for (const y of voeten()) expect(y, volgorde.join(' ')).toBeCloseTo(0, 6);
      }
      expect(voeten()).toHaveLength(2);
    }
  });

  test('een opgeruimde tegel telt niet meer mee voor de hoogte', () => {
    laad(0, 60);
    ligging.vergeet(delen[0]!);
    laad(100, 43);
    expect(ligging.maaiveld()).toBe(43);
  });
});
