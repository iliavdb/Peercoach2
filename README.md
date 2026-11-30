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

Studenten kunnen via het portaal een hulpvraag plaatsen en beheren. Hun open
vragen zijn zichtbaar voor andere studenten in het peercoach-overzicht op
`/hulpvragen`. Bij het plaatsen kiezen studenten hun beschikbare weekdagen;
een matchverzoek kan alleen worden ingediend als de peercoach minstens één
zelfde dag kiest. Docenten kunnen de aanvrager en contactgegevens zien. Bij
het goedkeuren kiest de docent ook de starttijd. De afspraak wordt ingepland op
de eerstvolgende datum van de gekozen gedeelde weekdag. Beide studenten krijgen
een notificatie en zien de datum en tijd in hun PeerCoach-rooster.

Voor het testen kun je op de inlogpagina **Vul testaccount Kai Verstappen in**
kiezen. Het account gebruikt `kai.verstappen@student.zadkine.nl`; in dit
demoportaal wordt het wachtwoord niet gecontroleerd. Totdat er een backend is
aangesloten, worden accountsessies, hulpvragen en matchverzoeken lokaal in de
browser bewaard. Test twee accounts daarom in dezelfde browser en herlaad de
pagina of gebruik een tweede tab om wijzigingen te zien.
