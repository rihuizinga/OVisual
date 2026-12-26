import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, type Verf } from '../basis/vormen';
import type { Deurwerk } from '../bewegend/deuren';
import type { Klokken } from '../bewegend/klokken';
import type { Schermen } from '../bewegend/schermen';
import type { Bordstuk } from '../../borden/tekenWegwijzer';
import { hangNooduitgang, hangWegwijzer, zetReclame } from '../onderdelen/bewegwijzering';
import { gewelfhoogte } from './gewelf';
import { HAL_Y, NOORD_U, POORTEN, TUSSEN_Y } from './plan';
import { balustrade } from './schil';

const GELEIDE: Verf = { kleur: '#f4f2ea', ruw: 0.75 };

/** Rij poortjes met klapdeurtjes, plus één brede doorgang, en glas eromheen. */
function poortjes(plaats: Bouwplaats, deurwerk: Deurwerk) {
  const { u, van, tot, tussen } = POORTEN;
  const aantal = Math.round((tot - van) / tussen);
  for (let i = 0; i <= aantal; i++) plaats.plaats('poortkast', van + i * tussen, HAL_Y, u, 0);
  const breedTot = tot + 1.25;
  plaats.plaats('poortkast', breedTot, HAL_Y, u, 0);
  const doorgangen = [
    ...Array.from({ length: aantal }, (_, i) => [van + i * tussen, van + (i + 1) * tussen] as const),
    [tot, breedTot] as const,
  ];
  doorgangen.forEach(([a, b], i) => {
    const half = (b - a) / 2 - 0.12;
    for (const kant of [-1, 1] as const) {
      deurwerk.voeg('boven', {
        v: kant > 0 ? a + 0.1 : b - 0.1,
        y: 0.22,
        u,
        maat: [half - 0.02, 0.92],
        graden: 180,
        soort: 'klap',
        kant,
        bereik: 1.15,
      });
    }
    const midden = (a + b) / 2;
    plaats.plek({ id: `poortje-${i + 1}`, soort: 'poortje', v: midden, u: u - 1.6, y: HAL_Y, graden: 180, vloer: 'hal' });
  });
  for (const [a, b] of [
    [-12.2, van - 0.1],
    [breedTot + 0.1, 12.2],
  ] as const)
    balustrade(
      plaats,
      [
        [a, u],
        [b, u],
      ],
      HAL_Y,
    );
  for (const kant of [-1, 1])
    balustrade(
      plaats,
      [
        [kant * 12.2, NOORD_U],
        [kant * 12.2, u],
      ],
      HAL_Y,
    );
  plaats.geluid('poortje', -0.8, 1, u, 14);
}

/** Geleidelijn over de vloer, als vier ribbels naast elkaar. */
function geleidelijn(plaats: Bouwplaats, [av, au]: readonly [number, number], [bv, bu]: readonly [number, number]) {
  const langs = Math.abs(bu - au) > Math.abs(bv - av);
  for (const x of [-0.12, -0.04, 0.04, 0.12]) {
    const [b, d] = langs ? [0.032, Math.abs(bu - au)] : [Math.abs(bv - av), 0.032];
    plaats.lak(doos([b, 0.006, d], [(av + bv) / 2 + (langs ? x : 0), HAL_Y + 0.026, (au + bu) / 2 + (langs ? 0 : x)], GELEIDE));
  }
}

function meubels(plaats: Bouwplaats) {
  for (const v of [8.6, 9.75, 10.9]) {
    plaats.plaats('kaartautomaat', v, HAL_Y, -24.62, 0);
    plaats.plek({ id: `automaat-${v}`, soort: 'kaartautomaat', v, u: -25.9, y: HAL_Y, graden: 180, vloer: 'hal' });
  }
  plaats.plaats('infozuil', -11.4, HAL_Y, -24.75, 0);
  plaats.plek({ id: 'infozuil-hal', soort: 'infozuil', v: -11.4, u: -26, y: HAL_Y, graden: 180, vloer: 'hal' });
  plaats.plaats('kaartkast', -9.6, HAL_Y, -24.7, 0);
  for (const kant of [-1, 1]) {
    plaats.plaats('incheckpaal', kant * 13.1, HAL_Y, 6.6, kant < 0 ? 270 : 90);
    plaats.plek({
      id: `incheckpaal-${kant < 0 ? 'west' : 'oost'}`,
      soort: 'incheckpaal',
      v: kant * 14,
      u: 6.6,
      y: HAL_Y,
      graden: kant < 0 ? 90 : 270,
      vloer: 'hal',
    });
  }
  const banken: [number, number, number][] = [
    [21.9, 0, 270],
    [21.9, 9, 270],
    [19.6, -21.5, 270],
    [-1.6, -31, 0],
    [1.6, -31, 180],
    [14.6, -31.5, 270],
  ];
  for (const [v, u, graden] of banken) {
    plaats.plaats('steenbank', v, HAL_Y, u, graden);
    const [nv, nu] = [Math.sin((graden * Math.PI) / 180), -Math.cos((graden * Math.PI) / 180)];
    plaats.plek({ id: `bank-${v}-${u}`, soort: 'bank', v: v + nv * 0.7, u: u + nu * 0.7, y: HAL_Y, graden, vloer: 'hal' });
  }
  for (const [v, u] of [
    [21.9, 2.3],
    [21.9, 6.6],
    [19.9, -18.6],
    [0, -31],
  ] as const)
    plaats.plaats('afvaleiland', v, HAL_Y, u, v > 15 ? 270 : 0);
  for (const [v, u, graden] of [
    [21.7, -7.8, 90],
    [20.4, -16, 90],
    [-9, 12.6, 0],
    [0, 12.6, 0],
    [9, 12.6, 0],
  ] as const)
    plaats.plaats('plantenbak', v, HAL_Y, u, graden);
  zetReclame(plaats, { laag: 'boven', v: 13.4, y: HAL_Y, u: -30.5, graden: 90 }, 1);
  zetReclame(plaats, { laag: 'boven', v: -17.4, y: HAL_Y, u: -23.1, graden: 90 }, 5);
  plaats.plaats('brandkast', -19.9, HAL_Y, 13.6, 90);
}

