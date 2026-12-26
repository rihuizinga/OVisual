import { it, vi } from 'vitest';
import { speelTienMinuten } from './tienMinuten';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

// Reeksen waarin eerder iemand in het gangpad bleef staan (3) of in de rij tot in de liftdeur (15).
it.each([[3, 'slt_4'], [15, 'slt_4']])('tien minuten met treinen, met toeval %i', (zaad, trein) => speelTienMinuten(zaad, trein), 120_000);
