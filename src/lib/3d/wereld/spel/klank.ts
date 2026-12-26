import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { maakInstellingen } from '@/lib/3d/geluid/instellingen';
import { maakGeluid, type Geluid } from '@/lib/3d/geluid/maakGeluid';
import { maakMomenten } from '@/lib/3d/geluid/moment/momenten';
import { SOORTEN, type Doorlopendsoort, type Kortsoort, type Soortnaam } from '@/lib/3d/geluid/soorten/alle';
import type { Ruimte } from '@/lib/3d/geluid/typen';
import { verbindWereld, type Winkelklank } from '@/lib/3d/geluid/wereldgeluid';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import type { Haltegebeurtenis } from '@/lib/3d/trein/halte/haltegeluid';
import { sfeerOp } from '@/lib/3d/wereld/aarde/dagdeel';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Houding, Plaats, Vloer } from '@/lib/3d/wereld/typen';
import type { Weer } from '@/services/ov/types';

const [ELKE_S, LICHT_MS] = [0.25, 60_000];
/** Dieper dan dit sta je op een perron onder de grond, en niet meer in de hal. */
const [DIEP_IN_GEBOUW_M, DIEP_M] = [-6, -2];
/** Verder weg hoor je een treindeur niet meer. */
const DEUR_M = 25;
/** Een lift die langzamer gaat, staat stil. */
const LIFT_STIL_MS = 0.05;

// Ook als de browser niets mag bewaren, moet de wereld gewoon opengaan.
const OPSLAG = { getItem: leesKeuze, setItem: bewaarKeuze } as unknown as Storage;
/** Eén geluid voor de hele wereld, ook als je naar een ander station reist. */
export const maakWereldgeluid = () => maakGeluid({ instellingen: maakInstellingen(OPSLAG) });

const isKort = (soort: Soortnaam): soort is Kortsoort => SOORTEN[soort].aard === 'kort';

