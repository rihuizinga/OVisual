import { maakBouwer, type Bouwer, type Plek3, type Verf } from './bouwer';
import { zetDakdetail } from './dakdetail';
import { meetDakkleur, metLuchtfoto, rustigDak } from './uiterlijk/dakkleur';
import { maakStraathoogte } from '../straat/hoogte/straathoogte';
import { verlaag, zakMetStraat, zetOpStraat } from './hoogte';
import { metKaart, zoekKaartkleur } from './uiterlijk/kaart';
import { trekRecht } from './muur/recht';
import { zetMuur } from './muur/zetMuur';
import { vindRijen } from './uiterlijk/rijen';
import { kiesPandstijl, metKenmerk } from './uiterlijk/stijl';
import {
  KOZIJN, MATERIAAL, PLAT_VANAF, PLINT, RAAM, type Buurt, type Doorgang, type Kleur, type Pandgegevens, type Pandstijl, type Raam,
  type Tegeluitkomst, type Tegelvorm,
} from './typen';
import { toeval } from './uiterlijk/toeval';
import { meetPand, SOORT, type Muurvlak, type Pandvorm } from './vlakken';

/** Tot zo ver van het midden krijgen daken goten, schoorstenen en installaties. */
const DETAIL_M = 300;
/** Zo ver kun je lopen, bijvoorbeeld naar de Markt van Delft. Tot daar kijken we per raam of het past. */
const LOOP_M = 750;

/**
 * De bron levert elk gebouw ook als plat vlak op de grond. Onder een huis zie je dat niet, maar bij een fietsenstalling onder een
 * plein dekt het de straat af. Alles wat lager is dan dit, tekenen we niet.
 */
const LAAGST_M = 0.6;

const KAPELKLEUR: Kleur = [206, 203, 194];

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

interface Pand {
  nummer: number;
  vorm: Pandvorm;
  gegevens: Pandgegevens;
}

function meetPanden(tegel: Tegelvorm): Pand[] {
  return [...perGebouw(tegel)].map(([nummer, driehoeken]) => {
    trekRecht(tegel, driehoeken);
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

/** Zijgevels van huizen hebben meestal geen of weinig ramen; kleine muurtjes op een dak zijn dakkapellen. */
function raamBij(m: Muurvlak, { gegevens }: Pand, stijl: Pandstijl, nummer: number): { raam: Raam; goot: number; kapel: boolean } {
  const gevelpunt = m.boven - m.goot;
  const huis = gegevens.grondvlak < 320 && gegevens.schuin > 0.4;
  const hoog = m.boven - m.onder;
  if (m.onder > 2.2 && huis && hoog < 2.6 && hoog > 0.7) {
    const breed = m.tot - m.van;
    return { raam: breed > 1.2 && breed < 7 ? 'dakkapel' : 'geen', goot: m.boven, kapel: true };
  }
  // Een hoger deel van een plat gebouw is gewoon nog een verdieping, geen puntgevel.
  if (!huis || gevelpunt < 1.2) return { raam: stijl.raam, goot: huis ? m.goot : m.boven, kapel: false };
  const blind = !stijl.raamBekend && gegevens.bouwjaar > 1890 && toeval(gegevens.bag, 40 + nummer) < 0.7;
  return { raam: blind ? 'geen' : stijl.raam, goot: m.goot, kapel: false };
}

function zetVlakken(bouwer: Bouwer, pand: Pand, stijl: Pandstijl, { plek, index }: Tegelvorm, doorgangen: readonly Doorgang[]) {
  const { nummer, vorm } = pand;
  const kozijn = 16 * KOZIJN[stijl.kozijn];
  const muurverf = (raam: Raam, onder: number, kapel: boolean): Verf => ({
    gebouw: nummer, kleur: kapel ? KAPELKLEUR : stijl.muur, materiaal: MATERIAAL[kapel ? 'stuc' : stijl.muurmateriaal],
    detail: [RAAM[raam] + kozijn, PLINT[stijl.plint], stijl.zaad, onder * 4],
  });
  const dakverf = (plat: boolean): Verf => ({
    gebouw: nummer, kleur: plat ? stijl.platdak : stijl.schuindak, detail: [0, 0, stijl.zaad, 0],
    materiaal: MATERIAAL[plat ? stijl.platmateriaal : stijl.schuinmateriaal],
  });
  const [schuin, plat] = [dakverf(false), dakverf(true)];
  const gevels = vorm.muren.map((m, i) => raamBij(m, pand, stijl, i));
  const dichtbij = Math.hypot(vorm.x, vorm.z) < LOOP_M;
  const delen: number[][] = vorm.muren.map(() => []);
  vorm.muur.forEach((muur, i) => delen[muur]?.push(i));
  vorm.muren.forEach((m, i) => {
    const { raam, goot, kapel } = gevels[i]!;
    const verf = muurverf(raam, m.onder, kapel);
    zetMuur({ bouwer, vorm, plek, index, nummer: i, delen: delen[i]!, goot, verf, raam, plint: stijl.plint, dichtbij, doorgangen });
  });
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
  const panden = meetPanden(tegel);
  const rijen = vindRijen(panden.map(({ gegevens }) => gegevens));
  panden.forEach((pand, i) => {
    const { vorm, gegevens, nummer } = pand;
    if (kenmerken[gegevens.bag]?.weg || gegevens.hoogte < LAAGST_M) return;
    let stijl = kiesPandstijl(gegevens, rijen[i]!);
    if (foto) {
      stijl = metLuchtfoto(stijl, gegevens, meetDakkleur(foto, vorm, tegel, true), meetDakkleur(foto, vorm, tegel, false));
    }
    // Van zwak naar sterk bewijs: schatting, luchtfoto, kaart, en als laatste wat met de hand is vastgelegd.
    stijl = metKenmerk(metKaart(rustigDak(stijl, gegevens), zoekKaartkleur(kaart, gegevens)), kenmerken[gegevens.bag]);
    zetVlakken(bouwer, pand, stijl, tegel, doorgangen.filter(({ bag }) => bag === gegevens.bag));
    if (Math.hypot(vorm.x, vorm.z) < DETAIL_M) zetDakdetail({ bouwer, gebouw: nummer, pand: gegevens, stijl, vorm, plek, index });
  });
  return bouwer.klaar();
}
