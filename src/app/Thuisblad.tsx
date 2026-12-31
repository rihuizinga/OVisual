import { Schoolknop } from '@/features/leven/school/Schoolknop';
import leven from '@/features/leven/Leven.module.css';
import { Levensknop } from '@/features/leven';
import { Logo } from '@/components/logo';
import { Uitleg } from '@/components/Uitleg';
import { ZoekScherm } from '@/features/zoeken';
import type { Zoekvraag } from '@/services/ov/types';
import styles from './Telefoon.module.css';

/** Het eerste scherm van je telefoon: de reisplanner. */
interface Props {
  onZoek: (zoekvraag: Zoekvraag) => void;
  onLeven?: () => void;
  onTas?: () => void;
}

export function Thuisblad({ onZoek, onLeven, onTas }: Props) {
  return (
    <>
      <header className={styles.kop}>
        <h1 tabIndex={-1}><Logo /></h1>
        <Uitleg titel="Zo werkt OVisual">
          <p>Kies waar je heen gaat. Daarna zie je steeds wat je op dat moment nodig hebt: je spoor, je overstap en je trein.</p>
          <p>Je reist met trein, bus, tram en metro. Je laatste reizen bewaren we alleen op dit toestel.</p>
          <p>Stop je je telefoon weg, dan blijft je reis erop staan.</p>
          <p>OVisual is zelfstandig gemaakt en hoort niet bij NS of andere vervoerders en winkels.</p>
        </Uitleg>
      </header>
      {onLeven && <Levensknop open={onLeven} />}
      {onTas && <button className={leven.rugzak} type="button" onClick={onTas}>
        <b>Mijn rugzak</b> · Eten, boeken, instrumenten en beroepen ›
      </button>}
      {onTas && <Schoolknop />}
      <ZoekScherm onZoek={onZoek} />
    </>
  );
}
