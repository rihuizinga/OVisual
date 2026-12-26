import * as THREE from 'three';
import { kleur, type Punt3 } from '../vorm/bouwer';
import { maakDeel, type Buiging } from '../vorm/materialen';
import type { Cabine } from './cabine';
import { maakOnderdelen, type Beweegdeel, type Stand } from './onderdelen';
import type { Standen } from './standen';

const WATER = kleur('#dcecf2');
const NAT = kleur('#eef6f8');

/** Zoveel druppels spatten op in de wasbak. */
const DRUPPELS = 7;
const aan = (s: number) => (s <= 0 ? 0 : Math.min(1, s * 14, (1 - s) * 14));

/** Een dun straaltje dat een beetje trilt, met kringen en spatten waar het neerkomt. */
function kraanwater([x, y, z]: Punt3, sleutel: string): Beweegdeel[] {
  const [begin, val] = [y - 0.04, 0.178];
  const bodem = begin - val;
  const rond = (vorm: THREE.BufferGeometry, hoog: number) => vorm.translate(x, hoog, z);
  const trilt: Stand = (s, zetting) => {
    const [open, golf] = [aan(s), 1 + 0.16 * Math.sin(s * 310)];
    zetting.makeScale(open * golf, open, open / golf).setPosition(x * (1 - open * golf), begin * (1 - open), z * (1 - open / golf));
  };
  const kring = (tel: number): Stand => (s, zetting) => {
    const wijd = aan(s) * (0.4 + 0.6 * ((s * 9 + tel / 2) % 1));
    zetting.makeScale(wijd, 1, wijd).setPosition(x * (1 - wijd), 0, z * (1 - wijd));
  };
  return [
    {
      sleutel, stand: trilt,
      teken: (uit) => uit.neemOver(rond(new THREE.CylinderGeometry(0.0075, 0.0045, val, 12, 6, true), begin - val / 2), WATER),
    },
    ...[0, 1].map((tel): Beweegdeel => ({
      sleutel, stand: kring(tel),
      teken(uit) {
        const ring = new THREE.TorusGeometry(0.052, 0.003, 6, 28).rotateX(Math.PI / 2).scale(1, 0.6, 0.86);
        uit.neemOver(rond(ring, bodem + 0.006), NAT);
      },
    })),
    ...Array.from({ length: DRUPPELS }, (_, i): Beweegdeel => {
      const hoek = i * 2.4;
      return {
        sleutel,
        stand(s, zetting) {
          const t = (s * 13 + i / DRUPPELS) % 1;
          const [maat, ver, hoog] = [aan(s) * (1 - t * 0.6), 0.015 + 0.055 * t, 0.16 * t * (1 - t)];
          zetting.makeScale(maat, maat, maat)
            .setPosition(x * (1 - maat) + Math.cos(hoek) * ver, bodem * (1 - maat) + hoog, z * (1 - maat) + Math.sin(hoek) * ver * 0.8);
        },
        teken: (uit) => uit.neemOver(rond(new THREE.SphereGeometry(0.0042, 8, 6), bodem), NAT),
      };
    }),
  ];
}

/** Water dat ronddraait in de pot, stijgt en wordt weggezogen. */
function spoelwater({ pot, plek }: Cabine, sleutel: string): Beweegdeel[] {
  const [x, y, z] = plek(pot.langs, 0.18, pot.opzij);
  const hoogte = (s: number) => (s <= 0 ? 0 : Math.sin(Math.PI * Math.min(1, s * 1.15)));
  const draait = (wijd: number, tempo: number): Stand => (s, zetting) => {
    const [h, tussen] = [hoogte(s), new THREE.Matrix4()];
    const maat = h > 0 ? 0.45 + 0.55 * h : 0;
    zetting.makeRotationY(s * tempo).multiply(tussen.makeScale(maat * wijd, maat, maat * wijd)).setPosition(x, y + 0.12 * h, z);
    zetting.multiply(tussen.makeTranslation(-x, -y, -z));
  };
  return [
    {
      sleutel, stand: draait(1, 26),
      teken: (uit) => uit.neemOver(new THREE.CylinderGeometry(0.115, 0.05, 0.05, 24, 1).scale(1.12, 1, 1).translate(x, y, z), WATER),
    },
    {
      sleutel, stand: draait(0.9, 40),
      teken(uit) {
        for (let i = 0; i < 3; i++) {
          const boog = new THREE.TorusGeometry(0.03 + i * 0.03, 0.004, 5, 14, 2.6).rotateX(Math.PI / 2).rotateY(i * 2.1);
          uit.neemOver(boog.translate(x, y + 0.027, z), NAT);
        }
      },
    },
  ];
}

const waterdelen = (cabine: Cabine, naam: string) =>
  [...kraanwater(cabine.kraan, `${naam}-kraan`), ...spoelwater(cabine, `${naam}-spoelen`)];

/** Al het stromende water in de trein. Alleen een tekenopdracht zolang er ergens iets loopt. */
export function bouwWater(cabines: readonly Cabine[], naamVan: (nummer: number) => string, standen: Standen, buiging: Buiging) {
  const delen = maakOnderdelen(cabines.flatMap((cabine, i) => waterdelen(cabine, naamVan(i))), standen);
  const verf = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.05, emissive: '#dfeef2', emissiveIntensity: 0.14,
    envMapIntensity: 1, side: THREE.DoubleSide,
  });
  const beeld = maakDeel(delen.vorm, verf, buiging);
  beeld.renderOrder = 1;
  const loopt = () => cabines.some((_, i) => standen.loopt(`${naamVan(i)}-kraan`) || standen.loopt(`${naamVan(i)}-spoelen`));
  return {
    beeld,
    /** `dichtbij` is of de speler in de buurt is; van veraf zie je geen water. */
    werkBij(sleutels: readonly string[], dichtbij: boolean) {
      delen.werkBij(sleutels);
      beeld.visible = dichtbij && loopt();
    },
  };
}
