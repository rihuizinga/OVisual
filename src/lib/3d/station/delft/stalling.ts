import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, stang, type Verf } from '../basis/vormen';
import { hangWegwijzer } from '../onderdelen/bewegwijzering';
import { legNoppen } from '../onderdelen/geleiding';
import { DONKERSTAAL, licht, STAAL } from '../onderdelen/verven';
import { hoogteOp, schuin, type Loop } from '../verticaal/helling';
import { bouwZaal, maakToeval, verenig, type Ondergrond } from '../../fiets';
import { zetStalling } from '../fietsen/zetStalling';
import { HAL_Y, TUSSEN_Y, VLOERDIK_Y } from './plan';
import { balustrade } from '../onderdelen/hek';
import { bouwAntoni, inAntoni } from './antoni/bouwAntoni';
import { bouwTuinstalling, inTuinstalling } from './tuinstalling/bouwTuinstalling';
import { bouwUitgang, uitgangRijdbaar } from './zaal/uitgang';
import { bouwService } from './zaal/service';
import { HOOG_M } from './zaal/maat';
import { HELLINGDEUR, maakZaalplan, OMTREK, OORSPRONG } from './zaal/plan';
import { bouwKade } from './kade/bouwKade';
import { kadeRijdbaar } from './kade/vlakken';

/** De stalling ligt achter de tussenverdieping, onder het plein; de open voorkant ligt op `voor`. */
const STALLING = { rechts: 7.4, voor: 15, hoog: HOOG_M };
/** Zo vol is hij; een schatting. */
const BEZETTING = 0.8;
const [WEST, OOST] = [Math.min(...OMTREK.map(([v]) => v)), Math.max(...OMTREK.map(([v]) => v))];
const ZUID = Math.max(...OMTREK.map(([, u]) => u));
/** Helling van de straat naar de tussenverdieping, langs de stalling. Plek en steilte zijn geschat. */
export const HELLING = { links: -7.4, rechts: -4.4, onder: 16.1, boven: 33 };
/** Onderaan ga je opzij de stalling in; naar de hal is het glas dicht. */
const ONDERAAN = { van: STALLING.voor + 0.1, tot: HELLINGDEUR };
/** Verder naar binnen is er genoeg hoogte onder de straat; daarbuiten moet de grond open. */
const OPEN_VANAF = 20.4;
/** Opening in de straat boven de helling. */
export const HELLINGGAT = rechthoek(HELLING.links, OPEN_VANAF, HELLING.rechts, HELLING.boven);
const EINDE = 0.4;
/** Zo ver blijft het midden van een fiets van de wand. */
const RUIM = 0.35;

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
  // Aan de kant van de roltrappen kijk je eerst nog door glas; daarna is er grond.
  for (const [v, vanaf] of [[links, 23.4], [rechts, HELLINGDEUR]] as const) {
    tegel.wand([[v, vanaf], [v, boven]], TUSSEN_Y - 0.3, v === links ? HAL_Y + 0.02 : VLOERDIK_Y, { onder: 0.6 });
    // Leuningen aan beide kanten, op de hoogte van een hand en van een kind.
    const x = v + Math.sign(midden - v) * 0.08;
    for (const hoog of [0.92, 0.65]) plaats.lak(stang([x, TUSSEN_Y + hoog, onder], [x, HAL_Y + hoog, boven], 0.022, STAAL, 8));
    plaats.lak(...schuin(LOOP, x, 0.05, 0.14, 0.1, RAND));
  }
  tegel.wand([[links, OPEN_VANAF], [links, 23.4]], VLOERDIK_Y, HAL_Y + 0.02);
  tegel.wand([[rechts, OPEN_VANAF], [rechts, boven]], VLOERDIK_Y, HAL_Y + 0.02);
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

/** Waar je buiten de stalling met de fiets aan de hand loopt: voor de deur en op de helling. */
function toegang(v: number, y: number, u: number): Ondergrond | null {
  const { links, rechts, boven } = HELLING;
  const opzij = u > ONDERAAN.van + 0.25 && u < ONDERAAN.tot - 0.2 ? rechts + 0.05 : rechts - RUIM;
  const opHelling = v > links + RUIM && v < opzij && u > ONDERAAN.van + 0.25 && u < boven + EINDE;
  if (!opHelling) return uitgangRijdbaar(v, y, u) ?? kadeRijdbaar(v, y, u);
  const hoog = hoogte(u);
  return Math.abs(y - hoog) < 1 ? { soort: 'voetgebied', hoogte: hoog } : null;
}

/** Fietsenstalling naast de tussenverdieping, met een helling naar de straat waar je met de fiets aan de hand over loopt. */
export function bouwFietsplaats(plaats: Bouwplaats, huur: boolean) {
  const { links, rechts, onder, boven } = HELLING;
  plaats.laag = 'onder';
  ruit(plaats, [links, 12.7], [links, 23.4]);
  ruit(plaats, [STALLING.rechts, 12.7], [STALLING.rechts, STALLING.voor]);
  // Onderkant van de vloer, voor wie er vanaf het perron onder kijkt.
  plaats.vlak('beton').vlak(rechthoek(links, STALLING.voor, STALLING.rechts, 24), TUSSEN_Y - 0.5);
  dek(plaats);
  wanden(plaats);
  straathek(plaats);
  plaats.vloer({
    id: 'stallinghelling',
    soort: 'gang',
    laag: 'steen',
    vlak: [
      [links + 0.12, ONDERAAN.van], [rechts + EINDE, ONDERAAN.van], [rechts + EINDE, ONDERAAN.tot], [rechts - 0.12, ONDERAAN.tot],
      [rechts - 0.12, boven + EINDE], [links + 0.12, boven + EINDE],
    ],
    hoogte: (_, u) => hoogte(u),
  });
  for (const [v, vanaf] of [[links, 12.7], [rechts, ONDERAAN.tot]] as const)
    plaats.hindernis(rechthoek(v - 0.06, vanaf, v + 0.06, boven - 0.1), TUSSEN_Y, HAL_Y);
  const midden = (links + rechts) / 2;
  const plek = (eind: 'onder' | 'boven', u: number, y: number, graden: number, vloer: string) =>
    plaats.plek({ id: `stalling-${eind}`, soort: 'stalling', eind, v: midden, u, y, graden, vloer });
  plek('onder', onder - 0.3, TUSSEN_Y, 180, 'stallinghelling');
  plek('boven', boven, HAL_Y, 0, 'stallinghelling');
  bouwUitgang(plaats);
  const plan = maakZaalplan();
  bouwService(plaats);
  bouwKade(plaats);
  const stalling = bouwZaal(plan, { bezetting: BEZETTING, huur, toeval: maakToeval(5000) });
  const groot = zetStalling(plaats, stalling, {
    v: OORSPRONG.v, y: TUSSEN_Y, u: OORSPRONG.u, graden: OORSPRONG.graden, toegang,
    ver: (v, u) => (inAntoni(v, u) || inTuinstalling(v, u) ? Infinity
      : Math.hypot(Math.max(WEST - v, 0, v - OOST), Math.max(STALLING.voor - u, 0, u - ZUID))),
  });
  return verenig(verenig(groot, bouwAntoni(plaats), 'Antoni '), bouwTuinstalling(plaats), 'Stalling 2 rij ');
}
