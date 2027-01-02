# PACK tracker

Praat Nederlands met de gebruiker, in gewone taal zonder onnodige git-termen.

## Ophalen en opslaan
- Bij het openen van dit project haalt een hook vanzelf de nieuwste versie van GitHub. Is dat mislukt, los het dan eerst op en gooi nooit lokale wijzigingen weg zonder te vragen.
- Zegt de gebruiker "klaar", doe dan dit:
  1. Kijk na wat er is gewijzigd en of de tracker nog werkt. Is er iets kapot, meld dat en push niet.
  2. Controleer dat er geen wachtwoorden of sleutels in staan: deze repository is openbaar.
  3. Commit met een korte omschrijving.
  4. Voer `git pull --rebase` uit en push naar `main`.
  5. Vertel in een of twee zinnen wat er is opgeslagen.
- Commit en push niet zonder "klaar" of een andere duidelijke vraag daarom.
- Lukt pushen niet omdat er geen login is, help de gebruiker dan met inloggen bij GitHub. Vraag nooit om een wachtwoord of token in de chat.

## Lokaal bekijken
Start `python3 -m http.server 8001` in deze map en open http://localhost:8001. Er is geen installatie of buildstap nodig.

## Bestanden
- `index.html`: de hele pagina. Het blok "Trending from Radar" (Projects, Scan & radar) leest `data.json` van de branch `data` van `altcoin-radar`; verandert de opbouw daar, pas dan `radar()` aan. Keuze: gemiddelde score over 6 en 24 uur, 6-uursscore minstens 40, minstens $75k in de pool en hooguit één waarschuwing.
- `index.html?sec#netwerk:adres:ticker:naam` toont alleen de checks van één munt. Altcoin Radar laadt dit als "Security" op de pagina van een munt.
- Altcoin Radar en de Altcoin finder hebben de knop "+ My list in PACK" (functie `toPack`, in beide gelijk houden). In een browser schrijft die direct in `pack.proj`. Op een iPhone heeft elke app op het beginscherm een eigen geheugen; daar gaat het via het klembord als `PACK+ [lijst]` en het plak-icoontje in het zoekveld (`pjIn`).
- De groene knop met vier blokjes opent in PACK en PACK One hetzelfde menu (PACK One, PACK, Radar, Finder). Vanuit PACK gaan Radar en Finder via `app/#open/radar` en `app/#open/finder`, zodat ze hetzelfde geheugen houden. De X-berichten komen uit `posts.json` (branch `data` van altcoin-radar) als de bron zelf niet antwoordt.
- `backup.js`: de reservekopie met wachtwoord (`PACK-BACKUP-2`, AES-GCM; kopieën zonder wachtwoord, `PACK-BACKUP-1`, blijven te openen) en het formulier ervoor, gebruikt door `index.html` en `app/index.html`. Komt er een opslagplek bij die de gebruiker zelf invult, zet die dan hier in `PARTS`.
- `app/index.html`: de super-app "PACK One" (Today, Discover, My coins, Market en één pagina per munt). Hij staat in deze map zodat hij op de iPhone hetzelfde geheugen heeft als PACK: `pack.proj` is dezelfde lijst. Leest `data.json` van Radar, `finder/data.bin` van de finder (alleen met de privélink, die in `finder-key` op het toestel blijft) en toont Security via `?sec`. Bij het openen loopt hij de gevolgde munten na (RugCheck, GoPlus, elke 5 minuten zolang de app open is; `pack.onesec`) en meldt op Today wat slechter werd. `pack.onelog` is het logboek van munten die uit de lijst gingen (zit ook in de reservekopie), `pack.onemine` de laatst geziene lijst. Eigen bezit staat op dezelfde plekken als in PACK: `pack.mine` of `pack.myw` (PACK) en `pack.coins` (de rest). Om direct iets te tonen bewaart de app de laatste cijfers in `pack.onelive` en in de Cache-opslag `pack-one` (Radar en de versleutelde finder). `pack.onetot` is het totaal door de tijd (`record()`): een verandering in aantal telt als inleg (`b`), een verandering in prijs als winst of verlies; zit ook in de reservekopie. `q` en `e` zijn de prijzen van Bitcoin en ETH op dat moment, voor de vergelijking (`versus()`). `why()` legt een beweging van 10% of meer uit met wat de app zelf ziet en noemt dat nooit een bewezen oorzaak. `pack.oneplan` is het eigen plan per munt; "Why do I buy this?" is bij gevolgde munten dezelfde notitie als in PACK. Vanaf het icoon op het beginscherm opent `index.html` eenmaal per start vanzelf `app/` (uit te zetten in Settings, `pack.onestart`). De volledige schermen van PACK, Radar en de finder openen er in een iframe. Zet hier nooit gegevens uit de finder in: deze repository is openbaar.
- `project.mjs`: "Project check" (socials, groei, wie de munt maakte) voor PACK (Social en Projects), PACK One, Altcoin Radar en de Altcoin finder. Alle regels en teksten staan hier, dus pas ze alleen hier aan. De dagcijfers komen uit `project.json` van Altcoin Radar. Het telt in geen enkele score mee en "onbekend" is nooit een minpunt.
- `clusters.mjs`: zoekt gekoppelde wallets. Wordt ook gebruikt door het scherm Check van Altcoin Radar.
- `index.html?scan` toont alleen de scanner. De tab Scan van de Altcoin finder laadt deze weergave, dus elke wijziging aan de scanner komt daar ook terecht.
- `collect.mjs`: haalt de dagcijfers op. GitHub draait dit elke 6 uur via `.github/workflows/history.yml`.
- `history.json`: wordt door GitHub bijgewerkt. Pas dit niet met de hand aan, en commit het niet na een lokale test van `collect.mjs`.
- `ledger.json`: alle PACK-transacties sinds de start, voor "Trace a wallet" op het scherm Trace. Wordt gemaakt door `ledger.mjs`; GitHub ververst het ongeveer elke 12 dagen in dezelfde ronde als de dagcijfers. De nieuwste transacties leest de pagina zelf van de keten. Pas dit niet met de hand aan.
- `ledger.mjs`: leest de transacties van de keten. De pagina gebruikt dit bestand ook.
- De pagina leest `history.json` uit de openbare repository. Maak de repository dus niet privé zonder dit aan te passen.
