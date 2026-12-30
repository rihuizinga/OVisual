import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { alleen, doos } from '../../basis/vormen';
import { licht, STAAL, ZWART } from '../../onderdelen/verven';
import type { Rolluiken } from '../../winkels/rolluiken';
import { PLEISTER } from '../halwand';
import { HAL_Y } from '../plan';
import { DONERDEUR_Y } from './noordwand';
import { DONERGANG, NOORDHAL, NOORDPANDEN } from './plan';

const { van, tot } = DONERGANG;
const [VOOR_U, ACHTER_U] = [NOORDHAL.zuid, NOORDPANDEN.doner[1]];
const [MIDDEN_V, MIDDEN_U, LANG_M] = [(van + tot) / 2, (VOOR_U + ACHTER_U) / 2, VOOR_U - ACHTER_U];
const [BREED_M, HOOG_M] = [tot - van, 2.85];
/** Zover steekt de vloer aan beide kanten uit, zodat hij aansluit op de hal en op de winkel. */
const DREMPEL_M = 0.4;

/** Hier ligt niet de vloer van de hal: deze gang gaat met de winkel dicht. */
export const DONERGAT: Punt[] = rechthoek(van, ACHTER_U - 0.7, tot, VOOR_U - 0.02);

/** Korte gang van de grote hal naar de tweede deur van The Döner Company, met een eigen rolluik. */
export function bouwDonergang(plaats: Bouwplaats, open: () => boolean, rolluiken: Rolluiken) {
  plaats.laag = 'boven';
  plaats.vlak('hal').vlak(rechthoek(van, ACHTER_U, tot, VOOR_U), 0.025);
  const vlak = rechthoek(van + 0.05, ACHTER_U + 0.05, tot - 0.05, VOOR_U + DREMPEL_M);
  plaats.vloer({ id: 'gang-doner', soort: 'hal', laag: 'steen', vlak, hoogte: () => HAL_Y, open });
  plaats.lak(
    ...([[van + 0.02, 'rechts'], [tot - 0.02, 'links']] as const).flatMap(([v, kant]) => [
      alleen(doos([0.04, HOOG_M, LANG_M], [v, HAL_Y, MIDDEN_U], PLEISTER), kant),
      alleen(doos([0.07, 0.1, LANG_M], [v, 0.025, MIDDEN_U], STAAL), kant, 'boven'),
    ]),
    // Kozijn om de deur van de winkel zelf.
    ...[van + 0.03, tot - 0.07].map((v) => doos([0.1, HOOG_M, 0.3], [v, HAL_Y, ACHTER_U], ZWART)),
    alleen(doos([BREED_M, 0.05, LANG_M], [MIDDEN_V, HOOG_M, MIDDEN_U], PLEISTER), 'onder'),
    alleen(doos([0.14, 0.05, LANG_M - 1.6], [MIDDEN_V, HOOG_M - 0.05, MIDDEN_U], licht('#fff1da', 1)), 'onder', 'links', 'rechts'),
  );
  rolluiken.voeg(
    { laag: 'boven', v: MIDDEN_V, u: VOOR_U, y: 0, graden: 180, breed: BREED_M, diep: LANG_M, hoog: DONERDEUR_Y, vloer: 'hal' }, open,
  );
}
