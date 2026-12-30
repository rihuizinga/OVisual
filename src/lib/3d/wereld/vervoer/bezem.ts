import * as THREE from 'three';
import type { Personagehouding } from '@/lib/3d/personage/beweging/hand/drager';
import { buis, stang, voegSamen, type Drie, type Verf } from '@/lib/3d/station/basis/vormen';
import { klem, kortsteDraai } from '@/lib/rekenen/getal';

const HOUT: Verf = { kleur: '#6b4424', ruw: 0.55 };
const STRO: Verf = { kleur: '#c39a4e', ruw: 0.95 };
const DONKER_STRO: Verf = { kleur: '#94703a', ruw: 0.95 };
const BAND: Verf = { kleur: '#3a2416', ruw: 0.7 };

/** De steel, van achter naar voren: licht gebogen, met de neus iets omhoog. Meters vanaf je voeten; vooruit is min z. */
const STEEL: readonly Drie[] = [[0, 0.8, 0.62], [0, 0.82, 0.1], [0, 0.86, -0.45], [0, 0.95, -0.95], [0, 1.02, -1.2]];
const [ZADEL, HAND, VOET]: [Drie, Drie, Drie] = [[0, 0.84, 0.06], [0.05, 0.9, -0.42], [0.13, 0.36, 0.36]];
/** Takjes in kringen rond de steel. */
const KRINGEN = [{ straal: 0.03, aantal: 6 }, { straal: 0.065, aantal: 11 }, { straal: 0.095, aantal: 15 }] as const;

/** Opstappen en neerzetten: zo lang duurt het tot de bezem er is, of weer weg. */
const VERSCHIJN_S = 0.35;
/** Zo ver helt hij in een bocht en bij het stijgen, in radialen. */
const [HEL, STEIL] = [0.5, 0.4];
const SOEPEL = 5;

function maakBezem() {
  const steel = STEEL.slice(1).map((punt, i) => stang(STEEL[i]!, punt, 0.021, HOUT, 8));
  const takken = KRINGEN.flatMap(({ straal, aantal }, kring) => Array.from({ length: aantal }, (_, i) => {
    const hoek = (i / aantal + kring * 0.13) * Math.PI * 2;
    const [dx, dy] = [Math.cos(hoek), Math.sin(hoek)];
    const lang = 1.18 + 0.07 * Math.sin(i * 5.3 + kring);
    const midden: Drie = [dx * straal * 1.5, 0.79 + dy * straal * 1.5, 0.82];
    const stijl = (i + kring) % 3 ? STRO : DONKER_STRO;
    return [
      stang([dx * 0.024, 0.8 + dy * 0.024, 0.52], midden, 0.011, stijl, 5),
      stang(midden, [dx * straal * 1.15, 0.77 + dy * straal * 1.15, lang], 0.009, stijl, 5),
    ];
  }).flat());
  const banden = [0.55, 0.6].map((z) => buis(0.045, 0.03, [0, 0, 0], BAND, 12).rotateX(Math.PI / 2).translate(0, 0.8, z));
  const steunen = [-1, 1].map((kant) => stang([0, 0.81, 0.3], [kant * VOET[0], VOET[1] - 0.02, VOET[2]], 0.008, BAND));
  return voegSamen([...steel, ...takken, ...banden, ...steunen]);
}

/** Je vliegt op een bezem: je zit erop en houdt de steel vast. De houding komt van het fietsen, want die weet al hoe je iets vastpakt. */
export function maakVliegbezem() {
  const beeld = new THREE.Mesh(maakBezem(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  beeld.rotation.order = 'YXZ';
  beeld.castShadow = true;
  beeld.visible = false;
  const [vorige, punt] = [{ y: 0, hoek: 0 }, new THREE.Vector3()];
  let [maat, helling, stijging] = [0, 0, 0];
  const plek = ([x, y, z]: Drie) => {
    const { x: a, y: b, z: c } = punt.set(x, y, z).applyMatrix4(beeld.matrixWorld);
    return { x: a, y: b, z: c };
  };

  function helOver({ y, hoek }: Personagehouding, sec: number) {
    const soepel = sec > 0 ? 1 - Math.exp(-sec * SOEPEL) : 0;
    const bocht = sec > 0 ? kortsteDraai(hoek - vorige.hoek) / sec : 0;
    const klim = sec > 0 ? (y - vorige.y) / sec : 0;
    helling += (klem(bocht * 0.25, -HEL, HEL) - helling) * soepel;
    stijging += (klem(klim * 0.03, -STEIL, STEIL) - stijging) * soepel;
  }

  return {
    beeld,
    /** Zet de bezem onder je en geeft je houding erop. Vlieg je niet, dan verdwijnt hij en blijft je houding zoals die was. */
    ververs(houding: Personagehouding, sec: number, zichtbaar: boolean): Personagehouding {
      const vliegt = houding.gebaar === 'vliegen';
      maat = klem(maat + (vliegt ? sec : -sec) / VERSCHIJN_S, 0, 1);
      beeld.visible = zichtbaar && maat > 0;
      if (vliegt) helOver(houding, sec);
      Object.assign(vorige, { y: houding.y, hoek: houding.hoek });
      if (!vliegt && maat === 0) return houding;
      beeld.position.set(houding.x, houding.y, houding.z);
      beeld.rotation.set(stijging, -houding.hoek, -helling);
      beeld.scale.setScalar(1);
      beeld.updateMatrixWorld(true);
      if (!vliegt) {
        beeld.scale.setScalar(Math.max(0.01, maat));
        return houding;
      }
      const [links, rechts] = [([x, y, z]: Drie) => plek([-x, y, z]), plek];
      const greep = {
        // De ene hand voor de andere, zoals je een steel vastpakt.
        handen: [links([HAND[0], HAND[1] + 0.02, HAND[2] - 0.12]), rechts(HAND)] as const,
        voeten: [links(VOET), rechts(VOET)] as const,
        zadel: plek(ZADEL), hoek: houding.hoek, helling, stijging,
      };
      return { ...houding, gebaar: 'fietsen', fiets: { greep } };
    },
    opruimen() {
      beeld.geometry.dispose();
      beeld.material.dispose();
    },
  };
}
