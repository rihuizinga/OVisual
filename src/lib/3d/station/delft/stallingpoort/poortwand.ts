import type { Punt } from '../../../spoor/spoorpad';
import type { Bordstuk } from '../../../borden/tekenWegwijzer';
import { tekenGeelbord } from '../../../borden/tekenWegwijzer';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { opLijn } from '../../basis/lijnwerk';
import { rechthoek } from '../../basis/stelsel';
import { doos, zacht, type Drie, type Verf } from '../../basis/vormen';
import type { Deurwerk } from '../../bewegend/deuren';
import { legNoppen } from '../../onderdelen/geleiding';
import { KAST } from '../../onderdelen/toegang';
import { GEEL, ZWART } from '../../onderdelen/verven';
import { bouwPoortrij } from '../../poortjes/rij';
import { zetAutomaat } from '../noordhal/automaten';
import { bouwGlaswand } from './glaswand';
import { BALK, BANEN, DIKKER_M, DOORGANGEN, GLASWAND, HEKKEN, RIJ } from './plan';

const HEK_HOOG_M = 1.05;
const HEKZWART: Verf = { kleur: '#1a1c1e', ruw: 0.45, metaal: 0.4 };
const LINKS: Bordstuk[] = [{ pijl: 'links' }, { spoor: '1' }, { spoor: '2' }, { tekst: 'Den Haag Centraal' }];
const RECHTS: Bordstuk[] = [{ ruimte: true }, { tekst: 'Rotterdam Centraal' }, { spoor: '3' }, { spoor: '4' }, { pijl: 'rechts' }];

/** Geel bord dat je leest als je naar de stalling loopt; `y` en `u` zijn het midden en de voorkant. */
function hangGeelbord(plaats: Bouwplaats, stukken: readonly Bordstuk[], maat: [number, number], [v, y, u]: Drie) {
  const [breed, hoog] = maat;
  const px = Math.round((breed / hoog) * 128);
  const fijn = hoog > 0.4 ? 1 : 0.6;
  const beeld = plaats.borden.beeld(`geel ${breed} ${JSON.stringify(stukken)}`, Math.round(px * fijn), 128 * fijn, (stift) => {
    stift.scale(fijn, fijn);
    tekenGeelbord(stift, stukken, px);
  });
  plaats.lak(doos([breed + 0.02, hoog + 0.02, 0.03], [v, y - hoog / 2 - 0.01, u + 0.02], GEEL));
  plaats.borden.hang('onder', beeld, [breed, hoog], { x: v, y, z: u, graden: 0 });
}

/** Laag zwart hek met spijlen; je kunt er niet door of overheen. */
function zetHek(plaats: Bouwplaats, lijn: readonly Punt[]) {
  for (let i = 1; i < lijn.length; i++) {
    const [[v0, u0], [v1, u1]] = [lijn[i - 1]!, lijn[i]!];
    const [breed, diep] = [Math.abs(v1 - v0) + 0.05, Math.abs(u1 - u0) + 0.05];
    const midden = [(v0 + v1) / 2, (u0 + u1) / 2] as const;
    for (const [y, hoog] of [[0.1, 0.04], [HEK_HOOG_M - 0.05, 0.05]] as const)
      plaats.lak(doos([breed, hoog, diep], [midden[0], RIJ.y + y, midden[1]], HEKZWART));
    const [b, d] = [breed / 2, diep / 2];
    plaats.hindernis(rechthoek(midden[0] - b, midden[1] - d, midden[0] + b, midden[1] + d), RIJ.y, RIJ.y + 1.1);
  }
  for (const { v, u } of opLijn(lijn, 0.14)) plaats.lak(doos([0.02, HEK_HOOG_M - 0.1, 0.02], [v, RIJ.y + 0.1, u], HEKZWART));
  for (const { v, u } of opLijn(lijn, 1.6)) plaats.lak(doos([0.05, HEK_HOOG_M, 0.05], [v, RIJ.y, u], HEKZWART));
}

