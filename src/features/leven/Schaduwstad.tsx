import { useState } from 'react';
import { veranderDag } from '@/lib/leven/opslag';
import { klussen, pauze, risico, waag, type Klus } from '@/lib/leven/schaduw';
import { euro, type Dag } from '@/lib/leven/dag';
import s from './Leven.module.css';

export function Schaduwstad({ dag }: { dag: Dag | undefined }) {
  const [keuze, kies] = useState<Klus | null>(null);
  if (!dag) return <p>Maak eerst een profiel in Mijn leven.</p>;
  const wacht = pauze(dag);
  return (
    <>
      <h3>Schaduwstad · Crimineel</h3>
      <p>Een fictief avontuur. Elke klus kost 20 energie. Spanning verlaagt je geluk en vergroot de pakkans.
        Speel verder in Delft om tot rust te komen.</p>
      {dag.vak !== 'Crimineel' ?
        <div className={s.acties}>
          <button type="button" onClick={() => veranderDag((d) => ({ ...d, vak: 'Crimineel' }))}>Kies deze carrière</button>
        </div> : <>
          <div className={s.kop}>
            <small>{dag.misdaden >= 4 ? 'Doel behaald' : 'Doel · vier geslaagde klussen'}</small>
            <p>{dag.misdaden} gelukt · {dag.gepakt} betrapt · Netto {euro(dag.buit)}</p>
            <div className={s.geluk}>
              <label htmlFor="spanning">Spanning {Math.ceil(dag.spanning)}%</label>
              <progress id="spanning" value={dag.spanning} max={100} />
            </div>
            <b role="status">{dag.uitslag}</b>
          </div>
          <p>Begin met diefstal. Na één succes kun je inbreken en na drie een overval spelen.</p>
          {wacht && <p>{wacht}</p>}
          <div className={s.thuis}>
            {(Object.keys(klussen) as Klus[]).map((naam) => (
              <button key={naam} type="button" disabled={!!wacht || (naam === "Inbraak" && !dag.misdaden) || (naam === "Overval" && dag.misdaden < 3)}
                aria-pressed={keuze === naam} onClick={() => kies(naam)}>
                <b>{naam} · {klussen[naam].doel}</b>
                <small>{risico(dag, naam)}% pakkans · {euro(klussen[naam].buit)} buit · {euro(klussen[naam].boete)} boete</small>
              </button>
            ))}
          </div>
          {keuze && <div className={s.acties}>
            <button type="button" onClick={() => kies(null)}>Afzien</button>
            <button type="button" disabled={!!wacht} onClick={() => {
              veranderDag((d) => waag(d, keuze, Math.random()));
              kies(null);
            }}>{keuze} plegen</button>
          </div>}
        </>}
    </>
  );
}
