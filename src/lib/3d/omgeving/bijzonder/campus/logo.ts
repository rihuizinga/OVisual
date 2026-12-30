import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { letterplek } from './ewi';

const [BREED, HOOG] = [640, 256];
/** Hoogte van de letters in het beeld; daarboven is plaats voor de vlam op de T. */
const [KOP, VOET] = [92, 240];
const [WIT, BLAUW] = ['#ffffff', '#19b5e6'];

/** De vlam boven de T, met twee gebogen lijnen. */
function vlam(stift: CanvasRenderingContext2D, x: number) {
  stift.beginPath();
  stift.moveTo(x - 34, KOP - 12);
  stift.bezierCurveTo(x - 40, KOP - 52, x + 6, KOP - 46, x + 2, KOP - 88);
  stift.bezierCurveTo(x + 26, KOP - 66, x + 44, KOP - 44, x + 34, KOP - 12);
  stift.bezierCurveTo(x + 24, KOP - 28, x + 14, KOP - 34, x + 4, KOP - 40);
  stift.bezierCurveTo(x - 2, KOP - 26, x - 20, KOP - 26, x - 34, KOP - 12);
  stift.fill();
}

function teken(): HTMLCanvasElement {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [BREED, HOOG];
  const stift = doek.getContext('2d');
  if (!stift) return doek;
  stift.font = `800 ${(VOET - KOP) / 0.72}px Arial, Helvetica, sans-serif`;
  stift.textBaseline = 'alphabetic';
  let x = 8;
  const delen = [['T', WIT], ['U', BLAUW], ['Delft', WIT]] as const;
  const schaal = (BREED - 16) / delen.reduce((som, [tekst]) => som + stift.measureText(tekst).width, 0);
  for (const [tekst, kleur] of delen) {
    const breed = stift.measureText(tekst).width * schaal;
    stift.fillStyle = kleur;
    stift.fillText(tekst, x, VOET, breed);
    if (tekst === 'T') vlam(stift, x + breed / 2);
    x += breed;
  }
  return doek;
}

/** Het logo van de TU Delft bovenaan EWI. Overdag zie je losse letters; in het donker geven ze licht. */
export function maakLogo({ lampen }: Gevelstand) {
  const { a, b, onder, boven } = letterplek();
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(
    [a[0], onder, a[1], b[0], onder, b[1], b[0], boven, b[1], a[0], boven, a[1]], 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  vorm.setIndex([0, 1, 2, 0, 2, 3]);
  const beeld = new THREE.CanvasTexture(teken());
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  const materiaal = new THREE.MeshBasicMaterial({ map: beeld, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  const letters = new THREE.Mesh(vorm, materiaal);
  // Overdag wit plastic in de schaduw van het dak, 's avonds een lamp.
  letters.onBeforeRender = () => {
    materiaal.color.setScalar(0.62 + 0.75 * Math.min(1, lampen.value));
  };
  return {
    letters,
    opruimen() {
      beeld.dispose();
      materiaal.dispose();
    },
  };
}
