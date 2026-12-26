import * as THREE from 'three';
import { kleur, stof, type Bouwer, type Kleur, type Punt3 } from '../vorm/bouwer';
import { DEUR_HOOG, type Cabine } from './cabine';
import { plakEtiket, plakPicto, plakTafereel, plakToiletbord } from './etiketten';
import { draaivorm, KERAMIEK, RUBBER, STAAL, staaf } from './sanitair';
import { alsWaar, draai, groei, schuif, vouw, type Beweegdeel } from './onderdelen';

const DEUR = stof('#c2c1ba', 0, 0.3);
const BLAUW = kleur('#12358f');
const WIT = kleur('#dcdcd8');
const DONKER = kleur('#2b3034');
const SCHUIM = kleur('#ffffff', 1.3);
const PAPIER = kleur('#fbfaf6', 1.1);
const ROOD = kleur('#c8231a');
const GROEN = kleur('#2bd46a', 2);
const RODELAMP = kleur('#ff3b2a', 2);

const cilinder = ([x, y, z]: Punt3, straal: number, hoog: number, as: 'langs' | 'hoogte' | 'opzij') => {
  const vorm = new THREE.CylinderGeometry(straal, straal, hoog, 28);
  if (as === 'langs') vorm.rotateZ(Math.PI / 2);
  if (as === 'opzij') vorm.rotateX(Math.PI / 2);
  return vorm.translate(x, y, z);
};

const meng = (a: Kleur, b: Kleur) => (s: number): Kleur =>
  [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];

/** Het deurblad: rubber langs de randen, een stalen schopplaat en aan beide kanten een lange greep. */
function tekenDeurblad(uit: Bouwer, { deur, wand, vloer, ruim }: Cabine) {
  const [midden, z, breed] = [(deur.van + deur.tot) / 2, wand - 0.052, deur.breed + 0.04];
  uit.doos([midden, vloer + DEUR_HOOG / 2 + 0.01, z], [breed, 0.035, DEUR_HOOG], DEUR);
  for (const kant of [-1, 1]) {
    uit.doos([midden + (kant * breed) / 2, vloer + DEUR_HOOG / 2 + 0.01, z], [0.014, 0.041, DEUR_HOOG], RUBBER);
    const vlak = z + kant * 0.019;
    uit.doos([midden, vloer + 0.14, vlak], [breed - 0.05, 0.004, 0.22], STAAL);
    uit.doos([midden, vloer + 1.34, vlak], [breed - 0.03, 0.002, 0.012], BLAUW);
    const [greep, uiteinden] = [z + kant * 0.052, [vloer + 0.86, vloer + 1.24]] as const;
    uit.neemOver(staaf([deur.van + 0.09, uiteinden[0], greep], [deur.van + 0.09, uiteinden[1], greep], 0.012), STAAL);
    for (const y of uiteinden) uit.neemOver(staaf([deur.van + 0.09, y, z], [deur.van + 0.09, y, greep], 0.01), STAAL);
  }
  const bord = z - 0.021;
  // Met een stoel kun je alleen in een ruim toilet terecht.
  const naast = ruim ? 0.11 : 0;
  plakToiletbord(uit, [midden + naast, vloer + 1.6, bord], 0.2);
  if (ruim) plakPicto(uit, 'rolstoel', [midden - naast, vloer + 1.6, bord], 0.2, { langs: -1 });
}

/** Een helft van een vouwdeur: smal, in de wand, met de greep op de helft die het eerst beweegt. */
function tekenVouwblad(uit: Bouwer, { deur, wand, vloer }: Cabine, tweede: boolean) {
  const breed = deur.breed / 2;
  const [midden, y] = [deur.tot - breed * (tweede ? 1.5 : 0.5), vloer + DEUR_HOOG / 2 + 0.01];
  uit.doos([midden, y, wand], [breed - 0.008, 0.026, DEUR_HOOG - 0.03], DEUR);
  for (const kant of [-1, 1]) {
    uit.doos([midden + kant * (breed / 2 - 0.006), y, wand], [0.012, 0.03, DEUR_HOOG - 0.03], RUBBER);
    uit.doos([midden, vloer + 0.14, wand + kant * 0.014], [breed - 0.04, 0.004, 0.22], STAAL);
    if (tweede) uit.doos([midden - breed / 2 + 0.05, vloer + 1.05, wand + kant * 0.024], [0.02, 0.022, 0.3], STAAL);
  }
  if (tweede) plakToiletbord(uit, [midden, vloer + 1.6, wand - 0.017], 0.2);
}