/** Tot hier lopen de stangen van een bord: net tussen de lamellen. */
const dak = (v: number, u: number) => gewelfhoogte(v, u) + 0.3;

const SPOREN12: Bordstuk[] = [{ spoor: '1' }, { spoor: '2' }];
const SPOREN34: Bordstuk[] = [{ spoor: '3' }, { spoor: '4' }];
const UIT: Bordstuk[] = [{ beeld: 'uitgang' }, { tekst: 'Uitgang' }];

/** Borden in de hal. Een bord met graden 0 lees je als je naar het zuiden loopt. */
function borden(plaats: Bouwplaats) {
  const treinen: Bordstuk[] = [
    { beeld: 'trein' },
    { tekst: 'Treinen', sub: 'Trains' },
    ...SPOREN12,
    ...SPOREN34,
    { ruimte: true },
    { pijl: 'rechtdoor' },
  ];
  hangWegwijzer(plaats, { laag: 'boven', v: -0.8, y: 3.3, u: -24.1, graden: 0, tot: dak(-0.8, -24.1) }, 5.4, treinen, [
    { pijl: 'links' },
    ...UIT,
    { ruimte: true },
    { beeld: 'tram' },
    { beeld: 'bus' },
    { tekst: 'Centrum' },
    { pijl: 'rechts' },
  ]);
  // Langs de vide: wie van de deuren aan de zuidkant komt loopt naar het noorden.
  const naarTrein: Bordstuk[] = [
    { pijl: 'rechtdoor' },
    { beeld: 'trein' },
    { tekst: 'Treinen', sub: 'Trains' },
    { ruimte: true },
    { beeld: 'kaartje' },
  ];
  const naarBuiten: Bordstuk[] = [{ pijl: 'rechtdoor' }, ...UIT, { ruimte: true }, { beeld: 'bus' }];
  hangWegwijzer(plaats, { laag: 'boven', v: 17.2, y: 3.3, u: 0, graden: 180, tot: dak(17.2, 0) }, 3.6, naarTrein, naarBuiten);
  hangWegwijzer(plaats, { laag: 'boven', v: -16.4, y: 3.3, u: 0, graden: 180, tot: dak(-16.4, 0) }, 3.6, naarTrein, naarBuiten);
  hangWegwijzer(
    plaats,
    { laag: 'boven', v: 17.2, y: 3.3, u: -23, graden: 0, tot: dak(17.2, -23) },
    3.4,
    [{ pijl: 'links' }, { beeld: 'tram' }, { tekst: 'Tram' }, { ruimte: true }, { tekst: 'Bus' }, { beeld: 'bus' }, { pijl: 'rechtdoor' }],
    [{ pijl: 'links' }, { beeld: 'trein' }, { tekst: 'Treinen', sub: 'Trains' }],
  );
  for (const kant of [-1, 1]) {
    hangWegwijzer(plaats, { laag: 'boven', v: kant * 15.4, y: 2.95, u: 4.2, graden: kant < 0 ? 270 : 90, tot: dak(kant * 15.4, 4.2) }, 2, [
      { pijl: 'rechtdoor' },
      { beeld: 'lift' },
      ...(kant < 0 ? SPOREN34 : SPOREN12),
    ]);
  }
  hangNooduitgang(plaats, { laag: 'boven', v: 21.4, y: 3.1, u: -4.1, graden: 270 }, 'rechtdoor', 'rechtdoor');
  hangNooduitgang(plaats, { laag: 'boven', v: 16.5, y: 3.1, u: 12, graden: 0 }, 'rechtdoor', 'rechtdoor');
  hangNooduitgang(plaats, { laag: 'boven', v: -14.6, y: 3.1, u: 12, graden: 0 }, 'rechtdoor', 'rechtdoor');
}

