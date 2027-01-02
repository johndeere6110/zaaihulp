# Zaaihulp
Web-app (PWA) voor afdraaien, wegen en mengen bij zaaimachines: APV 5.2, Zocon Z300 (BASIC, gele rol, borstel -1 t/m 3, standen 1-24) en een kopeg-zaaier (variator).
- Alles zit in index.html (HTML, CSS en JS in één bestand). Geen build-stap, geen frameworks.
- Taal in de app: Nederlands, komma als decimaalteken.
- Gegevens staan in localStorage. Verander bestaande sleutels niet, anders zijn gebruikers hun proeven kwijt.
- Gebruik geen alert() of confirm(); die worden in sommige weergaven geblokkeerd. Gebruik de bestaande armed()- en flash()-functies.
- Bij elke wijziging: verhoog het versienummer in sw.js (zaaihulp-v3 -> v4 enz.) en zet VERSIE in index.html op hetzelfde nummer (staat onderaan het startscherm; een test controleert het).
- Tests: `npm test --prefix tests` (uitleg in tests/README.md). Alles moet groen zijn voor je pusht. Nieuwe functie of fout opgelost? Zet er een test bij.
- Tests roepen nooit het echte Google-script aan (groepUrl op een nepadres) en gebruiken alleen verzonnen codes. Zet nooit echte codes in de repo.
- Push direct naar main, zonder pull request.
- app-android/: Android-app (Capacitor) die de site laadt (server.url), gebouwd door .github/workflows/android.yml (android/ wordt in de workflow gemaakt, niet in de repo); APK op de release "android-test". De app heeft eigen opslag: proeven gaan over met de back-up.