/** De deur zelf: één blad dat wegschuift, of twee helften die naar binnen vouwen. */
function bladen(cabine: Cabine, sleutel: string): Beweegdeel[] {
  const { deur, wand, vloer } = cabine;
  if (!deur.vouwt) return [{ sleutel, stand: schuif(deur.breed, 0, 0), teken: (uit) => tekenDeurblad(uit, cabine) }];
  return [false, true].map((tweede) => ({
    sleutel, stand: vouw([deur.tot - 0.02, vloer, wand], deur.breed / 2, tweede), teken: (uit) => tekenVouwblad(uit, cabine, tweede),
  }));
}

/** De deur met het toiletbordje, en erboven "Vrij" of "Bezet". */
function deurdelen(cabine: Cabine, sleutel: (deel: string) => string): Beweegdeel[] {
  const { deur, wand, vloer, bijKnoppen } = cabine;
  const midden = (deur.van + deur.tot) / 2;
  const knop = (hoog: number, binnen: boolean, straal: number, tint: Kleur, uit: Bouwer) => {
    const dik = straal < 0.04 ? 0.032 : 0.02;
    const [x, y, kz] = bijKnoppen(hoog, binnen);
    uit.neemOver(cilinder([x, y, kz + (binnen ? 0.01 : -0.01)], straal, dik, 'opzij'), tint);
  };
  return [
    ...bladen(cabine, sleutel('deur')),
    ...(['vrij', 'bezet'] as const).map((naam): Beweegdeel => ({
      sleutel: sleutel('slot'), stand: alsWaar((s) => (s > 0.5) === (naam === 'bezet')),
      teken: (uit) => plakEtiket(uit, naam, [midden, vloer + DEUR_HOOG + 0.1, wand - 0.082], Math.min(0.4, deur.breed),
        { langs: -1 }, 1.4),
    })),
    // Ring om de knop: groen is vrij, rood is bezet.
    { sleutel: sleutel('slot'), kleur: meng(GROEN, RODELAMP), teken: (uit) => knop(1.02, false, 0.05, GROEN, uit) },
    { sleutel: sleutel('slot'), kleur: meng(GROEN, RODELAMP), teken: (uit) => knop(1.12, true, 0.05, GROEN, uit) },
    { sleutel: 'vast', teken: (uit) => knop(1.02, false, 0.036, STAAL, uit) },
    { sleutel: 'vast', teken: (uit) => knop(1.12, true, 0.036, STAAL, uit) },
    {
      // Draaiknop: ligt dwars als het slot erop zit.
      sleutel: sleutel('slot'), stand: draai(bijKnoppen(0.92, true), 'opzij', Math.PI / 2),
      teken(uit) {
        const [x, y, kz] = bijKnoppen(0.92, true);
        uit.neemOver(cilinder([x, y, kz + 0.008], 0.04, 0.016, 'opzij'), STAAL);
        uit.doos([x, y, kz + 0.024], [0.018, 0.02, 0.07], ROOD);
      },
    },
    {
      sleutel: 'vast',
      teken(uit) {
        const [x, , kz] = bijKnoppen(1, true);
        plakEtiket(uit, 'deur', [x, vloer + 1.2, kz + 0.012], 0.11, { langs: 1 });
        plakEtiket(uit, 'slot', [x, vloer + 0.84, kz + 0.012], 0.11, { langs: 1 });
        const [bx, , bz] = bijKnoppen(1, false);
        plakEtiket(uit, 'deur', [bx, vloer + 1.12, bz - 0.012], 0.11, { langs: -1 });
      },
    },
  ];
}

