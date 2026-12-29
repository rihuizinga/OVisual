import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Houding } from '../typen';

/** Zo vlug draait je lijf naar de kant waar je heen loopt, in radialen per seconde. Je voeten zijn dan al onderweg. */
const DRAAIT = 16;
/** Verder dan dit is het omkeren: dat gaat langs de kortste kant. */
const OMKEREN = 1.9;

/** Draait je lijf naar waar je loopt, terwijl de camera er nog achteraan draait. */
export function maakLijf() {
  let draai = 0;
  return <H extends Houding>(houding: H, sec: number): H => {
    const { koers: doel = 0 } = houding;
    // Van links naar rechts draai je voorlangs, niet met je gezicht naar de camera.
    const over = Math.abs(doel) > OMKEREN || Math.abs(draai) > OMKEREN ? kortsteDraai(doel - draai) : doel - draai;
    draai = kortsteDraai(draai + klem(over, -DRAAIT * sec, DRAAIT * sec));
    return draai === 0 ? houding : { ...houding, hoek: houding.hoek + draai };
  };
}
