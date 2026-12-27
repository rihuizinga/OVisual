import type { Beeldnaam } from './beeld';

/** Zo lang is een poortje rood nadat er iemand zonder kaart doorheen ging. */
export const ALARM_S = 5;
/** Vol rood en het rode kruis wisselen elk zo lang: ruim onder twee keer knipperen per seconde. */
const WISSEL_S = 0.35;

/** Wat de lichten tonen; null zonder alarm. */
export type Alarmbeeld = Extract<Beeldnaam, 'alarmlicht' | 'verboden'> | null;

export function maakAlarm() {
  let [nog, knippert] = [0, false];
  return {
    begin: (metKnipperen: boolean) => void ([nog, knippert] = [ALARM_S, metKnipperen]),
    ververs(sec: number): Alarmbeeld {
      nog = Math.max(0, nog - sec);
      if (nog === 0) return null;
      return knippert && Math.floor((ALARM_S - nog) / WISSEL_S) % 2 === 1 ? 'verboden' : 'alarmlicht';
    },
  };
}
