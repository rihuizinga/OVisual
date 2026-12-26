import type { Kanaal, Ruimte, Zone } from '../typen';
import { richt, zetVast } from './richten';
import { AKOESTIEK, DEUREN_OPEN, galmGolf, type Akoestiek } from './ruimte';

export const KANALEN: readonly Kanaal[] = ['omroepen', 'omgeving', 'gesprekken'];
const ZONES: readonly Zone[] = ['lucht', 'station', 'trein'];
type Galm = NonNullable<Akoestiek['galm']>;
const OVERGANG_S = 0.35;
const RUSTIG_S = OVERGANG_S * 8;
/** De browser zet een compressor zelf harder; dit haalt dat er weer af. */
const LIMIET = { drempel: -9, verhouding: 12 };
const TERUG = 10 ** ((0.6 * LIMIET.drempel * (1 - 1 / LIMIET.verhouding)) / 20);
/** Volume tijdens een omroep, zodat je de stem verstaat. */
const TIJDENS_OMROEP = 0.55;
/** Praat iemand dichtbij, dan wijken de geluiden om je heen een beetje. */
const TIJDENS_PRATEN = 0.7;

/** Recht tot 0,7 en daarboven steeds vlakker: harder dan 0,97 kan niet. */
function plafond(): Float32Array<ArrayBuffer> {
  const [PUNTEN, RECHT, MAX] = [2049, 0.7, 0.97];
  const kromme = new Float32Array(PUNTEN);
  for (let i = 0; i < PUNTEN; i++) {
    const x = (i / (PUNTEN - 1)) * 2 - 1;
    const over = Math.max(0, Math.abs(x) - RECHT);
    kromme[i] = Math.sign(x) * (Math.min(Math.abs(x), RECHT) + (MAX - RECHT) * Math.tanh(over / (MAX - RECHT)));
  }
  return kromme;
}

function maakEindtrap(ctx: BaseAudioContext) {
  const hoofd = ctx.createGain();
  const limiet = ctx.createDynamicsCompressor();
  const terug = ctx.createGain();
  const dak = ctx.createWaveShaper();
  zetVast(hoofd.gain, 0);
  limiet.threshold.value = LIMIET.drempel;
  limiet.ratio.value = LIMIET.verhouding;
  limiet.knee.value = 0;
  limiet.attack.value = 0.003;
  limiet.release.value = 0.2;
  terug.gain.value = TERUG;
  dak.curve = plafond();
  hoofd.connect(limiet).connect(terug).connect(dak).connect(ctx.destination);
  return hoofd;
}

/** Maakt één galm breed door hem rechts iets later te laten komen. Dat kost de helft van een echte stereogalm. */
function maakBreedte(ctx: BaseAudioContext, uit: AudioNode): AudioNode {
  const [ingang, later, samen] = [ctx.createGain(), ctx.createDelay(0.1), ctx.createChannelMerger(2)];
  later.delayTime.value = 0.017;
  ingang.connect(samen, 0, 0);
  ingang.connect(later).connect(samen, 0, 1);
  samen.connect(uit);
  return ingang;
}

/** Galm per ruimte. Alleen de galm die je hoort, is aangesloten; de rest kost dus niets. */
function maakGalmen(ctx: BaseAudioContext, bron: AudioNode, uit: AudioNode) {
  const galmen = new Map<Ruimte, { invoer: AudioNode; uitvoer: GainNode; actief: boolean; stil: number }>();

  function maak(ruimte: Ruimte, galm: Galm) {
    const galmer = ctx.createConvolver();
    const golf = galmGolf(galm, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, golf.length, ctx.sampleRate);
    buffer.copyToChannel(golf, 0);
    galmer.buffer = buffer;
    const uitvoer = ctx.createGain();
    zetVast(uitvoer.gain, 0);
    galmer.connect(uitvoer);
    const nieuw = { invoer: galmer, uitvoer, actief: false, stil: 0 };
    galmen.set(ruimte, nieuw);
    return nieuw;
  }

  return {
    zet(ruimte: Ruimte, nu: number) {
      const { galm: soort } = AKOESTIEK[ruimte];
      const nieuw = soort && (galmen.get(ruimte) ?? maak(ruimte, soort));
      for (const galm of galmen.values()) if (galm !== nieuw && galm.actief) {
        richt(galm.uitvoer.gain, 0, nu, OVERGANG_S);
        galm.stil = nu + RUSTIG_S;
      }
      if (!nieuw) return;
      nieuw.stil = Infinity;
      if (!nieuw.actief) {
        bron.connect(nieuw.invoer);
        nieuw.uitvoer.connect(uit);
        nieuw.actief = true;
      }
      richt(nieuw.uitvoer.gain, soort.nat, nu, OVERGANG_S);
    },
    ruimOp(nu: number) {
      for (const galm of galmen.values()) if (galm.actief && nu > galm.stil) {
        bron.disconnect(galm.invoer);
        galm.uitvoer.disconnect();
        galm.actief = false;
      }
    },
  };
}

