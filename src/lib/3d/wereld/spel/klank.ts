import { inBieb } from '../../omgeving/bijzonder/campus/bieb/muren';
import { laadOmroepgrapjes } from '@/gesprekken';
import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { maakInstellingen } from '@/lib/3d/geluid/instellingen';
import { maakGeluid, type Geluid } from '@/lib/3d/geluid/maakGeluid';
import { maakMomenten } from '@/lib/3d/geluid/moment/momenten';
import { SOORTEN, type Doorlopendsoort, type Kortsoort, type Soortnaam } from '@/lib/3d/geluid/soorten/alle';
import type { Ruimte } from '@/lib/3d/geluid/typen';
import { verbindWereld, type Winkelklank } from '@/lib/3d/geluid/wereldgeluid';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import { maakBusklank } from '@/lib/3d/wereld/klank/bussen';
import { maakGrapbron } from '@/lib/3d/wereld/klank/grapjes';
import { maakHalteomroep, type Omroeptrein } from '@/lib/3d/wereld/klank/omroep';
import { maakMensenklank } from '@/lib/3d/wereld/klank/mensen';
import { maakSpoorEnWater } from '@/lib/3d/wereld/klank/spoorEnWater';
import { zetMarktklank } from '@/lib/3d/wereld/klank/markt';
import { maakStraatklank } from '@/lib/3d/wereld/klank/straat';
import { maakTreinklank } from '@/lib/3d/wereld/klank/treinen';
import { maakWeerklank } from '@/lib/3d/wereld/klank/weer';
import { maakWinkelsfeer } from '@/lib/3d/wereld/klank/winkels';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Houding, Plaats, Vloer } from '@/lib/3d/wereld/typen';

const ELKE_S = 0.25;
/** Dieper dan dit sta je op een perron onder de grond, en niet meer in de hal. */
const [DIEP_IN_GEBOUW_M, DIEP_M] = [-6, -2];
/** Een lift die langzamer gaat, staat stil. */
const LIFT_STIL_MS = 0.05;

// Ook als de browser niets mag bewaren, moet de wereld gewoon opengaan.
const OPSLAG = { getItem: leesKeuze, setItem: bewaarKeuze } as unknown as Storage;
/** Eén geluid voor de hele wereld, ook als je naar een ander station reist. */
export const maakWereldgeluid = () => maakGeluid({ instellingen: maakInstellingen(OPSLAG) });

const isKort = (soort: Soortnaam): soort is Kortsoort => SOORTEN[soort].aard === 'kort';

/** Zo snel draait een draaideur als hij op zijn hardst klinkt, in radialen per seconde. */
const DRAAI_SNEL = 2.5;

/** Roltrappen, draaideuren en liften klinken op hun eigen plek; een lift alleen als hij rijdt. */
function zetMachines(geluid: Geluid, { geluidsbronnen, liften }: Stationsplaats['wereld']) {
  const weg = geluidsbronnen.filter(({ soort }) => soort === 'roltrap')
    .map((plek) => geluid.voegToe({ soort: 'roltrap', plek, sterkte: 1 }));
  for (const { soort, x, y, z, tempo } of geluidsbronnen) {
    if (soort === 'draaideur') weg.push(geluid.voegToe({ soort, plek: { x, y, z }, sterkte: () => (tempo?.() ?? 0) / DRAAI_SNEL }));
  }
  const cabines = liften.map(({ x, z, hoogte }) => {
    const cabine = { plek: { x, y: hoogte(), z }, rijdt: 0 };
    weg.push(geluid.voegToe({ soort: 'liftmotor', plek: cabine.plek, sterkte: () => cabine.rijdt }));
    return { cabine, hoogte };
  });
  return {
    ververs(sec: number) {
      for (const { cabine, hoogte } of cabines) {
        const y = hoogte();
        cabine.rijdt = sec > 0 && Math.abs(y - cabine.plek.y) / sec > LIFT_STIL_MS ? 1 : 0;
        cabine.plek.y = y;
      }
    },
    opruimen: () => weg.forEach((haalWeg) => haalWeg()),
  };
}