/** Banen op de vloer, van de roltrappen tot aan de glazen wand; buitenom tot aan de trappen naar de perrons. */
function legBanen(plaats: Bouwplaats) {
  const { grijs, donker, van } = BANEN;
  const y = RIJ.y + 0.006;
  for (let nummer = -3; nummer <= 3; nummer++) {
    const midden = nummer * (grijs + donker);
    const tot = Math.abs(midden) < 6 ? GLASWAND.u : HEKKEN[0]![2]![1];
    plaats.vlak('glastegel').vlak(rechthoek(midden - grijs / 2, van, midden + grijs / 2, tot), y);
    if (nummer === 3) continue;
    const rand = midden + grijs / 2;
    plaats.vlak('accent').vlak(rechthoek(rand, van, rand + donker, Math.abs(rand) < 6 ? GLASWAND.u : HEKKEN[0]![2]![1]), y);
  }
}

/** Zwarte balk langs de vide met twee grote gele borden. */
function hangBalk(plaats: Bouwplaats) {
  const { u, van, tot, onder, boven } = BALK;
  plaats.lak(doos([tot - van, boven - onder, 0.12], [(van + tot) / 2, onder, u], ZWART));
  const y = (onder + boven) / 2 - 0.08;
  hangGeelbord(plaats, LINKS, [4.9, 0.68], [3.1, y, u - 0.105]);
  hangGeelbord(plaats, RECHTS, [4.9, 0.68], [-3.1, y, u - 0.105]);
}

/** Poortjes tussen de tussenverdieping en de fietsenstalling, met alles wat ernaast en erboven staat. */
export function bouwStallingpoort(plaats: Bouwplaats, deurwerk: Deurwerk) {
  const { u, y, half } = RIJ;
  plaats.laag = 'onder';
  legBanen(plaats);
  bouwPoortrij(plaats, deurwerk, {
    id: 'stallingpoortje', v: 0, u, y, graden: 180, doorgangen: DOORGANGEN, vloer: 'tussen', laag: 'onder',
    // Op de foto heeft alleen de tweede doorgang van links een rood kruis.
    kanten: DOORGANGEN.map((_, i) => (i === 1 ? ['in'] : ['in', 'uit'])),
  });
  const dik = half + 0.1 + DIKKER_M / 2;
  plaats.lak(zacht([DIKKER_M + 0.02, 0.98, 1.75], [dik, y, u], KAST, 0.04));
  plaats.hindernis(rechthoek(dik - DIKKER_M / 2, u - 0.875, dik + DIKKER_M / 2, u + 0.875), y, y + 1.05);
  for (const lijn of HEKKEN) zetHek(plaats, lijn);
  zetAutomaat(plaats, { id: 'automaat-tussen', v: 4.5, y, u: u - 0.45, graden: 0, sta: 1.28, vloer: 'tussen' });
  plaats.plaats('infozuilgrijs', 3.45, y, u - 0.3, 0);
  plaats.plaats('intercomzuil', -half - 0.6, y, u - 0.3, 0);
  plaats.plaats('groenpaaltje', -half - 1.1, y, u - 0.3, 0);
  hangGeelbord(plaats, LINKS, [1.5, 0.21], [6.15, y + 0.84, u - 0.06]);
  hangGeelbord(plaats, RECHTS, [1.5, 0.21], [-5.2, y + 0.84, u - 0.06]);
  hangBalk(plaats);
  // Vanaf het perron eronder zie je de glazen wand niet.
  plaats.apart((ik) => ik.y > y - 2.5 && Math.hypot(ik.x, ik.z - GLASWAND.u) < 45, () => bouwGlaswand(plaats, deurwerk));
  legNoppen(plaats, y, [[0.55, u - 1.75], [1.45, u - 1.75], [1.45, u - 1.2], [0.55, u - 1.2]]);
  plaats.geluid('poortje', 0, y + 1, u, 14);
  plaats.laag = 'boven';
}
