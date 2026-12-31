import { lazy, Suspense, useState } from 'react';
import s from './School.module.css';

const School = lazy(() => import('./School'));

export function Schoolknop({ les = false }: { les?: boolean }) {
  const [open, zet] = useState<null | 'school' | 'techniek'>(null);
  return (
    <>
      <button type="button" className={s.open} onClick={() => zet('school')}>
        {les ? 'Loop naar het klaslokaal' : 'Stanislascollege · 3D-rondleiding'} ›
      </button>
      {!les && <button className={s.open} type="button" onClick={() => zet('techniek')}>Krakeelpolderweg · Repair Café ›</button>}
      {open && <Suspense fallback={<p role="status">School laden…</p>}>
        <School techniek={open === 'techniek'} sluit={() => zet(null)} />
      </Suspense>}
    </>
  );
}
