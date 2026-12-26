import { getalOf } from './plaatsing';

const doelen = new WeakMap<AudioParam, number>();

/** Stelt een waarde meteen in; alleen voor iets dat nog niet klinkt. */
export function zetVast(param: AudioParam, waarde: number) {
  param.value = getalOf(waarde);
  doelen.set(param, getalOf(waarde));
}

/** Schuift vloeiend naar een waarde, zodat je nooit een tik hoort. Doet niets als het verschil niet te horen is. */
export function richt(param: AudioParam, waarde: number, nu: number, traagheid = 0.05) {
  const doel = getalOf(waarde);
  const vorig = doelen.get(param) ?? param.value;
  if (doel === vorig || (doel !== 0 && Math.abs(doel - vorig) < Math.abs(vorig) * 0.004)) return;
  doelen.set(param, doel);
  param.setTargetAtTime(doel, nu, traagheid);
}

/** Springt op een vast moment naar een waarde; alleen als er dan niets klinkt. */
export function plan(param: AudioParam, waarde: number, wanneer: number) {
  doelen.set(param, getalOf(waarde));
  param.setValueAtTime(getalOf(waarde), wanneer);
}
