import { useLayoutEffect, useRef, useState } from 'react';
import { dagen, huizen, HUIZEN, maanden, type Huis } from '@/lib/leven/dag';
import { DOELEN, doelen, trekken, type Doel, type Trek } from '@/lib/leven/keuzes';
import { breekbaar, TEKENS } from '@/lib/leven/wegen';
import { profiel, type Leven } from '@/lib/leven/voortgang';
import { kiesLeven, mijnLeven } from '@/lib/leven/opslag';
import oud from './Leven.module.css';
import s from './MijnLeven.module.css';

export type Vraag = 'wie' | 'doel' | 'huis' | 'jarig';
interface Antwoorden { trekken: Trek[]; doel: Doel | null; huis: Huis | null; maand: number; dag: number }
interface Veld { nu: Antwoorden; zet: (deel: Partial<Antwoorden>) => void }

const VRAGEN: Record<Vraag, { kop: string; uitleg: string; klaar: (a: Antwoorden) => boolean }> = {
  wie: { kop: 'Wie ben jij?', uitleg: 'Kies drie eigenschappen. Elke eigenschap geeft je wensen.', klaar: (a) => a.trekken.length === 3 },
  doel: { kop: 'Wat wil je bereiken?', uitleg: 'Dit wordt je weg door Delft, in zes stappen.', klaar: (a) => !!a.doel },
  huis: { kop: 'Waar woon je?', uitleg: 'Thuis kun je eten, slapen en werken.', klaar: (a) => !!a.huis },
  jarig: { kop: 'Wanneer ben je jarig?', uitleg: 'Speel je op die dag, dan krijg je € 25 cadeau.', klaar: () => true },
};

function Wie({ nu: { trekken: keuze }, zet }: Veld) {
  return (
    <div className={s.opties} role="group" aria-label="Eigenschappen">
      {trekken.map((trek) => {
        const aan = keuze.includes(trek);
        return (
          <button key={trek} type="button" className={s.optie} aria-pressed={aan} disabled={!aan && keuze.length === 3}
            onClick={() => zet({ trekken: aan ? keuze.filter((t) => t !== trek) : [...keuze, trek] })}>
            <span className={s.teken} aria-hidden="true">{TEKENS[trek]}</span>{breekbaar(trek)}
          </button>
        );
      })}
    </div>
  );
}

/** Lijst waar je er één uit kiest, met een regel uitleg per keuze. */
function Lijst<T extends string>({ naam, opties, keuze, uitleg, kies }: {
  naam: string; opties: readonly T[]; keuze: T | null; uitleg: (optie: T) => string; kies: (optie: T) => void;
}) {
  return (
    <div className={s.opties} data-breed="" role="group" aria-label={naam}>
      {opties.map((optie) => (
        <button key={optie} type="button" className={s.optie} aria-pressed={optie === keuze} onClick={() => kies(optie)}>
          <span>{optie}</span><small>{uitleg(optie)}</small>
        </button>
      ))}
    </div>
  );
}

function Jarig({ nu: { dag, maand }, zet }: Veld) {
  return (
    <div className={`${oud.thuis} ${oud.datum}`}>
      <select aria-label="Dag" value={dag} onChange={({ target }) => zet({ dag: Number(target.value) })}>
        {Array.from({ length: dagen(maand) }, (_, i) => <option key={i}>{i + 1}</option>)}
      </select>
      <select aria-label="Maand" value={maand} onChange={({ target }) => {
        const nieuw = Number(target.value);
        zet({ maand: nieuw, dag: Math.min(dag, dagen(nieuw)) });
      }}>
        {maanden.map((naam, i) => <option value={i + 1} key={naam}>{naam}</option>)}
      </select>
    </div>
  );
}

function Veldvan({ vraag, ...veld }: Veld & { vraag: Vraag }) {
  const { nu, zet } = veld;
  if (vraag === 'wie') return <Wie {...veld} />;
  if (vraag === 'doel') {
    return <Lijst naam="Levensdoelen" opties={doelen} keuze={nu.doel} kies={(doel) => zet({ doel })}
      uitleg={(doel) => DOELEN[doel].map(([naam]) => naam).join(' · ')} />;
  }
  if (vraag === 'huis') {
    return <Lijst naam="Huizen" opties={huizen} keuze={nu.huis} kies={(huis) => zet({ huis })} uitleg={(huis) => HUIZEN[huis]} />;
  }
  return <Jarig {...veld} />;
}

function bewaar({ trekken: keuze, doel, huis, maand, dag }: Antwoorden) {
  if (!doel) return;
  const nieuw = profiel(keuze, doel, mijnLeven());
  kiesLeven(huis ? { ...nieuw, dag: { ...nieuw.dag, huis, maand, dag } } : nieuw);
}

/** Eén vraag per scherm. Je antwoorden blijven staan als je een vraag teruggaat; pas na de laatste vraag bewaren we ze. */
export function Vragen({ leven, vragen, stap, naar, klaar }: {
  leven: Leven | null; vragen: readonly Vraag[]; stap: number; naar: (stap: number) => void; klaar: () => void;
}) {
  const [nu, vul] = useState<Antwoorden>({
    trekken: leven?.trekken ?? [], doel: leven?.doel ?? null,
    huis: leven?.dag.huis ?? null, maand: leven?.dag.maand || 1, dag: leven?.dag.dag || 1,
  });
  const kop = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    kop.current?.focus({ preventScroll: true });
    kop.current?.closest('section')?.scrollIntoView?.({ block: 'start' });
  }, [stap]);
  const vraag = vragen[stap]!;
  const { kop: titel, uitleg, klaar: af } = VRAGEN[vraag];
  const laatste = stap === vragen.length - 1;
  return (
    <>
      <div className={s.stippen} aria-hidden="true">{vragen.map((v, i) => <span key={v} data-klaar={i <= stap || undefined} />)}</div>
      <h2 ref={kop} tabIndex={-1} className={s.vraag}>
        <span className="alleen-voorlezen">Vraag {stap + 1} van {vragen.length}. </span>{titel}
      </h2>
      <p>{uitleg}</p>
      <Veldvan vraag={vraag} nu={nu} zet={(deel) => vul({ ...nu, ...deel })} />
      <div className={s.verder}>
        <button type="button" className={s.groot} disabled={!af(nu)} onClick={() => {
          if (!laatste) return naar(stap + 1);
          bewaar(nu);
          klaar();
        }}>
          {vraag === 'wie' && nu.trekken.length < 3 ? `Nog ${3 - nu.trekken.length} kiezen`
            : !laatste ? 'Verder' : leven ? 'Opslaan' : 'Begin mijn leven'}
        </button>
      </div>
    </>
  );
}