/** Alle geluiden gaan door een zone (hoe goed hoor je die plek hier), dan een kanaal met eigen volume, dan galm en begrenzer. */
export function maakMengtafel(ctx: BaseAudioContext) {
  /** Een filter kan niet hoger dan de helft van het tempo van de geluidskaart. */
  const haalbaar = (hz: number) => Math.min(hz, ctx.sampleRate * 0.45);
  const hoofd = maakEindtrap(ctx);
  const galmbron = ctx.createGain();
  galmbron.channelCount = 1;
  galmbron.channelCountMode = 'explicit';
  const galmen = maakGalmen(ctx, galmbron, maakBreedte(ctx, hoofd));
  let praten = false;
  const zones: { zone: Zone; filter: BiquadFilterNode; demping: GainNode }[] = [];
  const kanalen = new Map(KANALEN.map((kanaal) => {
    const volume = ctx.createGain();
    zetVast(volume.gain, 1);
    volume.connect(hoofd);
    volume.connect(galmbron);
    const ingang = new Map(ZONES.map((zone) => {
      const [filter, demping] = [ctx.createBiquadFilter(), ctx.createGain()];
      filter.type = 'lowpass';
      filter.frequency.automationRate = 'k-rate';
      zetVast(filter.frequency, haalbaar(AKOESTIEK.buiten.zones[zone].hz));
      zetVast(demping.gain, AKOESTIEK.buiten.zones[zone].sterkte);
      filter.connect(demping).connect(volume);
      zones.push({ zone, filter, demping });
      return [zone, filter] as const;
    }));
    return [kanaal, { volume, ingang }] as const;
  }));

  return {
    ingang: (kanaal: Kanaal, zone: Zone): AudioNode => kanalen.get(kanaal)!.ingang.get(zone)!,
    zetRuimte(ruimte: Ruimte, deurenOpen: boolean, nu: number) {
      galmen.zet(ruimte, nu);
      const doorlaat = ruimte === 'trein' && deurenOpen ? DEUREN_OPEN : AKOESTIEK[ruimte].zones;
      for (const { zone, filter, demping } of zones) {
        const { sterkte, hz } = doorlaat[zone];
        richt(filter.frequency, haalbaar(hz), nu, OVERGANG_S);
        richt(demping.gain, sterkte, nu, OVERGANG_S);
      }
    },
    /** Volumes van 0 tot 1. Het oor hoort verhoudingen, daarom telt een schuif in het kwadraat. */
    zetVolumes(volumes: Record<Kanaal, number>, stil: boolean, omroep: boolean, nu: number) {
      richt(hoofd.gain, stil ? 0 : 1, nu, 0.04);
      for (const [kanaal, { volume }] of kanalen) {
        const zachter = (omroep && kanaal !== 'omroepen' ? TIJDENS_OMROEP : 1) * (praten && kanaal === 'omgeving' ? TIJDENS_PRATEN : 1);
        richt(volume.gain, volumes[kanaal] ** 2 * zachter, nu, omroep ? 0.12 : 0.3);
      }
    },
    /** Zolang iemand vlak bij je praat, gaat de omgeving zachter. */
    zetPraten: (praat: boolean) => void (praten = praat),
    ruimOp: galmen.ruimOp,
  };
}

export type Mengtafel = ReturnType<typeof maakMengtafel>;
