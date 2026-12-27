import { draaiing } from '../indeling/stelsel';
import type { Meubel } from '../indeling/typen';
import { plankenVan } from '../indeling/vakken';
import { eigenHout, wandbord, wijsbord } from './bordjes';
import { kleur } from './bouwer';
import type { Werk } from './koeling';

const [METAAL, PLANK, RAND] = [kleur('#3a3d41'), kleur('#f1efe9'), kleur('#fbfaf6')];
const BORDEN: Record<string, string> = {
  snack: 'Lekkers', lezen: 'Kranten en bladen', brood: 'Uit de oven', fruit: 'Fruit', cadeau: 'Cadeautjes',
  drinken: 'Drinken', vers: 'Vers', verzorging: 'Verzorging', gezond: 'Gezondheid', burger: 'Burgers', sushi: 'Sushi', japans: 'Japans',
};

/** Open schap: houten zijkanten, lichte planken en een lampje onder de kap. */
export function bouwSchap({ bouw, gloed, vel, tint }: Werk, meubel: Meubel) {
  const { breed, diep, hoog, x, z, hoek, inhoud = [] } = meubel;
  const half = breed / 2;
  const [nerf, overeind] = [eigenHout(vel, meubel), eigenHout(vel, meubel, true)];
  const wit = kleur('#ffffff');
  for (const een of [bouw, gloed]) een.zet(x, 0, z, draaiing(hoek));
  const laag = hoog < 1.6;
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed - 0.058, 0.12, diep - 0.05], kleur: METAAL, zonder: ['onder', 'achter'] });
  bouw.doos({ op: [0, 0.12, 0.01], maat: [breed - 0.058, hoog - 0.15, 0.02], kleur: kleur('#e6dfd2'), zonder: ['onder'] });
  for (const kant of [-1, 1]) {
    bouw.doos({
      op: [kant * (half - 0.014), 0, diep / 2], maat: [0.028, hoog, diep], kleur: wit,
      beeld: { links: overeind, rechts: overeind, voor: overeind, boven: nerf }, zonder: ['onder'],
    });
  }
  const rondom = { voor: nerf, boven: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, hoog - 0.03, diep / 2], maat: [breed, 0.03, diep], kleur: wit, beeld: rondom });
  const { hoogtes } = plankenVan(meubel)!;
  hoogtes.forEach((y, i) => {
    // Onder de plank erboven valt weinig licht: daar is de achterwand donkerder.
    const [licht, donker] = [kleur('#e6dfd2', 0.95), kleur('#e6dfd2', 0.5)];
    bouw.paneel([-half + 0.028, half - 0.028], [y, hoogtes[i + 1] ?? hoog - 0.03], 0.024, [licht, licht, donker, donker]);
    const zonder = ['achter', 'links', 'rechts'] as const;
    bouw.doos({ op: [0, y - 0.014, diep / 2], maat: [breed - 0.056, 0.012, diep - 0.05], kleur: PLANK, zonder });
    bouw.doos({ op: [0, y - 0.044, diep - 0.038], maat: [breed - 0.056, 0.042, 0.012], kleur: RAND, zonder });
  });
  if (laag) return;
  const lamp = { maat: [breed - 0.1, 0.014, 0.03] as const, kleur: kleur('#fff3dc', 1.2) };
  gloed.doos({ op: [0, hoog - 0.045, diep - 0.07], ...lamp, zonder: ['boven', 'achter'] });
  // Bord boven het schap, in de huiskleur.
  const lang = Math.min(breed - 0.06, 1.9);
  const bh = (lang * 88) / 512;
  const beeld = wandbord(vel, BORDEN[inhoud[0] ?? ''] ?? 'Lekkers', tint);
  const [bx, by, bz] = [-half + 0.03, hoog + 0.05, 0.05];
  gloed.vlak([[bx, by, bz], [bx + lang, by, bz], [bx + lang, by + bh, bz], [bx, by + bh, bz]], kleur('#ffffff', 0.85), beeld);
}

/** Krantenrek: schuine bakken boven elkaar. */
export function bouwRek(werk: Werk, meubel: Meubel) {
  bouwSchap(werk, { ...meubel, inhoud: ['lezen'] });
}

