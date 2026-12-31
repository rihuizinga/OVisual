import { Schoolknop } from './school/Schoolknop';
import { Docent } from './Docent';
import { Uitje } from './Uitje';
import { Werkruimte } from './Werkruimte';
import { Balie } from './Balie';
import { Zorg } from './Zorg';
import { Atelier } from './Atelier';
import { Schaduwstad } from './Schaduwstad';
import { useState, useSyncExternalStore } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { mijnLeven, veranderDag, volgLeven } from '@/lib/leven/opslag';
import { rugzak, speelplek } from '@/lib/leven/plek';
import { finale, middel, oefen, paden, beroepen, type Vak } from '@/lib/leven/werk';
import { product } from '@/lib/winkel/producten';
import { hapnaam } from '@/lib/winkel/tas';
import s from './Leven.module.css';

const toetsen = {
  Zanger: ['La', 'Do', 'Mi'], Gitarist: ['Bas', 'Slag', 'Solo'], Pianist: ['C', 'E', 'G'],
  Stadsgids: ['Markt', 'Kerk', 'Gracht'], Onderzoeker: ['Vraag', 'Proef', 'Bewijs'],
};

const oefening = (v: Vak): v is keyof typeof toetsen => v in toetsen;

function Sessie({ vak, niveau }: { vak: Exclude<Vak, 'Crimineel'>; niveau: number }) {
  const [stap, zet] = useState(0);
  const [mis, fout] = useState(false);
  const volgorde = [[0, 1, 2], [1, 0, 2, 1], [2, 0, 1, 0, 2], [0, 2, 1, 2, 0, 1]][niveau];
  const klaar = () => veranderDag((d) => oefen(d, vak, speelplek()));
  if (!volgorde) return null;
  if (vak === 'Docent') return <Docent niveau={niveau} klaar={klaar} />;
  if ((vak === 'Museumgids' || vak === 'Stadsgids') && niveau < 2) return <Balie museum={niveau === 1} klaar={klaar} />;
  if (vak === 'Keramist' || vak === 'Botanicus' || vak === 'Museumgids') return <Uitje vak={vak} niveau={niveau} klaar={klaar} />;
  if (vak === 'Zorgmedewerker') {
    return <Zorg niveau={niveau} klaar={() => veranderDag((d) => oefen(d, vak, speelplek()))} />;
  }
  if (!oefening(vak)) return (
    <>
      <h3>{niveau === 3 ? finale[vak] : 'Opdracht ' + (niveau + 1)}</h3>
      <Atelier vak={vak} niveau={niveau} klaar={() => veranderDag((d) => oefen(d, vak, speelplek()))} />
    </>
  );
  return (
    <>
      <h3>{paden[vak][niveau]?.[0]}</h3>
      <p>Speel de reeks van links naar rechts.</p>
      <p aria-live="polite">{volgorde.map((n, i) => i < stap ? '✓' : toetsen[vak][n]).join(' · ')}</p>
      <div className={s.keuzes}>
        {toetsen[vak].map((naam, i) => <button key={naam} type="button" onClick={() => {
          fout(i !== volgorde[stap]);
          if (i !== volgorde[stap]) zet(0);
          else if (stap + 1 === volgorde.length) veranderDag((d) => oefen(d, vak, speelplek()));
          else zet(stap + 1);
        }}>{naam}</button>)}
      </div>
      {mis && <p>Bijna! Begin opnieuw bij de eerste.</p>}
    </>
  );
}

