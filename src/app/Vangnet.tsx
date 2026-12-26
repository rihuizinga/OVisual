import { Component, type ReactNode } from 'react';
import { Melding } from '@/components/Melding';

interface Props {
  children: ReactNode;
}

/** Vangt fouten in een scherm op, zodat de reiziger nooit naar een lege pagina kijkt. */
export class Vangnet extends Component<Props, { stuk: boolean }> {
  override state = { stuk: false };

  static getDerivedStateFromError() {
    return { stuk: true };
  }

  override render() {
    if (!this.state.stuk) return this.props.children;
    return (
      <Melding soort="fout" actie={{ label: 'Opnieuw beginnen', onKlik: () => location.reload() }}>
        Er ging iets mis in de app.
      </Melding>
    );
  }
}
