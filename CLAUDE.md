# OV-planner

Nederlandstalige app om OV-reizen te plannen, met een livekaart van voertuigen
en verwachte drukte. Ontworpen voor mobiel, zonder accounts.
Vite + React + TypeScript, met een kleine Hono-server.

## Commando's
- `npm run dev`: app (poort 5173) en server (poort 3001)
- `npm run check`: types, lint en tests; draait ook bij elke commit
- `npm run build`: productieversie in `dist/`

## Waar komt wat
- `src/app/`: schermindeling en routes; verbindt de features
- `src/features/<naam>/`: één functie, met scherm, hook, logica, tests en CSS
- `src/services/ov/`: enige toegang tot OV-data (`types.ts`, `ovService.ts`, `mock/`, `api/`)
- `src/components/`: gedeelde onderdelen
- `src/lib/`: algemene hulpfuncties
- `src/styles/`: kleuren, ruimtes en basisstijl
- `server/`: haalt externe data op (`ovapi/`, `ns/`) en houdt sleutels geheim

## Structuurregels
- `index.html` en `main.tsx` bevatten geen logica, styling of data.
- Eén bestand, één verantwoordelijkheid, max. 300 regels. Splits een bestand dat
  te groot wordt; verhoog de limiet niet en zet de regel niet uit.
- Nieuwe functie = nieuwe map in `src/features/`, met een `index.ts` als enige ingang.
- Een feature is een platte map: importeer erbinnen met `./` en gedeelde code met `@/`.
- Features importeren niet uit elkaar. Gedeelde code gaat naar `components/`, `lib/` of `services/`.
- Schermen tonen; berekeningen staan in pure functies met een test.
- Geen inline CSS of base64-afbeeldingen. Gebruik CSS-modules en `src/styles/variabelen.css`.
- Zoek eerst of iets al bestaat voordat je het maakt.

## Data
- Sleutels staan alleen in `.env` en worden alleen in `server/` gelezen. Nooit `VITE_` ervoor.
- Noem drukte "verwacht", tenzij de bron echt live meet. Toon "onbekend" als data ontbreekt.
- Toon bij live posities de tijd van de laatste update.

## Werkwijze
- Bouw één feature per keer en laat `npm run check` slagen voor je verdergaat.
- Servercode draait direct in Node: importeer lokale bestanden met `.ts`-extensie.

## Volgorde
1. [x] Projectopzet
2. [ ] Datatest: welke posities en drukte zijn echt beschikbaar?
3. [ ] Zoeken
4. [ ] Reisadvies
5. [ ] Reisdetails
6. [ ] Echte reisplanner koppelen
7. [ ] Livekaart
8. [ ] Vertrektijden
9. [ ] Favorieten
