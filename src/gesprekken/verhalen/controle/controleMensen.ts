import { gesprek } from '@/lib/gesprek/schrijf';

/** Kaartcontrole zoals die ook gaat: met een kind, een slaper, iemand met haast en een verkeerd pasje. */
export default [
  gesprek('controle-kind', {
    over: 'grappig', rol: 'conducteur', titel: 'Een kind dat ook gescand wil worden',
    als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole', ingecheckt: true },
  }, {
    begin: ['blij', 'Die van jou is goed. Ik kom net bij een kind vandaan dat ook gescand wilde worden.', {
     'En, heb je het gedaan?': 'doen', 'Wat had het om te scannen?': 'wat', 'En de ouders?': 'ouders' }],
    doen: ['blij', 'Op de buik. Ik zei zelf "piep", want het apparaat wilde niet.', {
     'Was het kind tevreden?': 'tevreden', 'Zo win je klanten.': 'mee' }],
    wat: ['blij', 'Een knuffel, een banaan en een hand. In die volgorde. De banaan was geldig.', {
     'En de knuffel?': 'knuffel', 'Tot waar mocht de banaan?': 'banaan' }],
    tevreden: ['blij', 'Nee. "Nog een keer." Ik heb dit kind nu elf keer gescand. Ik heb in jaren niet zo hard gewerkt.', {
     'Bied het een baan aan.': 'mee', 'Wat zeiden de ouders?': 'ouders' }],
    mee: ['neutraal',
      'Het liep een stukje met me mee. Het zei tegen iedereen "kaartje!" en iedereen pakte het meteen. Bij mij duurt dat langer.', {
     'Dat is natuurlijk gezag.': 'eindgezag', 'Zonder "alstublieft"?': 'eindalstu' }],
    knuffel: ['neutraal', 'Een schaap. Reisde zonder kaartje. Ik heb het door de vingers gezien, vanwege de ogen.', {
     'Knoopogen?': 'eindschaap', 'Dus dat kan wel!': 'schaap' }],
    banaan: ['blij', 'Enkele reis, tot aan de mond. Hij is inmiddels aangekomen.', {
     'Een mooie laatste rit.': 'eindbanaan', 'En de knuffel?': 'knuffel' }],
    ouders: ['neutraal', 'Eén sliep, diep, met de mond open. De ander keek me aan en zei zonder geluid: dank je.', {
     'Wat lief.': 'eindouders', 'Dus jij scande rustig door.': 'klaptafel' }],
    klaptafel: ['blij', 'Natuurlijk. Eerst het kind, toen het klaptafeltje, toen mezelf. Ik ben ook geldig, trouwens.', {
     'Gefeliciteerd.': 'eindgeldig', 'Tot wanneer?': ['eindgeldig', 'Tot mijn pensioen.'] }],
    schaap: ['neutraal', 'Alleen voor schapen. En kijk me niet zo aan, jij hebt geen knoopogen.', {
     'Ik doe mijn best.': 'eindschaap', 'Bèèè.': 'eindwol' }],
    eindgezag: ['blij', 'Ja. Dat leer je niet op een cursus. Dat heb je op je vierde, of nooit.',
      { weerzien: 'Het kind was er weer. Met een eigen pet. Ik loop er nu achteraan.' }],
    eindalstu: ['blij', 'Dat hebben we geoefend. Nu is het "alstublieft kaartje dank u wel", in één adem, zonder te kijken.',
      { weerzien: 'Alstublieft kaartje dank u wel. Zo zeg ik het nu zelf ook. Scheelt tijd.' }],
    eindschaap: ['neutraal', 'Knoopogen. Eén zit er los. Dan sta je daar, met je hele uniform, en je zegt: goede reis, schaap.',
      { weerzien: 'Het schaap had vandaag een kaartje. Zelf getekend. Ik heb het heel ernstig bekeken.' }],
    eindbanaan: ['blij', 'Ik heb de schil nog aangenomen. Uit respect.',
      { weerzien: 'Heb je fruit bij je? Dan moet ik dat ook even scannen, vrees ik.' }],
    eindouders: ['blij', 'Zulke gezichten herken je meteen. Daar loop ik graag een rondje extra voor.',
      { weerzien: 'Die ouders zaten er weer. Uitgeslapen, deze keer. Ik herkende ze bijna niet.' }],
    eindgeldig: ['blij', 'Dank je. Het is toch fijn om dat een keer officieel te horen.',
      { weerzien: 'Piep. Jij ook nog steeds geldig? Mooi, dan zijn we met zijn tweeën.' }],
    eindwol: ['blij', 'Heel overtuigend. Maar ik heb je kaartje al gezien, dus nu weet ik dat je een mens bent.',
      { weerzien: 'Bèèè. Zie je, ik ken je nog. Kaartje, alsjeblieft.' }],
  }),

  gesprek('controle-haast',
    { over: 'dagelijks', rol: 'conducteur', titel: 'Ik moet er zo uit',
      als: { speler: 'zit', plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole', ingecheckt: true } }, {
    begin: ['neutraal', 'Je zit op het puntje van je stoel. Dan doe ik jou eerst. Kaartje? Dank je. Klaar.', {
     'Zo snel?': 'snel', 'Ik moet er zo uit, en dan rennen.': 'rennen', 'Kan de trein niet wat harder?': 'harder' }],
    snel: ['blij', 'Ik kan het in anderhalve tel. Mijn collega doet het in één, maar die zegt geen gedag.', {
     'Doe mij dan die anderhalve.': 'gedag', 'Houden jullie dat bij?': 'record' }],
    rennen: ['neutraal', 'Waarheen? Je hoeft het niet te zeggen. Maar als je het zegt, duim ik gerichter.', {
     'Een sollicitatie.': 'sollicitatie', 'Iemand staat te wachten.': 'iemand' }],
    harder: ['blij', 'Ik ga over de deuren en de kaartjes. Vooraan zit iemand die over de snelheid gaat. Die laat zich niks zeggen.', {
     'Heb je het geprobeerd?': 'geprobeerd', 'Dan ga ik hier maar trappelen.': 'trappel' }],
    gedag: ['blij', 'Goede keus. Een halve tel voor "goedendag" heeft iedereen. Zelfs jij, met die ene voet al in de lucht.', {
     'Goedendag dan!': 'einddag', 'Ik zet hem weer neer.': 'trappel' }],
    record: ['neutraal', 'Een hele coupé in twee minuten. Maar toen zat er wel bijna niemand.', {
     'Dat telt niet.': ['eindrecord', 'Dat zei mijn collega ook.'], 'Dat telt wel.': 'eindrecord' }],
    sollicitatie: ['neutraal', 'Dan niet rennen. Bel even als je laat bent, en kom rustig binnen. Hijgen past bij weinig beroepen.', {
     'Zit mijn kraag goed?': 'kraag', 'Heb je nog een tip?': 'tip' }],
    iemand: ['blij', 'O, zo’n haast! Die ken ik. Dan zijn je benen sneller dan de trein.', {
     'Mijn vader. Voor het eerst in lang.': 'vader', 'Iemand die niet van wachten houdt.': 'eindwacht' }],
    geprobeerd: ['neutraal', 'Eén keer. Ik kreeg een heel kalm antwoord. "We rijden zo hard als het mag." Daar kun je niks mee.', {
     'Vervelend, zulke mensen.': 'eindkalm', 'Eigenlijk wel een fijn idee.': ['eindkalm', 'Voor onderweg wel.'] }],
    trappel: ['blij', 'Trappel gerust, maar blijf nog even zitten. Als de trein remt, remt jouw koffie niet mee.', {
     'Goed punt.': 'einddag', 'Zie je dat vaak misgaan?': 'eindkoffie' }],
    kraag: ['neutraal/kijken', 'Links iets omlaag. Ja. En er zit een kruimel. Nu niet meer.', {
     'Ik ben er klaar voor.': 'eindbaan', 'Zeg nog één aardig ding.': ['eindbaan', 'Je hebt een goede handdruk. Dat zie ik.'] }],
    tip: ['neutraal', 'Vertel iets wat niet in je brief staat. Daar kijken ze van op. Bij mij waren het mijn postduiven.', {
     'Heb jij postduiven?': 'eindduiven', 'En je kreeg de baan.': ['eindduiven', 'Zoals je ziet.'] }],
    vader: ['neutraal', 'Dan zou ik zo alvast mijn jas aandoen. En loop dan juist het laatste stukje langzaam.', {
     'Waarom langzaam?': 'eindvader', 'Dank je wel.': ['eindvader', 'Ik vertel je nog waarom.'] }],
    einddag: ['blij/zwaaien', 'Goedendag! En tot ziens, en sterkte, en pas op het afstapje. Zie je, dat paste er allemaal nog in.',
      { weerzien: 'Vandaag geen voet in de lucht? Dan krijg je de lange versie. Goedendag!' }],
    eindrecord: ['blij', 'Daar zijn we binnen de ploeg nog steeds niet uit. Er hangt een lijstje. Met strepen erdoor.',
      { weerzien: 'Anderhalve tel. En ik heb nog gezwaaid ook. Schrijf dat eens op.' }],
    eindwacht: ['blij', 'Dan heb je vast een goede smoes nodig. Zeg maar dat ik zo lang van stof was.',
      { weerzien: 'Was er iemand boos, laatst? Heb je gezegd dat het door mij kwam? Mooi.' }],
    eindkalm: ['blij', 'Ja, dat vond ik uiteindelijk ook. Ik had alleen gehoopt op één klein zuchtje.',
      { weerzien: 'Weer zo’n haast? Ik geef het door aan de voorkant. Daar wordt dan heel kalm geknikt.' }],
    eindkoffie: ['neutraal', 'Elke dienst wel een keer. En het is altijd een wit overhemd. Nooit een bruin.',
      { weerzien: 'Deksel op je beker? Dan mag je trappelen.' }],
    eindbaan: ['blij', 'Ik zou je aannemen. Je zit goed rechtop in een rijdende trein. Dat is bij ons het halve werk.',
      { weerzien: 'En, heb je de baan? Of ben je nog aan het duimen? Ik doe gewoon weer mee.' }],
    eindduiven: ['blij', 'Eén duif is nooit teruggekomen. Dat was mijn hele verhaal, en ze waren er stil van. Succes!',
      { weerzien: 'Heb je iets verteld wat niet in je brief stond? Zolang het maar niet mijn duif was.' }],
    eindvader: ['neutraal', 'Omdat je dan ziet hoe iemand naar je uitkijkt. Dat zie je anders nooit.',
      { weerzien: 'Hoe was het met je vader? Heb je langzaam gelopen?' }],
  }),

  gesprek('controle-slaper', {
    over: 'grappig', rol: 'conducteur', titel: 'Wakker worden voor de controle',
    als: { speler: 'zit', plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole', ingecheckt: true },
  }, {
    begin: ['neutraal', 'Goedendag. Ik kuchte al drie keer. De derde keer vond ik zelf erg mooi.', {
     'Hè? Wat? Waar zijn we?': 'waar', 'Ik sliep niet. Ik rustte mijn ogen uit.': 'ogen', 'Vijf minuten nog.': 'vijf' }],
    waar: ['neutraal', 'In de trein. We rijden, en jij zit. Meer moet je iemand niet tegelijk vertellen, vlak na het wakker worden.', {
     'Ben ik mijn station voorbij?': 'voorbij', 'Zei ik iets in mijn slaap?': 'praten' }],
    ogen: ['blij', 'Die ogen maakten er wel geluid bij. Een soort zacht zaagje.', {
     'Dat was de trein.': ['zaag', 'De trein snurkt niet. Ik heb het nagevraagd.'], 'O nee. Hoorde iedereen dat?': 'zaag' }],
    vijf: ['blij', 'Ik ben je moeder niet. Kaartje eerst, dan mag je weer.', {
     'Hier. Welterusten.': 'eindnacht', 'Je klinkt wel als mijn moeder.': 'moeder' }],
    voorbij: ['neutraal', 'Dat weet ik niet, want ik weet niet waar je heen moet. Kijk op het scherm, daar staan de stops.', {
     'Nee, ik heb nog even.': 'even', 'Zet jij een wekker voor me?': 'wekker' }],
    praten: ['blij', 'Eén woord. "Augurken." Met veel overtuiging.', {
     'Ik droomde van een feestje.': ['augurk', 'Dan was het een goed feestje.'], 'Dat blijft tussen ons.': 'augurk' }],
    zaag: ['blij', 'Er heeft verderop iemand meegeneuried. Je was heel toonvast.', {
     'Verzoeknummers kunnen ook.': 'eindzaag', 'Ik reis nooit meer.': ['eindzaag', 'Nee, blijf.'] }],
    moeder: ['blij', 'Dan zeg ik er ook nog bij dat je je jas had moeten uitdoen. Straks heb je het koud.', {
     'Dat zegt ze dus letterlijk.': ['eindjas', 'Dan heeft ze gelijk.'], 'Ja, mam. Hier is mijn kaartje.': 'eindjas' }],
    even: ['neutraal', 'Dan is er niks aan de hand. Kaartje is goed. Je mag verder waar je gebleven was.', {
     'Ik was net aan het vliegen.': 'eindvlieg', 'Nu ben ik klaarwakker.': 'eindwakker' }],
    wekker: ['neutraal', 'Dat kan ik niet beloven, ik ben straks misschien aan de andere kant. Zet je eigen, en leg hem op je buik.', {
     'Op mijn buik?': 'eindbuik', 'Slim. Doe ik.': ['eindbuik', 'Op trillen, hè.'] }],
    augurk: ['neutraal', 'Ik zeg niks. Er is geheimhouding, en er is slaapgeheimhouding. Die tweede is strenger.', {
     'Dank je.': 'eindaugurk', 'Praten er meer mensen in hun slaap?': 'eindmeer' }],
    eindnacht: ['blij', 'Welterusten. Ik loop op mijn tenen verder. Nou ja, op deze schoenen.',
      { weerzien: 'Wakker! En rechtop! Heb ik je ooit zo gezien?' }],
    eindzaag: ['blij', 'Het was knus. Een trein waar iemand slaapt, is een goede trein. Kaartje is in orde.',
      { weerzien: 'Ogen open vandaag? Jammer, ze vroegen al naar je. Achterin.' }],
    eindjas: ['blij', 'En heb je wel gegeten? Zo. Nu ben ik klaar. Goede reis, schat. Sorry. Dat floepte eruit.',
      { weerzien: 'Jas uit, heel goed. En je hebt gegeten, zie ik. Je moeder kan rustig slapen.' }],
    eindvlieg: ['neutraal', 'Dan gauw terug. Misschien hangt hij nog. En kijk uit voor kerktorens.',
      { weerzien: 'Nog gevlogen? Of blijven we vandaag allebei op de grond?' }],
    eindwakker: ['blij', 'Mooi, dan kun je naar buiten kijken. Dat zit bij de prijs in, en bijna niemand gebruikt het.',
      { weerzien: 'Je zit weer naar buiten te kijken. Zo krijg je waar voor je geld.' }],
    eindbuik: ['blij', 'Dan word je van binnenuit wakker. Ik heb het van iemand met nachtdiensten. Die kon ook staand slapen.',
      { weerzien: 'Trilt er iets? Dat is je buik. Tijd om te gaan staan.' }],
    eindaugurk: ['blij', 'Goede reis. En als je ergens een pot ziet staan, dan weet jij waarom je glimlacht.',
      { weerzien: 'Ik zeg niks. Alleen: ik stond laatst in de supermarkt, bij het zuur, en ik moest aan je denken.' }],
    eindmeer: ['blij', 'Eén bedankte een heel gezelschap voor de komst. Ik heb zachtjes geklapt.',
      { weerzien: 'Dank voor uw komst. Nee, dat was die andere. Jij bent van de augurken.' }],
  }),

  gesprek('controle-verkeerd-pasje',
    { over: 'grappig', rol: 'conducteur', titel: 'Dat is een klantenkaart', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: true } }, {
    begin: ['verbaasd/kijken', 'Met deze krijg je bij de tuinwinkel korting op potgrond. Heb je er toevallig nog een?', {
     'O! Sorry. Verkeerde.': 'sorry', 'Mag je daar niet op reizen?': 'mag', 'Hij piepte toch?': 'gepiept' }],
    sorry: ['blij', 'Geeft niks. Ik heb al een bibliotheekpas gehad, een hotelsleutel en iemands zwemabonnement.', {
     'En, waren die geldig?': 'geldig', 'Hier is de goede.': 'goede' }],
    mag: ['blij', 'Alleen met een zak potgrond op schoot.', { 'Dat onthoud ik.': 'potgrond', 'Hier is mijn echte.': 'goede' }],
    gepiept: ['blij', 'Dat was ik. Ik doe het soms zelf, uit beleefdheid.', {
     'Doe nog eens?': 'nogeens', 'Dan pak ik de goede.': 'goede' }],
    geldig: ['neutraal', 'Die van het zwembad bijna. Er stond "onbeperkt" op. Daar moest ik even over nadenken.', {
     'Dat is ook verwarrend.': 'zwem', 'En de hotelsleutel?': 'hotel' }],
    goede: ['neutraal', 'Kijk, die kent mijn apparaat. Groen. Hoeveel van die kaarten heb je eigenlijk?', {
     'Zeventien, denk ik.': 'zeventien', 'Te veel. Mijn portemonnee gaat niet dicht.': 'dicht' }],
    potgrond: ['neutraal', 'Wat ga je eigenlijk planten? Want zo’n kaart krijg je niet zomaar.', {
     'Zonnebloemen.': 'eindzon', 'Alles gaat bij mij dood.': 'einddood' }],
    nogeens: ['blij', 'Piep.', {
     'Niet van echt te onderscheiden.': 'eindpieper', 'Iets te laag.': ['eindpieper', 'Ik ben ook verkouden.'] }],
    zwem: ['blij', 'We hebben er samen om gelachen. En daarna kwam er gewoon een kaartje tevoorschijn. Met badlucht eraan.', {
     'Lekker ruikt dat.': 'eindzwem', 'Hier is die van mij. Zonder lucht.': 'goede' }],
    hotel: ['neutraal', 'Die was nog van een vakantie, lang geleden. Kamer met uitzicht op zee. En toen werd het even stil.', {
     'Mooi dat iemand zoiets bewaart.': 'eindzee', 'Moest hij niet terug naar dat hotel?': ['eindzee', 'Dat hotel is er niet meer.'] }],
    zeventien: ['blij', 'Zeventien! En bij de kassa zeg je toch altijd: "O, die heb ik niet bij me."', {
     'Altijd!': 'eindkassa', 'Heb jij achter me gestaan?': ['eindkassa', 'Niet eens nodig.'] }],
    dicht: ['neutraal', 'Doe er een elastiek om. Dan lijkt het of er veel geld in zit. Dat geeft je meteen een andere houding.', {
     'Ik zit nu al rechter.': 'eindelastiek', 'Er zitten alleen bonnetjes in.': ['eindelastiek', 'Dat hoeft niemand te weten.'] }],
    eindzon: ['blij', 'Zet ze langs het spoor, als je daar een tuin hebt. Dan heb ik er ook wat aan. En nu je echte kaartje nog.',
      { weerzien: 'Hoe hoog zijn de zonnebloemen al? Tot je knie? Dan komt het goed.' }],
    einddood: ['neutraal', 'Neem dan een steen. Mooie ronde. Elke week een beetje water, voor de vorm. En nu je echte kaartje nog.',
      { weerzien: 'Hoe is het met de steen? Al gegroeid?' }],
    eindpieper: ['blij', 'Ik oefen al jaren. Thuis denken ze elke avond dat de vaatwasser klaar is. En nu het goede pasje, graag.',
      { weerzien: 'Piep. Wacht, dat was de echte. Je bent in orde.' }],
    eindzwem: ['blij', 'Ja, hè? De hele coupé dacht aan vroeger. En aan patat.',
      { weerzien: 'Ruik ik chloor? Nee? Dan zal ik zelf wel aan vakantie toe zijn.' }],
    eindzee: ['neutraal', 'Ik heb hem heel voorzichtig teruggegeven. Sommige kaarten zijn nergens meer voor, en juist die moet je houden.',
      { weerzien: 'Wat voor pasje krijg ik vandaag? Een met uitzicht op zee mag ook.' }],
    eindkassa: ['blij', 'Ik doe het zelf ook. En thuis liggen ze op een stapeltje te lachen.',
      { weerzien: 'Meteen de goede kaart? Dan ken je de andere zestien nu ook.' }],
    eindelastiek: ['blij', 'Zie je. Goede reis, rijkaard.', { weerzien: 'Daar hebben we de rijkaard! Zit het elastiek er nog om?' }],
  }),

  gesprek('controle-goede-trein', {
    over: 'reisadvies', rol: 'conducteur', titel: 'Zit ik wel in de goede trein?',
    als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole', ingecheckt: true },
  }, {
    begin: ['blij', 'Kaartje is goed. Alleen kijk jij naar buiten alsof het landschap niet klopt.', {
     'Zit ik wel in de goede trein?': 'goede', 'Het ziet er elke keer anders uit.': 'uitzicht',
      'Ik zit altijd in de verkeerde.': 'altijd' }],
    goede: ['neutraal', 'De volgende stop is {volgendeStop}.',
      'Kijk op het scherm bij de deur. Staat jouw station erbij, dan kun je achteroverleunen.', {
     'Het staat erbij!': 'erbij', 'Het staat er niet bij.': 'nietbij' }],
    uitzicht: ['blij', 'Dat is het fijne van een raam. Al let ik zelf altijd op hetzelfde.', {
     'Waarop dan?': 'kijken', 'Als het maar de goede kant op gaat.': 'goede' }],
    altijd: ['neutraal', 'Altijd, dat kan niet. Dan zou je er ook weleens per ongeluk goed in zitten.', {
     'Vandaag misschien.': 'goede', 'Ik zat laatst in een bus. Het was een trouwbus.': 'trouwbus' }],
    erbij: ['blij', 'Zie je wel. Nu wordt het uitzicht ook meteen mooier.', {
     'Zelfs de sloten.': 'eindsloot', 'Waarom twijfel ik altijd?': 'twijfel' }],
    nietbij: ['neutraal', 'Dan stap je bij de volgende stop uit en zoek je rustig de goede op. Een omweg is geen ramp.', {
     'Ik kom te laat op een etentje.': 'etentje', 'Overkomt dit veel mensen?': 'veel' }],
    kijken: ['blij', 'Naar een schuurtje op mijn vaste rit. Er staat een stoel voor. Ik heb er nog nooit iemand op zien zitten.', {
     'Misschien ga jij er ooit op zitten.': 'eindstoel', 'En deze trein, klopt die?': 'goede' }],
    trouwbus: ['verbaasd', 'En?', {
     'Ik heb taart gehad.': 'eindtrouw', 'Ik ken nu een oom Bertus.': ['eindtrouw', 'Iedereen kent een oom Bertus.'] }],
    twijfel: ['neutraal', 'Omdat je er graag wilt komen. Mij gebeurt het ook, en ik wérk hier. Dan kijk ik stiekem op het scherm.', {
     'Echt waar?': 'eindstiekem', 'Dat helpt me enorm.': ['eindstiekem', 'Mij ook, nu ik het hardop zeg.'] }],
    etentje: ['blij', 'Bel dat ze vast aan de soep beginnen. Wie later komt, krijgt de korstjes van het brood. Dat zijn de beste.', {
     'Je bent een optimist.': 'eindkorst', 'Ik hou niet van soep.': ['eindkorst', 'Dan komt het helemaal goed uit.'] }],
    veel: ['blij', 'Vraag het maar eens hardop. Er steken er altijd twee hun hand op, en één begint te mopperen.', {
     'Wie zit hier verkeerd?': 'eindhanden', 'Nee, dat durf ik niet.': 'eindfluister' }],
    eindsloot: ['blij', 'Zelfs de sloten. Goede reis!', { weerzien: 'Goede trein vandaag? Dan zijn de sloten vast weer prachtig.' }],
    eindstoel: ['neutraal', 'Dat zeg ik ook elke keer. Na mijn pensioen. Dan zwaai ik naar mijn eigen trein.',
      { weerzien: 'De stoel stond er nog. Er lag nu een kussen op. Ik ben er stil van.' }],
    eindtrouw: ['blij', 'Dan was het geen verkeerde bus. Dan was het gewoon jouw bus, alleen wist je het nog niet.',
      { weerzien: 'Goede trein vandaag? Jammer eigenlijk. Ik had gehoopt op een feest.' }],
    eindstiekem: ['blij', 'En als iemand het ziet, veeg ik er met mijn mouw overheen. Dan poets ik zogenaamd.',
      { weerzien: 'Ik zag je kijken, naar het scherm. Zal ik er even overheen poetsen?' }],
    eindkorst: ['blij', 'Kom op tijd voor het toetje, en niemand weet nog dat je laat was. Sterkte.',
      { weerzien: 'Was er nog toetje, laatst? Dan was je op tijd.' }],
    eindhanden: ['blij', 'Kijk, daar gaat er al een. En daar. Welkom bij de club, jullie kunnen samen terug.',
      { weerzien: 'Zit je goed vandaag? Steek anders even je hand op.' }],
    eindfluister: ['blij', 'Dan fluister ik het tegen iedereen die ik nog moet hebben. Vind ik er een, dan stuur ik die naar jou.',
      { weerzien: 'Ik had er nog een gevonden, toen. Die wilde ook niet dat iemand het wist.' }],
  }),
];