function potdelen({ pot, plek, spoelknop, alarm, papier }: Cabine, sleutel: (deel: string) => string): Beweegdeel[] {
  const scharnier = plek(pot.langs + 0.24, 0.44, pot.opzij);
  const [px, py, pz] = papier;
  return [
    {
      sleutel: sleutel('deksel'), stand: draai(scharnier, 'opzij', -Math.PI * 0.54),
      teken(uit) {
        const bol = [[0.001, 0.02], [0.1, 0.018], [0.18, 0.01], [0.203, -0.003], [0.2, -0.012], [0.17, -0.008], [0.001, -0.004]] as const;
        uit.neemOver(draaivorm(bol, plek(pot.langs, 0.445, pot.opzij), 1.22), KERAMIEK);
      },
    },
    {
      sleutel: sleutel('spoelen'), stand: (s, zetting) => zetting.makeTranslation(s > 0 && s < 0.2 ? 0.008 : 0, 0, 0),
      teken: (uit) => uit.neemOver(cilinder(spoelknop, 0.035, 0.03, 'langs'), DONKER),
    },
    {
      sleutel: sleutel('alarmknop'), kleur: (s) => (s > 0 ? RODELAMP : ROOD),
      teken: (uit) => uit.neemOver(cilinder(alarm, 0.032, 0.03, 'langs'), ROOD),
    },
    { sleutel: 'vast', teken: (uit) => plakEtiket(uit, 'alarm', [alarm[0] - 0.007, alarm[1] + 0.06, alarm[2]], 0.11, { opzij: 1 }) },
    {
      // De rol wordt dunner naarmate er minder papier is.
      sleutel: sleutel('rol'),
      stand(s, zetting) {
        const dik = 1 - 0.62 * s;
        zetting.makeScale(1, dik, dik).setPosition(0, py * (1 - dik), pz * (1 - dik));
      },
      teken: (uit) => uit.neemOver(cilinder(papier, 0.055, 0.11, 'langs'), PAPIER),
    },
    {
      // Strook papier: rolt af, scheurt en valt weg.
      sleutel: sleutel('papier'), stand: groei([px, py, pz - 0.05], (s) => 0.12 + (s < 0.85 ? s : 0) * 1.6),
      teken: (uit) => uit.vlak(
        [px - 0.05, py - 0.2, pz - 0.054], [px + 0.05, py - 0.2, pz - 0.054],
        [px + 0.05, py, pz - 0.05], [px - 0.05, py, pz - 0.05], PAPIER,
      ),
    },
  ];
}

function wasdelen({ kraan, zeep, droger, bak }: Cabine, sleutel: (deel: string) => string): Beweegdeel[] {
  const drup: Punt3 = [zeep[0], zeep[1] - 0.06, zeep[2] - 0.02];
  const klep: Punt3 = [bak[0], bak[1] + 0.175, bak[2] + 0.075];
  const bodem: Punt3 = [bak[0], bak[1] - 0.15, bak[2]];
  return [
    {
      sleutel: sleutel('kraan'), kleur: (s) => (s > 0 ? GROEN : ROOD),
      teken: (uit) => uit.doos([kraan[0], kraan[1] + 0.015, kraan[2] + 0.004], [0.01, 0.01, 0.004], ROOD),
    },
    {
      sleutel: sleutel('zeep'),
      stand(s, zetting) {
        const maat = s > 0 ? 1 : 0;
        zetting.makeScale(maat, maat, maat).setPosition(drup[0] * (1 - maat), drup[1] * (1 - maat) - 0.24 * s * s, drup[2] * (1 - maat));
      },
      teken: (uit) => uit.neemOver(new THREE.SphereGeometry(0.02, 10, 8).translate(...(drup as [number, number, number])), SCHUIM),
    },
    {
      sleutel: sleutel('droger'), kleur: (s) => (s > 0 ? kleur('#58b8ff', 2.6) : kleur('#33424d')),
      teken: (uit) => uit.doos([droger[0], droger[1] - 0.03, droger[2] - 0.076], [0.12, 0.006, 0.012], WIT),
    },
    {
      sleutel: sleutel('klep'), stand: (s, zetting) => draai(klep, 'langs', 1.2)(Math.sin(Math.PI * s), zetting),
      teken: (uit) => uit.doos([bak[0], bak[1] + 0.179, bak[2]], [0.2, 0.125, 0.01], DONKER),
    },
    {
      // Proppen papier die steeds hoger komen; een volle bak duwt de klep niet op, maar zie je boven de rand.
      sleutel: sleutel('vulling'), stand: groei(bodem),
      teken(uit) {
        uit.doos([bak[0], bak[1] + 0.02, bak[2]], [0.19, 0.12, 0.34], PAPIER);
        for (const [dx, dz] of [[-0.05, 0.02], [0.04, -0.02], [0, 0.03]] as const) {
          uit.neemOver(new THREE.IcosahedronGeometry(0.036).translate(bak[0] + dx, bak[1] + 0.2, bak[2] + dz), PAPIER);
        }
      },
    },
  ];
}

