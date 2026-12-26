import { useState, type FormEvent } from 'react';
import { plaatsService, type Plaats } from '@/services/plaats/plaatsService';
import styles from './VliegenScherm.module.css';

/** Plekken die van boven mooi en herkenbaar zijn. */
const TIPS: Plaats[] = [
  { naam: 'Domtoren', plek: { lat: 52.0907, lng: 5.1214 } },
  { naam: 'Erasmusbrug', plek: { lat: 51.9091, lng: 4.4868 } },
  { naam: 'Vrijthof', plek: { lat: 50.8489, lng: 5.6883 } },
  { naam: 'Martinitoren', plek: { lat: 53.2193, lng: 6.5682 } },
  { naam: 'Dam', plek: { lat: 52.3731, lng: 4.8932 } },
];

/** Spring naar een plaats, straat of adres. */
export function Plaatszoeker({ onKies }: { onKies: (plaats: Plaats) => void }) {
  const [tekst, setTekst] = useState('');
  const [gevonden, setGevonden] = useState<Plaats[] | null>(null);
  const [melding, setMelding] = useState('');

  async function zoek(event: FormEvent) {
    event.preventDefault();
    if (!tekst.trim()) return;
    try {
      const plaatsen = await plaatsService.zoek(tekst.trim());
      setGevonden(plaatsen);
      setMelding(plaatsen.length > 0 ? `${plaatsen.length} plekken gevonden` : 'Niets gevonden. Probeer een plaats of adres.');
    } catch {
      setMelding('Zoeken lukt nu niet.');
    }
  }

  function kies(plaats: Plaats) {
    setGevonden(null);
    setMelding('');
    setTekst('');
    onKies(plaats);
  }

  return (
    <div className={styles.zoeker}>
      <form role="search" onSubmit={zoek}>
        <label className="alleen-voorlezen" htmlFor="vlieg-naar">Plaats of adres</label>
        <input
          id="vlieg-naar"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Plaats of adres"
          value={tekst}
          onChange={(event) => setTekst(event.target.value)}
        />
        <button type="submit">Vlieg</button>
      </form>
      <p role="status" className={melding ? styles.melding : 'alleen-voorlezen'}>{melding}</p>
      <ul className={gevonden ? styles.gevonden : styles.tips} aria-label={gevonden ? 'Gevonden plekken' : 'Mooie plekken'}>
        {(gevonden ?? TIPS).map((plaats) => (
          <li key={plaats.naam}><button type="button" onClick={() => kies(plaats)}>{plaats.naam}</button></li>
        ))}
      </ul>
    </div>
  );
}
