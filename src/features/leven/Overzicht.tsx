import { useState } from 'react';
import { euro } from '@/lib/leven/dag';
import { TAKEN } from '@/lib/leven/keuzes';
import { lokaalBewaard } from '@/lib/leven/opslag';
import { geluk, hoofdstukken, punten, wensen, type Leven, type Opdracht } from '@/lib/leven/voortgang';
import { aanpak, breekbaar, nood, nuTeDoen, TEKENS, type Plek } from '@/lib/leven/wegen';
import s from './MijnLeven.module.css';

export type Dieper = 'thuis' | 'punten' | 'profiel';
/** Stopt de telefoon weg; met een plek erbij wijst het spel je de weg erheen. */
export type Ga = (plek: Plek | null) => void;

const stand = ({ taak, aantal }: Opdracht) => {
  const [, max, maat]: readonly [string, number, string?] = TAKEN[taak];
  return max > 1 ? `${Math.floor(aantal)} van ${max}${maat ? ` ${maat}` : ''}` : '';
};

/** Het enige dat je nu hoeft te weten: wat, hoe, en een knop om te beginnen. */
function Nu({ leven, taak, ga, thuis }: { leven: Leven; taak: Opdracht | null; ga: Ga; thuis: () => void }) {
  const zorg = nood(leven);
  if (zorg) {
    return (
      <section className={s.nu} aria-label="Nu">
        <small>Eerst dit</small>
        <h2>{zorg === 'honger' ? 'Eet iets' : 'Rust uit'}</h2>
        <p>{zorg === 'honger' ? 'Je hebt veel trek. Eet thuis of iets uit je rugzak.' : 'Je bent moe. Slaap thuis of ga ergens zitten.'}</p>
        <button type="button" className={s.groot} onClick={thuis}>Naar huis</button>
      </section>
    );
  }
  if (!taak) {
    return (
      <section className={s.nu} aria-label="Nu">
        <small>Alles gehaald</small>
        <h2>{leven.doel}</h2>
        <p>Je levensdoel en alle wensen zijn klaar. Kies een nieuw levensdoel, of geniet van Delft.</p>
        <button type="button" className={s.groot} onClick={() => ga(null)}>Naar Delft</button>
      </section>
    );
  }
  const { hoe, plek } = aanpak(taak.taak);
  const meer = stand(taak);
  return (
    <section className={s.nu} aria-label="Nu">
      <small>{taak.bron === leven.doel ? 'Nu te doen' : `Wens · ${taak.bron}`}</small>
      <h2>{TAKEN[taak.taak][0]}</h2>
      <p>{hoe}</p>
      {meer && <>
        <progress aria-label={TAKEN[taak.taak][0]} value={taak.aantal} max={TAKEN[taak.taak][1]} />
        <span className={s.stand}>{meer}</span>
      </>}
      <button type="button" className={s.groot} onClick={() => ga(plek)}>{plek ? 'Wijs de weg' : 'Ga op pad'}</button>
    </section>
  );
}

function Meters({ dag, open }: { dag: Leven['dag']; open: () => void }) {
  const honger = Math.round(dag.honger);
  const energie = Math.round(dag.energie);
  return (
    <button type="button" className={s.meters} onClick={open}
      aria-label={`Honger ${honger}%, energie ${energie}%, ${euro(dag.cent)}. Open thuis`}>
      <span>Honger<progress className={s.balk} value={honger} max={100} data-let-op={honger >= 85 || undefined} /></span>
      <span>Energie<progress className={s.balk} value={energie} max={100} data-let-op={energie <= 15 || undefined} /></span>
      <span>Geld<b>{euro(dag.cent)}</b></span>
    </button>
  );
}