/** Laat horen wat er in het station gebruikt wordt; een kraan loopt even door. */
function zetGebruik(geluid: Geluid, { bijGebeurtenis }: Stationsplaats['wereld']) {
  const lopend = new Set<{ over: number; weg: () => void }>();
  const stil = bijGebeurtenis?.((wat, plek, sec = 0) => {
    if (isKort(wat)) return geluid.speel(wat, plek);
    lopend.add({ over: sec, weg: geluid.voegToe({ soort: wat satisfies Doorlopendsoort, plek, sterkte: 1 }) });
  });
  return {
    ververs(sec: number) {
      for (const deel of lopend) {
        deel.over -= sec;
        if (deel.over > 0) continue;
        deel.weg();
        lopend.delete(deel);
      }
    },
    opruimen() {
      stil?.();
      for (const { weg } of lopend) weg();
      lopend.clear();
    },
  };
}

/** De treinen van nu: op het station, of de ene waarin je onderweg bent. */
interface Treinen {
  mijn: Parameters<typeof maakTreinklank>[0]['mijn'];
  treinen: () => readonly Omroeptrein[];
  /** Ben je in een bus of tram? */
  inBus: () => boolean;
  /** Rijd je tussen twee stations? Dan is het station achter je stil. */
  onderweg: () => boolean;
}

const ZONDER: Treinen = { mijn: () => null, treinen: () => [], inBus: () => false, onderweg: () => false };

const heeftKoffer = () => leesPersonage().accessoires.koffer !== null;

/** In wat voor ruimte je staat, voor de galm. */
const maakRuimtezoeker = (eigenGebouw: boolean, binnen: (plek: Plaats) => boolean, inVoertuig: () => boolean) => (plek: Plaats): Ruimte => {
  if (inVoertuig()) return 'trein';
  if (plek.y < (eigenGebouw ? DIEP_IN_GEBOUW_M : DIEP_M)) return 'ondergronds';
  return eigenGebouw && binnen(plek) ? 'hal' : 'buiten';
};

/** Hoe hard je gaat, en of er in dit beeld een voet neerkwam. */
type Loopt = Pick<Houding, 'snelheid'> & { landt?: boolean };

/** Begint iets te laten klinken, en geeft zo nodig terug hoe het weer stopt. */
type Begin = () => (() => void) | void;

/** Wat er pas klinkt als je er bent: een station dat klaarstaat, hoor je nog niet. Rijd je weg, dan zwijgen de machines en winkels. */
function maakStationsklank(
  geluid: Geluid, { wereld, midden }: Pick<Stationsplaats, 'wereld' | 'midden'>, ik: () => Plaats, onderweg: () => boolean,
) {
  const begin: Begin[] = [];
  const einde: (() => void)[] = [];
  let machines: ReturnType<typeof zetMachines> | null = null;
  let winkels: ReturnType<typeof maakWinkelsfeer> | null = null;
  let markt: ReturnType<typeof zetMarktklank> = null;
  let sindsWinkels = 0;
  let momenten: ReturnType<typeof maakMomenten> | null = null;
  const stop = () => {
    machines?.opruimen();
    winkels?.opruimen();
    markt?.opruimen();
    [machines, winkels, markt] = [null, null, null];
  };
  return {
    bijBegin: (doe: Begin) => void begin.push(doe),
    ververs(sec: number) {
      if (!momenten) {
        [machines, momenten] = [zetMachines(geluid, wereld), maakMomenten(geluid, ik)];
        winkels = maakWinkelsfeer(geluid, wereld.winkels);
        markt = zetMarktklank(maakStraatklank(geluid), midden);
        for (const doe of begin.splice(0)) einde.push(doe() ?? (() => {}));
      }
      if (onderweg()) stop();
      machines?.ververs(sec);
      markt?.ververs();
      sindsWinkels += sec;
      if (sindsWinkels >= ELKE_S) {
        sindsWinkels = 0;
        winkels?.ververs();
      }
      momenten.ververs(sec);
    },
    opruimen() {
      stop();
      einde.splice(0).forEach((klaar) => klaar());
      momenten?.opruimen();
    },
  };
}

