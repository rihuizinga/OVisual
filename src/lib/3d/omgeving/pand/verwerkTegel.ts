import { maakBouwer, type Bouwer, type Plek3, type Verf } from './bouwer';
import { zetDakdetail } from './dakdetail';
import { meetDakkleur, metLuchtfoto, rustigDak } from './uiterlijk/dakkleur';
import { maakStraathoogte } from '../straat/hoogte/straathoogte';
import { verlaag, zakMetStraat, zetOpStraat } from './hoogte';
import { metKaart, zoekKaartkleur } from './uiterlijk/kaart';
import { legVoorgevelVlak } from './gevel/legVlak';
import { zetUitstekend } from './gevel/uitstekend';
import { trekRecht } from './muur/recht';
import { zetMuren, type Aankleding, type Pand } from './muur/zetMuren';
import { vindRijen } from './uiterlijk/rijen';
import { kiesPandstijl, metKenmerk } from './uiterlijk/stijl';
import { MATERIAAL, PLAT_VANAF, type Buurt, type Tegeluitkomst, type Tegelvorm } from './typen';
import { meetPand, SOORT, type Pandvorm } from './vlakken';

/** Tot zo ver van het midden krijgen daken goten, schoorstenen en installaties. */
const DETAIL_M = 300;

/**
 * De bron levert elk gebouw ook als plat vlak op de grond. Onder een huis zie je dat niet, maar bij een fietsenstalling onder een
 * plein dekt het de straat af. Alles wat lager is dan dit, tekenen we niet.
 */
const LAAGST_M = 0.6;

/** Driehoeken per gebouw, als beginplekken in de index. */
function perGebouw({ index, gebouw }: Tegelvorm): Map<number, number[]> {
  const uit = new Map<number, number[]>();
  for (let i = 0; i < index.length; i += 3) {
    const nummer = gebouw[index[i]!]!;
    const lijst = uit.get(nummer);
    if (lijst) lijst.push(i);
    else uit.set(nummer, [i]);
  }
  return uit;
}

function meetPanden(tegel: Tegelvorm, kenmerken: Buurt['kenmerken']): Pand[] {
  return [...perGebouw(tegel)].map(([nummer, driehoeken]) => {
    trekRecht(tegel, driehoeken);
    for (const voor of kenmerken[tegel.panden[nummer]?.bag ?? '']?.voor ?? []) legVoorgevelVlak(tegel, driehoeken, voor);
    const vorm = meetPand(tegel.plek, tegel.index, driehoeken);
    const { top, grond, goot, grondvlak, schuin, x, z } = vorm;
    const bekend = tegel.panden[nummer] ?? { bag: String(nummer), bouwjaar: 1980, glasdak: false };
    return { nummer, vorm, gegevens: { ...bekend, hoogte: top - grond, goot, grondvlak, schuin, x, z } };
  });
}

/** Plek op het dakvlak: langs de pannenrij en omhoog langs de helling, zodat pannen altijd goed liggen. */
function dakplek([nx, ny, nz]: Plek3, [x, y, z]: Plek3, vorm: Pandvorm): [number, number] {
  const plat = Math.hypot(nx, nz);
  if (ny > PLAT_VANAF || plat < 0.02) return [x - vorm.x, z - vorm.z];
  const [rx, rz] = [nx / plat, nz / plat];
  return [(x - vorm.x) * rz - (z - vorm.z) * rx, (y - vorm.grond) / plat];
}

function zetDaken(bouwer: Bouwer, { nummer, vorm }: Pand, { stijl, doorgangen }: Aankleding, { plek, index }: Tegelvorm) {
  const dakverf = (plat: boolean): Verf => ({
    gebouw: nummer, kleur: plat ? stijl.platdak : stijl.schuindak, detail: [0, 0, stijl.zaad, 0],
    materiaal: MATERIAAL[plat ? stijl.platmateriaal : stijl.schuinmateriaal],
  });
  const [schuin, plat] = [dakverf(false), dakverf(true)];
  vorm.driehoeken.forEach((d, i) => {
    if (vorm.soort[i] !== SOORT.dak) return;
    // Waar je naar binnen loopt, ligt de vloer van het station; het grondvlak van het gebouw zou daar bovenop liggen.
    if (doorgangen.length > 0 && [0, 1, 2].every((k) => plek[index[d + k]! * 3 + 1]! - vorm.grond < LAAGST_M)) return;
    const normaal = [...vorm.normaal.subarray(i * 3, i * 3 + 3)] as unknown as Plek3;
    for (let k = 0; k < 3; k++) {
      const p = index[d + k]! * 3;
      const punt: Plek3 = [plek[p]!, plek[p + 1]!, plek[p + 2]!];
      const rand = vorm.rand.subarray(i * 9 + k * 3, i * 9 + k * 3 + 3) as unknown as number[];
      const [langs, omhoog] = dakplek(normaal, punt, vorm);
      bouwer.hoek(punt, normaal, [langs, omhoog, normaal[1], vorm.grondvlak], rand, normaal[1] > PLAT_VANAF ? plat : schuin);
    }
  });
}

/** Maakt van kale driehoeken gebouwen met gevels en daken. Zuiver rekenwerk, zodat het op de achtergrond kan. */
export function verwerkTegel(tegel: Tegelvorm, { kenmerken, kaart, foto, doorgangen = [], ligging }: Buurt): Tegeluitkomst {
  const { plek, index } = tegel;
  const bouwer = maakBouwer(Math.ceil(index.length / 3) + 100);
  verlaag(tegel, kenmerken);
  if (tegel.opStraat) zetOpStraat(tegel);
  if (tegel.opStraat && ligging) zakMetStraat(tegel, kenmerken, maakStraathoogte(ligging.midden, ligging.deel));
  const panden = meetPanden(tegel, kenmerken);
  const rijen = vindRijen(panden.map(({ gegevens }) => gegevens));
  panden.forEach((pand, i) => {
    const { vorm, gegevens, nummer } = pand;
    if (kenmerken[gegevens.bag]?.weg || gegevens.hoogte < LAAGST_M) return;
    let stijl = kiesPandstijl(gegevens, rijen[i]!, kenmerken[gegevens.bag]?.muurmateriaal);
    if (foto) {
      stijl = metLuchtfoto(stijl, gegevens, meetDakkleur(foto, vorm, tegel, true), meetDakkleur(foto, vorm, tegel, false));
    }
    // Van zwak naar sterk bewijs: schatting, luchtfoto, kaart, en als laatste wat met de hand is vastgelegd.
    stijl = metKenmerk(metKaart(rustigDak(stijl, gegevens), zoekKaartkleur(kaart, gegevens)), kenmerken[gegevens.bag]);
    const kenmerk = kenmerken[gegevens.bag];
    const kleding: Aankleding = { stijl, kenmerk, doorgangen: doorgangen.filter(({ bag }) => bag === gegevens.bag) };
    zetMuren(bouwer, pand, kleding, tegel);
    if (kenmerk?.uitstekend) zetUitstekend(bouwer, tegel, { vorm, gebouw: nummer, stijl, stukken: kenmerk.uitstekend });
    zetDaken(bouwer, pand, kleding, tegel);
    if (Math.hypot(vorm.x, vorm.z) < DETAIL_M) zetDakdetail({ bouwer, gebouw: nummer, pand: gegevens, stijl, vorm, plek, index });
  });
  return bouwer.klaar();
}
