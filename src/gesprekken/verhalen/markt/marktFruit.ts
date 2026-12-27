import { gesprek } from '@/lib/gesprek/schrijf';

export default [
  gesprek('fruit-rood-of-groen',
    { over: 'grappig', rol: 'markt', titel: 'Rood of groen?', als: { plek: ['buiten'], bij: 'groentekraam' } }, {
    begin: ['blij/kijken', 'Zeg het maar. Rood of groen? En pas op, want aan je appel hoor ik wie je bent.', {
     'Rood.': 'rood', 'Groen.': 'groen', 'Is er ook een fout antwoord?': 'fout' }],
    rood: ['blij', 'Zoet dus. Jij kijkt op een kaart eerst bij de toetjes.', {
     'Klopt precies.': 'klopt', 'Ik koos gewoon de mooiste.': 'mooiste' }],
    groen: ['verbaasd', 'Zuur! Jij springt ook in één keer in koud water, of niet?', {
     'Ik hou van wakker worden.': 'wakker', 'Nee hoor, groen is gewoon mijn kleur.': 'mooiste' }],
    fout: ['blij', 'Geel. Dat zijn citroenen. En toch heeft iemand er een keer zo in gehapt.', {
     'Hoe liep dat af?': 'hap', 'Dan zeg ik rood.': 'rood' }],
    hap: ['blij', 'Hij hield vol dat het lekker was. Zijn wenkbrauwen waren het er niet mee eens.', {
     'Stoer tot het einde.': 'eindhap', 'En wat deed jij?': ['eindhap', 'Ik ben de weegschaal gaan poetsen. Met mijn rug naar hem toe.'] }],
    klopt: ['blij', 'Zie je wel. Ik kijk al zo lang naar mensen die naar appels kijken.', {
     'En wat ben jij zelf?': 'zelf', 'Dat zeg je vast tegen iedereen.': 'eindbetrapt' }],
    wakker: ['blij', 'Eén hap van zo eentje en je weet weer hoe je heet.', {
     'En welke hoort er bij jou?': 'zelf', 'Beter dan een wekker.': 'eindwekker' }],
    mooiste: ['neutraal', 'Dan kies je met je ogen. Doet iedereen. Daarom ligt de mooiste kant boven.', {
     'En wat zit er dan onder?': 'onder', 'Kies jij ook zo?': 'zelf' }],
    zelf: ['blij', 'Ik ben een peer. Als je te vroeg komt, ben ik nog hard. Rond koffietijd word ik zachter.', {
     'Heb je al koffie gehad?': 'eindkoffie', 'Dat moet op je bord.': 'eindbord' }],
    onder: ['neutraal', 'Soms een blaadje. Soms een deuk. Die smaken net zo goed, ze zijn alleen wat verlegen.', {
     'Ik neem het op voor de deuken.': 'einddeuk', 'Verlegen appels. Echt?': ['einddeuk', 'Waarom denk je dat ze rood worden?'] }],
    eindhap: ['blij', 'Hij kwam de week erna terug. Hij keek naar de citroenen, en de citroenen keken terug.',
      { weerzien: 'Rood, groen, en van de gele blijf je af. Je hebt goed opgelet.' }],
    eindbetrapt: ['blij', 'Natuurlijk. En iedereen zegt dat het klopt. Zo hebben we allemaal een fijne donderdag.',
      { weerzien: 'Daar ben je weer. Ik zeg niks meer over je karakter. Het blijft een toetje.' }],
    eindwekker: ['blij', 'Zet hem dus niet naast je bed. Je rolt een keer verkeerd en je hebt moes.',
      { weerzien: 'Je bent wakker, zie ik. Zonder appel. Knap.' }],
    eindkoffie: ['neutraal/koffie', 'Eén beker. Nog één, en je mag me alles vragen.',
      { weerzien: 'Tweede beker is op. Ik ben boterzacht. Vraag maar.' }],
    eindbord: ['blij', 'Achter mij staat al FRUIT. Dat dekt mij ook, als je het ruim ziet.',
      { weerzien: 'Iemand vroeg net wat voor fruit ik was. Heb jij zitten kletsen?' }],
    einddeuk: ['blij', 'Goed zo. De wereld is ook niet glad. En daar wonen we toch ook in.',
      { weerzien: 'Hé, de vriend van de deuken! Ze hebben naar je gevraagd.' }],
  }),

  gesprek('fruit-weegschaal',
    { over: 'werk', rol: 'markt', titel: 'De weegschaal liegt niet', als: { plek: ['buiten'], bij: 'groentekraam' } }, {
    begin: ['neutraal/kijken', 'Je kijkt naar mijn weegschaal. Dat is mijn strengste collega.', {
     'Strenger dan jij?': 'streng', 'Weeg je er weleens iets geks op?': 'gek', 'Ik keek naar de sinaasappels.': 'sinaas' }],
    streng: ['blij', 'Veel strenger. Ik zeg: ach, dat is ongeveer goed. Hij zegt: nee.', {
     'Hebben jullie weleens ruzie?': 'ruzie', 'Iemand moet het doen.': 'iemand' }],
    gek: ['blij', 'Een schoen. Twee vrienden wilden weten wie de zwaarste voeten had.', {
     'En wie won er?': 'schoen', 'En dat mocht van jou?': 'mocht' }],
    sinaas: ['blij', 'Die rollen. Elke week gaat er eentje vandoor, richting het stadhuis.', {
     'Ga je erachteraan?': 'rol', 'Wat moet die daar?': 'trouwen' }],
    ruzie: ['neutraal', 'Alleen als het waait. Dan weegt hij de wind mee, en geeft hij dat niet toe.', {
     'Wie krijgt er dan gelijk?': 'eindgelijk', 'Jullie lijken wel getrouwd.': 'eindgetrouwd' }],
    iemand: ['neutraal', 'Precies. Als ik het deed, kreeg iedereen met een lief gezicht er een peer bij.', {
     'Kijk eens hoe lief ik kijk.': 'eindlief', 'Dan was je kraam zo leeg.': ['eindgelijk', 'Binnen een uur. Dus hij mag blijven.'] }],
    schoen: ['verbaasd', 'De kleinste van de twee. Er zat een halve speeltuin in, aan zand.', {
     'Een eerlijke winnaar.': 'eindzand', 'En toen weer fruit erop?': ['eindzand', 'Eerst een sopje. Een lang sopje.'] }],
    mocht: ['neutraal', 'Er lag een krant onder. Er zijn regels. Die had ik net bedacht.', {
     'En wat woog die schoen?': 'schoen',
      'Een krant telt toch mee?': ['eindgelijk', 'Hij telde hem mee, ja. Toen moest de krant er ook weer af.'] }],
    rol: ['blij', 'Rennen heeft geen zin op die keien. Ik roep: hou hem tegen! En dan bukt het halve plein.', {
     'Heeft iemand hem ooit gevangen?': 'gevangen', 'Dat wil ik een keer zien.': 'eindrol' }],
    trouwen: ['blij', 'Er trouwen daar mensen. Misschien zoekt hij zijn andere helft.', {
     'Een halve sinaasappel. Mooi.': 'eindhelft', 'En jij laat hem gaan?': 'rol' }],
    gevangen: ['verbaasd', 'Een bruid. In het wit, met één hand, zonder te kijken. De fotograaf had het gemist.', {
     'Dat is pas een boeket.': 'eindhelft', 'Dan hou ik voortaan mijn ogen open.': 'eindrol' }],
    eindgelijk: ['neutraal', 'Hij heeft altijd gelijk. Dat is zijn enige slechte eigenschap.',
      { weerzien: 'Hij en ik praten weer. Hij was ermee begonnen. Hij zei: nul.' }],
    eindgetrouwd: ['blij', 'Hij staat de hele dag naast me, zegt weinig en ziet alles. Dus ja.',
      { weerzien: 'We vieren vandaag iets, hij en ik. Ik heb hem opgepoetst.' }],
    eindlief: ['blij', 'Oei. Dat is een goeie. Niet doen als er mensen achter je staan, dan ben ik zo door mijn peren heen.',
      { weerzien: 'Niet zo kijken! Ik heb nog een hele middag voor de boeg.' }],
    eindzand: ['blij', 'Ze liepen hand in hand weg. Eentje op sokken, want die schoen moest nog leeg.',
      { weerzien: 'Hou je je schoenen aan vandaag? Dank je. Dat scheelt een krant.' }],
    eindrol: ['blij', 'Blijf dan in de buurt. En hou je voeten een beetje bij elkaar, dan ben je het doel.',
      { weerzien: 'Je hebt er net een gemist. Hij kwam tot de derde kraam.' }],
    eindhelft: ['blij', 'Ja. En ik sta hier maar gewoon fruit te verkopen, midden in al die romantiek.',
      { weerzien: 'Nog geen bruid gezien vandaag. De sinaasappels worden onrustig.' }],
  }),

  gesprek('fruit-op-de-toren',
    { over: 'delft', rol: 'markt', titel: 'Een appel naar boven', als: { plek: ['buiten'], bij: 'groentekraam' } }, {
    begin: ['neutraal/kijken', 'Zie je die toren? Bijna vierhonderd treden. Halverwege denkt iedereen aan fruit.', {
     'Ben jij weleens boven geweest?': 'boven', 'Waarom halverwege?': 'halverwege', 'Ik blijf lekker beneden.': 'beneden' }],
    boven: ['blij', 'Eén keer. Ik wilde mijn eigen kraam eens van boven zien.', {
     'En, hoe zag hij eruit?': 'streepje', 'Hoe was de weg terug?': 'terug' }],
    halverwege: ['blij', 'Dan ben je te ver om om te keren, en nog niet zo ver dat je iets ziet.', {
     'Dat is precies mijn studie.': 'studie', 'Klinkt als een plek voor een appel.': 'trap' }],
    beneden: ['neutraal', 'Verstandig. Van hieruit zie je hem veel beter dan als je erin staat.', {
     'Heb jij hem al vaak bekeken?': 'vaak', 'Wat zie je van daarboven?': 'streepje' }],
    streepje: ['verbaasd', 'Een streepje. Groen en wit. Ik doe daar de hele dag druk, en het past achter mijn duim.', {
     'Werd je daar verdrietig van?': 'duim', 'En de rest van Delft?': 'rest' }],
    terug: ['neutraal', 'Mijn knieën deden de hele weg alsof ze van iemand anders waren.', {
     'En toen moest je nog staan.': 'eindknie', 'Was het dat waard?': 'streepje' }],
    studie: ['blij', 'Dan geldt voor jou hetzelfde als voor die trap. Niet naar boven kijken. Alleen de volgende.', {
     'Die onthoud ik.': 'eindtree', 'En als ik buiten adem ben?': 'trap' }],
    trap: ['blij', 'Even stilstaan, je rug tegen de muur, en doen alsof je het uitzicht bewondert.', {
     'Op een trap zonder uitzicht?': 'eindmuur',
      'Die truc doe ik ook op kantoor.': ['eindmuur', 'Op kantoor heb je tenminste nog een plant.'] }],
    vaak: ['blij', 'Elke donderdag. En nog steeds kijk ik omhoog als de klokken gaan spelen.', {
     'Klokken die een liedje spelen?': 'klokken', 'Na al die tijd nog.': 'eindomhoog' }],
    duim: ['neutraal', 'Nee, juist licht. Een drukke dag is van daarboven gewoon een streepje.', {
     'Dat ga ik ook proberen.': 'eindduim', 'Maar je kwam wel terug.': 'eindknie' }],
    rest: ['blij', 'Rode daken, water ertussen, en verderop een kerktoren die scheef staat te luisteren.', {
     'De Oude Kerk.': 'eindscheef', 'Luisteren? Waarnaar?': 'klokken' }],
    klokken: ['blij', 'Er hangt een heel klokkenspel in. Ik roep altijd precies door het mooiste stuk heen.', {
     'Misschien horen jullie bij elkaar.': 'eindomhoog',
      'Kun je niet op de maat roepen?': ['eindomhoog', 'Heb ik geprobeerd. Toen stond er iemand mee te dansen.'] }],
    eindknie: ['blij', 'Ja. Mijn plek is hier, met twee voeten op de keien. Dat weet ik nu zeker.',
      { weerzien: 'Mijn knieën vragen of we het over iets anders dan de toren kunnen hebben.' }],
    eindtree: ['blij', 'En boven waait het, dus hou je papieren vast. Dat geldt ook voor je studie.',
      { weerzien: 'Hoeveel treden heb je er weer bij? Eentje telt ook.' }],
    eindmuur: ['neutraal', 'Niemand vraagt ernaar. Ze staan allemaal zelf ook even naar een steen te kijken.',
      { weerzien: 'Sta je weer een muur te bewonderen? Neem rustig de tijd.' }],
    eindomhoog: ['blij', 'Zolang hij blijft spelen, blijf ik roepen. We hebben er allebei de stem voor.',
      { weerzien: 'Hoorde je ons net? De toren deed de eerste stem.' }],
    eindduim: ['blij', 'Eén oog dicht, duim ervoor, en je zorgen zijn weg. Wel weer openen als je oversteekt.',
      { weerzien: 'Heb je de duim nog gebruikt? Ik net, bij een heel boze klant.' }],
    eindscheef: ['blij', 'Precies die. Als je twee torens hebt, mag er best eentje een beetje hangen.',
      { weerzien: 'Ik heb even gekeken. Hij hangt nog. Wij ook.' }],
  }),

  gesprek('fruit-peer-moment',
    { over: 'dagelijks', rol: 'markt', titel: 'Wanneer is een peer rijp?', als: { plek: ['buiten'], bij: 'groentekraam' } }, {
    begin: ['neutraal/praten', 'Een peer is precies één kwartier goed. En dat kwartier valt altijd als jij niet thuis bent.', {
     'Dat herken ik.': 'herken', 'Hoe weet je wanneer?': 'voelen', 'Je overdrijft.': 'overdrijf' }],
    herken: ['blij', 'Maandag een steen. Dinsdag een steen. Woensdag: soep.', {
     'En toch probeer ik het elke keer.': 'elke', 'Wat doe ik verkeerd?': 'voelen' }],
    voelen: ['neutraal', 'Zachtjes duwen, bij het steeltje. Geeft hij een beetje mee, dan is het zover.', {
     'Niet in zijn buik?': 'buik', 'En als hij niet meegeeft?': 'wachten' }],
    overdrijf: ['blij', 'Goed, twintig minuten. Maar dan moet je er wel naast gaan zitten.', {
     'Met een boek erbij.': 'boek', 'Wie heeft daar tijd voor?': 'tijd' }],
    elke: ['blij', 'Dat is het mooie van mensen. Je koopt geen peer, je koopt hoop met een steeltje.', {
     'Hoop met een steeltje.': 'eindhoop', 'Mijn hoop lekte door de tas.': 'eindtas' }],
    buik: ['verbaasd', 'Nooit in de buik! Dan krijgt hij een blauwe plek, en die heb jij dan gemaakt.', {
     'Sorry, peren.': 'eindsorry', 'Knijpen er veel mensen?': 'knijpen' }],
    wachten: ['neutraal', 'Op de fruitschaal, naast een appel. Van gezelschap wordt een peer sneller rijp.', {
     'Is dat echt waar?': 'echt', 'Dat werkt bij mij ook zo.': 'eindgezelschap' }],
    boek: ['blij', 'Doe ik in de winter. Dan zeggen ze thuis: stil, de peer is bijna zover.', {
     'En, was hij goed?': 'goed', 'Zitten ze er weleens bij?': 'eindgezelschap' }],
    tijd: ['neutraal', 'Niemand. Daarom eten we allemaal soep.', {
     'Is er geen truc?': 'voelen', 'Een beetje te zacht is ook lekker.': 'eindsoep' }],
    knijpen: ['neutraal', 'Iedereen denkt dat hij de enige is. Er was er eentje bij met drie ringen. Dat was een zware dag.', {
     'Voor de peren.': 'eindsorry', 'Zei je er iets van?': ['eindsorry', 'Ik zei: zal ik hem even voor u vasthouden? Dat hielp.'] }],
    echt: ['blij', 'Ja, dat komt door de appel. Die laat iets los in de lucht waar een peer zacht van wordt.', {
     'Wat een vriendschap.': 'eindgezelschap', 'Dus nooit alles op één schaal?': 'eindschaal' }],
    goed: ['blij', 'Het sap liep tot in mijn mouw. Ik heb er een bladzijde door verloren, en nog geen spijt.', {
     'Hoe liep het boek af?': 'eindboek', 'Dat is dus dat kwartier.': 'eindhoop' }],
    eindhoop: ['blij', 'Hou vol. Eén keer in je leven sta je op het goede moment in je eigen keuken.',
      { weerzien: 'En? Al eens op tijd geweest? Nee. Wij blijven geloven.' }],
    eindtas: ['blij', 'Dan was hij rijp in de trein. Zie je wel, precies als je niet thuis bent.',
      { weerzien: 'Tas weer schoon? Hoop gaat er gelukkig uit op dertig graden.' }],
    eindsorry: ['blij', 'Ze vergeven het je. Een peer is niet haatdragend, daar leeft hij te kort voor.',
      { weerzien: 'Handen op je rug, ik zie het. De peren zien het ook.' }],
    eindgezelschap: ['blij', 'Een goeie naast je en je wordt vanzelf zachter. Dat geldt voor fruit en voor de rest.',
      { weerzien: 'Daar ben je weer. Zo word ik ook nog zacht vandaag.' }],
    eindsoep: ['blij', 'Zo mag ik het horen. Lepel erbij, en je noemt het een toetje.',
      { weerzien: 'Nog soep gegeten? Of was je dit keer op tijd?' }],
    eindschaal: ['neutraal', 'Tenzij je haast hebt. Dan leg je ze bij elkaar en doe je de deur dicht.',
      { weerzien: 'Liggen je appels en peren al apart? Ze missen elkaar, hoor.' }],
    eindboek: ['neutraal', 'Geen idee. Juist die bladzijde plakt vast. Ik denk dat de tuinman het deed.',
      { weerzien: 'Ik heb die bladzijde los! Het was niet de tuinman. Het was sap.' }],
  }),

  gesprek('fruit-leren-roepen',
    { over: 'hobby', rol: 'markt', titel: 'Leer mij eens roepen', als: { plek: ['buiten'], bij: 'groentekraam' } }, {
    begin: ['blij', 'Ik ben even door mijn stem heen. Kun jij roepen?', {
     'Ik kan het proberen.': 'proef', 'Ik ben daar niet zo van.': 'zacht', 'Hoe doe jij dat dan?': 'uitleg' }],
    proef: ['neutraal/luisteren', 'Goed. Kin omhoog, buik in, en denk aan een sinaasappel. Wat roep je?', {
     'SINAASAPPELS!': 'hard', 'Eh… mooie peren?': 'vraag', 'Fruit. Verder weet ik het niet.': 'droog' }],
    zacht: ['blij', 'Geeft niet. Mijn beste verkoper ooit fluisterde. Het hele plein kwam dichterbij.', {
     'Wat fluisterde die dan?': 'fluister', 'Dan wil ik het toch proberen.': 'proef' }],
    uitleg: ['blij', 'Uit je buik, en de laatste letter lang. Appelsss. Perennn. Zo blijft hij boven het plein hangen.', {
     'Mag ik ook een keer?': 'proef', 'Kun je dat ook uitzetten?': 'uitzetten' }],
    hard: ['verbaasd', 'Zo! Aan de overkant gingen er drie hoofden omhoog. En een luik.', {
     'Was het te hard?': 'eindluik', 'Ik voelde het in mijn tenen.': 'eindtenen' }],
    vraag: ['blij', 'Je vroeg het aan de peren. Heel beleefd. Ze zeggen ja.', {
     'Nog een keer dan. PEREN!': 'hard', 'Ik ben gewoon aardig.': 'eindaardig' }],
    droog: ['neutraal', 'Fruit. Verder weet ik het niet. Weet je dat dat best goed is?', {
     'Het is in elk geval eerlijk.': 'eindeerlijk', 'Ik kan het ook met gevoel.': 'gevoel' }],
    fluister: ['neutraal/praten', 'Niet verder vertellen… maar dit zijn citroenen. Meer niet. En iedereen knikte.', {
     'Niet verder vertellen…': 'eindfluister', 'Dat had ik ook geloofd.': ['eindfluister', 'Ik ook. En ik had ze zelf neergelegd.'] }],
    uitzetten: ['blij', 'Nee. Thuis roep ik ook dat het eten klaar is. De buren komen dan ook.', {
     'En krijgen die dan wat?': 'eindburen', 'Dan ga ik oefenen in de trein.': 'eindtrein' }],
    gevoel: ['blij/luisteren', 'Laat maar horen. Doe alsof je dat fruit in jaren niet gezien hebt.', {
     'Appel… jij hier?': 'eindtoneel',
      'Peer, het spijt me zo.': ['eindtoneel', 'Ik moest even slikken. En ik weet niet eens wat je gedaan hebt.'] }],
    eindluik: ['blij', 'Welnee. Een markt zonder stem is een parkeerplaats met peren.',
      { weerzien: 'Ze vroegen aan de overkant wanneer jij weer komt. Of je dan eerst wilt bellen.' }],
    eindtenen: ['blij', 'Dan zat hij goed. Van tenen tot toren, zo hoort het. Kom nog eens invallen.',
      { weerzien: 'Mijn stem is terug! De jouwe hangt hier ook nog ergens, denk ik.' }],
    eindaardig: ['blij', 'Ook dat verkoopt. Er zijn mensen die liever gevraagd worden dan geroepen.',
      { weerzien: 'Mooie peren? Ik doe het nu ook op jouw manier. Ze kijken er blij van.' }],
    eindeerlijk: ['blij', 'Ik ga het vanmiddag gebruiken. Fruit! Verder weet ik het niet!',
      { weerzien: 'Ik heb het geroepen. Er bleef iemand staan die het ook niet wist. Gezellig.' }],
    eindfluister: ['neutraal', 'En nu weet jij het ook. Loop rustig weg, dan valt het niet op.',
      { weerzien: 'Pst. Het zijn nog steeds citroenen.' }],
    eindburen: ['blij', 'Er staat altijd een pan te veel op. Dus nu heb ik elke avond een klein plein in huis.',
      { weerzien: 'Gisteren zaten we met zijn negenen aan tafel. Ik had alleen om het zout geroepen.' }],
    eindtrein: ['verbaasd', 'Wel even wachten tot je uit de stiltecoupé bent. Ik spreek uit ervaring.',
      { weerzien: 'Al geoefend onderweg? Ik hoorde iets uit de richting van het station.' }],
    eindtoneel: ['blij', 'Bravo. Volgende week zet ik een kistje voor je neer, dan heb je een podium.',
      { weerzien: 'Daar is de acteur! De appels hebben het er nog over.' }],
  }),
];