/** Lage houten kist op poten met fruit erop, als een marktkraampje. */
export function bouwFruit({ bouw, vel }: Werk, { breed, diep, x, z, hoek }: Meubel) {
  const nerf = eigenHout(vel, { x, z });
  bouw.zet(x, 0, z, draaiing(hoek));
  const wit = kleur('#ffffff', 0.95);
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed - 0.08, 0.5, diep - 0.08], kleur: kleur('#4c5a4b'), zonder: ['onder'] });
  const rondom = { voor: nerf, achter: nerf, links: nerf, rechts: nerf, boven: nerf };
  for (const [y, van, tot] of [[0.7, diep * 0.42, diep], [0.86, 0, diep * 0.45]] as const) {
    const [midden, lang] = [(van + tot) / 2, tot - van];
    bouw.doos({ op: [0, 0.5, midden], maat: [breed, y - 0.51, lang], kleur: wit, beeld: rondom, zonder: ['onder'] });
    bouw.doos({ op: [0, y - 0.06, tot - 0.01], maat: [breed, 0.075, 0.02], kleur: wit, beeld: rondom });
    for (const kant of [-1, 1]) {
      bouw.doos({ op: [(kant * breed) / 2, y - 0.06, midden], maat: [0.02, 0.09, lang], kleur: wit, beeld: rondom });
    }
  }
}

/** Prullenbak in een houten kastje, met een donkere opening. */
export function bouwBak({ bouw, vel }: Werk, { breed, diep, hoog, x, z, hoek }: Meubel) {
  const nerf = eigenHout(vel, { x, z }, true);
  bouw.zet(x, 0, z, draaiing(hoek));
  const rondom = { voor: nerf, links: nerf, rechts: nerf };
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed - 0.03, 0.07, diep - 0.04], kleur: METAAL, zonder: ['onder'] });
  bouw.doos({ op: [0, 0.07, diep / 2], maat: [breed, hoog - 0.07, diep], kleur: kleur('#ffffff'), beeld: rondom, zonder: ['onder'] });
  bouw.paneel([-breed / 2 + 0.06, breed / 2 - 0.06], [hoog - 0.3, hoog - 0.12], diep + 0.003, kleur('#141517'));
  bouw.doos({ op: [0, hoog - 0.12, diep + 0.004], maat: [breed - 0.1, 0.014, 0.012], kleur: kleur('#b9bec2') });
  bouw.doos({ op: [0, hoog - 0.314, diep + 0.004], maat: [breed - 0.1, 0.014, 0.012], kleur: kleur('#b9bec2') });
  const bord = wijsbord(vel, 'Afval', '#4a5057');
  bouw.paneel([-breed / 2 + 0.06, breed / 2 - 0.06], [hoog - 0.46, hoog - 0.36], diep + 0.003, kleur('#ffffff'), bord);
}

/** Stapel mandjes bij de ingang. */
export function bouwMandjes({ bouw, tint }: Werk, { breed, diep, x, z, hoek }: Meubel) {
  bouw.zet(x, 0, z, draaiing(hoek));
  const [vlak, donker] = [kleur(tint, 0.9), kleur(tint, 0.45)];
  bouw.doos({ op: [0, 0, diep / 2], maat: [breed - 0.04, 0.06, diep - 0.02], kleur: METAAL });
  for (let i = 0; i < 6; i++) {
    const y = 0.07 + i * 0.085;
    bouw.doos({ op: [0, y, diep / 2], maat: [breed - 0.09, 0.06, diep - 0.08], kleur: donker, zonder: ['onder', 'boven'] });
    bouw.doos({ op: [0, y + 0.055, diep / 2], maat: [breed - 0.05, 0.026, diep - 0.04], kleur: vlak, zonder: i < 5 ? [] : ['boven'] });
  }
  // Het bovenste mandje is open.
  bouw.vlak([[-0.17, 0.53, diep - 0.08], [0.17, 0.53, diep - 0.08], [0.17, 0.53, 0.08], [-0.17, 0.53, 0.08]], donker);
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [kant * (breed / 2 - 0.06), 0.57, diep / 2], maat: [0.018, 0.16, 0.018], kleur: METAAL });
  }
  bouw.doos({ op: [0, 0.72, diep / 2], maat: [breed - 0.1, 0.022, 0.026], kleur: METAAL });
}
