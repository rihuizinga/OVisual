import { euro, HUIZEN, jarig, maanden, thuis, type Dag } from '@/lib/leven/dag';
import { veranderDag } from '@/lib/leven/opslag';
import s from './Leven.module.css';

/** Wat je thuis kunt doen, met je meters erbij. */
export function Thuis({ dag, verhuis }: { dag: Dag; verhuis: () => void }) {
  if (!dag.huis) return null;
  const { eten, slapen, werken, ontbijt, prijs, loon } = thuis(dag);
  const waarden = { Honger: dag.honger, Energie: dag.energie, Conditie: dag.fit, 'Extra lichaamsbouw': dag.extra };
  return (
    <>
      <h3>{dag.huis} · {HUIZEN[dag.huis].split(' · ')[0]}</h3>
      <p>Verjaardag op {dag.dag} {maanden[dag.maand - 1]}</p>
      {jarig(dag, new Date()) && <p className={s.succes}>Gefeliciteerd! Vandaag ben je jarig.</p>}
      <div className={s.meters}>
        {Object.entries(waarden).map(([naam, n]) => (
          <label key={naam}>{naam} · {Math.round(n)}%<progress value={n} max={100} /></label>
        ))}
      </div>
      <p role="status">{dag.laatste} · Saldo {euro(dag.cent)}</p>
      <div className={s.thuis}>
        <button type="button" disabled={!eten} onClick={() => eten && veranderDag(() => eten)}>Eet thuis · −{euro(prijs)}</button>
        {ontbijt && <button type="button" onClick={() => veranderDag(() => ontbijt)}>Gratis noodmaaltijd</button>}
        <button type="button" disabled={dag.energie >= slapen.energie} onClick={() => veranderDag(() => slapen)}>Slapen</button>
        <button type="button" disabled={!werken} onClick={() => werken && veranderDag(() => werken)}>Thuiswerken · +{euro(loon)}</button>
        <button type="button" onClick={verhuis}>Huis of verjaardag wijzigen</button>
      </div>
      {!werken && <p>Voor werk heb je minstens 25% energie en minder dan 85% honger nodig.</p>}
      <p className={s.tip}>Boodschappen gaan van je saldo af. Je kunt rood staan. Wensen leveren € 3 op en missies € 10.</p>
      <p className={s.tip}>Eet uit je tas of thuis. Als je al vol zit, wordt je avatar geleidelijk steviger.
        Wandelen, rollen en fietsen bouwen conditie op en kosten daardoor steeds minder energie. Zitten geeft energie terug.</p>
    </>
  );
}
