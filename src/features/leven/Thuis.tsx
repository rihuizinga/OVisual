import { useState } from 'react';
import { dagen, euro, huizen, HUIZEN, jarig, maanden, thuis, type Dag, type Huis } from '@/lib/leven/dag';
import { veranderDag } from '@/lib/leven/opslag';
import s from './Leven.module.css';

function Verhuizen({ dag, klaar }: { dag: Dag; klaar: () => void }) {
  const [huis, kies] = useState<Huis | null>(dag.huis);
  const [maand, zetMaand] = useState(dag.maand || 1);
  const [datum, zetDag] = useState(dag.dag || 1);
  return (
    <fieldset className={s.veld}>
      <legend>Waar woon je in Delft?</legend>
      {huizen.map((naam) => (
        <label key={naam} className={s.doel}>
          <input type="radio" name="huis" checked={naam === huis} onChange={() => kies(naam)} />
          <span><b>{naam}</b><small>{HUIZEN[naam]}</small></span>
        </label>
      ))}
      <h3>Verjaardag van je personage</h3>
      <div className={s.datum}>
        <select aria-label="Dag" value={datum} onChange={(e) => zetDag(Number(e.target.value))}>
          {Array.from({ length: dagen(maand) }, (_, i) => <option key={i}>{i + 1}</option>)}
        </select>
        <select aria-label="Maand" value={maand} onChange={(e) => {
          const m = Number(e.target.value);
          zetDag(Math.min(datum, dagen(m)));
          zetMaand(m);
        }}>
          {maanden.map((naam, i) => <option value={i + 1} key={naam}>{naam}</option>)}
        </select>
      </div>
      <p className={s.tip}>Op die datum krijg je één keer per jaar € 25 cadeau als je speelt.</p>
      <div className={s.acties}>
        {dag.huis && <button type="button" onClick={klaar}>Annuleren</button>}
        <button type="button" disabled={!huis} onClick={() => {
          if (huis) veranderDag((nu) => ({ ...nu, huis, maand, dag: datum }));
          klaar();
        }}>Hier wil ik wonen</button>
      </div>
    </fieldset>
  );
}

export function Thuis({ dag }: { dag: Dag }) {
  const [wijzig, zet] = useState(false);
  if (!dag.huis || wijzig) return <Verhuizen dag={dag} klaar={() => zet(false)} />;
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
        <button type="button" onClick={() => zet(true)}>Huis of verjaardag wijzigen</button>
      </div>
      {!werken && <p>Voor werk heb je minstens 25% energie en minder dan 85% honger nodig.</p>}
      <p className={s.tip}>Boodschappen gaan van je saldo af. Je kunt rood staan. Wensen leveren € 3 op en missies € 10.</p>
      <p className={s.tip}>Eet uit je tas of thuis. Als je al vol zit, wordt je avatar geleidelijk steviger.
        Wandelen, rollen en fietsen bouwen conditie op en kosten daardoor steeds minder energie. Zitten geeft energie terug.</p>
    </>
  );
}
