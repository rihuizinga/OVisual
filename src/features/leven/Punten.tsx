import { TAKEN } from '@/lib/leven/keuzes';
import { geluk, hoofdstukken, punten, wenslijst, type Leven } from '@/lib/leven/voortgang';
import oud from './Leven.module.css';
import s from './MijnLeven.module.css';

/** Hoe je geluk en je punten werken, en wat je al hebt gehaald. */
export function Punten({ leven }: { leven: Leven }) {
  const { waarde, gevoel } = geluk(leven);
  const gehaald = [...hoofdstukken(leven).flatMap(({ missies }) => missies), ...wenslijst(leven)].filter(({ klaar }) => klaar);
  return (
    <>
      <label className={s.geluk}>
        <span>Geluk · {gevoel}<b>{waarde}%</b></span>
        <progress className={s.balk} value={waarde} max={100} />
      </label>
      <p>Je geluk stijgt als je eet bij trek, uitrust, beweegt en opdrachten haalt.</p>
      <h3 className={s.kopje}>{punten(leven)} gelukspunten</h3>
      <p>Je punten blijven van jou, ook als je moe wordt of een ander levensdoel kiest.</p>
      <dl className={s.rijen}>
        {[
          ['Wens', 25], ['Stap van je levensdoel', 75], ['Halverwege en aan het eind', 500], ['Levensdoel gehaald', 2500],
        ].map(([naam, aantal]) => (
          <div key={naam} className={s.rij}><dt>{naam}</dt><dd>+{aantal!.toLocaleString('nl-NL')}</dd></div>
        ))}
      </dl>
      {gehaald.length > 0 && <>
        <h3 className={s.kopje}>Al gehaald</h3>
        <ul className={oud.lijst}>
          {gehaald.map(({ id, taak, prijs }) => <li key={id}>✓ {TAKEN[taak][0]} · +{prijs}</li>)}
        </ul>
      </>}
    </>
  );
}
