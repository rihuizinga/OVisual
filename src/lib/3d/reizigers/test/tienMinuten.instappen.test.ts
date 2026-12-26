import { it, vi } from 'vitest';
import { speelTienMinuten } from './tienMinuten';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

it.each([[1, 'icm_4'], [10, 'virm_4']])('tien minuten met treinen, met toeval %i', (zaad, trein) => speelTienMinuten(zaad, trein), 120_000);
