import type { Punt } from '../../../spoor/spoorpad';
import { POORTBORD_BREED, tekenPoortbord, type Poortbord } from '../../../borden/tekenPoortbord';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { opLijn } from '../../basis/lijnwerk';
import { rechthoek } from '../../basis/stelsel';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import type { Deurwerk } from '../../bewegend/deuren';
import { legNoppen } from '../../onderdelen/geleiding';
import { slankeRomp } from '../../onderdelen/toegang';
import { WIT, ZWART } from '../../onderdelen/verven';
import { bouwPoortrij } from '../../poortjes/rij';
import { zetAutomaat } from '../noordhal/automaten';
import { bouwGlaswand } from './glaswand';
import { BALK, BANEN, DIKKER_M, DOORGANGEN, GLASWAND, HEKKEN, RIJ } from './plan';

const HEK_HOOG_M = 1.05;
const PAALZWART: Verf = { kleur: '#1a1c1e', ruw: 0.45, metaal: 0.4 };
const LINKS: Poortbord = { kant: 'links', sporen: ['1', '2'], regels: ['Den Haag', 'Centraal'] };
const RECHTS: Poortbord = { kant: 'rechts', sporen: ['3', '4'], regels: ['Rotterdam', 'Centraal'] };

/** Geel bord dat je leest als je naar de stalling loopt; `y` en `u` zijn het midden en de voorkant. */
function hangGeelbord(plaats: Bouwplaats, bord: Poortbord, hoog: number, [v, y, u]: Drie) {
  const breed = (hoog * POORTBORD_BREED) / 128;
  const fijn = hoog > 0.4 ? 2 : 1;
  const beeld = plaats.borden.beeld(`poortbord ${fijn} ${bord.kant}`, POORTBORD_BREED * fijn, 128 * fijn, (stift) => {
    stift.scale(fijn, fijn);
    tekenPoortbord(stift, bord);
  });
  plaats.lak(doos([breed + 0.02, hoog + 0.02, 0.03], [v, y - hoog / 2 - 0.01, u + 0.02], ZWART));
  plaats.borden.hang('onder', beeld, [breed, hoog], { x: v, y, z: u, graden: 0 });
}

/** Glazen hek met dunne zwarte palen en een rij witte streepjes, zodat je het glas ziet; je kunt er niet door of overheen. */
function zetHek(plaats: Bouwplaats, lijn: readonly Punt[]) {
  plaats.vlak('glas').wand(lijn, RIJ.y + 0.08, RIJ.y + HEK_HOOG_M - 0.08, { onder: 1 });
  for (let i = 1; i < lijn.length; i++) {
    const [[v0, u0], [v1, u1]] = [lijn[i - 1]!, lijn[i]!];
    const [b, d] = [Math.abs(v1 - v0) / 2 + 0.025, Math.abs(u1 - u0) / 2 + 0.025];
    const midden = [(v0 + v1) / 2, (u0 + u1) / 2] as const;
    plaats.hindernis(rechthoek(midden[0] - b, midden[1] - d, midden[0] + b, midden[1] + d), RIJ.y, RIJ.y + 1.1);
  }
  for (const { v, u } of opLijn(lijn, 0.2)) plaats.lak(doos([0.03, 0.09, 0.03], [v, RIJ.y + 0.74, u], WIT));
  for (const { v, u } of opLijn(lijn, 1.5)) {
    plaats.lak(doos([0.05, HEK_HOOG_M, 0.05], [v, RIJ.y, u], PAALZWART), doos([0.13, 0.015, 0.13], [v, RIJ.y, u], PAALZWART));
  }
}

/** Banen op de vloer, van vlak voor de poortjes tot aan de glazen wand; buitenom tot aan de trappen naar de perrons. */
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
  hangGeelbord(plaats, LINKS, 0.82, [3.5, y, u - 0.105]);
  hangGeelbord(plaats, RECHTS, 0.82, [-3.5, y, u - 0.105]);
}

/** Poortjes tussen de tussenverdieping en de fietsenstalling, met alles wat ernaast en erboven staat. */
export function bouwStallingpoort(plaats: Bouwplaats, deurwerk: Deurwerk) {
  const { u, y, half } = RIJ;
  plaats.laag = 'onder';
  legBanen(plaats);
  bouwPoortrij(plaats, deurwerk, {
    id: 'stallingpoortje', v: 0, u, y, graden: 180, doorgangen: DOORGANGEN, vloer: 'tussen', laag: 'onder', stijl: 'beugel',
    // Op de foto heeft alleen de tweede doorgang van links een rood kruis.
    kanten: DOORGANGEN.map((_, i) => (i === 1 ? ['in'] : ['in', 'uit'])),
  });
  const dik = half + 0.1 + DIKKER_M / 2;
  plaats.lak(slankeRomp(DIKKER_M + 0.02, [dik, y, u]));
  plaats.hindernis(rechthoek(dik - DIKKER_M / 2, u - 0.875, dik + DIKKER_M / 2, u + 0.875), y, y + 1.05);
  zetAutomaat(plaats, { id: 'automaat-tussen', v: 4.5, y, u: u - 0.45, graden: 0, sta: 1.28, vloer: 'tussen' });
  plaats.plaats('infozuilgrijs', 3.45, y, u - 0.3, 0);
  plaats.plaats('intercomzuil', -half - 0.6, y, u - 0.3, 0);
  plaats.plaats('groenpaaltje', -half - 1.1, y, u - 0.3, 0);
  hangGeelbord(plaats, LINKS, 0.27, [6.15, y + 0.84, u - 0.06]);
  hangGeelbord(plaats, RECHTS, 0.27, [-5.2, y + 0.84, u - 0.06]);
  hangBalk(plaats);
  // Vanaf het perron eronder zie je de glazen wand en de hekken niet.
  plaats.apart((ik) => ik.y > y - 2.5 && Math.hypot(ik.x, ik.z - GLASWAND.u) < 45, () => {
    bouwGlaswand(plaats, deurwerk);
    for (const lijn of HEKKEN) zetHek(plaats, lijn);
  });
  legNoppen(plaats, y, [[0.55, u - 1.75], [1.45, u - 1.75], [1.45, u - 1.2], [0.55, u - 1.2]]);
  plaats.geluid('poortje', 0, y + 1, u, 14);
  plaats.laag = 'boven';
}
