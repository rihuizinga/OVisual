import type { Draagsel } from '@/lib/winkel/draagsel';
import type { Opeten } from '@/lib/winkel/opeten';
import type { Tas } from '@/lib/winkel/tas';
import { IK } from '../bouwWinkel';
import type { Handproducten } from '../product/inHand';
import type { Handkeuze } from './hand';
import type { Zaak } from './zaak';

const draag = (los: Handproducten, draagsel: Draagsel | null, tint: string): Handkeuze =>
  draagsel && [`${draagsel.soort} ${draagsel.producten.join()}`, () => los.maakDraagsel(draagsel, tint)];

const bonnetje = (los: Handproducten): Handkeuze => ['bonnetje', () => los.maakAfval('bonnetje')];

/** Wat een klant bij zich heeft: eerst nog los of in een mandje, dan een bonnetje voor het poortje. Een tas zet niemand daarvoor neer. */
export function klanthand(los: Handproducten, { draagboek, binnen, tint }: Zaak, wie: string): Handkeuze {
  const draagsel = draagboek.onbetaald(wie) ?? draagboek.betaald(wie);
  return binnen.staat.bonnen.inHand(wie) && draagsel?.soort !== 'tas' ? bonnetje(los) : draag(los, draagsel, tint);
}

/** Wat de speler vasthoudt: wat je opeet of weg moet gooien, wat je van het schap pakte, je bonnetje voor het poortje, en anders je tas. */
export function spelerhand(los: Handproducten, opeten: Opeten, tas: Tas, zaken: () => readonly Zaak[]): Handkeuze {
  const mijn = opeten.vast();
  if (mijn && 'afval' in mijn) return [mijn.afval, () => los.maakAfval(mijn.afval)];
  if (mijn) return [`${mijn.product} ${mijn.deel}`, () => los.maak(mijn.product, mijn.deel)];
  for (const { draagboek, tint } of zaken()) {
    const onbetaald = draagboek.onbetaald(IK);
    if (onbetaald) return draag(los, onbetaald, tint);
  }
  if (zaken().some(({ binnen }) => binnen.staat.bonnen.inHand(IK))) return bonnetje(los);
  const over = tas.inhoud().dingen.map(({ product }) => product);
  // De tas is leeg: die vouw je op.
  if (over.length === 0) for (const { draagboek } of zaken()) draagboek.vergeet(IK);
  const inTas = zaken().some(({ draagboek }) => draagboek.betaald(IK)?.soort === 'tas');
  return inTas ? draag(los, { soort: 'tas', producten: over }, '') : null;
}
