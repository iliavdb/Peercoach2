# PeerCoach

PeerCoach is de plek waar studenten van Techniek College Rotterdam elkaar helpen en samen verder komen. De applicatie is gebouwd met React, JSX en Vite.

## Lokaal starten

Gebruik de Vite-ontwikkelserver om de applicatie te openen. Open `index.html` niet rechtstreeks en gebruik niet de VS Code Live Server-extensie: die zet JSX niet om naar JavaScript.

```sh
npm install
npm run dev
```

Open daarna de URL die Vite in de terminal toont (standaard `http://localhost:5173/`).

## Controleren en bouwen

```sh
npm run lint
npm run build
```

## Hulpvragen

Studenten kunnen via het portaal een hulpvraag plaatsen en beheren. Het plaatsen
en bewerken blijft binnen het portaal. Hun open vragen zijn zichtbaar in het
peercoach-overzicht op `/hulpvragen`. Totdat er
een backend is aangesloten, worden hulpvragen lokaal in de browser bewaard.
Elke hulpvraag wordt gekoppeld aan het ingelogde account. Alleen de maker ziet
de vraag onder `Mijn hulpvragen`; open gepubliceerde vragen zijn zichtbaar in
het peercoach-overzicht.
Docenten met een `@tcrmbo.nl`-account kunnen daar open hulpvragen verwijderen.
Na bevestiging worden opgeslagen studentvragen direct verwijderd en verborgen
demo-hulpvragen ook na het herladen niet opnieuw getoond.
Wanneer een andere student een gepubliceerde hulpvraag oppakt, komt het
matchverzoek op de docentpagina `Matchverzoeken` in het portaal. De docent ziet
beide studenten, kiest een datum en tijd en keurt de match goed. Daarna krijgen
beide studenten een melding en verschijnt het begeleidingsmoment in hun rooster.
Na goedkeuring kan de student die de match oppakt per begeleidingsmoment
een verslag opslaan met datum, onderwerpen, voortgang, vervolgafspraken en
opmerkingen. Opgeslagen verslagen kunnen worden teruggelezen en aangepast.
Na minimaal één opgeslagen verslag kan de peercoach de begeleiding afronden.
Daarna blijft het traject met alle verslagen beschikbaar via
`/mijn-begeleidingen`. Docenten kunnen via `/docent/begeleidingen` actieve
voortgang en afgeronde eindverslagen bekijken. De status van een studentvraag
wordt bijgewerkt naar 'In behandeling' en na afronding naar 'Afgerond'.
Gegevens blijven in deze demo in dezelfde browser opgeslagen.
Na het ingeplande begeleidingsmoment krijgt de student die de hulpvraag plaatste
30 minuten later een notificatie in het portaal. Die student kan de peercoach
een beoordeling van 1 tot en met 5 sterren met een toelichting sturen. De
beoordeling wordt alleen in het docentgedeelte `Matchverzoeken` getoond en is
niet zichtbaar voor de beoordeelde student. Notificaties verschijnen wanneer
het portaal open is of de volgende keer dat het wordt geopend. Omdat de demo
alle gegevens lokaal in de browser bewaart, worden meldingen en beoordelingen
niet tussen verschillende apparaten of browsers gesynchroniseerd en biedt dit
geen server-side privacybeveiliging.
