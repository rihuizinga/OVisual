import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, stang, type Verf } from '../basis/vormen';
import { hangWegwijzer } from '../onderdelen/bewegwijzering';
import { legNoppen } from '../onderdelen/geleiding';
import { DONKERSTAAL, licht, STAAL } from '../onderdelen/verven';
import { hoogteOp, schuin, type Loop } from '../verticaal/helling';
import { HAL_Y, PLAFOND_Y, TUSSEN_Y, VLOERDIK_Y } from './plan';
import { balustrade } from './schil';

/** De stalling ligt achter de tussenverdieping, onder het plein; de open voorkant ligt op `voor`. */
export const STALLING = { links: -4.4, rechts: 7.4, voor: 15, achter: 24 };
/** Helling van de straat naar de tussenverdieping, langs de stalling. Plek en steilte zijn geschat. */
export const HELLING = { links: -7.4, rechts: -4.4, onder: 15.6, boven: 33 };
/** Verder naar binnen is er genoeg hoogte onder de straat; daarbuiten moet de grond open. */
const OPEN_VANAF = 20.4;
/** Opening in de straat boven de helling. */
export const HELLINGGAT = rechthoek(HELLING.links, OPEN_VANAF, HELLING.rechts, HELLING.boven);
const EINDE = 0.4;

const RAND: Verf = { kleur: '#e6e7e4', ruw: 0.5 };
/** Van onder naar boven, zoals `schuin` het wil: afstand vanaf de tussenverdieping en hoogte. */
const LOOP: Loop = [
  [HELLING.onder, TUSSEN_Y],
  [HELLING.boven, HAL_Y],
];
const hoogte = (u: number) => (u <= HELLING.onder ? TUSSEN_Y : u >= HELLING.boven ? HAL_Y : hoogteOp(LOOP, u));

/** Glazen wand met staanders. */
function ruit(plaats: Bouwplaats, van: Punt, tot: Punt, boven = VLOERDIK_Y) {
  plaats.vlak('glas').wand([van, tot], TUSSEN_Y, boven);
  const aantal = Math.max(1, Math.round(Math.hypot(tot[0] - van[0], tot[1] - van[1]) / 2.6));
  for (let i = 0; i <= aantal; i++) {
    const [v, u] = [van[0] + ((tot[0] - van[0]) * i) / aantal, van[1] + ((tot[1] - van[1]) * i) / aantal];
    plaats.lak(doos([0.07, boven - TUSSEN_Y, 0.07], [v, TUSSEN_Y, u], DONKERSTAAL));
  }
}

/** Het wegdek: beton met dwarsgroeven, en een gele streep waar de helling begint en eindigt. */
function dek(plaats: Bouwplaats) {
  const { links, rechts, onder, boven } = HELLING;
  const vlak = plaats.vlak('beton');
  vlak.vierhoek(
    [
      [links, TUSSEN_Y, onder],
      [links, HAL_Y + 0.02, boven],
      [rechts, HAL_Y + 0.02, boven],
      [rechts, TUSSEN_Y, onder],
    ],
    [
      [links, onder],
      [links, boven],
      [rechts, boven],
      [rechts, onder],
    ],
  );
  vlak.vlak(rechthoek(links, STALLING.voor, rechts, onder), TUSSEN_Y);
  const breed = rechts - links;
  const midden = (links + rechts) / 2;
  const graden = (Math.atan2(HAL_Y - TUSSEN_Y, boven - onder) * 180) / Math.PI;
  const groef: Verf = { kleur: '#5f5c56', ruw: 0.95 };
  for (let u = onder + 0.6; u < boven - 0.3; u += 0.6)
    plaats.lak(doos([breed - 0.5, 0.006, 0.035], [midden, hoogte(u) + 0.002, u], groef, { draai: [-graden, 0, 0] }));
  legNoppen(plaats, TUSSEN_Y, rechthoek(links + 0.2, onder - 0.55, rechts - 0.2, onder - 0.05) as [Punt, Punt, Punt, Punt]);
}

