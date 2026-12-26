import { it } from 'vitest';
import { speelTienMinuten } from './tienMinuten';

// Met opzet reeksen waarin eerder iemand bleef haken. De andere helft staat in een eigen bestand: dan lopen ze tegelijk.
it.each([11, 12])('tien minuten zonder ongelukken, met toeval %i', (zaad) => speelTienMinuten(zaad), 90_000);
