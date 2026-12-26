import { Component, type ReactNode } from 'react';
import { Pauze } from '@/components/Pauze';
import { Schermkop } from '@/components/Schermkop';
import { LaadFout, vergeetMislukte } from './laadLater';

interface Props {
  onTerug: () => void;
  /** Onder dit scherm ligt nog een reis. */
  metReis: boolean;
  children: ReactNode;
}

const WACHT_MS = 10_000;
const MAX_VANZELF = 3;

/** Zonder cache, zodat het antwoord echt van het internet komt. */
const isBereikbaar = () => fetch(location.href, { cache: 'no-store' }).then(({ ok }) => ok, () => false);

function omschrijf(fout: unknown) {
  if (!(fout instanceof LaadFout)) return { titel: 'Dit lukt nu niet', uitleg: 'Er ging iets mis in dit scherm.' };
  const titel = navigator.onLine ? 'Even geen verbinding' : 'Geen internet';
  return { titel, uitleg: 'Dit scherm heeft internet nodig. Zodra dat er weer is, gaan we vanzelf verder.' };
}

/** Vangt fouten van één scherm op. De rest van de app, en dus je reis, blijft gewoon staan. */
export class Schermvangnet extends Component<Props, { fout: unknown }> {
  override state: { fout: unknown } = { fout: null };
  private klok: ReturnType<typeof setInterval> | undefined;
  private vanzelf = 0;
  private getikt = false;

  static getDerivedStateFromError(fout: unknown) {
    return { fout };
  }

  override componentDidCatch(fout: unknown) {
    vergeetMislukte();
    if (!(fout instanceof LaadFout)) return;
    // Staat er een nieuwe versie online, dan bestaan de oude bestanden niet meer. Alleen herladen helpt dan.
    if (this.getikt) void isBereikbaar().then((kan) => kan && location.reload());
    this.getikt = false;
    this.wacht();
  }

  override componentWillUnmount() {
    this.stopWachten();
  }

  wacht() {
    this.stopWachten();
    addEventListener('online', this.verder);
    if (this.vanzelf >= MAX_VANZELF) return;
    this.klok = setInterval(() => void isBereikbaar().then((kan) => kan && this.klok && this.verder()), WACHT_MS);
  }

  stopWachten() {
    clearInterval(this.klok);
    this.klok = undefined;
    removeEventListener('online', this.verder);
  }

  verder = () => {
    this.vanzelf += 1;
    this.stopWachten();
    this.setState({ fout: null });
  };

  opnieuw = () => {
    this.getikt = true;
    this.stopWachten();
    this.setState({ fout: null });
  };

  override render() {
    const { fout } = this.state;
    const { onTerug, metReis, children } = this.props;
    if (!fout) return children;
    const { titel, uitleg } = omschrijf(fout);
    return (
      <section>
        <Schermkop titel={titel} onTerug={onTerug} />
        <Pauze uitleg={uitleg} terug={{ label: metReis ? 'Terug naar je reis' : 'Terug', onKlik: onTerug }} onOpnieuw={this.opnieuw} />
      </section>
    );
  }
}
