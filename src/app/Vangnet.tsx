import { Component, type ReactNode } from 'react';
import { Melding } from '@/components/Melding';
import { meldStoring } from '@/services/storing';
import { wisOpenReis } from './openReis';

/** Ook de bewaarde reis gaat weg: misschien ging het daardoor mis. */
function beginOpnieuw() {
  wisOpenReis();
  location.reload();
}

interface Props {
  children: ReactNode;
}

/** Vangt fouten in een scherm op, zodat de reiziger nooit naar een lege pagina kijkt. */
export class Vangnet extends Component<Props, { stuk: boolean }> {
  override state = { stuk: false };

  static getDerivedStateFromError() {
    return { stuk: true };
  }

  override componentDidCatch(fout: unknown) {
    meldStoring({ soort: 'fout', fout });
  }

  override render() {
    if (!this.state.stuk) return this.props.children;
    return (
      <Melding soort="fout" actie={{ label: 'Opnieuw beginnen', onKlik: beginOpnieuw }}>
        Er ging iets mis in de app.
      </Melding>
    );
  }
}