/** Tegelwanden tot aan de straat, een plafond tot waar de grond opengaat, leuningen en licht. */
function wanden(plaats: Bouwplaats) {
  const { links, rechts, onder, boven } = HELLING;
  const tegel = plaats.vlak('accentwand');
  const midden = (links + rechts) / 2;
  // Tot de achterkant van de stalling kijk je er door glas in; daarna is er grond.
  for (const [v, vanaf] of [[links, 23.4], [rechts, STALLING.achter]] as const) {
    tegel.wand([[v, vanaf], [v, OPEN_VANAF > vanaf ? OPEN_VANAF : boven]], TUSSEN_Y - 0.3, HAL_Y + 0.02, { onder: 0.6 });
    // Leuningen aan beide kanten, op de hoogte van een hand en van een kind.
    const x = v + Math.sign(midden - v) * 0.08;
    for (const hoog of [0.92, 0.65]) plaats.lak(stang([x, TUSSEN_Y + hoog, onder], [x, HAL_Y + hoog, boven], 0.022, STAAL, 8));
    plaats.lak(...schuin(LOOP, x, 0.05, 0.14, 0.1, RAND));
  }
  for (const v of [links, rechts]) tegel.wand([[v, OPEN_VANAF], [v, STALLING.achter]], VLOERDIK_Y, HAL_Y + 0.02);
  tegel.wand([[links, OPEN_VANAF], [rechts, OPEN_VANAF]], VLOERDIK_Y, HAL_Y + 0.02);
  for (const u of [16.6, 18.4, 20]) plaats.lak(doos([1.6, 0.05, 0.12], [midden, VLOERDIK_Y - 0.05, u], licht('#fff1da', 1)));
  for (let u = 22; u < 30; u += 2)
    plaats.lak(doos([0.05, 0.06, 1.2], [rechts - 0.03, hoogte(u) + 1.7, u], licht('#fff1da', 0.9)));
}

/** Hek rond de opening in het plein, open aan de kant waar je naar beneden gaat. */
function straathek(plaats: Bouwplaats) {
  const { links, rechts, boven } = HELLING;
  plaats.laag = 'boven';
  balustrade(
    plaats,
    [
      [links, boven],
      [links, OPEN_VANAF],
      [rechts, OPEN_VANAF],
      [rechts, boven],
    ],
    HAL_Y,
  );
  plaats.lak(doos([rechts - links, 0.03, 0.3], [(links + rechts) / 2, HAL_Y - 0.005, boven + 0.12], { kleur: '#77736b', ruw: 0.9 }));
  hangWegwijzer(plaats, { laag: 'boven', v: (links + rechts) / 2, y: 2.75, u: boven - 0.5, graden: 180, voet: HAL_Y }, 2.9, [
    { beeld: 'fiets' },
    { tekst: 'Fietsenstalling' },
  ]);
  plaats.laag = 'onder';
}

/** Rekken achter glas, tot de echte stalling van de fietsen erin komt. */
function rekken(plaats: Bouwplaats) {
  const { links, rechts, voor, achter } = STALLING;
  plaats.vlak('accent').vlak(rechthoek(links, voor, rechts, achter), TUSSEN_Y);
  plaats.vlak('beton').wand([[links, achter], [rechts, achter]], PLAFOND_Y - 0.12, VLOERDIK_Y);
  ruit(plaats, [links, voor], [rechts, voor]);
  for (const v of [-1.9, 1.5, 4.9]) {
    plaats.plaats('tweelaagsrek', v, TUSSEN_Y, 17.2, 0);
    plaats.plaats('tweelaagsrek', v, TUSSEN_Y, 21.6, 180);
  }
  plaats.hindernis(rechthoek(links, voor - 0.1, rechts, achter), TUSSEN_Y, VLOERDIK_Y);
}

/** Fietsenstalling naast de tussenverdieping, met een helling naar de straat waar je met de fiets aan de hand over loopt. */
export function bouwStalling(plaats: Bouwplaats) {
  const { links, rechts, onder, boven } = HELLING;
  plaats.laag = 'onder';
  ruit(plaats, [links, 12.7], [links, STALLING.achter]);
  ruit(plaats, [STALLING.rechts, 12.7], [STALLING.rechts, STALLING.achter]);
  ruit(plaats, [rechts, STALLING.voor], [rechts, STALLING.achter]);
  plaats.vlak('beton').vlak(rechthoek(links, STALLING.voor, STALLING.rechts, STALLING.achter), TUSSEN_Y - 0.5);
  rekken(plaats);
  dek(plaats);
  wanden(plaats);
  straathek(plaats);
  plaats.vloer({
    id: 'stallinghelling',
    soort: 'gang',
    laag: 'steen',
    vlak: rechthoek(links + 0.12, STALLING.voor - EINDE, rechts - 0.12, boven + EINDE),
    hoogte: (_, u) => hoogte(u),
  });
  for (const v of [links, rechts]) plaats.hindernis(rechthoek(v - 0.06, 12.7, v + 0.06, boven - 0.1), TUSSEN_Y, HAL_Y);
  const midden = (links + rechts) / 2;
  const plek = (eind: 'onder' | 'boven', u: number, y: number, graden: number, vloer: string) =>
    plaats.plek({ id: `stalling-${eind}`, soort: 'stalling', eind, v: midden, u, y, graden, vloer });
  plek('onder', onder - 1.6, TUSSEN_Y, 180, 'tussen');
  plek('boven', boven, HAL_Y, 0, 'stallinghelling');
}
