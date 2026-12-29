import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Houding } from '../typen';

/** Zo vlug draait je lijf naar de kant waar je heen loopt, in radialen per seconde. Je voeten zijn dan al onderweg. */
const DRAAIT = 16;
/** Loop je verder dan dit van je blik af, dan stap je achteruit in plaats van je om te draaien; en zo dichtbij weer gewoon. */
const [ACHTERUIT, WEER_VOORUIT] = [1.9, 1.7];

/** Draait je lijf naar waar je loopt, terwijl jij blijft kijken waar de camera kijkt. Zo zie je nooit je eigen gezicht. */
export function maakLijf() {
  let [draai, achteruit] = [0, false];
  return <H extends Houding>(houding: H, sec: number, opTrap: boolean): H => {
    const { koers } = houding;
    // Achterstevoren op een trap valt je voet naast de trede: daar draai je je wel om.
    achteruit = koers !== undefined && !opTrap && Math.abs(koers) > (achteruit ? WEER_VOORUIT : ACHTERUIT);
    const doel = achteruit ? kortsteDraai(koers! + Math.PI) : (koers ?? 0);
    // Van links naar rechts draai je voorlangs, nooit met je gezicht naar de camera.
    const over = Math.abs(doel) > ACHTERUIT || Math.abs(draai) > ACHTERUIT ? kortsteDraai(doel - draai) : doel - draai;
    draai = kortsteDraai(draai + klem(over, -DRAAIT * sec, DRAAIT * sec));
    if (koers === undefined && draai === 0) return houding;
    return { ...houding, hoek: houding.hoek + draai, achteruit: !opTrap && koers !== undefined && Math.cos(koers - draai) < -0.01 };
  };
}
