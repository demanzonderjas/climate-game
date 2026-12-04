# Klimaatkanjers

Een educatieve app voor kinderen (± 7–11 jaar) over klimaatverandering: één eilandenwereld waarin je als klimaatkanjer rondloopt.
Web-first (Vite + React + TypeScript), verpakt als iOS- en Android-app met Capacitor.

## Draaien

```bash
npm install
npm run dev        # web, http://localhost:5310
npm run app:ios      # build + sync + open het Xcode-project
npm run app:android  # build + sync + open Android Studio (de apps en de stores: docs/apps.md)
```

## Structuur

- `src/world/` – het spel: de eilanden, de klussen en hun leerschermen (zie hieronder en `CLAUDE.md`).
- `src/games/` – drie spellen die in een gebouw gespeeld worden (het broeikas-lab, memory, de antwoorden van waar-of-niet).
- `src/i18n/nl.ts` – alle teksten. Nieuwe taal: kopieer dit bestand, vertaal, registreer in `src/i18n/index.ts`.
- `public/art/` – alle illustraties (WebP met transparante achtergrond).
- `scripts/art/` – de illustratie-pijplijn (zie hieronder).

## Illustraties

Alle plaatjes staan beschreven in `scripts/art/manifest.mjs` en worden gemaakt met de Gemini image-API.

```bash
GEMINI_API_KEY=... npm run art               # alles wat nog ontbreekt
GEMINI_API_KEY=... npm run art -- banana --force   # één plaatje opnieuw
npm run art -- --process-only                # alleen opnieuw uitknippen/verkleinen
npm run art:icon                             # app-icoon en splash (na `cap add ios`)
```

De ruwe uitvoer komt in `art-raw/` (niet in git); het script haalt de magenta achtergrond weg
en schrijft `public/art/<id>.webp`.

## Het eiland (nieuwe opzet)

Het spel is nu één wereld: je loopt als klimaatkanjer over Kanjereiland en maakt het eiland weer gezond.

- `src/world/map.ts` – alles wat op het eiland staat (afval, plantplekken, windmolens, dieren, bloemen).
- `src/world/engine.ts` – wat elk eiland deelt: het lopen, dragen, de camera en het tekenen op het canvas.
- `src/world/kanjer.ts` – de klussen en regels van Kanjereiland zelf.
- `src/world/draw.ts` – zelf getekende onderdelen (het kind, de windmolens, de boot).
- `src/world/World.tsx` – de knoppen en teksten boven op het canvas.
- De teksten staan in `src/i18n/nl.ts` onder `world`.

Met een muis (in de browser) heeft het spel een eigen cursor (`src/world/Cursor.tsx`): een pijl om te lopen, een handje op alles waar je op kunt drukken, en boven iets in de wereld een handje met het plaatje en de naam van wat je ermee gaat doen. Klik of tik je op zo'n ding, dan loopt je kanjer erheen en doet het meteen; onderweg houdt het ding een gele ring. Dat werkt met een vinger net zo (alleen de cursor zelf zie je dan niet). Tik je op de grond, dan loop je daar gewoon heen en doet de actieknop de rest. Na een klik of tik zoekt de kanjer zelf een weg om alles heen wat in de weg staat (`src/world/sim/route.ts`); tik je in zee, dan loopt hij tot aan de kust.

Er is geen rugzak: je draagt één ding tegelijk in je handen en brengt het naar zijn plek. De actieknop verschijnt naast het ding zelf.

Beloningen: voor elke goede daad krijg je klimaatpunten (`POINTS` in `map.ts`). Die geef je uit in de winkel van oma Tine: bloemzaadjes die je zelf ergens plant, een verrassingspakket (`SURPRISE` in `map.ts`: een bijzondere plant die je nergens anders koopt, soms een kledingstuk), en kleren voor je eigen kanjer (`src/world/looks.ts`). De winkel groeit mee met de reis: elk eiland waar de boot heen mag brengt eigen planten (`isle` bij `SEEDS` in `map.ts`) en kleren (`CLOTHES_ISLE` in `looks.ts`) mee. Die van het nieuwste eiland staan op een eigen plank, die van het volgende eiland zie je al met een slotje. Dieren die terugkomen worden aangekondigd met een banner. Na het begroeten mag je een dier een eigen naam geven (hoeft niet; later aanpassen kan in het Dierenboek). Kom je dichtbij een dier dat je kent, dan zie je zijn naam erboven.

