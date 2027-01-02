import * as THREE from 'three';
import { voegSamen, type Vorm } from '../station/basis/vormen';
import type { Ding } from '../omgeving/spullen/plaats';
import type { Straatfiets } from '../fiets/parkeren/straatrij';
import type { Bouw } from './bouw';
import { maakStoffen } from './stoffen';
import { Bundel, kantenVan, type Blok } from './vlakken';

/** Zo groot zijn de vakjes waarin we het gebouw opdelen. */
const VAK_M = 26;
/** Zo ver voor een vlak kijken we of daar een kamer is. */
const VOOR_M = 0.12;
const LAK = [0.5, 0, 0] as const;
const LAMP = [0.6, 0, 1] as const;
const FIETSKLEUREN = ['#1d2124', '#22324a', '#5a1f24', '#2c4636', '#3a3f45', '#8b9298', '#16181a', '#2a6f86'];

interface Ruimte { x: number; z: number; bx: number; bz: number; hoog: number; c: number; s: number }

function bord(tekst: string, kleur: string, achtergrond: string, verhouding: number) {
  const doek = document.createElement('canvas');
  doek.width = 768;
  doek.height = Math.min(768, Math.round(768 / verhouding));
  const c = doek.getContext('2d');
  if (!c) return new THREE.MeshBasicMaterial({ color: kleur });
  if (achtergrond && achtergrond !== 'transparent') {
    c.fillStyle = achtergrond;
    c.fillRect(0, 0, doek.width, doek.height);
  }
  c.font = '600 ' + Math.floor(doek.height * 0.66) + 'px Inter, system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = kleur;
  c.fillText(tekst, 384, doek.height * 0.53, 730);
  const map = new THREE.CanvasTexture(doek);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, color: '#dcdcdc', alphaTest: 0.35 });
}

/** `stuc#f3eee2` is een stof met een tint; een losse kleur is lak. */
function ontleed(kleur: string): readonly [stof: string, tint: string] {
  const op = kleur.indexOf('#');
  if (op < 0) return [kleur, '#ffffff'];
  return [kleur.slice(0, op) || 'lak', kleur.slice(op)];
}

type Blokken = readonly (Blok & { kleur: string })[];
type Vormen = readonly { vorm: Vorm; plek: readonly [number, number, number]; ry: number }[];

/** Verdeelt alles over bundels en zet die in beeld. */
function zetOp(groep: THREE.Group, blokken: Blokken, vormen: Vormen, ruimtes: readonly Ruimte[], modellen: ReadonlyMap<string, Vorm>) {
  const isBinnen = (x: number, y: number, z: number) => ruimtes.some((r) => {
    const [u, v] = [x - r.x, z - r.z];
    return y < r.hoog && Math.abs(u * r.c - v * r.s) < r.bx && Math.abs(u * r.s + v * r.c) < r.bz;
  });

  const stofVan = maakStoffen();
  const bundels = new Map<string, { bundel: Bundel; stof: string; binnen: boolean }>();
  const bundelBij = (stof: string, binnen: boolean, x: number, z: number) => {
    const sleutel = [stof, binnen, Math.floor(x / VAK_M), Math.floor(z / VAK_M)].join();
    let gevonden = bundels.get(sleutel);
    if (!gevonden) bundels.set(sleutel, (gevonden = { bundel: new Bundel(), stof, binnen }));
    return gevonden.bundel;
  };
  const verf = new THREE.Color();
  for (const { kleur, ...blok } of blokken) {
    const [stof, tint] = ontleed(kleur);
    const soort = stof === 'licht' ? 'lak' : stof;
    verf.set(stof === 'licht' ? '#fff3dc' : tint);
    for (const vlak of kantenVan(blok, soort)) {
      const { midden: m, normaal: n } = vlak;
      const binnen = isBinnen(m.x + n.x * VOOR_M, m.y + n.y * VOOR_M, m.z + n.z * VOOR_M);
      bundelBij(soort, binnen, m.x, m.z).vlak(vlak, verf, soort === 'lak' ? (stof === 'licht' ? LAMP : LAK) : undefined);
    }
  }
  for (const { vorm, plek, ry } of vormen) {
    bundelBij('lak', isBinnen(plek[0], plek[1] + 0.2, plek[2]), plek[0], plek[2]).vorm(vorm, plek, ry);
  }
  for (const model of modellen.values()) model.dispose();
  for (const { bundel, stof, binnen } of bundels.values()) {
    const mesh = new THREE.Mesh(bundel.bouw(), stofVan(stof, binnen));
    mesh.castShadow = !binnen && stof !== 'glas' && stof !== 'schaduw';
    mesh.receiveShadow = !binnen;
    if (stof === 'schaduw') mesh.renderOrder = -1;
    mesh.matrixAutoUpdate = false;
    groep.add(mesh);
  }
}

/** Maakt van losse blokken en vormen een paar grote vormen per vakje: honderden meubels kosten dan samen maar een paar tekenopdrachten. */
export function maakBouwer(groep: THREE.Group) {
  const blokken: (Blok & { kleur: string })[] = [];
  const vormen: { vorm: Vorm; plek: readonly [number, number, number]; ry: number }[] = [];
  const modellen = new Map<string, Vorm>();
  const ruimtes: Ruimte[] = [];
  const bomen: Ding[] = [];
  const fietsen: Straatfiets[] = [];
  const bouw: Bouw = {
    blok(x, y, z, w, h, d, kleur, ...[, ry = 0, rz = 0]) {
      if (!kleur.startsWith('geen')) blokken.push({ plek: [x, y, z], maat: [w, h, d], ry, rz, kleur });
    },
    tekst(x, y, z, w, h, naam, kleur, achtergrond, ry = 0) {
      const bordje = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bord(naam, kleur, achtergrond, w / h));
      bordje.position.set(x, y, z);
      bordje.rotation.y = ry;
      groep.add(bordje);
    },
    vorm(naam, maak, x, y, z, ry = 0) {
      let vorm = modellen.get(naam);
      if (!vorm) modellen.set(naam, (vorm = voegSamen(maak())));
      vormen.push({ vorm, plek: [x, y, z], ry });
    },
    boom(x, z, jong) {
      bomen.push({ soort: 'boom', x, y: 0, z, hoek: 0, hard: true, ...(jong && { jong }) });
    },
    fiets(x, z, hoek) {
      const i = fietsen.length;
      const type = i % 9 === 4 ? 'moederfiets' : i % 7 === 3 ? 'sportfiets' : 'stadsfiets';
      fietsen.push({ id: 'school-' + i, type, kleur: FIETSKLEUREN[(i * 5) % 8]!, x, y: 0, z, hoek, helling: -0.05 + (i % 5) * 0.025 });
    },
    ruimte: (x, z, breed, diep, hoog, ry = 0) =>
      void ruimtes.push({ x, z, bx: breed / 2, bz: diep / 2, hoog, c: Math.cos(ry), s: Math.sin(ry) }),
  };
  const klaar = () => zetOp(groep, blokken, vormen, ruimtes, modellen);
  return { bouw, klaar, bomen, fietsen };
}

export function ruimOp(groep: THREE.Group) {
  groep.traverse((ding) => {
    if (!(ding instanceof THREE.Mesh)) return;
    ding.geometry.dispose();
    ding.material.map?.dispose();
    ding.material.dispose();
  });
}
