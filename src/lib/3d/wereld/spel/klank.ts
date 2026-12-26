import { bewaarKeuze, leesKeuze } from '@/lib/keuze';
import { maakInstellingen } from '@/lib/3d/geluid/instellingen';
import { maakGeluid, type Geluid } from '@/lib/3d/geluid/maakGeluid';
import { maakMomenten } from '@/lib/3d/geluid/moment/momenten';
import { SOORTEN, type Doorlopendsoort, type Kortsoort, type Soortnaam } from '@/lib/3d/geluid/soorten/alle';
import type { Ruimte } from '@/lib/3d/geluid/typen';
import { verbindWereld, type Winkelklank } from '@/lib/3d/geluid/wereldgeluid';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import { maakHalteomroep } from '@/lib/3d/wereld/klank/omroep';
import { maakMensenklank } from '@/lib/3d/wereld/klank/mensen';
import { maakSpoorEnWater } from '@/lib/3d/wereld/klank/spoorEnWater';
import { maakStraatklank } from '@/lib/3d/wereld/klank/straat';
import { maakTreinklank } from '@/lib/3d/wereld/klank/treinen';
import { maakWeerklank } from '@/lib/3d/wereld/klank/weer';
import { maakWinkelsfeer } from '@/lib/3d/wereld/klank/winkels';
import type { Halte } from '@/lib/3d/wereld/halte/halte';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Houding, Plaats, Vloer } from '@/lib/3d/wereld/typen';

const ELKE_S = 0.25;
/** Dieper dan dit sta je op een perron onder de grond, en niet meer in de hal. */
const [DIEP_IN_GEBOUW_M, DIEP_M] = [-6, -2];
/** Een lift die langzamer gaat, staat stil. */
const LIFT_STIL_MS = 0.05;

// Ook als de browser niets mag bewaren, moet de wereld gewoon opengaan.
const OPSLAG = { getItem: leesKeuze, setItem: bewaarKeuze } as unknown as Storage;
const maakWereldgeluid = () => maakGeluid({ instellingen: maakInstellingen(OPSLAG) });

const isKort = (soort: Soortnaam): soort is Kortsoort => SOORTEN[soort].aard === 'kort';

/** Zo snel draait een draaideur als hij op zijn hardst klinkt, in radialen per seconde. */
const DRAAI_SNEL = 2.5;

/** Roltrappen, draaideuren en liften klinken op hun eigen plek; een lift alleen als hij rijdt. */
function zetMachines(geluid: Geluid, { geluidsbronnen, liften }: Stationsplaats['wereld']) {
  geluidsbronnen.filter(({ soort }) => soort === 'roltrap').forEach((plek) => geluid.voegToe({ soort: 'roltrap', plek, sterkte: 1 }));
  for (const { soort, x, y, z, tempo } of geluidsbronnen) {
    if (soort === 'draaideur') geluid.voegToe({ soort, plek: { x, y, z }, sterkte: () => (tempo?.() ?? 0) / DRAAI_SNEL });
  }
  const cabines = liften.map(({ x, z, hoogte }) => {
    const cabine = { plek: { x, y: hoogte(), z }, rijdt: 0 };
    geluid.voegToe({ soort: 'liftmotor', plek: cabine.plek, sterkte: () => cabine.rijdt });
    return { cabine, hoogte };
  });
  return (sec: number) => {
    for (const { cabine, hoogte } of cabines) {
      const y = hoogte();
      cabine.rijdt = sec > 0 && Math.abs(y - cabine.plek.y) / sec > LIFT_STIL_MS ? 1 : 0;
      cabine.plek.y = y;
    }
  };
}

/** Laat horen wat er in het station gebruikt wordt; een kraan loopt even door. */
function zetGebruik(geluid: Geluid, { bijGebeurtenis }: Stationsplaats['wereld']) {
  const lopend = new Set<{ over: number; weg: () => void }>();
  bijGebeurtenis?.((wat, plek, sec = 0) => {
    if (isKort(wat)) return geluid.speel(wat, plek);
    lopend.add({ over: sec, weg: geluid.voegToe({ soort: wat satisfies Doorlopendsoort, plek, sterkte: 1 }) });
  });
  return (sec: number) => {
    for (const deel of lopend) {
      deel.over -= sec;
      if (deel.over > 0) continue;
      deel.weg();
      lopend.delete(deel);
    }
  };
}

