import * as THREE from 'three';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { schermmateriaal } from '../basis/bordenvel';
import { tekenvel, type Stift } from '../basis/tekenvel';
import type { Drie } from '../basis/vormen';

const [BREED, HOOG] = [256, 192];
const FELROOD = '#ff2b2b';
const [BLAUW, GROEN, ROOD, ORANJE, WIT, ZWART] = ['#0b3b91', '#137a3e', '#b3151b', '#8a4b00', '#ffffff', '#07090b'];

/** Elk scherm heeft een teken én woorden: de kleur alleen zegt nooit wat er aan de hand is. */
const SCHERMEN = {
  wacht: { grond: BLAUW, teken: 'kaart', regels: ['Houd je', 'kaart hier'] },
  in: { grond: GROEN, teken: 'vink', regels: ['Ingecheckt', 'Goede reis'] },
  uit: { grond: GROEN, teken: 'vink', regels: ['Uitgecheckt', 'Tot ziens'] },
  nietIn: { grond: ORANJE, teken: 'let op', regels: ['Je was niet', 'ingecheckt'] },
  bezet: { grond: ROOD, teken: 'kruis', regels: ['Wacht even', 'Er komt iemand'] },
  alarm: { grond: ROOD, teken: 'let op', regels: ['Niet', 'ingecheckt'] },
} as const;
const LICHTEN = ['pijl', 'schuinepijl', 'verboden', 'alarmlicht'] as const;
const isLicht = (naam: Beeldnaam): naam is (typeof LICHTEN)[number] => (LICHTEN as readonly Beeldnaam[]).includes(naam);

export type Schermbeeld = keyof typeof SCHERMEN;
export type Beeldnaam = Schermbeeld | (typeof LICHTEN)[number];
const NAMEN: readonly Beeldnaam[] = [...(Object.keys(SCHERMEN) as Schermbeeld[]), ...LICHTEN];

function lijn(stift: Stift, dik: number, punten: readonly (readonly [number, number])[]) {
  stift.lineWidth = dik;
  stift.beginPath();
  punten.forEach(([x, y], i) => (i === 0 ? stift.moveTo(x, y) : stift.lineTo(x, y)));
  stift.stroke();
}

function kruis(stift: Stift, x: number, y: number, half: number, dik: number) {
  lijn(stift, dik, [[x - half, y - half], [x + half, y + half]]);
  lijn(stift, dik, [[x + half, y - half], [x - half, y + half]]);
}

const TEKENS: Record<(typeof SCHERMEN)[Schermbeeld]['teken'], (stift: Stift) => void> = {
  kaart(stift) {
    stift.fillRect(88, 18, 80, 52);
    stift.fillStyle = BLAUW;
    stift.fillRect(88, 30, 80, 11);
  },
  vink: (stift) => lijn(stift, 15, [[92, 46], [118, 70], [166, 18]]),
  kruis: (stift) => kruis(stift, 128, 44, 26, 15),
  'let op'(stift) {
    stift.fillRect(120, 12, 16, 38);
    stift.fillRect(120, 58, 16, 15);
  },
};

function tekenScherm(stift: Stift, naam: Schermbeeld) {
  const { grond, teken, regels } = SCHERMEN[naam];
  stift.fillStyle = grond;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.strokeStyle = stift.fillStyle = WIT;
  TEKENS[teken](stift);
  stift.fillStyle = WIT;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  regels.forEach((regel, i) => {
    stift.font = `700 42px ${BORDLETTER}`;
    stift.fillText(regel, BREED / 2, 108 + i * 48, BREED - 14);
  });
}

function tekenLicht(stift: Stift, naam: (typeof LICHTEN)[number]) {
  const alarm = naam === 'alarmlicht';
  stift.fillStyle = alarm ? FELROOD : ZWART;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.lineCap = 'butt';
  if (naam !== 'pijl' && naam !== 'schuinepijl') {
    stift.strokeStyle = alarm ? WIT : FELROOD;
    // Het vak is breder dan hoog en het licht is vierkant; daarom tekenen we alles op die maat.
    stift.save();
    stift.scale(BREED / HOOG, 1);
    kruis(stift, HOOG / 2, HOOG / 2, 58, 34);
    stift.restore();
    return;
  }
  stift.save();
  stift.scale(BREED / HOOG, 1);
  stift.strokeStyle = '#2bff7a';
  if (naam === 'schuinepijl') {
    // Geel en schuin omlaag, naar de doorgang links van de kast.
    stift.strokeStyle = '#e6f23a';
    stift.translate(HOOG / 2, HOOG / 2);
    stift.rotate((225 * Math.PI) / 180);
    stift.translate(-HOOG / 2, -HOOG / 2);
  }
  lijn(stift, 32, [[96, 168], [96, 48]]);
  lijn(stift, 32, [[34, 98], [96, 36], [158, 98]]);
  stift.restore();
}

/** Alle schermpjes en richtinglichten van de poortjes, samen in één tekenopdracht. */
export function maakPoortbeelden() {
  const plekken: number[] = [];
  const normalen: number[] = [];
  const uvs: number[] = [];
  const standen: Beeldnaam[] = [];
  let mesh: THREE.Mesh | null = null;
  const uvVan = (naam: Beeldnaam) => {
    const i = NAMEN.indexOf(naam);
    const [a, b] = [(i + 0.004) / NAMEN.length, (i + 0.996) / NAMEN.length];
    return [a, 0, b, 0, b, 1, a, 1];
  };
  return {
    /** Vier hoeken: linksonder, rechtsonder, rechtsboven, linksboven. Geeft een nummer terug om het beeld te wisselen. */
    voeg(hoeken: readonly [Drie, Drie, Drie, Drie], naam: Beeldnaam): number {
      const [a, b, , d] = hoeken.map((hoek) => new THREE.Vector3(...hoek)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const normaal = b.sub(a).cross(d.sub(a)).normalize();
      for (const hoek of hoeken) {
        plekken.push(...hoek);
        normalen.push(normaal.x, normaal.y, normaal.z);
      }
      uvs.push(...uvVan(naam));
      return standen.push(naam) - 1;
    },
    zet(nummer: number, naam: Beeldnaam) {
      if (standen[nummer] === naam) return;
      standen[nummer] = naam;
      const uv = mesh?.geometry.getAttribute('uv') as THREE.BufferAttribute | undefined;
      if (!uv) return;
      uv.array.set(uvVan(naam), nummer * 8);
      uv.needsUpdate = true;
    },
    stand: (nummer: number): Beeldnaam => standen[nummer]!,
    bouw(): THREE.Mesh {
      const vorm = new THREE.BufferGeometry();
      vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
      vorm.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
      vorm.setAttribute('uv', new THREE.Float32BufferAttribute(standen.flatMap(uvVan), 2).setUsage(THREE.DynamicDrawUsage));
      vorm.setIndex(standen.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((hoek) => i * 4 + hoek)));
      const vel = tekenvel(BREED * NAMEN.length, HOOG, (stift) => NAMEN.forEach((naam, i) => {
        stift.save();
        stift.translate(i * BREED, 0);
        if (isLicht(naam)) tekenLicht(stift, naam);
        else tekenScherm(stift, naam);
        stift.restore();
      }));
      const map = new THREE.CanvasTexture(vel);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      mesh = new THREE.Mesh(vorm, schermmateriaal(map, 0.85));
      return mesh;
    },
  };
}

export type Poortbeelden = ReturnType<typeof maakPoortbeelden>;
