import { Thuis } from './Thuis';
import { euro } from '@/lib/leven/dag';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { DOELEN, TAKEN, TREKKEN, doelen, trekken, type Doel, type Trek } from '@/lib/leven/keuzes';
import { kiesLeven, lokaalBewaard, mijnLeven, volgLeven } from '@/lib/leven/opslag';
import { geluk, hoofdstukken, profiel, punten, wensen, wenslijst, type Leven, type Opdracht } from '@/lib/leven/voortgang';
import s from './Leven.module.css';

function useLeven() {
  return useSyncExternalStore(volgLeven, mijnLeven);
}

export function Levensknop({ open }: { open: () => void }) {
  const leven = useLeven();
  return (
    <button type="button" className={s.start} onClick={open}>
      <span aria-hidden="true">★</span>
      <span>Mijn leven<small>{leven ? leven.doel : 'Kies je persoonlijkheid en levensdoel'}</small></span>
      <span aria-hidden="true">›</span>
    </button>
  );
}

function Persoonlijkheid({ keuze, kies }: { keuze: Trek[]; kies: (keuze: Trek[]) => void }) {
  return (
    <fieldset className={s.veld}>
      <legend>Kies drie eigenschappen · {keuze.length}/3</legend>
      <div className={s.keuzes}>
        {trekken.map((trek) => {
          const aan = keuze.includes(trek);
          return (
            <button type="button" key={trek} aria-pressed={aan} disabled={!aan && keuze.length === 3}
              onClick={() => kies(aan ? keuze.filter((t) => t !== trek) : [...keuze, trek])}>
              {aan && '✓ '}{trek}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {keuze.map((trek) => <p key={trek} className={s.tip}><b>{trek}</b> · {TAKEN[TREKKEN[trek][0]][0]}</p>)}
      </div>
    </fieldset>
  );
}

function Bewerken({ leven, klaar }: { leven: Leven | null; klaar: () => void }) {
  const [keuze, kies] = useState<Trek[]>(leven?.trekken ?? []);
  const [doel, zet] = useState<Doel | null>(leven?.doel ?? null);
  const [tweede, stap] = useState(false);
  const kop = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    kop.current?.focus({ preventScroll: true });
    kop.current?.closest('section')?.scrollIntoView?.({ block: 'start' });
  }, [tweede]);
  return (
    <>
      <div className={s.kop}>
        <small>DELFT · STAP {tweede ? 2 : 1} VAN 2</small>
        <h2 ref={kop} tabIndex={-1}>{tweede ? 'Wat wil je bereiken?' : 'Wie ben jij?'}</h2>
        <p>{tweede ? 'Ieder levensdoel heeft twee hoofdstukken.' : 'Elke eigenschap geeft je een wens. De eerste zie je hieronder.'}</p>
      </div>
      {!tweede ? <Persoonlijkheid keuze={keuze} kies={kies} /> : (
        <fieldset className={s.veld}>
          <legend>Kies één levensdoel</legend>
          {doelen.map((naam) => (
            <label key={naam} className={s.doel}>
              <input type="radio" name="levensdoel" checked={naam === doel} onChange={() => zet(naam)} />
              <span><b>{naam}</b><small>{DOELEN[naam][0][0]} · {DOELEN[naam][1][0]}</small></span>
            </label>
          ))}
          {doel && <div aria-live="polite">
            <h3>Je eerste missies</h3>
            {DOELEN[doel].map(([naam, ...taken], i) => i === 0 && <ul key={naam}>
              {taken.map((t) => <li key={t}>{TAKEN[t][0]}</li>)}
            </ul>)}
          </div>}
        </fieldset>
      )}
      <div className={s.acties}>
        {tweede && <button type="button" onClick={() => stap(false)}>Vorige</button>}
        {!tweede ? <button type="button" disabled={keuze.length !== 3} onClick={() => stap(true)}>Kies levensdoel →</button> :
          <button type="button" disabled={!doel} onClick={() => {
            if (doel) kiesLeven(profiel(keuze, doel, mijnLeven()));
            klaar();
          }}>{leven ? 'Opslaan' : 'Begin mijn leven'}</button>}
      </div>
      {leven && <p className={s.tip}>Je eerdere voortgang en punten blijven bewaard.</p>}
    </>
  );
}

function Taakregel({ taak, wens = false }: { taak: Opdracht; wens?: boolean }) {
  const [naam, max, maat]: readonly [string, number, string?] = TAKEN[taak.taak];
  return (
    <li className={s.taak} data-klaar={taak.klaar}>
      <span aria-hidden="true">{taak.klaar ? '✓' : '○'}</span>
      <div>
        {wens && <small>{taak.bron}</small>}
        <b>{naam}</b>
        {max > 1 && <progress aria-label={naam} value={taak.aantal} max={max} />}
        <small>{taak.klaar ? 'Behaald' : `${Math.floor(taak.aantal)} / ${max} ${maat ?? ''}`} · +{taak.prijs} punten</small>
      </div>
    </li>
  );
}

function Overzicht({ leven, wijzig }: { leven: Leven; wijzig: () => void }) {
  const { waarde, gevoel } = geluk(leven);
  const af = wenslijst(leven).filter((w) => w.klaar);
  const delen = hoofdstukken(leven);
  const nr = delen.findIndex((deel) => !deel.klaar);
  const [tab, kies] = useState('Wensen');
  return (
    <>
      <div className={s.kop}>
        <small>★ {punten(leven)} gelukspunten</small>
        <h2>{leven.doel}</h2>
        <p>{leven.trekken.join(' · ')}</p>
        <div className={s.geluk}>
          <label htmlFor="geluk">Geluk · {gevoel}<b>{waarde}%</b></label>
          <progress id="geluk" value={waarde} max={100} />
        </div>
        <p>{euro(leven.dag.cent)} · Honger {Math.round(leven.dag.honger)}% · Energie {Math.round(leven.dag.energie)}%</p>
        <button type="button" onClick={wijzig}>Profiel wijzigen</button>
      </div>
      {!lokaalBewaard() && <p role="alert">Opslaan lukt niet. Je voortgang blijft alleen in dit venster staan.</p>}
      <div className={s.tabs}>
        {['Wensen', 'Missies', 'Thuis'].map((naam) =>
          <button key={naam} type="button" aria-pressed={naam === tab} onClick={() => kies(naam)}>{naam}</button>)}
      </div>
      {tab === 'Thuis' ? <Thuis dag={leven.dag} /> : tab === 'Wensen' ? <>
        {!leven.dag.huis && <div className={s.acties}>
          <button type="button" onClick={() => kies('Thuis')}>Kies je huis en verjaardag →</button>
        </div>}
        <p>Stop je telefoon weg om in Delft te spelen. Elke eigenschap geeft je twee wensen, één voor één.</p>
        <ul className={s.lijst}>{wensen(leven).filter((w) => !w.klaar).map((w) => <Taakregel key={w.id} taak={w} wens />)}</ul>
        {af.length === 6 && <p className={s.succes}>Alle zes wensen vervuld!</p>}
        {af.length > 0 && <details>
          <summary>Vervuld · {af.length} van 6</summary>
          <ul className={s.lijst}>{af.map((w) => <Taakregel key={w.id} taak={w} wens />)}</ul>
        </details>}
      </> : <>
        {nr < 0 && <p className={s.succes}>Levensdoel behaald! Je hebt 2.500 extra gelukspunten verdiend.</p>}
        {delen.map(({ naam, klaar, missies }, i) => (
          <section key={naam}>
            <h3>{i + 1}. {naam}</h3>
            {nr >= 0 && i > nr ? <p>Rond eerst hoofdstuk {nr + 1} af.</p> : <>
              <small>{klaar ? 'Behaald · +500 punten' : 'Voltooi dit hoofdstuk voor 500 extra punten'}</small>
              <ul className={s.lijst}>{missies.map((m) => <Taakregel key={m.id} taak={m} />)}</ul>
            </>}
          </section>
        ))}
      </>}
    </>
  );
}

export function MijnLeven({ onTerug }: { onTerug: () => void }) {
  const leven = useLeven();
  const [wijzig, zet] = useState(false);
  const uitleg = <Uitleg titel="Mijn leven">
    <p>Stop je telefoon weg en voer de opdrachten uit in Delft. Je voortgang wordt vanzelf bijgehouden op dit toestel.</p>
    <p>Alleen het open hoofdstuk telt mee. Een actie kan tegelijk een wens en een missie vervullen.</p>
    <p>De geluksmeter stijgt met eten bij trek, rust, conditie en behaalde opdrachten.
      Je gelukspunten blijven van jou, ook als je moe wordt.</p>
    <p>Je krijgt 25 punten per wens, 75 per missie, 500 per hoofdstuk en 2.500 voor je levensdoel.</p>
  </Uitleg>;
  return (
    <section className={s.leven}>
      <Schermkop titel="Mijn leven" uitleg={uitleg} onTerug={wijzig ? () => zet(false) : onTerug} />
      {leven && !wijzig ? <Overzicht leven={leven} wijzig={() => zet(true)} /> : <Bewerken leven={leven} klaar={() => zet(false)} />}
    </section>
  );
}
