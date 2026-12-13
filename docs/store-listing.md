# What goes into App Store Connect and Play Console

Written 4 December 2026, for the first release. Decided that day: **free**, no ads, no in-app purchases, nothing
collected. How to build and upload: `docs/apps.md`.

## Where it stands

- **App Store Connect:** app id `6842985449` (SKU `klimaatkanjers`, bundle `org.puzzel.klimaatkanjers`). Version 1.0
  with build 1, Dutch (primary) and English (U.S.) filled in with 7 iPhone and 7 iPad screenshots each, privacy
  "Data Not Collected", free in 174 countries (not mainland China), Kids 6–8, review notes from
  `docs/app-review-notes.md`. Sent for review on 4 December 2026, live since 12 December 2026.
  Version 1.1 with build 2 (release notes Dutch and English) sent for review on 13 December 2026 (Waiting for
  Review); goes out to everyone by itself once approved. Build 2 is in TestFlight for the internal group Familie.
- **Play Console:** app `4976249084364312497` in the Puzzel.org account (package `org.puzzel.klimaatkanjers`, game,
  free, default Dutch). Store listing nl-NL, en-GB and en-US with feature graphic, 7 phone and 7+7 tablet
  screenshots (`store-screens/tablet-wide`: Play's tablet slots take 16:9 only). Done in App content: privacy
  policy, ads (none), app access (all open), advertising ID (no), government, financial and health (none),
  trader status, content rating (IARC: PEGI 3, ESRB Everyone), target audience 6–8 and 9–12 (Teacher Approved
  joined), Data safety (no data collected or shared), store settings (Educational, daan@puzzel.org). Release
  `1 (1.0)` rolled out to internal testing (list innerCircle) on 4 December 2026. Production release `1 (1.0)`
  prepared for all countries (listing saved without AI labels, by the owner's choice); in the publishing overview,
  sent for review on 4 December 2026.
  Production release `2 (1.1)` (release notes nl-NL, en-GB and en-US, 100% in all countries) sent for review on
  13 December 2026; managed publishing is off, so it goes out by itself once approved.

## Links (Vercel, klimaatkanjers.puzzel.org)

- Privacy policy: `https://klimaatkanjers.puzzel.org/privacy.html` (Dutch first, English at `#en`)
- Support / help: `https://klimaatkanjers.puzzel.org/support.html` (English at `#en`)
- Marketing URL (optional): `https://klimaatkanjers.puzzel.org`
- Contact: daan@puzzel.org

## Category and age

- **Apple:** primary category **Education**, secondary **Games**. Join the **Kids category, age band 6–8**
  (the game is made for 6–10; Apple's bands are 5 and under, 6–8, 9–11). The Kids category fits because the app
  collects nothing, shows no ads and has no links out. Its rules stay with an app once it has joined.
- **Google:** category **Educational**. Target audience: **6–8 and 9–12** (Designed for Families). Not "also
  for adults".
- **Age rating:** every content question "no" or "none". Two to answer carefully:
  - Apple, "Medical or treatment information": no. "Unrestricted web access": no (there are no links).
  - The slaughterhouse on Boereneiland shows where meat comes from without any violence or blood: "Cartoon or
    fantasy violence: none" and IARC "violence: no" are right. If a reviewer asks: it is a factual, gentle
    scene about food and climate, with no animals hurt on screen.
  Expected result: Apple 4+, IARC 3 / PEGI 3 / Everyone.

## Privacy answers

- **Apple App Privacy:** "Data Not Collected". Tracking: no.
- **Google Data safety:** "No data collected", "No data shared". Data encrypted in transit: not applicable (no data
  is sent). A way to ask for deletion: not applicable (no accounts; deleting the app removes everything).
- **Google Families:** no ads (and "Contains ads: no"), no SDKs that are not family-certified (the app has none).
- **Apple export compliance:** no encryption (`ITSAppUsesNonExemptEncryption` is `false` in `Info.plist`, so it is
  not asked again).

## Review notes (both stores)

> Klimaatkanjers (Climate Heroes) is a free educational game about climate change for children of about 6 to 10.
> It has no accounts, no ads, no in-app purchases, no links out of the app and sends no data anywhere: progress is
> kept on the device only. The language follows the device (Dutch or English) and can be changed under
> "For parents" below the start screen. No login is needed to review it.

## Names

| | Dutch (nl-NL) | English (en-US, en-GB) |
|---|---|---|
| App name (30) | Klimaatkanjers | Climate Heroes: Island Rescue |
| Apple subtitle (30) | Maak de eilanden weer gezond | Make the islands healthy again |
| Google short description (80) | Loop over zes eilanden en leer wat jij kunt doen voor het klimaat. | Walk across six islands and learn what you can do for the climate. |

The name on the home screen stays "Klimaatkanjers" in every language for now. If "Climate Heroes" is taken in
a store, "Climate Heroes Islands" or "Klimaatkanjers – Climate Heroes" are fallbacks. Keep "for kids" / "voor
kinderen" out of the name and subtitle (Apple guideline 2.3.7).

## Promotional text (Apple, 170, can change without a new version)

- **nl:** Gratis, zonder reclame en zonder aankopen. Zes eilanden, tientallen klussen en een kanjer die je zelf
  aankleedt. Voor kinderen van 6 tot 10.
- **en:** Free, with no ads and no purchases. Six islands, dozens of jobs and a hero you dress yourself. For
  children of 6 to 10.

## Keywords (Apple, 100, comma-separated, no spaces)

- **nl:** klimaat,natuur,milieu,duurzaam,eiland,leren,rekenen,plastic,zee,boerderij,energie,dieren,afval
- **en:** climate,nature,environment,ocean,island,learning,plastic,farm,energy,animals,recycling,science

## Description

### Nederlands

Word een klimaatkanjer! Bo, de kleine aarde, heeft je hulp nodig: de eilanden zijn grijs, vies en ziek. Loop er
zelf overheen, help de bewoners en maak ze één voor één weer gezond.

ZES EILANDEN, ELK MET EIGEN KLUSSEN
• Kanjereiland: plant een bos, bouw windmolens en zet de vieze fabriek uit.
• Stadseiland: breng kinderen veilig over het zebrapad naar school, fiets mee in het verkeer en zorg voor een
  schone bus.
• Boereneiland: zaai, ploeg en oogst je eigen eten, maak compost, verjaag luizen met lieveheersbeestjes en reken
  af op de markt.
• IJseiland: rijd met de hondenslee naar het onderzoekskamp, doe proeven met ijs en sneeuw en doe mee aan de
  schaatsrace.
• Waterland: vaar met de punter door de delta, houd het water tegen en geef de rivier de ruimte.
• Koraalzee: duik bij het koraal, haal netten en plastic uit zee en help de schildpadden.

LEREN DOOR TE DOEN
Elke klus heeft een eigen leerspelletje: meten, vergelijken, voorspellen en proberen. Waarom wordt koraal wit? Waar
komt plastic in zee vandaan? Wat doet een koe met het klimaat? De sommen en woorden groeien mee met de leeftijd
van je kind.

EN NOG VEEL MEER
• Een kanjer die je zelf aankleedt, met kleren en zaadjes uit de winkel van oma Tine
• Dieren die terugkomen als een eiland gezond wordt, en die je zelf een naam geeft
• Woordzoekers, een plaatjesquiz en waar-of-niet in de huizen
• Meerdere spelers op één apparaat, elk met een eigen kanjer

VOOR OUDERS EN LERAREN
• Gratis: geen reclame, geen aankopen, geen account
• Er wordt niets verzameld; de voortgang blijft op het apparaat
• Geen links naar buiten de app
• Voor kinderen van ongeveer 6 tot 10 jaar die zelf kunnen lezen
• In het Nederlands en het Engels

Privacy: https://klimaatkanjers.puzzel.org/privacy.html

### English

Become a Climate Hero! Bo, the little Earth, needs your help: the islands are grey, dirty and sick. Walk across
them yourself, help the people who live there and make them healthy again, one by one.

SIX ISLANDS, EACH WITH ITS OWN JOBS
• Hero Island: plant a forest, build wind turbines and switch off the dirty factory.
• City Island: walk children safely across the zebra crossing to school, cycle along with the traffic and get a
  clean bus on the road.
• Farm Island: sow, plough and harvest your own food, make compost, chase off aphids with ladybirds and add up
  at the market.
• Ice Island: take the dog sled to the research camp, do experiments with ice and snow and join the skating race.
• Waterland: punt through the delta, hold back the water and give the river room.
• Coral Sea: dive at the reef, pull nets and plastic out of the sea and help the turtles.

LEARN BY DOING
Every job has its own learning game: measure, compare, predict and try. Why does coral turn white? Where does
plastic in the sea come from? What does a cow have to do with the climate? The sums and words grow with your
child's age.

AND MUCH MORE
• A hero you dress yourself, with clothes and seeds from Grandma Tine's shop
• Animals that come back as an island gets healthy, and that you give your own names
• Word searches, a picture quiz and true-or-false in the houses
• Several players on one device, each with their own hero

FOR PARENTS AND TEACHERS
• Free: no ads, no purchases, no account
• Nothing is collected; progress stays on the device
• No links out of the app
• For children of about 6 to 10 who can read on their own
• In English and Dutch

Privacy: https://klimaatkanjers.puzzel.org/privacy.html#en

## Screenshots

Made from the game itself: `npx tsx scripts/store-shots.ts` writes `store-screens/<device>/<nl|en>/` (out of git;
`iphone`, `ipad`, `android`, `tablet`), an island and one of its learning screens each. `npx tsx
scripts/feature-graphic.ts` makes `store-screens/feature-graphic-{nl,en}.png`. Upload in this order (the first
two or three are what people see in the search results):

1. `0-kanjer-island`: the first island, the bins and the player
2. `1-stad-island`: the town with the traffic lights and the houses
3. `0-kanjer-screen`: a sum in pictures (counting what you pick up)
4. `5-koraal-screen`: diving on the reef
5. `1-stad-screen`: the bus route puzzle
6. `4-water-island`: the sponge village in Waterland
7. `2-boer-island`: the farm (optional; Apple takes up to 10, Google up to 8)

The sizes the stores ask for:

- Apple: iPhone 6.9" (1320 × 2868 or landscape 2868 × 1320) and iPad 13" (2064 × 2752 / 2752 × 2064) are
  required; smaller sizes are scaled from them.
- Google: at least 2 phone screenshots (16:9 or 9:16, 1080 px or more) and, for tablets, 7" and 10" ones.
  Plus a **feature graphic** of 1024 × 500 and the **512 × 512 icon** (`resources/icon-only.png`, scaled).
