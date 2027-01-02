import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { mijnLeven, veranderDag } from '@/lib/leven/opslag';
import { boekGeld, eet } from '@/lib/leven/dag';
import { oefen, paden } from '@/lib/leven/werk';
import { speelplek } from '@/lib/leven/plek';
import { Docent } from '../Docent';
import { wandeling } from './wandeling';
import { reparatie, school, type Plek, type Stuur } from './route';
import { Proef } from './Proef';
import s from './School.module.css';

function gebruikStuur() {
  const [stuur] = useState<Stuur>({ draai: 0, kijk: 0, vooruit: 0, opzij: 0, pauze: false, plat: false });
  useEffect(() => {
    const toetsen = new Set<string>();
    const druk = (e: KeyboardEvent) => {
      const t = e.key.toLowerCase();
      if (!['w', 's', 'a', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(t)) return;
      e.stopPropagation();
      e.preventDefault();
      if (e.type === 'keydown') toetsen.add(t);
      else toetsen.delete(t);
      stuur.vooruit = Number(toetsen.has('w') || toetsen.has('arrowup')) - Number(toetsen.has('s') || toetsen.has('arrowdown'));
      stuur.opzij = Number(toetsen.has('d') || (stuur.plat && toetsen.has('arrowright')))
        - Number(toetsen.has('a') || (stuur.plat && toetsen.has('arrowleft')));
      if (!stuur.plat && e.type === 'keydown' && t === 'arrowleft') stuur.draai -= 0.1;
      if (!stuur.plat && e.type === 'keydown' && t === 'arrowright') stuur.draai += 0.1;
    };
    const stop = () => { toetsen.clear(); stuur.opzij = stuur.vooruit = 0; };
    window.addEventListener('keydown', druk, true);
    window.addEventListener('keyup', druk, true);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('keydown', druk, true);
      window.removeEventListener('keyup', druk, true);
      window.removeEventListener('blur', stop);
    };
  }, [stuur]);
  return stuur;
}

function Bediening({ stuur }: { stuur: Stuur }) {
  const schuif = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const schaal = Math.max(34, Math.hypot(x, y));
    stuur.opzij = x / schaal;
    stuur.vooruit = -y / schaal;
    e.currentTarget.style.setProperty('--x', 34 * stuur.opzij + 'px');
    e.currentTarget.style.setProperty('--y', -34 * stuur.vooruit + 'px');
  };
  return <div className={s.stuur} aria-label="Schuif om te lopen" onPointerDown={(e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    schuif(e);
  }} onPointerMove={schuif} onLostPointerCapture={(e) => {
    stuur.opzij = stuur.vooruit = 0;
    e.currentTarget.removeAttribute('style');
  }} />;
}

function Handeling({ actie, dicht }: { actie: string; dicht: () => void }) {
  const [bericht, meld] = useState('');
  const d = mijnLeven()?.dag;
  const n = d?.ervaring.Docent ?? 0;
  const school = paden.Docent[1][1];
  const les = d?.vak === 'Docent' && n >= 1 && n < 4 && speelplek() === school;
  const koop = () => {
    if (!d || d.cent < 250) return meld('Je hebt een profiel en € 2,50 nodig.');
    veranderDag((nu) => boekGeld(eet(nu, 40), -250, 'Kantine'));
    meld('Je hebt een broodje gegeten.');
  };
  return (
    <div className={s.kaart}>
      {bericht ? <p>{bericht}</p> : <>
        <Proef actie={actie} />
        {actie === 'Voor de klas' && <>
          {!les && <p>Oefenles · Voor carrièrepunten kies je Docent, geef je eerst bijles in de TU Library en reis je naar school.</p>}
          <Docent niveau={les ? n : 1} klaar={() => {
            if (les) veranderDag((nu) => oefen(nu, 'Docent', speelplek()));
            meld(les ? 'Les afgerond. Bekijk je voortgang in je rugzak.' : 'Oefenles afgerond.');
          }} />
        </>}
        {actie === 'Broodje kopen' && <button type="button" onClick={koop}>Broodje kaas eten · € 2,50</button>}
        {actie === 'Radio repareren' && <>
          <p>De radio werkt op batterijen. In het vak staat één batterij andersom dan het symbool. Wat doe je?</p>
          <button type="button" onClick={() => meld('De radio speelt weer!')}>Batterij omdraaien</button>
          <button type="button" onClick={() => meld('Nog steeds stil. Kijk naar de plus en de min.')}>Volume verhogen</button>
        </>}
        {actie === 'Koffiepauze' && <button type="button" onClick={() => meld('Je koffie is klaar. Neem even pauze op de paarse bank.')}>Koffie zetten</button>}
        {actie === 'Even uitrusten' && <button type="button" onClick={() => {
          if (!d) return meld('Geniet van de stilte.');
          veranderDag((nu) => ({ ...nu, energie: Math.min(100, nu.energie + 10) }));
          meld('Even stilte. Je bent uitgerust.');
        }}>Rust uit in de kapel</button>}
        {actie === 'Boek lezen' && <p>De eerste schooldag · Op de kaft van mijn schrift stond een plattegrond.
          Ik volgde de blauwe lijn naar het muzieklokaal. Daar zat mijn nieuwe klas al, ieder achter een eigen keyboard.</p>}
      </>}
      <button type="button" onClick={dicht}>Verder lopen</button>
    </div>
  );
}

