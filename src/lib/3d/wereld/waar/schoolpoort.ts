import * as T from 'three';
import { schoolpunten } from '@/lib/leven/scholen';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Plaats, Stand } from '../typen';

function maakDeur(naam: string, plek: Stand, anker: T.Group) {
  const groep = new T.Group();
  groep.position.set(plek.x, plek.y, plek.z);
  groep.rotation.y = plek.hoek;
  const geel = new T.MeshBasicMaterial({ color: 0xffcc33 });
  const blauw = new T.MeshBasicMaterial({ color: 0x0d1b4c });
  const balk = (x: number, y: number, b: number, h: number, d: number, mat: T.MeshBasicMaterial) => {
    const deel = new T.Mesh(new T.BoxGeometry(b, h, d), mat);
    deel.position.set(x, y, 0);
    groep.add(deel);
  };
  for (const kant of [-1, 1]) {
    balk(kant * 1.65, 1.5, .2, 3, .32, blauw);
    balk(kant * 1.53, 1.5, .06, 3, .33, geel);
  }
  balk(0, .04, 3.2, .035, 1.2, geel);
  balk(0, 3, 3.8, .86, .36, blauw);
  const doek = document.createElement('canvas');
  doek.width = 768;
  doek.height = 160;
  const c = doek.getContext('2d');
  if (c) {
    c.textAlign = 'center';
    c.font = 'bold 42px system-ui';
    c.fillStyle = '#ffcc33';
    c.fillText('STANISLASCOLLEGE', 384, 55);
    c.font = 'bold 62px system-ui';
    c.fillStyle = '#fff';
    c.fillText(naam, 384, 130, 730);
    const kaart = new T.CanvasTexture(doek);
    kaart.colorSpace = T.SRGBColorSpace;
    const tekst = new T.MeshBasicMaterial({ map: kaart, transparent: true });
    for (const kant of [-1, 1]) {
      const bord = new T.Mesh(new T.PlaneGeometry(3.76, .8), tekst);
      bord.position.set(0, 3, kant * .19);
      bord.rotation.y = kant < 0 ? Math.PI : 0;
      groep.add(bord);
    }
  }
  anker.add(groep);
  return () => {
    anker.remove(groep);
    const materialen = new Set<T.MeshBasicMaterial>();
    for (const deel of groep.children) if (deel instanceof T.Mesh) {
      deel.geometry.dispose();
      materialen.add(deel.material);
    }
    for (const mat of materialen) {
      mat.map?.dispose();
      mat.dispose();
    }
  };
}

type Stad = Pick<Stationsplaats, 'code' | 'midden' | 'straat' | 'grond'>;

export function maakSchoolpoorten(station: Stad, anker: T.Group) {
  const scholen = station.code === 'DT' ? schoolpunten(station.midden) : [];
  const deuren = new Map<string, Stand>();
  const weg: (() => void)[] = [];
  let doel: Stand | null = null;
  let volgende = 0;
  let binnen = false;
  return {
    doel: () => doel,
    opruimen: () => weg.splice(0).forEach(los => los()),
    ververs(ik: Plaats, lopen: boolean) {
      doel = null;
      for (const school of scholen) {
        const { x, z, letter, kort } = school;
        const ver = Math.hypot(x - ik.x, z - ik.z);
        if (ver > 135) continue;
        let deur = deuren.get(letter);
        if (!deur && station.straat.ligt() && performance.now() >= volgende) {
          volgende = performance.now() + 1000;
          for (const kant of [1, .5, 0]) {
            const a = x + kant * (letter === 'K' ? 30 : 12);
            const b = z + kant * (letter === 'K' ? 42 : 12);
            const p = station.straat.landing({ x: a, y: station.grond(a, b), z: b });
            if (!p || Math.hypot(p.x - x, p.z - z) > 72) continue;
            deur = { ...p, hoek: Math.atan2(p.x - x, p.z - z) };
            deuren.set(letter, deur);
            weg.push(maakDeur(kort, deur, anker));
            break;
          }
        }
        if (!lopen) return null;
        if (!deur) return ver < 55 ? letter + ':open' : null;
        const afstand = Math.hypot(ik.x - deur.x, ik.z - deur.z);
        if (afstand > 2.4) binnen = false;
        if (afstand < 1.1 && Math.abs(ik.y - deur.y) < 2) binnen = true;
        if (ver > 85 && afstand > 45) return null;
        doel = deur;
        return letter + (binnen ? ':binnen' : afstand < 4 ? ':open' : ':loop');
      }
      binnen = false;
      return null;
    },
  };
}
