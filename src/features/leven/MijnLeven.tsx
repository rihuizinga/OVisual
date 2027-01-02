import { useState, useSyncExternalStore } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { mijnLeven, volgLeven } from '@/lib/leven/opslag';
import { aanpak, nuTeDoen } from '@/lib/leven/wegen';
import oud from './Leven.module.css';
import { Overzicht, type Dieper, type Ga } from './Overzicht';
import { Punten } from './Punten';
import { Thuis } from './Thuis';
import { Vragen, type Vraag } from './Vragen';

function useLeven() {
  return useSyncExternalStore(volgLeven, mijnLeven);
}

export function Levensknop({ open }: { open: () => void }) {
  const leven = useLeven();
  const nu = leven && nuTeDoen(leven, null);
  return (
    <button type="button" className={oud.start} onClick={open}>
      <span aria-hidden="true">★</span>
      <span>Mijn leven<small>{!leven ? 'Kies wie je bent en wat je wilt' : nu ? `Nu: ${aanpak(nu.taak).kort}` : leven.doel}</small></span>
      <span aria-hidden="true">›</span>
    </button>
  );
}

const TITELS = { thuis: 'Thuis', punten: 'Geluk en punten', profiel: 'Wie je bent', huis: 'Je huis' } as const;
/** De eerste keer stellen we alles; daarna verander je alleen wat je wilt. */
const VRAGEN: Record<'begin' | 'profiel' | 'huis', readonly Vraag[]> = {
  begin: ['wie', 'doel', 'huis', 'jarig'], profiel: ['wie', 'doel'], huis: ['huis', 'jarig'],
};

export function MijnLeven({ onTerug, onGa }: { onTerug: () => void; onGa: Ga }) {
  const leven = useLeven();
  const [waar, zet] = useState<Dieper | 'huis' | null>(null);
  const [stap, naar] = useState(0);
  const open = (nieuw: typeof waar) => {
    // Zonder huis is er thuis nog niets te zien; dan kies je er eerst een.
    zet(nieuw === 'thuis' && !mijnLeven()?.dag.huis ? 'huis' : nieuw);
    naar(0);
  };
  const reeks = !leven ? VRAGEN.begin : waar === 'profiel' || waar === 'huis' ? VRAGEN[waar] : null;
  const terug = () => {
    if (reeks && stap > 0) naar(stap - 1);
    else if (leven && waar) open(waar === 'huis' && leven.dag.huis ? 'thuis' : null);
    else onTerug();
  };
  return (
    <section className={oud.leven}>
      <Schermkop key={waar} titel={leven && waar ? TITELS[waar] : 'Mijn leven'} onTerug={terug} />
      {reeks ? <Vragen key={waar ?? 'begin'} leven={leven} vragen={reeks}
        stap={stap} naar={naar} klaar={() => open(waar === 'huis' ? 'thuis' : null)} />
        : !leven ? null
          : waar === 'thuis' ? <Thuis dag={leven.dag} verhuis={() => open('huis')} />
            : waar === 'punten' ? <Punten leven={leven} />
              : <Overzicht leven={leven} ga={onGa} dieper={open} />}
    </section>
  );
}
