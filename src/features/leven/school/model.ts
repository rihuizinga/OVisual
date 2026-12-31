import { medewerkers } from './medewerkers';
import { werkplaats } from './werkplaats';
import * as T from 'three';
import { gebouw, type Bouw, type Grens } from './bouw';
import { gevel } from './gevel';
import { hal } from './hal';
import { lokalen } from './lokalen';

function patroon(steen: boolean) {
  const doek = document.createElement('canvas');
  doek.width = doek.height = 512;
  const c = doek.getContext('2d')!;
  c.fillStyle = steen ? '#b7987d' : '#9a6c45';
  c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) {
    for (let i = -1; i < 16; i++) {
      const n = Math.round(Math.sin(73 * i + 137 * j + i * j) * 13);
      c.fillStyle = steen ? 'rgb(' + (144 + n) + ',' + (80 + n) + ',' + (57 + n) + ')' :
        'rgb(' + (201 + n) + ',' + (148 + n) + ',' + (90 + n) + ')';
      c.fillRect(i * 32 + j % 2 * 16, j * 16, steen ? 30 : 32, steen ? 14 : 15);
    }
  }
  const map = new T.CanvasTexture(doek);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function bord(tekst: string, kleur: string, achtergrond: string, verhouding: number) {
  const doek = document.createElement('canvas');
  doek.width = 768;
  doek.height = Math.min(768, Math.round(768 / verhouding));
  const c = doek.getContext('2d')!;
  if (achtergrond && achtergrond !== 'transparent') {
    c.fillStyle = achtergrond;
    c.fillRect(0, 0, doek.width, doek.height);
  }
  c.font = 'bold ' + Math.floor(doek.height * 0.73) + 'px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = kleur;
  c.fillText(tekst, 384, doek.height * 0.52, 740);
  const map = new T.CanvasTexture(doek);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.35 });
}

const leeg = () => ({ pos: [] as number[], uv: [] as number[], kleur: [] as number[] });
function bundel(groep: T.Group, stof: T.Material) {
  const data = leeg();
  const kubus = new T.BoxGeometry().toNonIndexed();
  const p = kubus.getAttribute('position');
  const n = kubus.getAttribute('normal');
  const v = new T.Vector3();
  const draai = new T.Euler();
  return {
    voeg(x: number, y: number, z: number, w: number, h: number, d: number, verf: string, ry: number, rz: number) {
      const kleur = new T.Color(verf);
      draai.set(0, ry, rz, 'YXZ');
      for (let i = 0; i < p.count; i++) {
        v.set(p.getX(i) * w, p.getY(i) * h, p.getZ(i) * d).applyEuler(draai);
        data.pos.push(x + v.x, y + v.y, z + v.z);
        data.uv.push((n.getX(i) ? z + v.z : x + v.x) / 4, (n.getY(i) ? z + v.z : y + v.y) / 4);
        const licht = n.getY(i) > 0 ? 1 : 0.8 + 0.2 * Math.min(1, Math.max(0, y + v.y));
        data.kleur.push(kleur.r * licht, kleur.g * licht, kleur.b * licht);
      }
    },
    klaar() {
      kubus.dispose();
      const vorm = new T.BufferGeometry();
      vorm.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3));
      vorm.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
      vorm.setAttribute('color', new T.Float32BufferAttribute(data.kleur, 3));
      vorm.computeVertexNormals();
      groep.add(new T.Mesh(vorm, stof));
    },
  };
}

export function model(groep: T.Group, techniek: boolean) {
  const grenzen: Grens[] = [];
  const basis = bundel(groep, new T.MeshLambertMaterial({ vertexColors: true }));
  const baksteen = bundel(groep, new T.MeshLambertMaterial({ map: patroon(true), side: T.DoubleSide }));
  const hout = bundel(groep, new T.MeshLambertMaterial({ map: patroon(false) }));
  const glas = bundel(groep, new T.MeshBasicMaterial({ color: '#86bbca', opacity: 0.27, transparent: true, depthWrite: false }));
  const licht = bundel(groep, new T.MeshBasicMaterial({ color: '#fff9e6' }));
  const bouw: Bouw = {
    blok(x, y, z, w, h, d, kleur, vast = false, ry = 0, rz = 0) {
      const laag = kleur === 'baksteen' ? baksteen : kleur === 'hout' ? hout : kleur === 'glas' ? glas : kleur === 'licht' ? licht : basis;
      laag.voeg(x, y, z, w, h, d, kleur === 'dak' ? '#3d4045' : laag === basis ? kleur : '#fff', ry, rz);
      if (vast && y - h / 2 < 1.8 && y + h / 2 > 0.08) {
        grenzen.push({ x, z, bx: w / 2, bz: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
      }
    },
    tekst(x, y, z, w, h, naam, kleur, achtergrond, ry = 0) {
      const bordje = new T.Mesh(new T.PlaneGeometry(w, h), bord(naam, kleur, achtergrond, w / h));
      bordje.position.set(x, y, z);
      bordje.rotation.y = ry;
      groep.add(bordje);
    },
  };
  if (techniek) werkplaats(bouw);
  else {
    gebouw(bouw);
    gevel(bouw);
    hal(bouw);
    lokalen(bouw);
    medewerkers(bouw);
  }
  for (const laag of [basis, baksteen, hout, glas, licht]) laag.klaar();
  return grenzen;
}
