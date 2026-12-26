import type { Bedienbaar, Gebaar, Handeling, Plaats, Stand, Zitplek } from '../../wereld/typen';
import type { Cabine } from './cabine';
import type { Toiletstand } from './toiletstand';
import type { TreinPlek } from '../vorm/spoorbocht';

/** Rekent van de trein naar de wereld, zodat alles meebeweegt als hij rijdt. */
export interface Omrekenen {
  plek: (plek: TreinPlek) => Plaats;
  hoek: (langs: number, kijk: readonly [vooruit: number, zij: number]) => number;
}

/** Waar je loopt in het toilet, met de randen van de vloer. */
export interface Vak {
  van: number;
  tot: number;
  links: number;
  rechts: number;
}

type Punt = readonly [langs: number, hoogte: number, opzij: number];
const klem = (getal: number, laag: number, hoog: number) => Math.min(hoog, Math.max(laag, getal));

/** Dichtstbijzijnde plek op de vloer bij een ding, met je gezicht ernaartoe. */
export function staBij([langs, , opzij]: Punt, vak: Vak, vloer: number, om: Omrekenen): Stand {
  const [l, o] = [klem(langs, vak.van + 0.02, vak.tot - 0.02), klem(opzij, vak.links + 0.02, vak.rechts - 0.02)];
  const kijk = Math.hypot(langs - l, opzij - o) > 0.03 ? [langs - l, opzij - o] as const : [0, 1] as const;
  return { ...om.plek({ langs: l, opzij: o, hoogte: vloer }), hoek: om.hoek(l, kijk) };
}

const kan = (nu: boolean, id: string, naam: string, gebaar: Gebaar, doe: () => unknown): (Handeling | null)[] =>
  [nu ? { id, naam, gebaar, doe: () => void doe() } : null];

export const NOOD = 'Alleen voor echte nood. Er is nu niets gebeurd.';

interface Ding {
  id: string;
  naam: string;
  punt: Punt;
  buiten?: boolean;
  doen: () => (Handeling | null)[];
  reden?: () => string | null;
}

/** Hoe je gaat zitten, of null als dat nu niet kan. */
type Zitwens = () => (() => void) | null;

function deurdingen(stand: Toiletstand, cabine: Cabine): Ding[] {
  const open = (vanBinnen: boolean): Handeling => stand.wilOpen()
    ? { id: 'dicht', naam: 'Deur dicht', gebaar: 'drukken', doe: stand.sluit }
    : { id: 'open', naam: 'Deur open', gebaar: 'drukken', doe: vanBinnen ? stand.openVanBinnen : stand.openVanBuiten };
  return [
    {
      id: 'deur-buiten', naam: 'Toiletdeur', punt: cabine.bijKnoppen(1.02, false), buiten: true,
      doen: () => (stand.bezet() ? [] : [open(false)]), reden: () => (stand.bezet() ? 'Bezet' : null),
    },
    { id: 'deur-binnen', naam: 'Toiletdeur', punt: cabine.bijKnoppen(1.12, true), doen: () => [open(true)] },
    {
      id: 'slot', naam: 'Slot', punt: cabine.bijKnoppen(0.92, true),
      doen: () => [
        stand.opSlot() ? { id: 'los', naam: 'Van slot', gebaar: 'drukken', doe: () => stand.zetSlot(false) } : null,
        !stand.opSlot() && !stand.wilOpen() ? { id: 'vast', naam: 'Op slot', gebaar: 'drukken', doe: () => stand.zetSlot(true) } : null,
      ],
      reden: () => (stand.wilOpen() ? 'Doe eerst de deur dicht' : null),
    },
  ];
}

function wasdingen(stand: Toiletstand, { kraan, zeep, droger, bak }: Cabine): Ding[] {
  return [
    {
      id: 'kraan', naam: 'Kraan', punt: kraan,
      doen: () => kan(!stand.loopt('kraan'), 'was', 'Handen wassen', 'handenwassen', stand.kraan),
      reden: () => 'De kraan loopt',
    },
    {
      id: 'zeep', naam: 'Zeep', punt: zeep,
      doen: () => kan(!stand.loopt('zeep'), 'pak', 'Zeep pakken', 'pakken', stand.zeep),
    },
    {
      id: 'droger', naam: 'Handdroger', punt: droger,
      doen: () => kan(!stand.loopt('droger'), 'droog', 'Handen drogen', 'handenwassen', stand.droog),
      reden: () => 'De droger blaast',
    },
    {
      id: 'bak', naam: 'Prullenbak', punt: bak,
      doen: () => kan(stand.vulling() < 1, 'gooi', 'Papier weggooien', 'weggooien', stand.gooiWeg),
      reden: () => (stand.vulling() >= 1 ? 'De prullenbak is vol' : null),
    },
  ];
}

