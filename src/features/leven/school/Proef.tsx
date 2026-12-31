import { useState } from 'react';
import s from './School.module.css';

function Robot() {
  const [vak, zet] = useState(12);
  const [stappen, tel] = useState(0);
  const muren = [2, 5, 6, 9, 15];
  const klaar = vak === 3;
  return <>
    <h3>Robotica</h3>
    <p role="status">{klaar ? 'Doel bereikt in ' + stappen + ' stappen!' : 'Stuur de robot naar de vlag. Ontwijk de zwarte blokken.'}</p>
    <div className={s.raster}>
      {Array.from({ length: 16 }, (_, i) =>
        <span key={i} style={{ background: muren.includes(i) ? '#1e3346' : i === vak ? '#ffcf49' : '#d8e9e9' }}>
          {i === vak ? '🤖' : i === 3 ? '🏁' : ''}
        </span>)}
    </div>
    <div className={s.pijlen}>
      {[-1, -4, 4, 1].map((d, i) => <button key={d} type="button"
        aria-label={['Links', 'Omhoog', 'Omlaag', 'Rechts'][i]}
        disabled={klaar || vak + d < 0 || vak + d > 15 || muren.includes(vak + d) ||
          (d === -1 && vak % 4 === 0) || (d === 1 && vak % 4 === 3)}
        onClick={() => { zet(vak + d); tel(stappen + 1); }}>{['←', '↑', '↓', '→'][i]}</button>)}
    </div>
    <button type="button" onClick={() => { zet(12); tel(0); }}>Opnieuw</button>
  </>;
}

function Licht() {
  const [masker, zet] = useState(0);
  const kleur = ['zwart', 'rood', 'groen', 'geel', 'blauw', 'magenta', 'cyaan', 'wit'][masker];
  return <>
    <h3>Lab · Meng licht</h3>
    <p>Welke lampen moet je aanzetten om geel licht te maken?</p>
    <div className={s.lamp} style={{ background: 'rgb(' + [1, 2, 4].map(i => masker & i ? 255 : 0).join(',') + ')' }} />
    <p role="status">{masker === 3 ? 'Gelukt! Rood en groen licht vormen samen geel.' : 'Je ziet ' + kleur + '.'}</p>
    <div className={s.pijlen}>{['Rood', 'Groen', 'Blauw'].map((naam, i) =>
      <button key={naam} type="button" aria-pressed={!!(masker & (1 << i))} onClick={() => zet(masker ^ (1 << i))}>{naam}</button>)}</div>
  </>;
}

function Maat() {
  const [noten, zet] = useState<number[]>([]);
  const som = noten.reduce((a, b) => a + b, 0);
  return <>
    <h3>Muziek · Vier tellen</h3>
    <p>Vul een maat van vier tellen met precies drie noten.</p>
    <div className={s.tellen}>{noten.map((n, i) => <span key={i} style={{ width: n * 25 + '%' }}>{n === 1 ? '♩' : '𝅗𝅥'} · {n}</span>)}</div>
    <p role="status">{som === 4 && noten.length === 3 ? 'Gelukt! Twee kwartnoten en een halve noot vullen de maat.' :
      som >= 4 || noten.length === 3 ? 'Dat past nog niet. Probeer opnieuw.' : 'Nog ' + (4 - som) + ' van de 4 tellen.'}</p>
    <div className={s.pijlen}>{[1, 2].map(n => <button key={n} type="button" disabled={som >= 4 || noten.length >= 3}
      onClick={() => zet([...noten, n])}>{n === 1 ? 'Kwart · 1' : 'Half · 2'}</button>)}</div>
    <button type="button" onClick={() => zet([])}>Opnieuw</button>
  </>;
}

export function Proef({ actie }: { actie: string }) {
  if (actie === 'Robot besturen') return <Robot />;
  if (actie === 'Licht mengen') return <Licht />;
  if (actie === 'Maat vullen') return <Maat />;
  return null;
}