/** Wat je hier ziet of waar je heen kunt. */
const TIPS: Record<string, string> = {
  Schoolplein: 'De open deur zit tussen de bakstenen pijlers. Veeg om te kijken.',
  Entree: 'Rechts naar de hal, de aula en de kapel. Rechtdoor de oude lokalen.',
  Gang: 'Kijk op de borden boven de deuren.',
  'Hal van Stanislas': 'Achterin links de aula, rechts de plantenhal.',
  Plantenhal: 'Achter de brug ligt de groene hal.',
  Aula: 'De kantine zit onder het balkon.',
  Medewerkerskamer: 'De koffie staat links op het podium.',
  Leslokaal: 'Loop naar het bord.',
  'Weg naar de kapel': 'Door de glazen gang kom je droog bij de kapel.',
  Pootstraat: 'Loop tussen de vlaggen door de poort in.',
  Binnenplaats: 'De werkplaats zit links, tussen de vlaggen.',
  Werkplaats: 'De rode radio staat op de werkbank rechts.',
};

export default function School({ sluit, techniek, vanuitStad = false }: { sluit: () => void; techniek: boolean; vanuitStad?: boolean }) {
  const terug = vanuitStad ? sluit : undefined;
  const venster = useRef<HTMLDialogElement>(null);
  const doek = useRef<HTMLCanvasElement>(null);
  const vinger = useRef({ x: 0, y: 0 });
  const stuur = gebruikStuur();
  const [plek, meld] = useState<Plek>({ naam: terug ? (techniek ? 'Werkplaats' : 'Entree') : techniek ? 'Pootstraat' : 'Schoolplein', actie: '' });
  const [actie, kies] = useState('');
  const [plat, zetPlat] = useState(false);
  const [kaart, toonKaart] = useState(false);
  useEffect(() => {
    const dialoog = venster.current!;
    dialoog.showModal();
    let stop: (() => void) | undefined;
    stuur.plat = plat;
    if (terug) stuur.terug = terug;
    try { stop = wandeling(doek.current!, stuur, meld, techniek); }
    catch (fout) {
      if (plat) throw fout;
      zetPlat(true);
    }
    return () => { stop?.(); dialoog.close(); };
  }, [stuur, techniek, plat, terug]);
  const open = (naam: string) => {
    stuur.pauze = !!naam;
    stuur.opzij = stuur.vooruit = stuur.draai = stuur.kijk = 0;
    toonKaart(naam === 'Kaart');
    kies(naam === 'Kaart' ? '' : naam);
  };
  return (
    <dialog ref={venster} className={s.school} aria-label="Stanislascollege" onCancel={(e) => { e.preventDefault(); if (kaart || actie) open(''); else sluit(); }}>
      <canvas key={plat ? 'plat' : 'diepte'} ref={doek} onPointerDown={(e) => {
        if (plat || kaart || actie) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        vinger.current = { x: e.clientX, y: e.clientY };
      }} onPointerMove={(e) => {
        if (plat || kaart || actie || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        stuur.draai += (e.clientX - vinger.current.x) * 0.006;
        stuur.kijk += (e.clientY - vinger.current.y) * 0.005;
        vinger.current = { x: e.clientX, y: e.clientY };
      }} />
      <header><span>{plek.naam}</span>
        {!actie && <button type="button" onClick={() => open(kaart ? '' : 'Kaart')}>{kaart ? 'Terug' : 'Kaart'}</button>}
        <button type="button" onClick={sluit}>{terug ? 'Naar Delft' : 'Sluiten ×'}</button>
      </header>
      {kaart ? <section className={s.kaart}>
        <h3>{techniek ? 'Krakeelpolderweg' : 'Westplantsoen'}</h3>
        <p>Kies een plek om er meteen heen te gaan.</p>
        <div className={s.plan}>
          {(techniek ? reparatie : school).map((punt) => <button key={punt.naam} type="button"
            aria-current={punt.naam === plek.naam ? 'location' : undefined}
            onClick={() => { stuur.doel = punt; open(''); }}>{punt.naam}</button>)}
        </div>
        <button type="button" onClick={() => open('')}>Verder lopen</button>
      </section> :
        actie ? <Handeling actie={actie} dicht={() => open('')} /> : <>
          <Bediening stuur={stuur} />
          <div className={s.tip}>
            {plek.actie ? <button type="button" onClick={() => open(plek.actie)}>{plek.actie} ›</button>
              : plat && (plek.naam === 'Pootstraat' || plek.naam === 'Schoolplein') ? 'Loop met de cirkel of pijltjes. Kies een ruimte via Kaart.'
              : TIPS[plek.naam] ?? 'Stanislascollege'}
          </div>
        </>}
    </dialog>
  );
}