function potdingen(stand: Toiletstand, { pot, plek, spoelknop, papier, alarm, tafel, ruim }: Cabine, zit: Zitwens): Ding[] {
  const klap = (open: boolean, [op, neer]: readonly [string, string], doe: (open: boolean) => void): Handeling =>
    ({ id: open ? 'neer' : 'op', naam: open ? neer : op, gebaar: 'pakken', doe: () => doe(!open) });
  return [
    {
      id: 'deksel', naam: 'Wc', punt: plek(pot.langs, 0.44, pot.opzij),
      doen: () => [
        klap(stand.deksel(), ['Deksel omhoog', 'Deksel omlaag'], stand.zetDeksel),
        ...kan(zit() !== null, 'zit', 'Gaan zitten', 'zitten', () => zit()?.()),
      ],
    },
    {
      id: 'spoelen', naam: 'Spoelknop', punt: spoelknop,
      doen: () => kan(!stand.loopt('spoelen'), 'spoel', 'Doorspoelen', 'drukken', stand.spoel),
      reden: () => 'Spoelt door',
    },
    {
      id: 'papier', naam: 'Wc-papier', punt: papier,
      doen: () => kan(stand.vellen() > 0 && !stand.loopt('papier'), 'pak', 'Papier afscheuren', 'pakken', stand.pakPapier),
      reden: () => (stand.vellen() === 0 ? 'Het papier is op' : null),
    },
    {
      id: 'alarm', naam: 'Alarmknop', punt: alarm,
      doen: () => kan(!stand.alarm(), 'druk', 'Uitleg alarmknop', 'drukken', stand.drukAlarm),
      reden: () => (stand.alarm() ? NOOD : null),
    },
    ...(ruim ? [{
      id: 'verschoontafel', naam: 'Verschoontafel', punt: tafel,
      doen: () => [klap(stand.tafel(), ['Tafel uitklappen', 'Tafel inklappen'], stand.zetTafel)],
    }] : []),
  ];
}

/**
 * Alles in en bij een toilet wat je kunt gebruiken. Van buiten kun je alleen bij de deurknop: door een dichte wand heen
 * reik je nergens bij.
 */
export function bijToilet(
  stand: Toiletstand, cabine: Cabine, vak: Vak, om: Omrekenen, { binnen, zit }: { binnen: () => boolean; zit: Zitwens },
): Bedienbaar[] {
  const dingen = [...deurdingen(stand, cabine), ...potdingen(stand, cabine, zit), ...wasdingen(stand, cabine)];
  const gang: Vak = { van: cabine.van, tot: cabine.deur.tot - 0.1, links: cabine.wand - 0.52, rechts: cabine.wand - 0.4 };
  return dingen.map(({ id, naam, punt, buiten = false, doen, reden }): Bedienbaar => ({
    id: stand.sleutel(id), naam, bereik: buiten ? 1.1 : 0.95,
    plek: () => om.plek({ langs: punt[0], hoogte: punt[1], opzij: punt[2] }),
    sta: () => staBij(punt, buiten ? gang : vak, cabine.vloer, om),
    handelingen: () => (buiten === binnen() ? [] : doen().filter((handeling) => handeling !== null)),
    reden: () => (buiten === binnen() ? null : (reden?.() ?? null)),
  }));
}

/** Zitplaats op de wc; bestaat alleen zolang de deur dicht en op slot is. */
export function wcZitplek(stand: Toiletstand, { pot, begin, vloer }: Cabine, om: Omrekenen): Zitplek | null {
  if (!stand.opSlot() || stand.deurOpen()) return null;
  const langs = pot.langs + begin;
  return { id: stand.sleutel('zitplek'), ...om.plek({ langs, opzij: pot.opzij, hoogte: vloer }), hoek: om.hoek(langs, [-1, 0]) };
}
