# Zaaihulp

Hulp-app voor het afdraaien, wegen en mengen bij de zaaimachine. Werkt op je telefoon, ook zonder internet.

**Openen:** https://johndeere6110.github.io/zaaihulp/
**Installeren of doorsturen naar iemand anders:** https://johndeere6110.github.io/zaaihulp/installeren.html

## Machines

| Machine | Wat de app doet |
|---|---|
| **APV 5.2** (MDP 100 M1) | Afdraaien met de emmer, mengsel samenstellen, vakken uitrekenen en de kast bijstellen in stappen van 5 %. Tab **Zaaias**: welke zaaias (Flex 20 geel/grof, ff-ff alles fijn, ff-fb fijn + blind, fv-fv alles fijnvol, fv-fb fijnvol + blind, of een eigen genummerde rol met per uitgang enkel of dubbel) en welke zaai-as % bij jouw norm, snelheid en werkbreedte, uit de zaaitabellen van APV en je eigen logboek (zaaien of afdraaiproef). Flex 20, ff-ff, ff-fb, fv-fv, fv-fb en onze geprinte rollen (Rol 1 V-nokjes, Rol 2 grijs) staan met foto in de app; de vaste rollen elk als **blind** (1 wiel + blinde plaat per uitgang) en **dubbel** (2 wielen per uitgang). Een eigen foto op de telefoon gaat voor. **Controle op het land** (inklapbaar onderaan Wegen, proef): meten met de liter-maat op de bak (liters, gereden ha, stortgewicht) en zien wat je echt zaait, met advies voor de correctie op de kast in stappen van 5 %. Het stortgewicht kan de app uitrekenen uit een gewogen emmer met bekende inhoud. |
| **Zocon Z300** (BASIC-kastje, gele rol) | Afdraaiproef met timer, zaaistand 1–24 bij jouw rijsnelheid, borstelstand −1 t/m 3. Bewaarde proeven op meerdere standen maken de berekening steeds nauwkeuriger. Rekent ook het aantal vullingen van de bak (300 L) uit. |
| **Kopeg-zaaier** | Afdraaien met de slinger (1/40, 1/10 of eigen deel van een hectare) en de nieuwe variatorstand. Eigen proeven bewaar je in de ervaringstabel. De startstand komt uit je eigen proeven, anders uit de groep, anders uit de tabel. |

Voor alle machines:

- **Wegen:** emmergewicht wordt onthouden, je ziet meteen het netto gewicht. Bij Zocon en kopeg stuur je het netto met één tik naar Afdraaien, bij de APV naar de afdraaiproef op Zaaias.
- **Mengen:** samenstelling in procenten of kg/ha, totaal op oppervlakte, vakken of gewicht, extra in % of in kg, wat er in de machine achterblijft (per machine onthouden), en wat je moet doen als je beperkt zaad hebt (dan telt de extra niet mee). **Recepten** (inklapbaar boven de samenstelling): een samenstelling met een naam bewaren en later met één tik weer invullen; voor alle machines dezelfde, en in de groep gedeeld.

## Gebruik

1. Open de link en installeer de app (zie de installatiepagina hierboven).
2. Kies je machine.
3. Vul de tabbladen **Afdraaien**, **Wegen** en **Mengen** in. Alles wordt onthouden.

Op een **tablet** is de kolom breder en staan de machines op het startscherm naast elkaar.

Getallen met een komma (`2,5`), zoals je gewend bent. Vul je een vreemd getal in (kg/ha buiten 0,5–400, rijsnelheid buiten 0,5–20 km/h of werkbreedte buiten 0,5–30 m), dan vraagt de app "Klopt dit?". Bewaren mag gewoon, het is alleen een waarschuwing tegen tikfouten.

## Je gegevens