/** Hoe hard je gaat, en of er in dit beeld een voet neerkwam. */
type Loopt = Pick<Houding, 'snelheid'> & { landt?: boolean };

const heeftKoffer = () => leesPersonage().accessoires.koffer !== null;

/** In wat voor ruimte je staat, voor de galm. */
const maakRuimtezoeker = (eigenGebouw: boolean, binnen: (plek: Plaats) => boolean, mijn: Halte['mijn']) => (plek: Plaats): Ruimte => {
  if (mijn()) return 'trein';
  if (plek.y < (eigenGebouw ? DIEP_IN_GEBOUW_M : DIEP_M)) return 'ondergronds';
  return eigenGebouw && binnen(plek) ? 'hal' : 'buiten';
};

type Treinen = Pick<Halte, 'mijn' | 'treinen'>;
const ZONDER: Treinen = { mijn: () => null, treinen: () => [] };

/** Alles wat je hoort: je stappen, het station, het weer en de sirene op de eerste maandag. */
export function maakKlank(
  { wereld, navigatie, binnen, midden }: Stationsplaats, { mijn, treinen: erZijn }: Treinen = ZONDER, geluid: Geluid = maakWereldgeluid(),
) {
  let hier: Plaats = { x: 0, y: 0, z: 0 };
  let [koffer, sindsRuimte] = [heeftKoffer(), ELKE_S];
  const weer = maakWeerklank(geluid, midden);
  const volgMachines = zetMachines(geluid, wereld);
  const volgWinkels = maakWinkelsfeer(geluid, wereld.winkels);
  const volgGebruik = zetGebruik(geluid, wereld);
  const loop = verbindWereld(geluid, () => hier);
  const momenten = maakMomenten(geluid, () => hier);
  const ruimteBij = maakRuimtezoeker(wereld.vervangt.length > 0, binnen, mijn);
  let ruimte: Ruimte = 'buiten';
  const treinen = maakTreinklank({
    geluid, bediening: loop.trein, ik: () => hier, ruimte: () => ruimte, inTunnel: wereld.basis < 0, mijn,
  });
  const omroep = maakHalteomroep(geluid.roepOm, erZijn);

  // De tik waarmee je de wereld opent telt al; anders gaat het geluid aan bij de eerste tik hier.
  if (navigator.userActivation?.hasBeenActive) geluid.start();

  return {
    knop: geluid.instellingen,
    piano: geluid.piano,
    /** Wat er in een winkel gebeurt, op de plek zelf. */
    winkel: (klank: Winkelklank, plek: Plaats) => loop.winkel(() => plek)(klank, ''),
    /** Eén los geluid op een plek, zoals een fietsbel. */
    speel: (soort: Kortsoort, plek: Plaats) => geluid.speel(soort, plek),
    ...maakMensenklank(geluid, navigatie, () => hier),
    ...maakStraatklank(geluid),
    ...maakSpoorEnWater(geluid, () => hier),
    halte: treinen.halte,
    /** Tekst van de omroep, ook als het geluid uit staat; null als het bericht voorbij is. */
    bijOmroep: geluid.bijOmroep,
    zetVertrekken: omroep.zetVertrekken,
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
        ruimte = ruimteBij(ik);
        geluid.zetRuimte(ruimte, treinen.deurenOpen());
        weer.ververs();
        volgWinkels();
      }
      treinen.ververs();
      omroep.ververs(sec, ik);
      volgMachines(sec);
      volgGebruik(sec);
      momenten.ververs(sec);
      loop.loop({ snelheid, vloer, koffer, landt });
      geluid.ververs(sec, ik, kijkhoek);
    },
    opruimen() {
      momenten.opruimen();
      treinen.opruimen();
      loop.opruimen();
      geluid.opruimen();
    },
  };
}

export type Klank = ReturnType<typeof maakKlank>;
