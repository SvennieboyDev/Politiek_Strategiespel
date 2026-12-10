# CLAUDE.md

## Het project

Een politiek strategiespel in de browser dat je maandenlang speelt. Je bestuurt een land in het heden (eerst Nederland). Elke dag besteed je je politiek vermogen aan beslissingen. Om middernacht wordt de dag doorgerekend, en de dag erna zie je de gevolgen in een dagkrant en een overzichtsscherm. Later wordt het multiplayer met vrienden.

**Lees eerst `ONTWERP.md`.** Dat is het ontwerpdocument en de bron voor alle spelregels. Wijkt een verzoek af van het ontwerp, of is het ontwerp onduidelijk? Vraag het dan eerst, in plaats van zelf iets te verzinnen. Pas `ONTWERP.md` alleen aan als ik daarom vraag.

Referentieafbeeldingen voor de stijl (kaart, krant, schermen) staan in `referentie/`.

## Taal

- Communiceer met mij in het Nederlands.
- Alles wat de speler ziet, is Nederlands.
- Code (namen van variabelen, functies, bestanden) is Engels; commentaar mag in het Nederlands.
- Getallen in Nederlandse notatie: `1.234.567`, `3,5%`, `€ 1,2 mld`.

## Techniek

- TypeScript (strict), Vite, React.
- Nog geen server of database: alles draait in de browser, en de opslag gaat via localStorage.
- Testen met Vitest.

## Architectuur: de belangrijkste regels

Het spel moet later multiplayer worden zonder dat de simulatie herschreven hoeft te worden. Daarom:

1. **De simulatie is één pure functie** in `src/sim/`:
   `simulateDay(world: WorldState, actions: Action[]): { world: WorldState, report: DayReport }`
   Daarin staat geen React, geen DOM, geen `Date.now()` en geen `Math.random()`. De simulatie moet later ongewijzigd op een server kunnen draaien.
2. **Willekeur gaat via een seeded random generator** die in de state zit. Dezelfde state met dezelfde acties geeft altijd dezelfde uitkomst.
3. **De state is gewone, serialiseerbare data** (JSON). Er zijn geen classes met methodes in de state.
4. **Elke handeling van een speler is een `Action`-object** (bijv. `{ type: 'setTaxRate', tax: 'income', value: 0.37 }`). De interface wijzigt de state nooit zelf: die verzamelt acties, en `simulateDay` verwerkt ze.
5. **Bots maken ook gewoon `Action`s aan**, via dezelfde route als spelers.
6. **Er wordt per regio gerekend.** Een land bestaat uit regio's (in Nederland de 12 provincies), elk met een eigen bevolking, economie en tevredenheid. Landcijfers zijn optellingen van de regio's.
7. **Spelgetallen staan op één plek** (`src/sim/balance.ts`), zodat het balanceren makkelijk is.
8. **Startdata** (bevolking, BBP enzovoort per provincie) staat in `src/data/`, met realistische cijfers en een bronvermelding in commentaar.

Om te testen is er een knop **"Volgende dag"** in plaats van een echte tick om middernacht.

## Fase 1: wat we nu bouwen

- Nederland met de 12 provincies, op een kaart van Europa: je eigen land wit, water blauw, andere landen grijs (nog niet speelbaar). Kaartdata: Natural Earth 1:10m, gegenereerd met `scripts/build-map.mjs`.
- Vijf bevolkingsgroepen op basis van inkomstenbron: armen (uitkering), middenklasse (loon), ondernemers (winst), ouderen (pensioen), studenten (studiefinanciering). Elke groep heeft eigen wensen en een eigen tevredenheid.
- Schuifregelaars voor belastingen en uitgaven.
- Economie: BBP, werkloosheid, inflatie, staatsschuld, met het verschil ten opzichte van gisteren en de oorzaken.
- Politiek vermogen: dagbudget op basis van populariteit en bureaucratie. Niet-besteed vermogen vervalt, behalve wat in een projectpot is gezet.
- Populariteit en bureaucratie zoals beschreven in `ONTWERP.md`.
- Een eenvoudige dagkrant met de belangrijkste gebeurtenissen van de dag.

## Fase 2 (gebouwd)

- De kaart toont wegen, spoor, groeiende steden en grote projecten (gestippeld tijdens sparen en bouw).
- Wetten (`src/data/laws.ts`) met publieke opinie per wet.
- Heel Europa (42 landen, startdata in `src/data/europe/`), bestuurd door bots (`src/sim/bots.ts`) via gewone `Action`s.
- Diplomatie: relaties, sancties en migratie tussen landen; buitenlands nieuws in de krant.

**Nog niet bouwen:** oorlog, allianties, multiplayer en de server. Die komen in latere fases.

## Stijl van de interface

- Simpel en rustig; niet "AI-achtig".
- Weinig tekst: geen uitleg die spelers zelf ontdekken. Tekst alleen waar het nodig is.
- De kaart moet fijn zijn om naar te kijken, met echte, gedetailleerde landsgrenzen.

## Werkwijze

- Werk in kleine stappen: één onderdeel per keer, dat daarna werkt en getest is.
- Na elke wijziging: `npm run typecheck` en `npm test` moeten slagen.
- Schrijf tests voor de simulatie, vooral voor de berekeningen van economie, tevredenheid en politiek vermogen.
- Stel aan het eind van een stap een commitbericht voor (in het Nederlands) en vertel kort hoe ik het kan testen.
- Houd bestanden klein en overzichtelijk. Wordt een bestand groter dan zo'n 300 regels, stel dan voor om het op te splitsen.
