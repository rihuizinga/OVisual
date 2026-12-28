import type { Bedienbaar, Handeling, Plaats, Vloer } from '../../wereld/typen';
import type { Beweger, Bouwplaats } from '../basis/bouwplaats';
import { doe, type Reisstand } from '../bediening/opstelling';
import type { Poortluisteraar, Stationsgebeurtenis, Stationspoorten } from '../typen';
import { maakPoortbeelden, type Poortbeelden, type Schermbeeld } from './beeld';
import type { Poortkant, Poortplan } from './rij';
import { maakAlarm, type Alarmbeeld } from './alarm';
import type { Ganger, Kant } from './stand';

const GROET_S = 3.5;
/** Vanaf hier kun je bij de lezer. */
const BEREIK_M = 1.2;

/** Wat de lezer zegt als de speler zijn kaart ervoor houdt. Je mag er altijd uit, ook als je nooit hebt ingecheckt. */
export function check(reis: Reisstand, kant: Kant): Schermbeeld {
  if (kant === 'in') {
    [reis.ingecheckt, reis.netUit] = [true, false];
    return 'in';
  }
  // Wie net uitcheckte en nog niet door het poortje was, hoort niet ineens dat hij nooit had ingecheckt.
  const goed = reis.ingecheckt || reis.netUit === true;
  [reis.ingecheckt, reis.netUit] = [false, goed];
  return goed ? 'uit' : 'nietIn';
}

const KLANK: Partial<Record<Schermbeeld, Stationsgebeurtenis>> = { in: 'incheck', uit: 'uitcheck', nietIn: 'geweigerd' };

interface Zijde {
  groet: (beeld: Schermbeeld) => void;
  ververs: (sec: number, alarm: Alarmbeeld) => void;
}

/** Scherm en licht van één kant. Het licht wordt een rood kruis zolang er iemand van de andere kant door komt. */
function maakZijde(beelden: Poortbeelden, { stand }: Poortplan, { kant, pijl, licht, scherm }: Poortkant): Zijde {
  const mag = stand.mag.includes(kant);
  const lamp = beelden.voeg(licht, mag ? pijl : 'verboden');
  if (!mag) return { groet: () => {}, ververs: (_, alarm) => beelden.zet(lamp, alarm ?? 'verboden') };
  const nummer = beelden.voeg(scherm, 'wacht');
  let [beeld, nog]: [Schermbeeld, number] = ['wacht', 0];
  return {
    groet: (nieuw) => void ([beeld, nog] = [nieuw, GROET_S]),
    ververs(sec, alarm) {
      nog = Math.max(0, nog - sec);
      const tegen = (stand.beurt()?.kant ?? kant) !== kant;
      beelden.zet(lamp, alarm ?? (tegen ? 'verboden' : pijl));
      beelden.zet(nummer, alarm ? 'alarm' : tegen ? 'bezet' : nog > 0 ? beeld : 'wacht');
    },
  };
}

type Poortdeel = { plan: Poortplan; zijden: Record<Kant, Zijde>; alarm: ReturnType<typeof maakAlarm> };
type Poorten = Map<string, Poortdeel>;

function maakBeweger(poorten: Poorten, beelden: Poortbeelden, volgIk: (x: number, y: number, z: number) => Ganger): Beweger {
  return {
    laag: 'boven',
    altijd: true,
    groep: beelden.bouw(),
    ververs(sec, { x, y, z }) {
      const ik = volgIk(x, y, z);
      for (const { plan, zijden, alarm } of poorten.values()) {
        plan.stand.ververs(sec, ik);
        const nu = alarm.ververs(sec);
        zijden.in.ververs(sec, nu);
        zijden.uit.ververs(sec, nu);
      }
    },
  };
}

const naarWereld = ({ stelsel }: Bouwplaats) => ([v, u]: Poortkant['lezer'], y: number): Plaats => {
  const [x, z] = stelsel.naarWereld(v, u);
  return { x, y, z };
};

/** De reis van de speler, zonder dat er een poortje aan te pas komt. Alles stil: geen piep en geen scherm. */
const maakReisbeheer = (reis: Reisstand, laatLos: () => void): Pick<Stationspoorten, 'ingecheckt' | 'vergeetReis' | 'neemReisOver'> => ({
  ingecheckt: () => reis.ingecheckt,
  vergeetReis() {
    [reis.ingecheckt, reis.netUit] = [false, false];
    laatLos();
  },
  neemReisOver: (ingecheckt) => void ([reis.ingecheckt, reis.netUit] = [ingecheckt, false]),
});