/** Alles wat je op een station hoort: je stappen, het station, het weer en de sirene op de eerste maandag. */
export function maakKlank(
  { code, wereld, navigatie, binnen, midden }: Stationsplaats, geluid: Geluid, { mijn, treinen: erZijn, inBus, onderweg }: Treinen = ZONDER,
) {
  let hier: Plaats = { x: 0, y: 0, z: 0 };
  let [koffer, sindsRuimte, ruimte]: [boolean, number, Ruimte] = [heeftKoffer(), ELKE_S, 'buiten'];
  const [weer, gebruik, loop] = [maakWeerklank(geluid, midden), zetGebruik(geluid, wereld), verbindWereld(geluid, () => hier)];
  const bibliotheek = inBieb(midden);
  const ruimteBij = maakRuimtezoeker(wereld.vervangt.length > 0, binnen, () => inBus() || mijn() !== null);
  const inTunnel = wereld.basis < 0;
  const treinen = maakTreinklank({ geluid, bediening: loop.trein, ik: () => hier, ruimte: () => ruimte, inTunnel, mijn });
  const [straat, rails] = [maakStraatklank(geluid), maakSpoorEnWater(geluid, () => hier)];
  const omroep = maakHalteomroep(geluid.roepOm, erZijn);
  const { stappen, volgReizigers } = maakMensenklank(geluid, navigatie, () => hier);
  const vast = maakStationsklank(geluid, { wereld, midden }, () => hier, onderweg);
  vast.bijBegin(() => geluid.zetGrapjes(maakGrapbron({ laad: laadOmroepgrapjes, station: code, weer: weer.nu })));

  // De tik waarmee je de wereld opent telt al; anders gaat het geluid aan bij de eerste tik hier.
  if (navigator.userActivation?.hasBeenActive) geluid.start();

  return {
    knop: geluid.instellingen,
    piano: geluid.piano,
    klap: geluid.klap,
    /** Wat er in een winkel gebeurt, op de plek zelf. */
    winkel: (klank: Winkelklank, plek: Plaats) => loop.winkel(() => plek)(klank, ''),
    stappen,
    /** Laat reizigers horen vanaf het moment dat je op dit station bent. */
    volgReizigers: (...[wie, praat]: Parameters<typeof volgReizigers>) =>
      vast.bijBegin(() => volgReizigers(() => (onderweg() ? [] : wie()), praat)),
    ...straat, ...rails,
    bussen: maakBusklank({ ...geluid, ...straat, ...rails }),
    halte: treinen.halte,
    zetVertrekken: omroep.zetVertrekken,
    /** Een bericht in de trein waarin je rijdt. */
    roepOm: geluid.roepOm,
    /** De conducteur scant een kaartje; alleen vlakbij te horen. */
    kaartcontrole: (goed: boolean, plek: Plaats) => geluid.speel(goed ? 'kaartGoed' : 'kaartFout', plek, 'trein'),
    trein: treinen.trein,
    /** Na het samenstellen van je personage: misschien heb je nu een koffer. */
    kleed: () => void (koffer = heeftKoffer()),
    zetWeer: weer.zet,
    /** `ik` is de plek zoals het station die kent; `vloer` is null als je vliegt. */
    ververs(sec: number, ik: Plaats, { snelheid, landt }: Loopt, vloer: Vloer | null, kijkhoek: number) {
      hier = ik;
      sindsRuimte += sec;
      if (sindsRuimte >= ELKE_S) {
        sindsRuimte = 0;
        ruimte = !inBus() && !mijn() && bibliotheek(ik) ? 'hal' : ruimteBij(ik);
        geluid.zetRuimte(ruimte, treinen.deurenOpen());
        weer.ververs();
      }
      treinen.ververs();
      omroep.ververs(sec, ik);
      gebruik.ververs(sec);
      vast.ververs(sec);
      loop.loop({ snelheid, vloer, koffer, landt });
      geluid.ververs(sec, ik, kijkhoek);
    },
    opruimen: () => [vast, treinen, loop, gebruik].forEach((deel) => deel.opruimen()),
  };
}

export type Klank = ReturnType<typeof maakKlank>;
