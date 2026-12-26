import type { Openingstijd } from '@/services/ov/types';

const deel = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const DAGEN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const minuten = (tijd: string) => Number(tijd.slice(0, 2)) * 60 + Number(tijd.slice(3, 5));

/** Is een zaak nu open? Null als er geen tijden bekend zijn. Let op zaken die pas na middernacht sluiten. */
export function isOpen(uren: readonly Openingstijd[], nu: Date): boolean | null {
  if (uren.length === 0) return null;
  const stukken = Object.fromEntries(deel.formatToParts(nu).map(({ type, value }) => [type, value]));
  const dag = DAGEN.indexOf(stukken.weekday!) + 1;
  const tijd = minuten(`${stukken.hour}:${stukken.minute}`);
  const gisteren = dag === 1 ? 7 : dag - 1;
  return uren.some(({ dag: d, van, tot, volgendeDag }) => {
    const [begin, eind] = [minuten(van), minuten(tot)];
    const naMiddernacht = volgendeDag || eind <= begin;
    if (d === dag && tijd >= begin && (naMiddernacht || tijd < eind)) return true;
    return naMiddernacht && d === gisteren && tijd < eind % 1440;
  });
}
