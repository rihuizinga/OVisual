# Hal van Rotterdam Centraal: stand van zaken

Dit werk is gepauzeerd: de eigenaar wil nu alleen station Delft verder. De ruwe hal staat bewaard in commit `ecc41483` en is in de commit
daarna weer uit de code gehaald. Terughalen: `git cherry-pick ecc41483`, met de notitie zoals die nu is.

Bekijken, na het terughalen: `/proef.html?stuk=station&code=RTD&hoog=1&kaal=1&kijk=62,1.7,120,40,8,50`.

## Wat af is
- Het omnummeren van de verdiepingen (`algemeen/bron/verdiepingen.ts`, al op main maar nog nergens gebruikt): passage 0, perron 1, loopbrug 2,
  metro -1 en -2. Alle vijftien perrons zijn dan bereikbaar, met en zonder trap. Elke trap gaat dezelfde kant op als in het reisadvies.
- Een ruwe hal (`src/lib/3d/station/rotterdam/`): het houten plafond met zijn vouwen, de glazen gevels, lichtsleuven, een effen scherm in de houten wand en
  een vloer met een opening naar de metro. Je ziet hem, maar er zijn nog geen loopvloer, muren om tegenaan te lopen of proeven.

## Volgende stappen
1. De hoogte van het spoor: nu 6 meter boven de straat, in het echt ongeveer 4,4. Navigatie zou een tabel maken met een hoogte per
   verdieping en per station; voor de andere stations mag daardoor niets veranderen. Eerst een proef op een klein verzonnen station.
2. Trappen en liften opnieuw leggen op die hoogte. De zeven geschatte trappen worden korter.
3. Dichte wanden onder het spoor, met een opening voor elke straat eronderdoor. Een proef telt die straten op de kaart en eist dat elke
   open is. Aan de noordkant komt een uitgang naar de Provenierskant.
4. Het spoor buiten het station laten aflopen naar de kaart. Trein kijkt of vertrek en aankomst zonder sprong gaan.
5. "In de tunnel" wordt een eigenschap van de plek (dak erboven, wanden) in plaats van een negatieve hoogte, zodat de passage goed klinkt.
6. Het dak boven de perrons van onderen; `hallendak.ts` vervalt dan voor Rotterdam.
7. De hal afmaken: loopvloer, poortjes, winkels, borden en licht. Hooguit 200.000 driehoeken in beeld.

Stap 1 tot en met 6 gaan samen online; de hal kan daarna los.

## Afspraken met Bouwmeester
- `omgeving/bijzonder/rotterdam/maten.ts` is de enige bron van maten en is van Bouwmeester. De bewaarde commit heeft een oude kopie;
  gebruik bij het terughalen het bestand dat dan in de code staat.
- Binnen de glaslijn maakt Station alles, daarbuiten Bouwmeester. Het plafond hangt 0,8 meter onder `GROOT`, `LAAG` en `STROOK`.
  Het plafond dat Bouwmeester nu ook binnen tekent, gaat pas weg als het onze er is.
- De hoogtes in `maten.ts` zijn NAP; de straat ligt op -0,2.
- Er zijn vier ingangen, op 0,10, 0,27, 0,44 en 0,61 van de voorgevel. Leg vloer en looproutes daarop aan.

## Hoe het er van binnen uitziet
Beschrijving van foto's van de eigenaar, vanaf een verhoogde plek achter de poortjes met zicht op het stadsplein. De foto's staan niet in
de repo.
- **Vorm**: één grote open ruimte zonder kolommen in het midden. Het plafond is van smalle houten latten met donkere voegen, warm bruin,
  in grote schuine vlakken met scherpe vouwen. In elk vlak lopen de latten een andere kant op. Links gaat het over in een hoge houten
  wand die naar binnen hangt, met een lage strook glas eronder en een heel groot liggend beeldscherm erin. Er zitten een paar grote
  lichtsleuven in het midden en rijen kleine spots.
- **Gevels**: recht vooruit de hoge glazen gevel naar het plein, links het hoogst, met dunne donkere stijlen en CENTRAAL STATION in
  spiegelschrift. Links en rechts lage glazen gevels met stevige donkere stijlen en een groot donkerblauw NS-logo.
- **Vloer**: grote platen natuursteen, roodbruin en roze met grijze aders, zoals het plein buiten. Een lichte geleidelijn loopt van de
  poortjes door het midden, met een dwarslijn.
- **Poortjes**: één rij van ruim twintig over bijna de hele breedte, roestvrij staal met glazen deurtjes.
- **Midden**: een grote opening naar de metro met een zwaar donker portaal, een gele M, een klein vertrekbord, meerdere roltrappen en
  trappen naast elkaar, gele wanden beneden en glazen hekken. De metro is ook te bereiken via een losse trap op het plein.
- **Spullen**: aan beide kanten van die opening een donkere paal met drie blauwe borden (Stationsplein, Conradstraat, Delftseplein,
  metro, service). Links bij het glas groepen gele kaartautomaten. Gele vertrekstaten in lichtbakken, een blauw informatiepunt met een i,
  hoge banieren met een wit-donker patroon, en verder naar achteren zithoeken en stenen blokken.
- **Zijkanten bij de poortjes**: links en rechts een blok van twee lagen met winkels onder en ramen boven, en daartussen een lichte band
  met een uitgesneden patroon. De winkels haal je uit de gegevens van NS.
- **Licht**: overdag koel licht door het glas met zon op de vloer, 's avonds warm.

Buiten, voor zover van belang voor de hal: de deuren zitten in een lage strook met een blauwe balk erboven. De noordkant heeft een lage
glazen gevel over de volle breedte. Het dak boven de perrons heeft smalle glazen banen met vlekken zonnepanelen: van onderen zie je dus
lichte en donkere vlakken.

## Geschat
De richting van de latten, de lichtsleuven en spots, de maat en plek van het scherm, het aantal stijlen en de rand van de metro-opening.
Die laatste ligt om de vijf trappen heen die de kaart daar naar beneden tekent.
