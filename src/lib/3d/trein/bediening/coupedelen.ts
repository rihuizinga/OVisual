import * as THREE from 'three';
import { kleur, type Bouwer, type Kleur, type Punt3 } from '../vorm/bouwer';
import type { Coupebak, Coupeplekken, Klaptafel, Stopcontact } from './coupe';
import { plakEtiket } from './etiketten';
import { draai, groei, type Beweegdeel } from './onderdelen';

const DEKSEL = kleur('#3a3f46');
const PROP = kleur('#e6e0d2');
const TAFEL = kleur('#5f6469');
const GAT = kleur('#0c0e11');
const KAST = kleur('#23272d');
const ROOD = kleur('#c8231a');
const WIT = kleur('#dcdcd8');
const SCHERM = kleur('#8fd0ff', 0.9);
const [GROEN, UIT, AAN] = [kleur('#2bd46a', 1.1), kleur('#5a2a26'), kleur('#fff0cf', 3.2)];
const LAMP_UIT = kleur('#8d8a80');

const schijf = ([x, y, z]: Punt3, straal: number, dik: number, as: 'hoogte' | 'opzij') => {
  const vorm = new THREE.CylinderGeometry(straal, straal, dik, 12);
  return (as === 'opzij' ? vorm.rotateX(Math.PI / 2) : vorm).translate(x, y, z);
};
const wissel = (uit: Kleur, aan: Kleur) => (s: number) => (s > 0.5 ? aan : uit);

/** Klep die openzwaait, en afval dat boven de rand uitkomt als de bak voller wordt. */
function bakdelen({ punt: [x, y, z], maat: [lang, breed, hoog] }: Coupebak, naam: string): Beweegdeel[] {
  const kant = Math.sign(z);
  const top = y + hoog / 2 + 0.012;
  const scharnier: Punt3 = [x, top, z + (kant * breed) / 2];
  return [
    { sleutel: 'vast', teken: (uit) => uit.doos([x, top - 0.011, z], [lang - 0.024, breed - 0.024, 0.006], GAT) },
    {
      sleutel: `${naam}-klep`, stand: (s, zetting) => draai(scharnier, 'langs', kant * 1.1)(Math.sin(Math.PI * s), zetting),
      teken: (uit) => uit.doos([x, top, z], [lang + 0.012, breed + 0.012, 0.02], DEKSEL),
    },
    {
      // Pas bij een halfvolle bak steekt er iets uit, tegen de wand en onder de klep vandaan.
      sleutel: `${naam}-vulling`, stand: groei([x, top - 0.02, z], (s) => Math.max(0, s - 0.4) / 0.6),
      teken(uit) {
        for (const [dx, dz, tint] of [[-0.3, -0.42, PROP], [0.28, -0.4, WIT], [0, -0.5, ROOD]] as const) {
          uit.neemOver(new THREE.IcosahedronGeometry(0.034).translate(x + dx * lang, top + 0.02, z + dz * breed * kant), tint);
        }
      },
    },
  ];
}

const klaptafel = ({ scharnier, kijk }: Klaptafel, naam: string): Beweegdeel => ({
  sleutel: naam, stand: draai(scharnier, 'opzij', (kijk * Math.PI) / 2),
  teken: (uit) => uit.doos([scharnier[0], scharnier[1] + 0.13, scharnier[2]], [0.018, 0.36, 0.25], TAFEL),
});

const stopcontact = ({ punt: [x, y, z], kant, telefoon: [tx, ty, tz] }: Stopcontact, naam: string): Beweegdeel[] => [
  {
    sleutel: 'vast',
    teken(uit) {
      uit.doos([x, y, z], [0.08, 0.012, 0.08], KAST);
      uit.neemOver(schijf([x, y, z - kant * 0.004], 0.024, 0.012, 'opzij'), DEKSEL);
    },
  },
  {
    // Je telefoon ligt op de armleuning, met een snoertje.
    sleutel: naam, stand: groei([x, y - 0.03, z]),
    teken(uit: Bouwer) {
      uit.doos([x, y, z - kant * 0.02], [0.03, 0.035, 0.03], WIT);
      uit.buis([x, y, z - kant * 0.034], [tx + Math.sign(x - tx) * 0.07, ty, tz], WIT, 0.004);
      uit.doos([tx, ty, tz], [0.15, 0.075, 0.01], KAST);
      uit.doos([tx, ty + 0.006, tz], [0.136, 0.066, 0.002], SCHERM);
    },
  },
];

/** Alles in de coupés en op de balkons dat kan bewegen of aangaan. `naam` maakt de namen uniek per trein. */
export function coupedelen(plekken: Coupeplekken, naam: string): Beweegdeel[] {
  const { bakken, klaptafels, leeslampjes, stopcontacten, noodremmen, hamers, deurknoppen } = plekken;
  return [
    ...bakken.flatMap((bak, i) => bakdelen(bak, `${naam}-bak-${i}`)),
    ...klaptafels.map((tafel, i) => klaptafel(tafel, `${naam}-klaptafel-${i}`)),
    ...leeslampjes.map(({ punt }, i): Beweegdeel => ({
      sleutel: `${naam}-leeslampje-${i}`, kleur: wissel(LAMP_UIT, AAN),
      teken: (uit) => uit.neemOver(schijf(punt, 0.032, 0.014, 'hoogte'), LAMP_UIT),
    })),
    ...stopcontacten.flatMap((een, i) => stopcontact(een, `${naam}-stopcontact-${i}`)),
    ...deurknoppen.flatMap(({ punt: [x, y, z], kant, buiten }): Beweegdeel[] => {
      const uitWand = buiten ? kant : -kant;
      return [
        {
          sleutel: `${naam}-deurknop`, kleur: wissel(UIT, GROEN),
          teken: (uit) => uit.neemOver(schijf([x, y, z], 0.045, 0.02, 'opzij'), UIT),
        },
        { sleutel: 'vast', teken: (uit) => uit.neemOver(schijf([x, y, z + uitWand * 0.006], 0.032, 0.02, 'opzij'), WIT) },
      ];
    }),
    ...noodremmen.map(({ punt: [x, y, z], kant }): Beweegdeel => ({
      sleutel: 'vast',
      teken(uit) {
        uit.doos([x, y, z], [0.13, 0.03, 0.17], ROOD);
        uit.doos([x, y - 0.02, z - kant * 0.03], [0.1, 0.03, 0.03], WIT);
        plakEtiket(uit, 'noodrem', [x, y + 0.055, z - kant * 0.017], 0.12, { langs: kant > 0 ? -1 : 1 });
      },
    })),
    ...hamers.map(({ punt: [x, y, z], kant }): Beweegdeel => ({
      sleutel: 'vast',
      teken(uit) {
        uit.doos([x, y, z], [0.09, 0.014, 0.18], WIT);
        uit.doos([x, y - 0.02, z - kant * 0.018], [0.022, 0.022, 0.12], ROOD);
        uit.doos([x, y + 0.035, z - kant * 0.018], [0.07, 0.026, 0.024], ROOD);
        plakEtiket(uit, 'hamer', [x, y + 0.075, z - kant * 0.009], 0.085, { langs: kant > 0 ? -1 : 1 });
      },
    })),
  ];
}