function Loopbaan({ vak, niveau }: { vak: Exclude<Vak, 'Crimineel'>; niveau: number }) {
  const [binnen, zet] = useState(false);
  const pad = paden[vak];
  const nu = pad[niveau];
  if (!nu) return <p className={s.succes}>Carrière afgerond! Je hebt € 100 verdiend met je finale.</p>;
  const [taak, locatie] = nu;
  const buiten = locatie === 'de Markt';
  const opdracht = <Sessie vak={vak} niveau={niveau} />;
  if (binnen && speelplek() === locatie) return (
    <Werkruimte vak={vak} locatie={locatie} verlaat={() => zet(false)} kinderen={opdracht} />
  );
  return (
    <>
      <ol className={s.pad}>
        {pad.map(([naam, plek], i) => <li key={naam} aria-current={i === niveau ? 'step' : undefined}>
          {i < niveau && '✓ '}{naam}<small>{plek}</small>
        </li>)}
      </ol>
      {speelplek() !== locatie ?
        <p>Ga naar {locatie} in Delft. Zoek de plek op de kaart en open hierna je rugzak op locatie.</p> :
        vak === 'Docent' && niveau > 0 ? <Schoolknop les /> : buiten ? opdracht : <div className={s.acties}>
          <button type="button" onClick={() => zet(true)}>Naar binnen · {taak}</button>
        </div>}
    </>
  );
}

function Inhoud({ boeken }: { boeken: boolean }) {
  const [, ververs] = useState(0);
  const tas = rugzak();
  const items = tas?.inhoud().dingen.filter((ding) => {
    const p = product(ding.product);
    return boeken ? p.schap === 'lezen' : p.manier !== 'bewaren';
  });
  return (
    <div className={s.thuis}>
      {!items?.length && <p>{boeken ? 'Hier komen ook je boeken en kranten uit de winkel.' :
        'Nog geen eten of drinken. Koop iets op het station of bij Coffee Star.'}</p>}
      {items?.map((ding) => boeken ? <p key={ding.id}>{product(ding.product).naam}</p> :
        <button type="button" key={ding.id} onClick={() => {
          tas?.neemHap(ding.id);
          ververs((n) => n + 1);
        }}>{hapnaam(ding)} · {ding.over} over</button>)}
    </div>
  );
}

export function Rugzak({ onTerug }: { onTerug: () => void }) {
  const [tab, kies] = useState('Eten');
  const leven = useSyncExternalStore(volgLeven, mijnLeven);
  const dag = leven?.dag;
  const vak = dag?.vak;
  const niveau = vak ? dag.ervaring[vak] ?? 0 : 0;
  const boeken = tab === 'Boeken';
  const opties: readonly Vak[] = boeken ? ['Stadsgids', 'Onderzoeker'] :
    tab === 'Instrumenten' ? ['Zanger', 'Gitarist', 'Pianist'] : beroepen;
  return (
    <section className={s.leven}>
      <Schermkop titel="Mijn rugzak" onTerug={onTerug} />
      <div className={s.tabs}>
        {['Eten', 'Boeken', 'Instrumenten', 'Beroepen', 'Onderwereld'].map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => kies(t)}>{t}</button>
        ))}
      </div>
      {dag && <p>Honger {Math.round(dag.honger)}% · Energie {Math.round(dag.energie)}%</p>}
      {(boeken || tab === 'Eten') && <Inhoud boeken={boeken} />}
      {tab === 'Onderwereld' && <Schaduwstad dag={dag} />}
      {tab !== 'Eten' && tab !== 'Onderwereld' && <>
        <h3>Kies je carrière</h3>
        <p>{dag ? 'Kies een vak. Je voortgang blijft per carrière bewaard.' : 'Maak eerst een profiel in Mijn leven.'}</p>
        <div className={s.keuzes}>
          {opties.map((v) => <button type="button" disabled={!dag} key={v} aria-pressed={vak === v}
            onClick={() => veranderDag((d) => ({ ...d, vak: v }))}>
            <b>{middel[v]}</b><small>{v} · {dag?.ervaring[v] ?? 0}/4</small>
          </button>)}
        </div>
        {vak && vak !== 'Crimineel' && opties.includes(vak) && <div className={s.kop}>
          <small>{vak} · {niveau}/4</small>
          <Loopbaan key={vak + niveau} vak={vak} niveau={niveau} />
        </div>}
      </>}
    </section>
  );
}
