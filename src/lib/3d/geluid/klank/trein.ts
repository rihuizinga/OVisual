import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun,
  type Golf,
} from './dsp';

/** Wielen over de rails: laag gerommel met een ruisende bovenkant. */
export function rollen(rate: number): Golf {
  const toeval = maakToeval(101);
  const [roze, wit] = [rozeRuis(toeval), witteRuis(toeval)];
  const [laag, rail, sis] = [laagdoor(190, rate), band(680, rate, 0.7), band(1900, rate, 0.8)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(6, rate, (t) => {
    const deinen = 1 + 0.12 * sinus(2.2, t) + 0.08 * sinus(3.6, t, 2);
    return (laag(roze()) * 1.3 + rail(wit()) * 0.45 + sis(wit()) * 0.16) * deinen;
  }), rate, 0.5), rate), 0.12);
}

/** De rails zingen al voordat je de trein hoort: dunne, zwevende tonen met een zucht lucht eronder. */
export function railzang(rate: number): Golf {
  const toeval = maakToeval(108);
  const [wit, roze] = [witteRuis(toeval), rozeRuis(toeval)];
  const tonen = [[1480, 60, 1], [2210, 70, 0.8], [3050, 60, 0.5]]
    .map(([hz, q, sterkte]) => ({ smal: band(hz!, rate, q!), sterkte: sterkte! }));
  const zucht = band(240, rate, 0.7);
  return opSterkte(zonderGedreun(maakLus(maakGolf(5.5, rate, (t) => {
    const ruis = wit();
    const zang = tonen.reduce((som, { smal, sterkte }, nr) => som + smal(ruis) * sterkte * (0.6 + 0.4 * sinus(0.7 + nr * 0.5, t, nr)), 0);
    return zang * 2.4 + zucht(roze()) * 0.9;
  }), rate, 0.5), rate), 0.1);
}

/** Rollen zoals je het in de trein voelt: vooral laag. */
export function gerommel(rate: number): Golf {
  const roze = rozeRuis(maakToeval(102));
  const [laag, bak] = [laagdoor(140, rate), band(310, rate, 0.8)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(8, rate, (t) => {
    const ruis = roze();
    return laag(ruis) * (1 + 0.2 * sinus(1.4, t)) + bak(ruis) * 0.35;
  }), rate, 0.6), rate), 0.12);
}

/** Twee assen van een draaistel over een las in het spoor. */
export function lasklap(rate: number): Golf {
  const toeval = maakToeval(103);
  const ruis = witteRuis(toeval);
  const [klap, tik] = [band(170, rate, 1.4), band(900, rate, 1.6)];
  const slag = (u: number) => (u < 0 ? 0 : Math.exp(-u / 0.022) * zacht(0, 0.003, u));
  return opPiek(maakGolf(0.32, rate, (t) => {
    const samen = slag(t) + slag(t - 0.11) * 0.8;
    return klap(ruis()) * samen * 2 + tik(ruis()) * samen * 0.55;
  }), rate, 0.5);
}

/** Wat een stilstaande trein laat horen: omvormers en ventilatoren. */
export function stationair(rate: number): Golf {
  const roze = rozeRuis(maakToeval(104));
  const [lucht, rooster] = [laagdoor(700, rate), hoogdoor(150, rate)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(5, rate, (t) => {
    const brom = sinus(100, t) * 0.11 + sinus(200, t, 1) * 0.05 + sinus(300, t, 2) * 0.035 + sinus(600, t) * 0.01;
    return brom + rooster(lucht(roze())) * 0.75;
  }), rate, 0.4), rate), 0.08);
}

/** Piepende remmen: een paar smalle tonen die beven. Zacht gehouden, want schel is snel te veel. */
export function rempiep(rate: number): Golf {
  const ruis = witteRuis(maakToeval(105));
  const tonen = [[1720, 1], [2330, 0.45], [3460, 0.16]].map(([hz, sterkte]) => ({ smal: band(hz!, rate, 45), sterkte: sterkte! }));
  const schuur = band(1100, rate, 0.7);
  return opSterkte(zonderGedreun(maakLus(maakGolf(3.4, rate, (t) => {
    const beef = 0.75 + 0.25 * sinus(6.5, t) * sinus(1.1, t);
    const wit = ruis();
    return tonen.reduce((som, { smal, sterkte }) => som + smal(wit) * sterkte * 4, 0) * beef + schuur(wit) * 0.22;
  }), rate, 0.4), rate), 0.055);
}

/** Zo lang knippert het licht en zo lang bewegen de deuren; gelijk aan `trein/deurdienst.ts`. */
export const [WAARSCHUW_S, DEUR_S] = [1.8, 2.6];

/** Waarschuwing dat de deuren dichtgaan; eigen toon en ritme, precies zo lang als het licht knippert. */
export function deurpiep(rate: number): Golf {
  const [PAS_S, AAN_S] = [0.3, 0.13];
  return opPiek(maakGolf(WAARSCHUW_S, rate, (t) => {
    const u = t % PAS_S;
    return (sinus(1050, t) + 0.2 * sinus(2100, t)) * zacht(0, 0.008, u) * zacht(AAN_S, AAN_S - 0.03, u);
  }), rate, 0.3);
}

/** Schuivende deur: eerst lucht uit het slot. Open eindigt zacht, dicht met een doffe klap op het moment dat hij raakt. */
export function schuifdeur(rate: number, dicht: boolean, zaad = 0): Golf {
  const toeval = maakToeval((dicht ? 107 : 106) + zaad * 13);
  const ruis = witteRuis(toeval);
  const kleur = 0.92 + toeval() * 0.16;
  const [zoef, rail, klap] = [band(1100 * kleur, rate, 0.7), band(320 * kleur, rate, 1), band(120, rate, 1.2)];
  return opPiek(maakGolf(DEUR_S + 0.4, rate, (t) => {
    const beweging = zacht(0, 0.35, t) * zacht(DEUR_S, DEUR_S - 0.4, t) * (0.9 + 0.1 * sinus(5.3 * kleur, t));
    const u = t - DEUR_S;
    const lucht = zoef(ruis()) * Math.exp(-t / 0.09) * zacht(0, 0.01, t) * 0.5;
    const stoot = u > 0 ? klap(ruis()) * Math.exp(-u / 0.04) * (dicht ? 3.4 : 1.1) : 0;
    return lucht + (rail(ruis()) * 0.5 + zoef(ruis()) * 0.14) * beweging + stoot;
  }), rate, 0.45);
}
