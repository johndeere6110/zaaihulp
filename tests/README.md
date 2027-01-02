# Tests van de Zaaihulp

Nodig: [Node](https://nodejs.org) 22 of nieuwer. Eén keer installeren (vanuit de hoofdmap van de repo):

```bash
npm install --prefix tests
```

```bash
npx --prefix tests playwright install chromium
```

Draaien (± 40 seconden):

```bash
npm test --prefix tests
```

Alles moet groen zijn (`fail 0`) voor je naar `main` pusht. Eén onderdeel draaien kan met een stuk van de naam:

```bash
node --test --test-name-pattern="punt 3" tests/app.test.js
```

## Wat zit waar

- `nep-google.js`: nagebootste Google-omgeving. Draait het **echte** `groep/apps-script.gs`, met een sheet in het geheugen.
- `script.test.js`: het groepsscript: eigen regels, formules, toegang, meldingen, slot op de beheercode.
- `app.test.js`: de app in Chromium tegen die nagebootste omgeving: logboek, kopeg, back-up, adviezen en snelheid, groep
  bijwerken, wacht/kijken/geblokkeerd, *Klopt niet* en *Klopt wel*.
- `hulp.js`: testserver en "telefoons" (elk met eigen opslag). `proefdata.js`: verzonnen groepsregels.
- `adviezen.json`: de APV-adviezen zoals ze horen te zijn. Verander je de berekening **met opzet**, maak hem dan opnieuw met
  `MAAK_ADVIEZEN=1` voor het testcommando, en kijk in de diff of de verschillen kloppen.

## Afspraken

- Nooit het echte Google-script: `groepUrl` staat op de testserver, en elk verzoek naar buiten wordt geblokkeerd en laat de
  test mislukken.
- Alleen verzonnen namen en codes.
- De nagebootste sheet is strenger dan Google: elke tekst met `=`, `+`, `-` of `@` vooraan telt als formule.