/** Pictogrammen bij wat je kunt gebruiken, en een rustig tafereel op de lege wand. */
function stickers({ zeep, droger, bak, was, spoelknop, tot, van, wand, pot, ruim, vloer, opWand }: Cabine): Beweegdeel {
  const [lees, dwars] = [{ langs: 1 }, { opzij: 1 }] as const;
  return {
    sleutel: 'vast',
    teken(uit) {
      plakPicto(uit, 'zeep', [zeep[0], zeep[1] + 0.09, zeep[2] - 0.046], 0.055, lees);
      plakPicto(uit, 'kraan', opWand(was, 1.13, 0.008), 0.07, lees);
      plakPicto(uit, 'droger', [droger[0], droger[1] + 0.06, droger[2] - 0.076], 0.07, lees);
      plakPicto(uit, 'afval', [bak[0], bak[1] + 0.06, bak[2] - 0.081], 0.07, lees);
      plakPicto(uit, 'spoelen', [tot - 0.026, spoelknop[1] + 0.13, spoelknop[2]], 0.08, dwars);
      const midden = ruim ? pot.opzij : (wand + 1.24) / 2;
      plakTafereel(uit, [tot - 0.016, vloer + 1.58, midden], Math.min(1, 1.2 - wand - 0.08), dwars);
      if (!ruim) plakTafereel(uit, [van + 0.016, vloer + 1.58, midden], 1.2 - wand - 0.08, { opzij: -1 });
    },
  };
}

/** Alles in een toilet dat kan bewegen of aangaan. */
export function toiletdelen(cabine: Cabine, sleutel: (deel: string) => string): Beweegdeel[] {
  const { van, tot, boven, wand, ruim, tafel } = cabine;
  const midden = (wand + 1.2) / 2;
  const licht: Beweegdeel = {
    sleutel: sleutel('licht'), kleur: meng(kleur('#fff3dd', 0.5), kleur('#fff3dd', 2.6)),
    teken: (uit) => uit.doos([(van + tot) / 2, boven - 0.012, midden], [(tot - van) * 0.6, 0.16, 0.012], WIT),
  };
  const verschoontafel: Beweegdeel = {
    // Hangt aan de wand en klapt naar beneden tot hij vlak ligt.
    sleutel: sleutel('verschoontafel'), stand: draai(tafel, 'opzij', -Math.PI / 2),
    teken(uit) {
      const [x, y, z] = tafel;
      uit.doos([x, y + 0.27, z], [0.05, 0.62, 0.54], WIT);
      uit.doos([x - 0.027, y + 0.27, z], [0.004, 0.5, 0.44], kleur('#9fc3dd'));
      uit.doos([x + 0.028, y + 0.27, z], [0.006, 0.3, 0.06], BLAUW);
    },
  };
  const alles = [
    ...deurdelen(cabine, sleutel), stickers(cabine), ...potdelen(cabine, sleutel), ...wasdelen(cabine, sleutel), licht,
    ...(ruim ? [verschoontafel] : []),
  ];
  // In het toilet komt geen zon.
  return alles.map((deel): Beweegdeel => ({
    ...deel,
    teken(uit) {
      uit.beschut = 1;
      deel.teken(uit);
      uit.beschut = 0;
    },
  }));
}