/** Je levensdoel als weg met zes stappen. Alleen de stappen van het open hoofdstuk kun je kiezen. */
function Weg({ leven, nu, kies }: { leven: Leven; nu: string | undefined; kies: (id: string) => void }) {
  const delen = hoofdstukken(leven);
  const open = delen.findIndex((deel) => !deel.klaar);
  const stappen = delen.flatMap(({ missies }, deel) => missies.map((missie) => ({ missie, deel })));
  const klaar = stappen.filter(({ missie }) => missie.klaar).length;
  return (
    <section aria-label="Je levensdoel">
      <h3 className={s.kopje}>{leven.doel} · {klaar} van {stappen.length}</h3>
      <ol className={s.weg}>
        {stappen.map(({ missie, deel }, i) => {
          const dicht = open >= 0 && deel > open;
          const staat = missie.klaar ? 'klaar' : dicht ? 'dicht' : missie.id === nu ? 'nu' : 'open';
          const extra = staat === 'klaar' ? 'Klaar' : dicht ? 'Later' : stand(missie);
          return (
            <li key={missie.id} data-staat={staat}>
              <span className={s.punt} aria-hidden="true">{missie.klaar ? '✓' : i + 1}</span>
              <button type="button" className={s.stap} disabled={missie.klaar || dicht} aria-current={staat === 'nu' ? 'step' : undefined}
                onClick={() => kies(missie.id)}>
                {aanpak(missie.taak).kort}{extra && <small>{extra}</small>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Eigenschappen({ leven, nu, kies }: { leven: Leven; nu: string | undefined; kies: (id: string) => void }) {
  return (
    <section aria-label="Je eigenschappen">
      <h3 className={s.kopje}>Jij wilt ook graag</h3>
      <div className={s.kaarten}>
        {wensen(leven).map((wens, i) => {
          const trek = leven.trekken[i]!;
          return (
            <button key={trek} type="button" lang="nl" className={s.kaart}
              data-staat={wens.klaar ? 'klaar' : wens.id === nu ? 'nu' : 'open'}
              disabled={wens.klaar} onClick={() => kies(wens.id)}>
              <span className={s.teken} aria-hidden="true">{TEKENS[trek]}</span>
              <b>{breekbaar(trek)}</b>
              <small>{wens.klaar ? 'Beide wensen vervuld' : aanpak(wens.taak).kort}</small>
              {!wens.klaar && stand(wens) && <progress className={s.balk} aria-label={stand(wens)}
                value={wens.aantal} max={TAKEN[wens.taak][1]} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Overzicht({ leven, ga, dieper }: { leven: Leven; ga: Ga; dieper: (waar: Dieper) => void }) {
  const [gekozen, zet] = useState<string | null>(null);
  const taak = nuTeDoen(leven, gekozen);
  const kies = (id: string) => {
    zet(id);
    document.getElementById('leven-nu')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };
  // Bij honger of moeheid staat er iets anders bovenaan; dan is er geen gekozen stap.
  const nu = nood(leven) ? undefined : taak?.id;
  return (
    <>
      {!lokaalBewaard() && <p role="alert">Opslaan lukt niet. Je voortgang blijft alleen in dit venster staan.</p>}
      <div id="leven-nu" aria-live="polite"><Nu leven={leven} taak={taak} ga={ga} thuis={() => dieper('thuis')} /></div>
      <Meters dag={leven.dag} open={() => dieper('thuis')} />
      <Weg leven={leven} nu={nu} kies={kies} />
      <Eigenschappen leven={leven} nu={nu} kies={kies} />
      <div className={s.rijen}>
        <button type="button" className={s.rij} onClick={() => dieper('thuis')}>
          <span>Thuis</span><small>{leven.dag.huis ?? 'Kies je huis'} ›</small>
        </button>
        <button type="button" className={s.rij} onClick={() => dieper('punten')}>
          <span>Geluk en punten</span><small>{geluk(leven).gevoel} · {punten(leven)} ›</small>
        </button>
        <button type="button" className={s.rij} onClick={() => dieper('profiel')}>
          <span>Eigenschappen en levensdoel</span><small>Wijzigen ›</small>
        </button>
      </div>
    </>
  );
}