In de drie huizen op Kanjereiland kun je naar binnen (`src/world/House.tsx`), en ook in gebouwen op de andere eilanden: de flats en de school op Stadseiland meteen, en de werkplaatsen van een klus (busdepot, zonnewinkel, schuur, onderzoeksstation, duikschool, strandhut…) zodra die klus klaar is. Welk spel er in een gebouw zit en waarover het gaat, staat bij dat gebouw als `room` in `src/world/isles/*.ts` (zie `src/world/rooms.ts`); de boerderij vraagt dan over de boerderij, de duikschool over de zee. In elk gebouw staat een leerspelletje met Bo: een woordzoeker met klimaatwoorden, een plaatjesquiz en waar-of-niet-waar. Elk bezoek is het spel anders: de woorden en vragen komen uit grote lijsten (`src/i18n/nl-houses.ts`: 9 woordzoeker-thema's met ruim 100 woorden, 46 quizvragen, 50 waar-of-niet-uitspraken) en het spel onthoudt wat een kind al gezien heeft, zodat niets terugkomt voordat de rest aan de beurt was. De woordzoeker groeit mee: eerst 7×7, later 8×8 en 9×9, en na een paar keer ook schuine woorden. De eerste keer levert een huis 3 klimaatpunten op, daarna 1. Een huis waar je nog niet binnen was, heeft een rood uitroepteken boven het dak (net als een nieuw dier). De vaste teksten staan in `src/i18n/nl.ts` onder `world.houses`.

Elke klus bestaat uit stappen (de afvinklijst linksboven):

- Bos: schep en gieter halen bij Sam, gat graven (3 keer), boompje uit de kweekbak erin, water halen uit de vijver en geven. Daarna groeit de boom langzaam.
- Windmolens: in de werkplaats (`src/world/Workshop.tsx`) een puzzel oplossen: eerst de drie echte onderdelen kiezen, dan kabels draaien tot de lamp brandt. Daarna het bouwpakket naar de heuvel dragen en opbouwen. Drie keer, steeds iets moeilijker.
- Fabriek: drie keer aan de hendel trekken, maar pas als de drie windmolens draaien.

## De andere eilanden

Na Kanjereiland vaar je met de boot naar Stadseiland, Boereneiland, IJseiland en de Koraalzee. Een eiland gaat open als het eiland ervoor gezond is.

- `src/world/isles/` – één bestand per eiland (`stad.ts`, `boer.ts`, `ijs.ts`, `koraal.ts`): de vorm, wat er staat, wie er woont en de klussen. `types.ts` legt uit hoe je een eiland beschrijft.
- `src/world/isle.ts` – de spelregels voor al die eilanden. Er zijn vier soorten klussen: `sort` (oppakken en naar de goede plek brengen), `tend` (plekken die een paar stappen nodig hebben), `craft` (een gebouw in en een puzzel oplossen, soms met een bouwpakket) en `switch` (de grote hendel aan het eind).
- `src/world/SeaMap.tsx` – de zeekaart (knop met de kaart rechtsboven, of bij de boot): kiezen waar je heen vaart, en je boot die de tocht maakt. Elk eiland is een eigen plaatje (`map-<eiland>` en `map-<eiland>-sick` in het art-manifest); hoe gezonder het eiland, hoe meer de gezonde versie doorkomt. Wijs je een eiland aan, dan komt het omhoog, zie je de vaarroute en wat er speelt; klikken is varen. Met een vinger is de eerste tik aanwijzen en de tweede varen. Start het spel op een eiland dat al gezond is terwijl het volgende nog wacht, dan staat rechtsonder een rustig knopje "Op naar …!" (één keer per keer opstarten, weg te klikken).
- Stadseiland heeft echt verkeer (`src/world/traffic.ts`, `roads` in `stad.ts`): straten in een raster met auto's die rechts houden, afslaan, in de rij wachten, stoppen voor rood en voor iedereen op of bij een zebrapad. Loop je ergens anders over straat, dan stopt een auto en toetert hij (er gebeurt nooit iets). Op het middelste kruispunt staan stoplichten; tussen de school en de huizen een voetgangerslicht met een knop (drukken, wachten op het groene poppetje). Hoe gezonder het eiland, hoe minder en schonere auto's (`fleet`), en na de busklus rijdt de schoolbus mee. Klikken om te lopen gaat vanzelf via een oversteekplaats. Klus "Breng de kinderen veilig naar school" (`escort`): geef een kind een hand; het steekt alleen over bij een zebrapad of bij groen licht. Een opgepompte fiets kun je pakken (`ride` bij de fietsklus): dan ga je bijna twee keer zo snel, met vaart die op- en afbouwt. De fiets is van opzij te zien (een beetje schuin als je schuin rijdt, met draaiende wielen en trappers: het frame is `bike-frame`, de wielen tekent `drawWheel`), of van voren/achteren (`bike-d`, `bike-u`) als je recht omlaag of omhoog rijdt. Met de bel (knop rechts, of toets B) zeg je tring tring. Er lopen ook mensen over de stoep (`src/world/walkers.ts`): ze lopen rond een blok, steken soms over bij een zebrapad of drukken zelf op de knop van het voetgangerslicht, en zeggen soms hoi. Klik je op iemand, dan blijft die staan en praat met je: elke voorbijganger heeft een naam en een gezicht, en zegt iets uit een grote pot met groetjes, moppen (met de clou na "Verder"), tips en complimenten, met eigen zinnen voor kinderen, volwassenen en opa's en oma's (`src/i18n/nl-chatter.ts`). Dat geldt ook voor de kinderen op het schoolplein, en de vaste personages vertellen soms ook een mop uit die pot. Bij een huis zonder spelletje erin kun je aankloppen ("Klop aan"): dan komt de bewoner even naar buiten voor een praatje; elk huis heeft altijd dezelfde bewoner. En er fietsen kinderen met een helm mee in het verkeer (soort `bike` in `fleet`); die bellen in plaats van te toeteren. Hoe gezonder het eiland, hoe meer mensen buiten (3 tot 6 wandelaars, 1 tot 3 fietsers), maar nooit druk. Bij een andere actie of de steiger stap je af en blijft de fiets daar staan.
- Boereneiland is een echte boerderij (`src/world/farm.ts`, `farm` in `boer.ts`), net zo groot als Stadseiland. Alles op de boerderij gaat vanzelf door, zoals het verkeer in de stad: de bedden op de akker zijn hard en droog, geploegd, of geploegd met compost; wat je zaait groeit alleen als het water heeft (het droogt op, regen maakt het nat, een gieter uit de regenton ook), compost laat het sneller groeien, luizen en een vogel op de zaadjes remmen het. Je kiest zelf wat je zaait (wortels, sla, tomaten, aardappels, bonen, tarwe, pompoenen, aardbeien) en oogst wat je zelf gezaaid hebt; tarwe gaat naar de molen (meel), meel naar Anna (brood). Met de sleutel van Bram rijd je op de trekker (die ploegt de harde bedden). Kippen scharrelen en leggen eieren, schapen en (na de klus) koeien grazen in de wei, en koeien laten boeren: methaan, veel uit een volle stal met soja, een beetje uit de wei. De klussen (soort `farm`, die alleen tellen): ploegen, zaaien, compost maken, luizen weg met lieveheersbeestjes (gif mag niet), oogsten, de koeien naar de wei lokken met klaver, in Anna's keuken leren wat vlees en zuivel doen, en marktdag. Op marktdag (`src/world/Market.tsx`) komen klanten bij je kraam: je rekent uit wat ze moeten betalen en sleept zoveel muntjes op de toonbank; eerst één soort (tot 6), dan twee (tot 10), dan tot 20, en daarna wisselgeld teruggeven. Na de klus blijven er af en toe klanten komen.
- `src/world/PuzzleRoom.tsx` – de puzzels in de gebouwen: kabels draaien, een route plannen, over ijs glijden, in de goede volgorde zetten, memory, uitzetten wat uit mag en de goede kiezen.
- `src/i18n/nl-isles.ts` – alle teksten van deze eilanden.
- `src/world/engine.ts` is wat elk eiland deelt (lopen, dragen, de winkel en de dieren); Kanjereiland zelf staat in `kanjer.ts`. Elk eiland en zijn schermen worden pas geladen als je erheen gaat (`src/world/islands.ts`); hoe de code in elkaar zit staat in `CLAUDE.md`.

Een eiland erbij of iets verplaatst? Controleer het daarna (staat alles op het land, niet op een pad, bereikbaar, zijn alle teksten en plaatjes er, is elke puzzel op te lossen):

```bash
npx esbuild scripts/check-isles.ts --bundle --platform=node --format=esm --outfile=/tmp/check-isles.mjs && node /tmp/check-isles.mjs
```

Tijdens het ontwikkelen speelt een robot een eiland voor je uit (in de console van de browser): `await __bot.play()`. In het debug-scherm kun je naar elke klus springen en alle eilanden openzetten.