/** Roltrappen en liften klinken op hun eigen plek; een lift alleen als hij rijdt. */
function zetMachines(geluid: Geluid, { geluidsbronnen, liften }: Stationsplaats['wereld']) {
  const weg = geluidsbronnen.filter(({ soort }) => soort === 'roltrap')
    .map((plek) => geluid.voegToe({ soort: 'roltrap', plek, sterkte: 1 }));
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

const heeftKoffer = () => leesPersonage().accessoires.koffer !== null;

/** In wat voor ruimte je staat, voor de galm. */
const maakRuimtezoeker = (eigenGebouw: boolean, binnen: (plek: Plaats) => boolean, inTrein: () => boolean) => (plek: Plaats): Ruimte => {
  if (inTrein()) return 'trein';
  if (plek.y < (eigenGebouw ? DIEP_IN_GEBOUW_M : DIEP_M)) return 'ondergronds';
  return eigenGebouw && binnen(plek) ? 'hal' : 'buiten';
};

/** Verder weg hoor je iemand anders niet meer lopen. */
const STAP_HOORBAAR_M = 12;

/** De stappen van mensen om je heen, op de vloer waar hun voet neerkomt. */
const maakStappen = (geluid: Geluid, navigatie: Stationsplaats['navigatie'], ik: () => Plaats) =>
  (lopers: readonly { houding: Houding }[]) => {
    for (const { houding } of lopers) {
      if (Math.hypot(houding.x - ik().x, houding.z - ik().z) > STAP_HOORBAAR_M) continue;
      const vloer = navigatie.vloerBij(houding);
      if (vloer) geluid.voetstap({ plek: houding, snelheid: houding.snelheid, vloer: vloer.soort, laag: vloer.laag });
    }
  };

/** Hoe hard je gaat, en of er in dit beeld een voet neerkwam. */
type Loopt = Pick<Houding, 'snelheid'> & { landt?: boolean };

/** Alles wat je op een station hoort: je stappen, het station, het weer en de sirene op de eerste maandag. Niemand praat nog. */
export function maakKlank({ wereld, navigatie, binnen, midden }: Stationsplaats, inTrein: () => boolean, geluid: Geluid) {
  let hier: Plaats = { x: 0, y: 0, z: 0 };
  let weer: Weer | null = null;
  let [koffer, gemeten, sindsRuimte] = [heeftKoffer(), -Infinity, ELKE_S];
  /** Pas als je er bent: een station dat klaarstaat, hoor je nog niet. */
  let vast: { machines: ReturnType<typeof zetMachines>; momenten: ReturnType<typeof maakMomenten> } | null = null;
  const gebruik = zetGebruik(geluid, wereld);
  const loop = verbindWereld(geluid, () => hier);
  const ruimteBij = maakRuimtezoeker(wereld.vervangt.length > 0, binnen, inTrein);

  function zetWeer() {
    const nu = Date.now();
    if (nu - gemeten < LICHT_MS) return;
    gemeten = nu;
    geluid.zetWeer({
      regen: weer?.neerslag === 'regen' ? weer.sterkte : 0,
      wind: weer?.wind ?? 0,
      sneeuw: weer?.neerslag === 'sneeuw' ? 1 : 0,
      daglicht: 1 - sfeerOp(nu, midden, weer, 0).lampen,
    });
  }

  // De tik waarmee je de wereld opent telt al; anders gaat het geluid aan bij de eerste tik hier.
  if (navigator.userActivation?.hasBeenActive) geluid.start();

  return {
    knop: geluid.instellingen,
    piano: geluid.piano,
    /** Wat er in een winkel gebeurt, op de plek zelf. */
    winkel: (klank: Winkelklank, plek: Plaats) => loop.winkel(() => plek)(klank, ''),
    /** Een deur of het fluitje van een trein. Een lange trein heeft veel deuren: alleen die bij jou in de buurt klinken. */
    halte(wat: Haltegebeurtenis, plek: Plaats) {
      if (wat === 'fluitje' || Math.hypot(plek.x - hier.x, plek.z - hier.z) < DEUR_M) geluid.speel(wat, plek);
    },
    trein: geluid.voegTreinToe,
    /** Een elektrische bus of een tram, zolang hij er is. Geeft hoe je het geluid weer weghaalt. */
    bus: (wat: 'bus' | 'tram', plek: () => Plaats, snelheid: () => number) =>
      geluid.voegToe({ soort: wat === 'tram' ? 'tram' : 'busElektrisch', plek, sterkte: snelheid }),
    /** Een kort geluid van de bus op zijn eigen plek. */
    bijBus: (wat: 'kaartpiep' | 'busdeur' | 'busknielt', plek: Plaats) => geluid.speel(wat, plek),
    stappen: maakStappen(geluid, navigatie, () => hier),
    /** Na het samenstellen van je personage: misschien heb je nu een koffer. */
    kleed: () => void (koffer = heeftKoffer()),
    zetWeer(nieuw: Weer | null) {
      [weer, gemeten] = [nieuw, -Infinity];
    },
    /** `ik` is de plek zoals het station die kent; `vloer` is null als je vliegt. */
    ververs(sec: number, ik: Plaats, { snelheid, landt }: Loopt, vloer: Vloer | null, kijkhoek: number) {
      hier = ik;
      sindsRuimte += sec;
      if (sindsRuimte >= ELKE_S) {
        sindsRuimte = 0;
        geluid.zetRuimte(ruimteBij(ik));
        zetWeer();
      }
      vast ??= { machines: zetMachines(geluid, wereld), momenten: maakMomenten(geluid, () => hier) };
      vast.machines.ververs(sec);
      gebruik.ververs(sec);
      vast.momenten.ververs(sec);
      loop.loop({ snelheid, vloer, koffer, landt });
      geluid.ververs(sec, ik, kijkhoek);
    },
    opruimen() {
      vast?.momenten.opruimen();
      loop.opruimen();
      vast?.machines.opruimen();
      gebruik.opruimen();
    },
  };
}

export type Klank = ReturnType<typeof maakKlank>;