/** Geeft alle poortjes van een station hun lezers, lichten en deurtjes. Ze delen de reis met de incheckpalen. */
export function maakPoortbediening(plaats: Bouwplaats, reis: Reisstand): Stationspoorten {
  const beelden = maakPoortbeelden();
  const luisteraars = new Set<Poortluisteraar>();
  const NERGENS: Plaats = { x: 0, y: -1000, z: 0 };
  const ik: Ganger = { plek: NERGENS };
  let ikSpringt = false;
  const meld: Poortluisteraar = (wat, poort, isIk) => luisteraars.forEach((luister) => luister(wat, poort, isIk));
  const poorten: Poorten = new Map(plaats.poorten.map((plan) => {
    const zijden = Object.fromEntries(plan.kanten.map((kant) => [kant.kant, maakZijde(beelden, plan, kant)])) as Record<Kant, Zijde>;
    return [plan.id, { plan, zijden, alarm: maakAlarm() }] as const;
  }));
  const wereld = naarWereld(plaats);
  const klink = (wat: Stationsgebeurtenis, { y }: Poortplan, { lezer }: Poortkant) => plaats.meld(wat, wereld(lezer, y + 1.1));

  /** Kaart voor de lezer: klank, scherm, en het poortje gaat open zodra je aan de beurt bent. */
  function gaDoor({ plan, zijden }: Poortdeel, wie: Ganger, kant: Kant) {
    const zijkant = plan.kanten.find((een) => een.kant === kant)!;
    if (!plan.stand.vraag(wie, kant)) {
      // Van een ander die even moet wachten hoor je niets; die probeert het zo weer.
      if (wie === ik) klink('geweigerd', plan, zijkant);
      return meld('geweigerd', plan.id, wie === ik);
    }
    const beeld = wie === ik ? check(reis, kant) : kant;
    klink(KLANK[beeld] ?? 'incheck', plan, zijkant);
    zijden[kant].groet(beeld);
    meld(kant, plan.id, wie === ik);
  }

  for (const deel of poorten.values()) {
    for (const zijkant of deel.plan.kanten) {
      const uit = () => {
        [reis.ingecheckt, reis.netUit] = [false, false];
        deel.plan.stand.klaar(ik);
        deel.zijden.in.groet('uit');
        klink('uitcheck', deel.plan, zijkant);
        meld('uit', deel.plan.id, true);
      };
      const ding = maakDing(deel.plan, zijkant, { reis, ik, door: () => gaDoor(deel, ik, zijkant.kant), uit });
      const { sta, lezer, graden } = zijkant;
      const [hier, voet] = [wereld(lezer, deel.plan.y + 1.1), wereld(sta, deel.plan.y)];
      const hoek = plaats.stelsel.hoek((graden * Math.PI) / 180);
      plaats.bedienbaar.push({ ...ding, plek: () => hier, sta: () => ({ ...voet, hoek }) });
    }
  }
  if (poorten.size > 0) plaats.bewegers.push(maakBeweger(poorten, beelden, (x, y, z) => {
    // Wie eroverheen springt, houdt de deurtjes niet open.
    ik.plek = ikSpringt ? NERGENS : wereld([x, z], y);
    return ik;
  }));
  const vind = ({ id }: Vloer) => poorten.get(id);
  return {
    gaDoor(poort, wie, isIk = false) {
      const deel = vind(poort);
      if (deel) gaDoor(deel, isIk ? ik : wie, deel.plan.stand.kantVan(wie));
    },
    isDoor: (poort, wie, isIk = false) => vind(poort)?.plan.stand.klaar(isIk ? ik : wie),
    alarm: (poort, knippert) => vind(poort)?.alarm.begin(knippert),
    ikSpring: (springt) => void (ikSpringt = springt),
    ...maakReisbeheer(reis, () => poorten.forEach(({ plan }) => plan.stand.klaar(ik))),
    luister(luister) {
      luisteraars.add(luister);
      return () => void luisteraars.delete(luister);
    },
  };
}

interface Doen {
  reis: Reisstand;
  ik: Ganger;
  door: () => void;
  uit: () => void;
}

/** Wat je aan deze kant van een poortje kunt doen. */
function maakDing({ id, stand }: Poortplan, { kant }: Poortkant, { reis, ik, door, uit }: Doen): Omit<Bedienbaar, 'plek' | 'sta'> {
  const handeling = (naam: string, actie = door) => doe(naam, naam, 'pakken', actie);
  const keuzes = {
    in: [handeling('Inchecken')],
    alIn: [handeling('Doorlopen'), handeling('Uitchecken', uit)],
    uit: [handeling('Uitchecken')],
    nietIn: [handeling('Poortje openen')],
  } satisfies Record<string, Handeling[]>;
  const mag = stand.mag.includes(kant);
  const beurt = () => stand.beurt();
  const vanMij = () => beurt()?.wie === ik;
  const tegen = () => (beurt()?.kant ?? kant) !== kant;
  return {
    id: `${id}-${kant}`,
    naam: 'Poortje',
    bereik: BEREIK_M,
    handelingen() {
      // Terwijl het poortje voor jou open staat, is er maar één ding te doen: doorlopen.
      if (!mag || tegen() || vanMij()) return [];
      if (kant === 'in') return reis.ingecheckt ? keuzes.alIn : keuzes.in;
      return reis.ingecheckt ? keuzes.uit : keuzes.nietIn;
    },
    reden() {
      if (!mag) return 'Dit poortje is voor de andere kant';
      if (tegen()) return 'Er komt net iemand door';
      return vanMij() ? 'Loop maar door' : null;
    },
  };
}
