import { gesprek } from '@/lib/gesprek/schrijf';

/** Kaartcontrole waarbij iets niet klopt. De conducteur noemt geen bedragen of regels: die staan bij de vervoerder. */
export default [
  gesprek('controle-vergeten',
    { over: 'ov', rol: 'conducteur', titel: 'Vergeten in te checken', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: false } }, {
    begin: ['neutraal/kijken', 'Hm. Mijn apparaat zegt dat je niet bent ingecheckt. Klopt dat, denk je?', {
     'O nee. Helemaal vergeten.': 'vergeten', 'Ik hoorde toch echt een piep.': 'gepiept', 'Ik had haast.': 'haast' }],
    vergeten: ['neutraal', 'Goed dat je het zo zegt. Ik zie aan je dat het geen plannetje was. Je oren worden rood.', {
     'Dat hebben ze altijd.': 'oren', 'Wat gebeurt er nu?': 'nu' }],
    gepiept: ['neutraal', 'Kan zijn dat het die van je buurman was. Op een druk station piept er altijd wel iets.', {
     'Ik heb niet op het schermpje gekeken.': 'scherm', 'En nu?': 'nu' }],
    haast: ['neutraal', 'Dat geloof ik zo. Je had de trein, en je was iets kleins vergeten. Meestal is dat een sjaal.', {
     'Een sjaal was fijner geweest.': 'sjaal', 'Hoe los ik het op?': 'nu' }],
    nu: ['neutraal',
      'Ik maak er een melding van. Hoe het verder gaat, lees je bij de vervoerder. Ik noem geen bedrag, straks klopt het niet.', {
     'Dat is eerlijk.': 'eerlijk', 'Kun je het niet door de vingers zien?': 'vingers' }],
    oren: ['blij', 'Handig, juist. Jij hoeft nooit iets uit te leggen, je oren doen het al.', {
     'Ik word nooit een goede dief.': 'einddief', 'Moet ik nu iets doen?': 'nu' }],
    scherm: ['neutraal', 'Doe dat de volgende keer wel. Een piep zegt niet zoveel. Er staat bij of je binnen bent.', {
     'Goed. Wat gebeurt er nu?': 'nu', 'Ik let voortaan op.': 'eindscherm' }],
    sjaal: ['blij', 'Daar had ik je tenminste mee kunnen helpen. Er ligt er een bij mij, al twee dagen.', {
     'Wat voor kleur?': 'eindsjaal', 'Terug naar mijn probleem.': 'nu' }],
    eerlijk: ['neutraal', 'Jij was het ook. Dan loopt zo’n gesprek een stuk prettiger. Ik heb ze ook anders.', {
     'Hoe dan?': 'anders', 'Sorry nog, hoor.': 'eindsorry' }],
    vingers: ['neutraal', 'Dan moet ik het bij iedereen doen, en zoveel vingers heb ik niet. Maar ik snap dat je het vraagt.', {
     'Het voelt wel stom.': 'eindsorry', 'Het was het proberen waard.': 'eindprobeer' }],
    anders: ['blij', 'Iemand zei een keer dat hij hier helemaal niet zat. Terwijl ik hem aankeek.', {
     'En wat zei jij?': 'eindniet', 'Knap geprobeerd.': ['eindniet', 'Vond ik ook.'] }],
    einddief: ['blij', 'Nee, zoek ander werk. Vuurtoren, misschien. Ik maak even een melding, en dan is het klaar.',
      { weerzien: 'Ha, de rode oren! O nee, vandaag zijn ze gewoon. Dan zit het goed.' }],
    eindscherm: ['blij', 'Mooi. Ik maak er nu een melding van. Goede reis, en kijk niet te streng naar jezelf.',
      { weerzien: 'Op het schermpje gekeken? Ik vraag het maar één keer.' }],
    eindsjaal: ['blij', 'Paars met bolletjes. Er mist iemand een heel vrolijke nek. Jouw melding maak ik zo, dan loop ik weer door.',
      { weerzien: 'De paarse sjaal is opgehaald! Door een heel serieus iemand. Ik had het nooit geraden.' }],
    eindsorry: ['blij', 'Zand erover. Het is een kaartje, geen bankoverval.',
      { weerzien: 'Hé, jij weer. We beginnen gewoon opnieuw. Goedendag, mag ik je kaartje zien?' }],
    eindprobeer: ['blij', 'Dat mag altijd. En je was beleefd. Je staat nu in mijn top drie.',
      { weerzien: 'Mijn top drie is nog hetzelfde. Laat eens zien of je er vandaag uit valt.' }],
    eindniet: ['blij', 'Ik vroeg of hij, als hij zichzelf nog tegenkwam, wilde doorgeven dat ik langs was geweest.',
      { weerzien: 'Zit je er vandaag wel? Goed zo. Dat praat een stuk makkelijker.' }],
  }),

  gesprek('controle-telefoon-leeg', {
    over: 'dagelijks', rol: 'conducteur', titel: 'Mijn telefoon is leeg', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole' },
  }, {
    begin: ['neutraal/kijken', 'Laat me raden. Je kaartje zit in je telefoon, en je telefoon is net in slaap gevallen.', {
     'Hij had nog één procent!': 'procent', 'Hoe zie je dat?': 'zie', 'Wat nu?': 'wat' }],
    procent: ['blij', 'Eén procent. Daar kun je thuis een uur mee op de bank zitten, en in de trein geen seconde.', {
     'Zo is het precies.': 'zuinig', 'Wat doen we nu?': 'wat' }],
    zie: ['blij', 'Je drukt al een tijdje op een zwart scherm. Eerst zacht, toen hard. En net begon je ertegen te praten.', {
     'Ik zei "toe nou".': 'toenou', 'Dat helpt soms.': ['toenou', 'Bij jou ook al niet, zie ik.'] }],
    wat: ['neutraal', 'Ik loop eerst de rest van de trein door. Zoek jij intussen iemand met een lader. Vragen mag gewoon.', {
     'Dat durf ik niet zo goed.': 'durf', 'Heb jij er geen?': 'heb' }],
    zuinig: ['neutraal', 'Mijn dochter zet hem uit om stroom te sparen, en dan weer aan om te kijken of het gelukt is.', {
     'Slim en dom tegelijk.': 'einddochter', 'En lukte het?': ['einddochter', 'Raad eens.'] }],
    toenou: ['neutraal', 'Bij oude auto’s werkte dat. Telefoons luisteren niet. Of juist altijd, maar dan naar iets anders.', {
     'Dat is een beetje eng.': 'eindluister', 'Wat moet ik nu doen?': 'wat' }],
    durf: ['blij', 'Zeg: "Mijn kaartje zit in dit ding en de conducteur kijkt heel streng." Dan kijk ik even streng.', {
     'Kijk eens?': 'streng', 'Dan ga ik het vragen.': 'eindlader' }],
    heb: ['neutraal', 'Wel, maar aan de andere kant van de trein. Voor ik terug ben, heeft iemand hier er ook een gevonden.', {
     'Dan vraag ik het.': 'eindlader', 'En als niemand er een heeft?': 'niemand' }],
    streng: ['boos', 'Zo?', { 'Je lacht.': 'eindstreng', 'Oef. Ja, dat werkt.': 'eindlader' }],
    niemand: ['neutraal', 'Dan kijken we samen wat er wel kan. Ik onthoud waar je zit: raam, zwart scherm, treurig gezicht.', {
     'Ik loop niet weg.': 'eindterug', 'Zo treurig ben ik niet.': ['eindterug', 'Een beetje dan. Rond de mond.'] }],
    einddochter: ['blij', 'Nooit. Maar ze is er de hele avond druk mee. Zoek jij intussen een lader? Ik kom zo terug.',
      { weerzien: 'Hoeveel procent vandaag? Boven de helft? Dan word je volwassen.' }],
    eindluister: ['blij', 'Zeg dan maar iets aardigs. Je weet nooit. En zoek een lader, ik kom zo terug.',
      { weerzien: 'Doet hij het? Mooi. Zeg hem maar gedag van me.' }],
    eindlader: ['blij', 'Goed zo. Je zult zien: ineens heeft de halve coupé een snoertje. Mensen helpen graag, ze wachten op de vraag.',
      { weerzien: 'Heb je dat snoertje toen teruggegeven? Mooi. Zo blijft het rondgaan.' }],
    eindstreng: ['neutraal',
      'Verdorie. Ik oefen er thuis op, voor de spiegel. Vraag het toch maar. Ik kom zo terug, met een ander gezicht.',
      { weerzien: 'Let op. Streng gezicht. Nu niet lachen. Jij, bedoel ik.' }],
    eindterug: ['blij', 'Goed. Tot zo. En druk er niet meer op, dat arme ding heeft rust nodig.',
      { weerzien: 'Hij leeft! Ik zie licht. Dan zijn we er allebei weer.' }],
  }),

  gesprek('controle-pas-zoek',
    { over: 'ov', rol: 'conducteur', titel: 'Waar is mijn pas gebleven?', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: true } }, {
    begin: ['blij', 'Rustig zoeken, hoor. We rijden, dus je loopt niet weg en ik ook niet.', {
     'Hij zat nét nog hier.': 'net', 'Mijn hele tas ligt op schoot.': 'tas', 'Ik schaam me dood.': 'schaam' }],
    net: ['neutraal', '"Nét nog hier" is de plek waar alles ligt. Sleutels, brillen, de andere sok.', {
     'Waar vinden mensen hem meestal?': 'meestal', 'Ik kijk nog één keer.': 'nogeens' }],
    tas: ['blij', 'Ik zie het. Een appel, een kam, nog een appel. Je bent op alles voorbereid, behalve op mij.', {
     'Wil je een appel?': 'appel', 'Onderin misschien?': 'nogeens' }],
    schaam: ['neutraal', 'Hoeft niet. De hele coupé voelt nu even aan zijn eigen zak. Kijk maar.', {
     'Ja! Die daar ook.': 'zakken', 'Dan zoek ik rustig door.': 'nogeens' }],
    meestal: ['neutraal', 'In hun hand. Of in het hoesje van iets anders. Of onder hun eigen been, dat is ook een klassieker.', {
     'Ik sta even op.': 'been', 'Niet in mijn hand. Ik heb gekeken.': 'nogeens' }],
    nogeens: ['neutraal', 'Goed zo. Niet nadenken, je handen weten het vaak nog wel. Welke zak heb je nog niet gehad?', {
     'Mijn borstzak…': 'borst', 'De achterkant van mijn telefoon!': 'telefoon' }],
    appel: ['blij', 'Lief. Maar eerst jouw pas, anders sta ik hier straks te kauwen in plaats van te kijken.', {
     'Hij is van eigen boom.': 'eindappel', 'Dan zoek ik verder.': 'nogeens' }],
    zakken: ['blij', 'Eentje is er al drie keer aan het voelen. Die hoort nu dat we het over hem hebben. Dag!', {
     'Nu durf ik wel verder te zoeken.': 'nogeens', 'Jij bent erg.': 'einderg' }],
    been: ['verbaasd', 'Ho, niet bewegen. Hij plakt. Aan je broek.', {
     'Haal jij hem eraf?': 'eindbroek', 'Hoe lang loop ik al zo?': ['eindbroek', 'Sinds het station, vrees ik.'] }],
    borst: ['blij', 'Daar is hij! Vlak bij je hart. Waar anders.', {
     'Alsjeblieft. Piep maar.': 'eindhart', 'Wat een gedoe, voor één piep.': ['eindhart', 'Maar wel een mooie.'] }],
    telefoon: ['blij', 'Kijk. En die telefoon had je de hele tijd in je andere hand.', {
     'Niemand zegt hier iets over.': 'eindstil', 'Zoiets overkomt jou zeker nooit?': 'eindjij' }],
    eindappel: ['neutraal', 'Eigen boom! Dan ga ik zeker nog een keer langs. Zoek jij de pas, dan poets ik vast mijn mouw.',
      { weerzien: 'Hoe gaat het met de boom? En met de pas? In die volgorde.' }],
    einderg: ['blij', 'Een beetje. Zoek jij rustig verder, dan loop ik eerst even naar hem toe.',
      { weerzien: 'Pas in de hand, kijk eens aan. Dan heb ik niks te plagen.' }],
    eindbroek: ['blij', 'Zo. In orde. En ik heb niks gezien, behalve een heel tevreden pasje.',
      { weerzien: 'Draai je eens om? Nee, niks. Alleen even controleren.' }],
    eindhart: ['blij', 'Eén piep voor zoveel avontuur. Dat haal je in een pretpark niet.',
      { weerzien: 'Borstzak! Zie je, ik weet het nog. Jij ook?' }],
    eindstil: ['neutraal', 'Mijn lippen zijn verzegeld. Voor de rest van de coupé kan ik niet instaan, daar schudden er een paar.',
      { weerzien: 'Telefoon in je ene hand, pas in je andere. Prachtig. Hou dat zo.' }],
    eindjij: ['blij', 'Vanmorgen. Ik heb een kwartier naar mijn pet gezocht. Vraag maar niet waar hij zat.',
      { weerzien: 'Pet op, pas gezien. We zijn allebei compleet vandaag.' }],
  }),

  gesprek('controle-zwartrijder',
    { over: 'ov', rol: 'conducteur', titel: 'Zonder kaartje in de trein', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: false } }, {
    begin: ['neutraal/kijken', 'Jij kijkt alsof je liever ergens anders zat. En ik zie geen kaartje.', {
     'Ik heb geen kaartje.': 'geen', 'Ik wilde net naar de wc.': 'wc', 'Het is maar een klein stukje.': 'stukje' }],
    geen: ['neutraal', 'Dank je. Dat scheelt ons allebei een toneelstukje. Met opzet, of zat er iets tegen?', {
     'Ik had het geld niet.': 'geld', 'Ik wilde kijken of het lukte.': 'lukte' }],
    wc: ['blij', 'Die ken ik. Er zaten er eens drie tegelijk in.', { 'Drie?': 'drie', 'Oké. Ik heb geen kaartje.': 'geen' }],
    stukje: ['neutraal', 'De trein weet dat niet. Die sleept jou net zo hard mee als iemand die tot het eind gaat.', {
     'Daar heb je een punt.': 'punt', 'Niemand merkt het toch?': ['lukte', 'Ik merk het. Dat is precies mijn vak.'] }],
    geld: ['neutraal',
      'Dat vind ik vervelend voor je. Echt. Ik moet het wel melden. Bel de vervoerder en leg het uit, wacht daar niet mee.', {
     'Helpt dat?': 'helpt', 'Bedankt dat je niet boos wordt.': 'boos' }],
    lukte: ['neutraal', 'En? Hoe was het tot nu toe?', {
     'Ik zat de hele rit in de stress.': 'stress', 'Tot jij kwam ging het prima.': 'punt' }],
    drie: ['blij', 'Ze kenden elkaar niet eens. Ik klopte, en er riepen drie stemmen tegelijk "bezet".', {
     'Goed. Ik heb geen kaartje.': 'geen', 'En toen?': 'einddrie' }],
    punt: ['neutraal', 'Jouw stoel, het licht, de verwarming. En ik. Ik ben er ook nog bij inbegrepen.', {
     'Jij bent het duurst, denk ik.': 'eindduur', 'Oké. Schrijf het maar op.': 'opschrijven' }],
    helpt: ['neutraal', 'Dat kan ik niet beloven. Maar wie belt, praat tenminste met iemand. Wie niks doet, zit alleen te piekeren.', {
     'Dan ga ik bellen.': 'eindbel', 'Ik maak nooit post open.': 'eindbrief' }],
    boos: ['neutraal', 'Boos word ik van mensen die liegen terwijl ze me aankijken. Jij zei het gewoon.', {
     'Dat was wel even slikken.': 'eindbel', 'Schrijf je het nu op?': 'opschrijven' }],
    stress: ['blij', 'Dan heb je eigenlijk al betaald. Alleen niet aan ons.', {
     'Een kaartje was rustiger geweest.': 'eindrust', 'En nu?': 'opschrijven' }],
    opschrijven: ['neutraal', 'Ik maak een melding, netjes en zonder uitroeptekens. Wat er daarna komt, hoor je van de vervoerder.', {
     'Zonder uitroeptekens. Dank je.': 'eindteken', 'Volgende keer koop ik er een.': 'eindrust' }],
    einddrie: ['blij', 'Alle drie een melding, en de rest van de rit hebben ze gezellig zitten praten. Die van jou maak ik nu even.',
      { weerzien: 'Je zit gewoon op je plek. En de wc is vrij. Ik heb het idee dat het goed gaat met je.' }],
    eindduur: ['blij', 'Zeg dat eens tegen mijn baas. Goed. Ik schrijf het op, en jij koopt er de volgende keer een.',
      { weerzien: 'Laat zien. Je weet het nog, hè? Ik zit bij de prijs in.' }],
    eindbel: ['neutraal', 'Goed zo. En hou je hoofd omhoog. Het is vervelend, maar het is op te lossen.',
      { weerzien: 'Heb je gebeld, toen? Dat is moeilijker dan een kaartje kopen. Knap.' }],
    eindbrief: ['neutraal', 'Als er iets komt, maak die ene dan wel open. Met iemand ernaast, en iets lekkers. Dan is het ook maar papier.',
      { weerzien: 'Heb je hem opengemaakt? Je hoeft niks te zeggen. Knikken is genoeg.' }],
    eindrust: ['blij', 'Precies. Daar betaal je eigenlijk voor. Dat je naar buiten kunt kijken in plaats van naar mij.',
      { weerzien: 'Je keek niet eens op toen ik binnenkwam. Dat vind ik een heel mooi teken.' }],
    eindteken: ['blij', 'Hoewel. Achter "was eerlijk" mag er best een.',
      { weerzien: 'Hé! Was eerlijk, uitroepteken. Zo sta je bij mij bekend.' }],
  }),
];