- Alles blijft **op je eigen telefoon**. Er is geen account, geen server en de app stuurt niks door.
- **Delen en overzetten** (Instellingen → Groep): deel je bewaarde proeven, tabelregels en soorten met iemand anders via een code. Wegingen en mengsels blijven privé.
- **Installatielink** (tegel op het startscherm): stuurt iemand de link naar de installatiepagina. Zit je in een groep, dan kies je **Met groep** of **Zonder groep**.
- **Instellingen** (knop onderaan het startscherm): tabs **Groep** (groep, delen met een code), **Back-up** (back-up en opslag) en **Soorten** (soortenlijst).
- **Groep** (Instellingen): wie meedoet deelt vanzelf zijn afdraaiproeven, het APV-logboek, kopeg-tabelregels, eigen soorten en mengselrecepten, en gebruikt die van de anderen (eerst je eigen metingen, dan de groep, dan de tabellen). Meedoen met de groepscode of een groepslink; zonder naam doet de groep niks (niet delen, niet ophalen). Zit je in een groep, dan neemt de **installatielink** de groep mee: een nieuwe collega installeert de app en hoeft daarna alleen zijn naam in te vullen (op een iPhone kopieer je de groepscode op de installatiepagina en plak je hem in de app met één tik op **Plakken** bovenaan het startscherm). Bij de APV staan de regels van anderen onder het logboek in **Van de groep** (alleen bekijken, tik = overnemen). Klopt een regel van een ander niet, tik dan op **Klopt niet** (in Instellingen → Groep → *Regels van anderen*, of bij APV, kopeg en recepten): dan wordt hij bij iedereen grijs en telt hij niet meer mee, tot de eigenaar hem aanpast of op *Klopt wel* tikt, of jij *Toch goed* tikt. Na het melden kun je de eigenaar meteen een berichtje sturen (deelmenu). Zijn er regels van jou gemeld, dan staat er een oranje bolletje met het aantal op de tegel **Instellingen** en het tabje **Groep**. De gegevens staan dan in de Google Sheet van de groep, niet meer alleen op je telefoon; wegingen, de lopende menging en instellingen blijven altijd privé. **Groepsbeheer:** het groepsscript kent elke telefoon; nieuwe telefoons wachten (of mogen alleen kijken) tot de beheerder ze toestaat in de beheerapp [johndeere6110.github.io/groepsbeheer](https://johndeere6110.github.io/groepsbeheer/), en kunnen geblokkeerd worden. De app laat dat netjes zien en bewaart je eigen wijzigingen tot je toegestaan bent. Bij een nieuwe telefoon stuurt het script zelf een pushmelding (aan te zetten in de beheerapp) en een mail, los van de Perceelkaart. Instellen: zie [`groep/HANDLEIDING.md`](groep/HANDLEIDING.md).
- **Back-up** (Instellingen → Back-up): alles van de Zaaihulp in één bestand (`zaaihulp-backup-JJJJ-MM-DD.json`), ook wegingen, mengsels, logboek, eigen rollen met foto's, je meldingen in de groep (*Klopt niet* / *Klopt wel*) en instellingen. Op de telefoon gaat hij via het deelmenu (WhatsApp, mail, Bestanden); lukt dat niet, dan wordt hij gedownload. Bewaar hem buiten je telefoon. De app laat zien wanneer je de laatste back-up maakte en herinnert je eraan na 30 dagen.
- **Terugzetten:** kies het bestand (ook oude `.txt`-back-ups werken nog). De app laat eerst zien wat erin zit en wat er nu op de telefoon staat, en vervangt pas na "Ja, alles vervangen". Vlak ervoor bewaart hij een veiligheidskopie, zodat je het **ongedaan kunt maken**. Gegevens van de Perceelkaart blijven altijd staan.
- **Bescherming:** de app vraagt de browser om de gegevens niet op te ruimen als de telefoon weinig ruimte heeft (onderaan bij Opslag zie je of dat gelukt is).

**Let op:** het icoon van je beginscherm verwijderen (vooral op iPhone) of de browsergegevens wissen, wist ook alles van de Zaaihulp. Maak na belangrijke wijzigingen (nieuwe proeven, logboekregels, rollen) even een back-up.
- **Opslag** (Instellingen → Back-up, onderaan): hoeveel van de ± 5 MB browseropslag in gebruik is. Die delen alle apps op dit adres, ook de Perceelkaart. Boven 80 % kleurt de meter rood. Daaronder staat **waar de ruimte heen gaat** (bijv. de onthouden percelen van de Perceelkaart), en een knop **Perceelcache leegmaken** (alleen voor een oudere Perceelkaart): die haalt alleen de onthouden percelen weg, je bedrijven en percelen in de Perceelkaart blijven staan. Vanaf Perceelkaart versie 123 staan de bedrijven, percelen en de cache in een eigen database van de Perceelkaart (IndexedDB) en tellen ze niet mee voor de 5 MB; de Zaaihulp laat de grootte daarvan zien, of zegt dat de Perceelkaart nog moet verhuizen (één keer openen met internet).

## Offline en updates

De app werkt zonder bereik zodra je hem één keer met internet hebt geopend. Een nieuwe versie haalt hij vanzelf op als je hem met bereik opent; soms zie je hem pas de keer daarna.

Gebruik op een iPhone altijd het icoon op het beginscherm, niet los Safari: dan bewaart iOS je gegevens het betrouwbaarst.

## Zie ook

**[Perceelkaart](https://github.com/johndeere6110/perceelkaart):** percelen kiezen op de kaart, totaal ha, bufferstroken langs water (vanaf de insteek), spuitsporen, een zaaiplan voor mais (spuitpaden, rijen dicht, GPS-lijnen) en AB-lijnen uitmeten. Een aparte app, op termijn de basis voor een kunstmest-app. Installeren: https://johndeere6110.github.io/perceelkaart/installeren.html. De installatiepagina's verwijzen naar elkaar (ook direct na het installeren), dus één link sturen is genoeg voor allebei. Op het startscherm van de Zaaihulp staat een knop naar de Perceelkaart, en in de Perceelkaart een knop "Zaaihulp openen".

---

## Voor wie eraan werkt

- **Alles in `index.html`:** HTML, CSS en JavaScript in één bestand. Geen build-stap, geen frameworks.
- **`sw.js`:** de service worker voor offline gebruik. **Verhoog bij elke wijziging het versienummer** (`zaaihulp-v99` → `v100`), anders krijgen telefoons de update niet. Zet `VERSIE` in `index.html` op hetzelfde nummer: dat staat onderaan het startscherm.
- **`installeren.html`:** de installatiepagina. Herkent Android, iPhone of computer.
- **`groep/`:** het Apps Script voor de groeps-sheet en de handleiding. De web-app-URL staat in `GROEP_URL_VAST` in `index.html`.
- **`tests/`:** automatische tests (app in een echte browser tegen een nagebootste Google-omgeving). Draaien: zie [`tests/README.md`](tests/README.md). Ze moeten groen zijn voor je pusht.
- **`img/`:** plaatjes van de zaaiwielen en vaste rollen (Flex 20 foto, de rest nagetekend) (480 px, ook offline in `sw.js`). Nieuwe vaste rol: foto in `img/`, regel in `ROL_VAST` in `index.html`, bestand in `SHELL` van `sw.js`.
- **`fonts/`:** het lettertype Barlow, zelf gehost, zodat er geen verzoeken naar Google gaan. **`vendor/`:** externe bibliotheken als eigen kopie (QR-code), niets van een CDN.
- **Opslag:** `localStorage` (geen eigen IndexedDB of cookies; de IndexedDB-database `perceelkaart` van de Perceelkaart wordt alleen gelezen voor het opslagoverzicht en nooit aangemaakt; de Cache API alleen voor de app-bestanden in `sw.js`). Back-up: JSON met `app`, `schema` (nu 2), `exportDatum` en `data`; het oude tekstformaat `ZAAIHULP-BACKUP1:` wordt nog gelezen. Veiligheidskopie bij terugzetten: sleutel `zaaihulpVoorTerugzetten`. **Verander bestaande sleutels niet**, anders zijn gebruikers hun proeven kwijt. Lukt bewaren niet (opslag vol, die wordt gedeeld met de Perceelkaart), dan toont de app bovenaan een rode melding. De Perceelkaart staat op hetzelfde domein en deelt de opslag; de back-up neemt daarom alleen de sleutels van de Zaaihulp mee.
- **Geen `alert()` of `confirm()`:** die worden in sommige weergaven geblokkeerd. Gebruik `armed()` (eerste tik vraagt "zeker?", tweede tik voert uit) en `flash()`.
- **Taal:** Nederlands, komma als decimaalteken.
- **Publiceren:** push naar `main`; GitHub Pages zet hem binnen een paar minuten online.

De afspraken staan ook in [`CLAUDE.md`](CLAUDE.md).

### Licenties van onderdelen

- Lettertype Barlow: SIL Open Font License 1.1 (`fonts/OFL.txt`)
- QRCode.js: MIT (`vendor/qrcodejs/LICENSE`)
