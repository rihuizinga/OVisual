import { maakVertrekbord, type Vertrekinfo } from '@/lib/3d/borden/vertrekbord';
import { maakPadzoeker, maakSpoorpad, type Punt, type Spoorpad } from '@/lib/3d/spoor/spoorpad';
import type { Projectie } from '@/lib/3d/spoor/wereld';
import { zetOpSpoor } from '@/lib/3d/station/algemeen/bron/opSpoor';
import { laadTrein } from '@/lib/3d/trein/bouwTrein';
import { zetOpPad, type TreinOpPad } from '@/lib/3d/trein/zetOpPad';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Coordinaat, Plattegrond, TreinOpPerron } from '@/services/ov/types';
import type { bouwScene } from './bouwScene';
import { maakPlekBijTrein, type PlekBijTrein } from './camerastanden';

const HALVE_TREIN_M = 40;
const BORD_OPZIJ_M = 4.1;

interface Opzet {
  beeld: ReturnType<typeof bouwScene>;
  plattegrond: Plattegrond;
  spoor: string | null;
  vertrek: Vertrekinfo | null;
}

export function zoekSpoor({ nummers }: Plattegrond, spoor: string | null, sporen: Punt[][], naar: Projectie) {
  const bord = nummers.find(({ soort, nummer }) => soort === 'trein' && spoor && zelfdeSpoor(spoor, nummer))?.plek;
  // In een kopstation staat het bordje soms voorbij het stootjuk; dan hoort de trein op het eind van zijn eigen spoor.
  const opSpoor = bord && zetOpSpoor([{ nummer: spoor!, plek: naar([bord.lat, bord.lng]) }], sporen)[0]!.plek;
  const stopplek: Punt = opSpoor ?? [0, 0];
  const pad = maakSpoorpad(sporen, stopplek);
  const begin = pad ? maakPadzoeker(pad.punten)(pad.stop) : { x: stopplek[0], z: stopplek[1], dx: -1, dz: 0 };
  return { pad, gevonden: Boolean(bord), begin };
}

/** De plek van je trein, met de lampen en het vertrekbord die daar op het perron bij horen. */
export function maakTreinplek({ beeld, plattegrond, spoor, vertrek }: Opzet) {
  const { station, naar, lampen } = beeld;
  const { pad, begin } = zoekSpoor(plattegrond, spoor, station.treinsporen, naar);
  const bord = vertrek && maakVertrekbord(vertrek);
  if (bord) station.groep.add(bord.groep);
  const stand: { plek: PlekBijTrein; half: number; trein: TreinOpPad | null } = {
    plek: maakPlekBijTrein(begin, station.perrons), half: HALVE_TREIN_M, trein: null,
  };

  /** Het bord hangt dwars over het perron, zodat je het leest als je langs de trein loopt. */
  function richtIn() {
    const { plek, half } = stand;
    lampen.plaats((langs) => plek(langs, 4, 5), half);
    if (!bord) return;
    const hier = half * 0.35 + 11;
    bord.groep.position.copy(plek(hier, BORD_OPZIJ_M, 0));
    bord.groep.lookAt(plek(hier - 1, BORD_OPZIJ_M, 0));
  }

  async function zetTrein(trein: TreinOpPerron, spoorpad: Spoorpad, richting: Coordinaat | null, gestopt: () => boolean) {
    const geladen = await laadTrein(trein);
    if (!geladen || gestopt()) return false;
    const opPad = zetOpPad(geladen, spoorpad, richting && naar([richting.lat, richting.lng]));
    const { groep, plekOp, midden } = opPad;
    stand.trein = opPad;
    station.groep.add(groep);
    stand.half = geladen.lengte / 2;
    stand.plek = maakPlekBijTrein(plekOp(midden), station.perrons);
    richtIn();
    return true;
  }

  richtIn();
  return {
    stand,
    /** Hier kom je binnen als je gaat rondlopen: naast je trein, of midden in het station. */
    begin: [begin.x, begin.z] as Punt,
    /** Laadt de trein en zet hem op het spoor; false als dat niet kan. */
    zetTrein: async (trein: TreinOpPerron | null, richting: Coordinaat | null, gestopt: () => boolean) =>
      trein && pad ? zetTrein(trein, pad, richting, gestopt) : false,
    toonBord(aan: boolean) {
      if (bord) bord.groep.visible = aan;
    },
    zetTijd: (nu: number) => bord?.zetTijd(nu),
  };
}