/** Borden op de tussenverdieping: welke trap naar welk spoor, en waar de uitgang is. */
function tussenborden(plaats: Bouwplaats, klokken: Klokken) {
  const y = TUSSEN_Y + 2.75;
  const splitsing: Bordstuk[] = [
    { pijl: 'links' },
    ...SPOREN12,
    { ruimte: true },
    { beeld: 'fiets' },
    { pijl: 'rechtdoor' },
    { ruimte: true },
    ...SPOREN34,
    { pijl: 'rechts' },
  ];
  hangWegwijzer(plaats, { laag: 'onder', v: 0, y, u: 0.6, graden: 0, voet: TUSSEN_Y }, 4.6, splitsing, [
    { ruimte: true },
    { pijl: 'rechtdoor' },
    ...UIT,
    { beeld: 'tram' },
    { beeld: 'bus' },
    { ruimte: true },
  ]);
  for (const kant of [-1, 1]) {
    const [eigen, ander] = kant < 0 ? [SPOREN34, SPOREN12] : [SPOREN12, SPOREN34];
    // Wie van het perron omhoog komt aan de noordkant loopt naar het zuiden: het midden is dan rechts (oost) of links (west).
    const pijl = kant > 0 ? 'rechts' : 'links';
    const terug = kant > 0 ? 'links' : 'rechts';
    hangWegwijzer(
      plaats,
      { laag: 'onder', v: kant * 10.2, y, u: 0.6, graden: 0, voet: TUSSEN_Y },
      3.4,
      [{ pijl }, ...UIT, { ruimte: true }, ...ander],
      [{ pijl: 'rechtdoor' }, ...eigen, { ruimte: true }],
    );
    hangWegwijzer(
      plaats,
      { laag: 'onder', v: kant * 10.2, y, u: 8.4, graden: 180, voet: TUSSEN_Y },
      3.4,
      [{ pijl: terug }, ...UIT, { ruimte: true }, ...ander],
      [{ pijl: 'rechtdoor' }, ...eigen, { ruimte: true }],
    );
  }
  klokken.hang('onder', [0, -1.42, 13.4], 0, -0.7);
  plaats.laag = 'onder';
  plaats.plaats('infozuil', -5.6, TUSSEN_Y, 13.9, 0);
  plaats.plaats('afvaleiland', 5.4, TUSSEN_Y, 14.2, 0);
  plaats.plaats('leunbeugel', 0, TUSSEN_Y, 14.3, 0);
  for (const kant of [-1, 1]) {
    plaats.plaats('steenbank', kant * 3.4, TUSSEN_Y, 7.2, 0);
    plaats.plaats('steenbank', kant * 3.4, TUSSEN_Y, 8.1, 180);
    plaats.plaats('plantenbak', kant * 5.9, TUSSEN_Y, 7.65, 90);
    plaats.plaats('leunbeugel', kant * 12.4, TUSSEN_Y, 8.2, kant < 0 ? 90 : 270);
  }
  for (const v of [-6, 6]) plaats.plaats('plafondoog', v, -0.72, 13.4, 0);
}

export function richtHalIn(plaats: Bouwplaats, schermen: Schermen, klokken: Klokken, deurwerk: Deurwerk) {
  plaats.laag = 'boven';
  poortjes(plaats, deurwerk);
  meubels(plaats);
  geleidelijn(plaats, [17.8, 12.4], [17.8, -27.4]);
  geleidelijn(plaats, [17.8, -27.4], [6.7, -27.4]);
  geleidelijn(plaats, [6.7, -27.4], [6.7, -16.4]);
  geleidelijn(plaats, [22.4, -4.1], [17.8, -4.1]);
  borden(plaats);
  schermen.halbord('boven', [-9.4, HAL_Y, -31], 0);
  plaats.hindernis(rechthoek(-11, -31.2, -7.8, -30.8), HAL_Y, 4.2);
  plaats.plek({ id: 'vertrekbord-hal', soort: 'vertrekbord', v: -9.4, u: -34.5, y: HAL_Y, graden: 180, vloer: 'hal' });
  schermen.halbord('boven', [16.9, HAL_Y, -15.5], 0);
  plaats.hindernis(rechthoek(15.3, -15.7, 18.5, -15.3), HAL_Y, 4.2);
  plaats.plek({ id: 'vertrekbord-oost', soort: 'vertrekbord', v: 16.9, u: -12, y: HAL_Y, graden: 0, vloer: 'hal' });
  klokken.hang('boven', [6, 4.1, -27.5], 0, dak(6, -27.5));
  klokken.hang('boven', [-17, 4.1, 2], 0, dak(-17, 2));
  plaats.geluid('hal', 0, 4, -10, 40);
  schermen.halbord('onder', [0, TUSSEN_Y, 7.65], 0);
  plaats.hindernis(rechthoek(-1.6, 7.45, 1.6, 7.85), TUSSEN_Y, TUSSEN_Y + 4.2);
  plaats.plek({ id: 'vertrekbord-tussen', soort: 'vertrekbord', v: 0, u: 5, y: TUSSEN_Y, graden: 180, vloer: 'tussen' });
  tussenborden(plaats, klokken);
  plaats.laag = 'boven';
}
