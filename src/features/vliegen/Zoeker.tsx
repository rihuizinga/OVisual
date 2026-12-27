import { useState, type FormEvent } from 'react';
import { plaatsService } from '@/services/plaats/plaatsService';
import { vliegpunt, zoekPunten, type Kaartpunt } from './kaart/punten';
import styles from './VliegenScherm.module.css';

const aantal = (lijst: readonly unknown[]) => (lijst.length === 1 ? '1 plek gevonden' : `${lijst.length} plekken gevonden`);

/** Zoekt meteen in de punten op de kaart. Met de knop erbij zoek je ook een plaats, straat of adres. */
export function Zoeker({ onKies }: { onKies: (punt: Kaartpunt) => void }) {
  const [tekst, setTekst] = useState('');
  const [adressen, setAdressen] = useState<Kaartpunt[]>([]);
  const [melding, setMelding] = useState('');
  const gevonden = [...zoekPunten(tekst), ...adressen];

  function typ(nieuw: string) {
    setTekst(nieuw);
    setAdressen([]);
    setMelding(nieuw.trim() ? aantal(zoekPunten(nieuw)) : '');
  }

  async function zoek(event: FormEvent) {
    event.preventDefault();
    if (!tekst.trim()) return;
    try {
      const nieuw = (await plaatsService.zoek(tekst.trim())).map(({ naam, plek }) => vliegpunt(naam, plek));
      setAdressen(nieuw);
      const alles = [...zoekPunten(tekst), ...nieuw];
      setMelding(alles.length > 0 ? aantal(alles) : 'Niets gevonden. Probeer een station, plaats of adres.');
    } catch {
      setMelding('Adressen zoeken lukt nu niet.');
    }
  }

  function kies(punt: Kaartpunt) {
    typ('');
    onKies(punt);
  }

  return (
    <div className={styles.zoeker}>
      <form role="search" onSubmit={zoek}>
        <label className="alleen-voorlezen" htmlFor="zoek-plek">Station, gebouw of adres</label>
        <input
          id="zoek-plek"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Station, gebouw of adres"
          value={tekst}
          onChange={(event) => typ(event.target.value)}
        />
        <button type="submit">Zoek</button>
      </form>
      <div className={gevonden.length > 0 || melding ? styles.uitkomst : undefined}>
        <p role="status" className={gevonden.length > 0 || !melding ? 'alleen-voorlezen' : styles.melding}>{melding}</p>
        {gevonden.length > 0 && (
          <ul className={styles.gevonden} aria-label="Gevonden plekken">
            {gevonden.map((punt) => (
              <li key={punt.id}>
                <button type="button" onClick={() => kies(punt)}><strong>{punt.naam}</strong> <span>{punt.uitleg}</span></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
