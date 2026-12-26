import { gesprek } from '@/lib/gesprek/schrijf';

/** Klein en groot verdriet, trots en gemopper: van tien tot negentig. */
export default [
  gesprek('nederlands-leren', { over: 'studie', kenmerk: 'toerist', titel: 'Nederlands oefenen op straat' }, {
    begin: ['neutraal', 'Goedendag. Ik leer Nederlands. Mag ik oefenen op u? Alstublieft geen Engels.', {
     'Natuurlijk.': 'ja', 'Je doet het al heel goed.': 'goed' }],
    ja: ['blij', 'Dank u! Iedereen gaat altijd over naar Engels. Ik zeg: één koffie, en zij zeggen: with milk? En dan ben ik weer nul.', {
     'Dat is vervelend.': 'vervelend', 'Waarom leer je het?': 'waarom' }],
    goed: ['neutraal', 'Nee. Dit zijn mijn beste drie zinnen. Nu zijn ze op. Vanaf hier is het gevaarlijk.', {
     'Ik help je wel.': 'waarom', 'Wat is het moeilijkste?': 'moeilijk' }],
    vervelend: ['blij', 'Vervelend! Dat is een mooi woord. Het klinkt al een beetje moe. Ver-ve-lend. Ik schrijf het op. Mag dat?', {
     'Heb je een lijst?': 'lijst', 'Wat is het moeilijkste?': 'moeilijk' }],
    moeilijk: ['verbaasd',
      'Er! Wat is er? Er is iets. Is er nog koffie? Ik heb er twee. Wie is die Er? Mijn docent zegt: voel het. Ik voel niks.', {
     'Wij weten het ook niet.': 'eindwij', 'Waarom leer je het toch?': 'waarom' }],
    waarom: ['neutraal', 'Voor mijn schoonmoeder. Zij woont hier. Zij spreekt geen Engels.',
      'We zitten samen aan de tafel, en we lachen heel veel. Maar over niks.', {
     'En wat wil je zeggen?': 'zeggen', 'Lachen is ook goed.': 'lachen' }],
    lijst: ['blij', 'Ja. Mijn mooie woorden. Vervelend. Eekhoorn. Boterham. En desalniettemin. Die gebruik ik elke dag, voor de zekerheid.',
      { 'Desalniettemin!': 'eindniet', 'Voor wie leer je ze?': 'waarom' }],
    lachen: ['neutraal',
      'Ja, maar zij was ziek, deze winter. En toen kwam ik met soep. En ik wilde iets zeggen en ik had alleen maar: soep. Warm.', {
     'Dat was genoeg, denk ik.': 'eindwarm', 'Wat had je willen zeggen?': 'zeggen' }],
    zeggen: ['neutraal', 'Dat ik blij ben dat zij er is. Zie je, daar is hij weer. Er. Dat zij er is. … O. Is dat Er?', {
     'Ja. Dat is er.': 'einder', 'Zeg het precies zo.': 'eindzo' }],
    eindwij: ['blij', 'Jullie weten het niet! Mijn hele klas gaat huilen van geluk. Dank u. U bent zeer onnuttig en zeer aardig.',
      { weerzien: 'Goedendag! Ik heb het gezegd in de klas: zij weten het zelf niet. De docent moest er even van zitten.' }],
    eindniet: ['blij', 'Desalniettemin moet ik gaan. Ha! Kijk! Hij past!',
      { weerzien: 'Hallo! Nieuw woord: gezellig. Iedereen zegt dat je het niet kunt vertalen. Desalniettemin is het hier gezellig.' }],
    eindwarm: ['neutraal', 'Zij zei: ja. Warm. En toen aten wij. Misschien was dat al een heel gesprek.',
      { weerzien: 'Mijn schoonmoeder leert nu míjn taal. Zij kent één woord: soep. Wij zijn nu gelijk.' }],
    einder: ['verbaasd', 'Dus Er is… dat iemand niet weg is? Waarom staat dat niet in het boek! Ik moet gaan. Ik moet haar bellen. Dank u!',
      { weerzien: 'U bent er! Zie je? Ik voel het nu. U bent er, ik ben er. Er is van alles.' }],
    eindzo: ['neutraal', 'Ik ben blij dat jij er bent. Ik ben blij dat jij er bent. Goed. Dat zeg ik in de trein nog honderd keer. Zacht.',
      { weerzien: 'Ik heb het gezegd. Aan de tafel. Zij stond op en ging naar de keuken. Ik dacht: fout. Maar zij kwam terug met taart.' }],
  }),

  gesprek('woorden-kwijt',
    { over: 'ontmoeting', titel: 'Als de woorden weglopen', leeftijd: ['oud'], aard: ['vriendelijk', 'dromerig', 'nuchter'] }, {
    begin: ['neutraal', "Help me even. Zo'n ding, je zet het op je hoofd, tegen de zon. Niet zeggen! … Of toch wel.", {
     'Een hoed.': 'hoed', 'Een pet.': 'pet', 'Denk rustig na.': 'denk' }],
    hoed: ['blij', 'Een hoed! Kijk, daar was hij gewoon. Ze zijn niet weg, die woorden. Ze zitten alleen in de verkeerde la.', {
     'Gebeurt dat vaker?': 'vaker', 'Bij mij ook weleens.': 'ook' }],
    pet: ['blij', 'Pet! Die neem ik ook. Ik zocht eigenlijk een ander, maar ik kijk een gegeven pet niet in de bek.', {
     'Raak je vaker woorden kwijt?': 'vaker', 'Dat is een goeie.': 'ook' }],
    denk: ['neutraal', '… Dak. Deksel. Hoofddeksel. Hoed! Zie je. Als je me de tijd geeft, kom ik er wel. Dat doen niet veel mensen.', {
     'Ik heb de tijd.': 'vaker', 'Je nam een mooie route.': 'ook' }],
    ook: ['neutraal',
      'Bij jou is het slordig. Bij mij heeft het een naam gekregen, in het voorjaar. Die naam weet ik dan weer wél. Vervelend, hè?', {
     'Wat naar.': 'naar', 'Hoe ga je daarmee om?': 'briefjes' }],
    vaker: ['neutraal', 'Elke dag een paar. De dokter heeft het uitgelegd, heel netjes, met een plaatje. En ik dacht: dat plaatje ben ik.',
      { 'Hoe ga je daarmee om?': 'briefjes', 'Ben je bang?': 'naar' }],
    briefjes: ['blij',
      'Overal briefjes. Mijn man deed ook mee. Op de koelkast staat koelkast. En op zijn voorhoofd plakte hij er een, met: JOOP.', {
     'En heb je hem herkend?': 'wim', 'Een man met humor.': 'wim' }],
    naar: ['neutraal', "'s Nachts. Overdag heb ik geen tijd, dan moet ik zoeken.",
      'En er is zo veel wat gewoon blijft. Ik weet nog precies hoe je een zoom inlegt.', {
     'Handen vergeten niet.': 'handen', 'Wat blijft er nog meer?': 'handen' }],
    wim: ['neutraal', 'Ik zei: ik weet heus wel wie jij bent. Jij bent die van het zwembad.',
      'En dat was in 1968. Toen kreeg hij het even te kwaad, die van het zwembad.', {
     'Dat weet je dus nog.': 'eindzwem', 'Vertel eens van dat zwembad.': 'eindduik' }],
    handen: ['neutraal',
      'En liedjes. Gisteren zong ik een heel couplet en mijn kleinzoon zei: oma, je kunt het gewoon. Ja, zeg. Ik ben er nog.', {
     'Welk lied?': 'eindlied', 'Je bent er zeker nog.': 'eindnog' }],
    eindzwem: ['blij', 'Alsof het gisteren is. En gisteren, dat is dan weer net 1968. Dag, kind. Fijn dat je niet meteen zei: hoed.',
      { weerzien: 'Jou ken ik. Niet zeggen waarvan. … Hoed. Jij bent van de hoed.' }],
    eindduik: ['blij',
      'Hij dook om indruk te maken en hij verloor zijn broek. Ik heb hem teruggegeven. En ik ben gebleven. Zo simpel was dat.',
      { weerzien: 'Heb ik je verteld van dat zwembad? Zeg maar ja. … Zeg maar nee, dan vertel ik het nog een keer.' }],
    eindlied: ['neutraal', 'Hm, hm-hm, hm… Van die rozen. Je kent hem niet, je bent te jong. Loop maar een stukje mee, dan neurie ik hem.',
      { weerzien: 'Hm, hm-hm, hm. … Dag. Ik weet je naam niet, maar ik weet nog dat het gezellig was.' }],
    eindnog: ['neutraal', 'Dank je. Dat moet iemand af en toe hardop zeggen. Dan schrijf ik het op een briefje.',
      { weerzien: 'Kijk, uit mijn tas. Een briefje. Er staat: ik ben er nog. Dat was jij, hè? Het is mijn handschrift, maar jouw zin.' }],
  }),

  gesprek('gamende-oma', { over: 'hobby', titel: 'Oma speelt online', leeftijd: ['oud'] }, {
    begin: ['boos', 'Zeven dagen verbannen! Zeven! Voor één woord!', { 'Waarvan verbannen?': 'waarvan', 'Welk woord?': 'woord' }],
    woord: ['neutraal', 'Dat zeg ik niet in het openbaar. Ik ben drieëntachtig, ik heb een naam hoog te houden. Bij de bridgeclub althans.',
      { 'Waar zei je het dan wel?': 'waarvan', 'Nu wil ik het weten.': 'waarvan' }],
    waarvan: ['blij', 'Een spelletje. Op de computer, met een koptelefoon.',
      'Je bouwt een kasteel met zijn vijven en dan komen er ridders. Mijn kleinzoon heeft het erop gezet.', {
     'En ben je goed?': 'goed', 'Wie zijn die andere vier?': 'vier' }],
    goed: ['blij', 'Verdediging. Ik heb vier kinderen grootgebracht in een portiekwoning. Er komt niemand langs mij.', {
     'Wie zijn je teamgenoten?': 'vier', 'Wat vindt je kleinzoon?': 'klein' }],
    vier: ['blij',
      'Een jongen uit Polen, twee zusjes uit Brabant en iemand die zich Sloopkogel noemt. Die moet altijd om negen uur naar bed.', {
     'Weten ze hoe oud je bent?': 'weten', 'Schattig, Sloopkogel.': 'kogel' }],
    klein: ['neutraal', 'Die speelde eerst mee. Maar hij is gestopt, hij heeft nu een vriendin.',
      'En ik zat daar, met een half kasteel. Ik dacht: ik maak het wel af.', {
     'En toen bleef je hangen.': 'vier', 'Mis je hem erbij?': 'eindmis' }],
    weten: ['blij', 'Welnee. Ze denken dat ik van de rechtbank ben, omdat ik steeds zeg: orde!',
      'Ik laat het zo. Je mag op internet wel een beetje jonger zijn.', {
     'En dat ene woord?': 'waarom', 'Vertel het ze ooit.': 'eindooit' }],
    kogel: ['verdrietig', 'Ja. Tot hij een keer zei dat hij niet naar school durfde.',
      'Zomaar, tussen twee ridders in. Iedereen werd stil. Ik zei: leg je zwaard eens neer.', {
     'Wat heb je hem gezegd?': 'zwaard', 'En dat verbannen?': 'waarom' }],
    waarom: ['boos', 'Er was er een van een ander team die Sloopkogel een baby noemde.',
      'En toen zei ik dus dat woord. In het Fries. Ze hebben het laten vertalen.', {
     'Terecht!': 'eindterecht', 'In het Fries klinkt alles erger.': 'eindfries' }],
    zwaard: ['neutraal', 'Dat ik vroeger ook niet durfde, en dat ik dan een knikker in mijn zak hield.',
      'Een week later zei hij: ik had een knikker. Meer niet.', { 'En het hielp.': 'eindknikker', 'Jij bent goud waard.': 'eindgoud' }],
    eindmis: ['neutraal', 'Op zondag. Maar dan zit hij hier naast me, met die vriendin, en dan mogen zij kijken.',
      'Ik geef uitleg. Zij snapt het sneller dan hij.',
      { weerzien: 'De vriendin van mijn kleinzoon speelt nu mee. Zij doet de aanval. Hij haalt de koffie.' }],
    eindooit: ['neutraal',
      'Als ik honderd word. Dan nodig ik ze uit. Dan staat er een Pool op de stoep met een taart en dan zegt hij: jij? Heerlijk.',
      { weerzien: 'De Pool komt naar Nederland! Hij wil het hele team zien. Ik moet nu ofwel honderd worden, ofwel iets verzinnen.' }],
    eindterecht: ['blij', 'Dat vond de rest ook. Ze staken alle vier hun vlag omhoog. Zeven dagen! Ik ga in die tijd de ramen zemen.',
      { weerzien: 'Ik ben er weer op! Ze hadden mijn toren bewaakt, zeven dagen lang. Om de beurt. Tot negen uur.' }],
    eindfries: ['blij', 'Daarom gebruik ik het ook. Mijn moeder kon er een paard mee laten omdraaien.',
      { weerzien: 'Nieuw woord geleerd, in het Pools. Van die jongen. Ik mag het pas gebruiken als het echt nodig is, zei hij.' }],
    eindknikker: ['neutraal', 'Hij heeft nu een zakje vol. Hij deelt ze uit, op school. Nou, dan zit je daar toch even voor je scherm.',
      { weerzien: 'Sloopkogel mag nu tot half tien. Hij is elf geworden. We hebben een vuurwerk afgestoken, op het kasteel.' }],
    eindgoud: ['blij', 'In dat spel wel. Achttienhonderd goudstukken. Ik mag er alleen geen brood van kopen.',
      { weerzien: 'Tweeduizend goud! En nog steeds zelf de vuilnis buiten zetten. Het is me wat.' }],
  }),

  gesprek('rekening-betaald',
    { over: 'dagelijks', titel: 'Schuldenvrij', leeftijd: ['volwassen'], aard: ['nuchter', 'vriendelijk', 'uitbundig', 'verlegen'] }, {
    begin: ['blij', 'Mag ik jou iets laten zien? Het is maar een brief. Maar ik heb hem nog aan niemand laten zien.', {
     'Laat zien.': 'brief', 'Waarom aan mij?': 'mij' }],
    mij: ['neutraal', 'Omdat jij niet weet hoe het was. De mensen die het weten, gaan huilen of vragen of ik nu wel oplet.', {
     'Oké. Laat maar zien.': 'brief', 'Is het goed nieuws?': 'brief' }],
    brief: ['blij', 'Hier. Lees die onderste regel. Openstaand bedrag: nul euro. Nul! Ik heb vijf jaar op die nul gewacht.', {
     'Gefeliciteerd!': 'gefeli', 'Hoe is het ontstaan?': 'ontstaan' }],
    gefeli: ['neutraal', 'Dank je. Weet je dat er geen kaart voor bestaat? Voor een rijbewijs wel. Ik heb gezocht. Hoera, je hebt niks.', {
     'Die zou ik kopen.': 'kaart', 'Hoe heb je het gedaan?': 'gedaan' }],
    ontstaan: ['neutraal', 'Niet met iets spannends. Ik werd ziek, en er was een wasmachine stuk, en toen deed ik de post niet meer open.',
      'Dat laatste was het ergst.', { 'Dat snap ik wel.': 'post', 'Hoe kwam je eruit?': 'gedaan' }],
    post: ['verdrietig', 'Ik had een la. Als hij niet meer dicht kon, nam ik een tweede la. Ik at met mijn rug naar die kast.', {
     'Wie heeft hem opengemaakt?': 'la', 'En nu?': 'gedaan' }],
    la: ['neutraal', 'Een vrouw van de gemeente. Met een thermoskan. Ze zei: we maken ze open en we lezen alleen de datum.',
      'De rest komt morgen. Honderdzesentachtig brieven.', {
     'Alleen de datum. Slim.': 'einddatum', 'En toen vijf jaar volhouden.': 'gedaan' }],
    gedaan: ['neutraal', 'Vijftig euro per week. Voor alles. Mijn dochter dacht dat we het een spel vonden.',
      'Ze is nu elf en ze kan beter rekenen dan haar juf.', { 'Wist ze het?': 'dochter', 'Wat ga je nu als eerste doen?': 'eerst' }],
    dochter: ['verdrietig', 'Dat dacht ik van niet.',
      'Tot ik haar vorig jaar hoorde, aan de telefoon: ik hoef niks voor mijn verjaardag, ik heb alles al. Dat wist ze dus.', {
     'Wat een kind.': 'eerst', 'Heeft ze die brief gezien?': 'eindzien' }],
    kaart: ['blij', 'Dan zou er een lege portemonnee op staan, met een feestmuts. Ik ga hem maken, denk ik. Eén stuk. Voor mezelf.', {
     'Maak er twee.': 'eindtwee', 'Wat ga je verder doen?': 'eerst' }],
    eerst: ['blij', 'Een ijsje. Met drie bollen. We namen er altijd één, met twee lepels.',
      'En ik ga niet uitrekenen wat het kost. Of wel. Maar dan voor de lol.', { 'Met slagroom!': 'eindslag', 'En daarna?': 'einddaarna' }],
    einddatum: ['neutraal', 'Ja. Ik doe het nog steeds zo. Ook met andere dingen. Eerst alleen de datum. Bedankt dat je keek.',
      { weerzien: 'Er lag post, vanmorgen. Ik heb hem opengemaakt met mijn jas nog aan. Het was reclame. Ik was er zo blij mee.' }],
    eindzien: ['neutraal',
      'Vanmiddag, om drie uur, bij het hek van de school. Jij was de generale. Ik heb niet gehuild. Dat is veelbelovend.',
      { weerzien: 'Ik heb wél gehuild. Zij niet. Zij zei: mag ik hem op de koelkast? Daar hangt hij. Nul euro. Met een magneet.' }],
    eindtwee: ['neutraal', 'Voor wie die andere? … O. Voor de volgende. Ja. Er is altijd een volgende.',
      { weerzien: 'Ik zit nu zelf af en toe bij iemand aan tafel. Met een thermoskan. Ik neem altijd een kaart mee, voor aan het eind.' }],
    eindslag: ['blij', 'Slagroom. Je hebt gelijk. Wie nul heeft, mag slagroom. Daar ga ik. Nul! Dag!',
      { weerzien: 'Drie bollen was te veel. We hebben ze niet op gekregen. We zijn het gewoon niet gewend. Volgende keer twee.' }],
    einddaarna: ['neutraal',
      'Daarna sluit ik de gordijnen en koop ik niks. Een hele avond niks kopen, omdat ik dat zelf wil. Dat lijkt me ook heerlijk.',
      { weerzien: 'Er staat een bedrag op mijn spaarrekening. Een heel klein. Ik kijk er elke dag even naar, als naar een plantje.' }],
  }),

  gesprek('twee-tassen', { over: 'dagelijks', kenmerk: 'metOuder', leeftijd: ['kind'], titel: 'Een konijn met twee huizen' }, {
    begin: ['neutraal', 'Papa staat daar. Hij heeft gezegd dat ik mag praten als ik hem kan zien. Ik kan hem zien. Dus.', {
     'Hoi. Wat zit er in je tas?': 'tas', 'Dag papa!': 'zwaai' }],
    zwaai: ['blij', 'Hij zwaait terug! Hij zwaait altijd zo, met twee handen. Alsof hij een vliegtuig moet parkeren.', {
     'Waar gaan jullie heen?': 'heen', 'Je hebt een grote tas bij je.': 'tas' }],
    tas: ['neutraal',
      'Mijn weekendtas. Pyjama, tandenborstel, en Snuf. Snuf is een konijn. Hij is niet echt. Maar dat weet hij niet, dus sst.', {
     'Snuf logeert mee?': 'snuf', 'Waar slaap je dan?': 'heen' }],
    heen: ['neutraal', 'Vandaag is het papadag. Bij papa heb ik het bovenste bed. En bij mama een raam met een boom.',
      'Je kunt niet zeggen welke beter is. Dat heb ik geprobeerd.', { 'Hoeft ook niet.': 'hoeft', 'En waar woont Snuf?': 'snuf' }],
    snuf: ['neutraal',
      'Snuf heeft twee huizen, net als ik. Eén keer was hij vergeten. Toen moest hij alleen bij mama slapen. Dat vond hij heel erg.', {
     'Hoe is dat opgelost?': 'opgelost', 'En jij?': 'ikke' }],
    hoeft: ['blij', 'Dat zegt oma ook! Oma zegt: als je twee schoenen hebt, zeg je ook niet welke de beste is.',
      'Maar ik heb wel een beste schoen. De linker.', { 'Waarom de linker?': 'eindlinker', 'En Snuf, waar slaapt die?': 'snuf' }],
    ikke: ['verdrietig',
      'Ik ook. Ik heb niet gehuild. Alleen mijn ogen. En toen was het midden in de nacht en toen hoorde ik papa aankleden.', {
     'Ging hij hem halen?': 'opgelost', 'Je ogen alleen.': 'opgelost' }],
    opgelost: ['blij', 'Papa ging fietsen! In de nacht! In zijn pyjama met een jas!',
      'En mama stond in de deur met Snuf, en Snuf had een sjaal om tegen de kou.', {
     'Wat aardig van allebei.': 'allebei', 'En sliep je toen?': 'eindslaap' }],
    allebei: ['neutraal', 'Ja. Ze zeiden dag tegen elkaar. Heel gewoon. Ik was wakker, ik heb het gehoord door de telefoon.',
      'Papa zei: dank je wel. En mama zei: pas op, het is glad.', {
     'Dat is lief gezegd.': 'eindglad', 'Onthoud dat maar goed.': 'eindonthoud' }],
    eindlinker: ['neutraal', 'Daar zit een ster op. Die van rechts is eraf gevallen. Nu gaat hij bij de linker op bezoek.',
      { weerzien: 'Kijk! Nieuwe schoenen! Met op allebei een ster. Nu weet ik het echt niet meer.' }],
    eindslaap: ['blij', 'Meteen. En Snuf ook. Papa niet, want die moest zijn tenen warm maken. PAPA! IK VERTEL VAN JE TENEN!',
      { weerzien: 'We hebben nu twee Snuffen. Eén per huis. Maar dat weten ze niet van elkaar. Sst.' }],
    eindglad: ['neutraal', 'Vind ik ook. Pas op, het is glad. Dat zegt mama ook altijd tegen mij, als ze lief bedoelt.',
      { weerzien: 'Hoi! Pas op, het is glad. Nee hoor, het is niet glad. Ik zei gewoon hoi.' }],
    eindonthoud: ['neutraal',
      'Doe ik. Ik heb het ook getekend. Papa is de blauwe en mama is de groene en ik lig in bed, dus mij zie je niet.',
      { weerzien: 'Mijn tekening hangt nu op twee plekken! Mama heeft hem gekopieerd. Papa zegt dat zijn benen te kort zijn.' }],
  }),

  gesprek('honderd-waaroms', { over: 'grappig', kenmerk: 'metOuder', leeftijd: ['kind'], titel: 'Een kind dat alles wil weten' }, {
    begin: ['neutraal', 'Waarom heb jij een neus in het midden?', {
     'Goede vraag.': 'goed', 'Waar moet hij anders?': 'anders', 'Voor mijn bril.': 'bril' }],
    goed: ['blij', 'Mama zegt altijd: dáárom. Jij zegt: goede vraag. Jij bent beter. Waarom ben jij groot?', {
     'Ik heb veel gegeten.': 'eten', 'Dat ging vanzelf.': 'vanzelf' }],
    anders: ['blij', 'Op je hand! Dan kun je onder de bank ruiken zonder te bukken. En dan moet je wel oppassen met applaus.', {
     'Daar zeg je wat.': 'applaus', 'En niezen dan?': 'applaus' }],
    bril: ['verbaasd', 'Dus de neus was er eerst, en toen kwam de bril? Of was er eerst een bril en dacht de neus: hé, daar kan ik onder?',
      { 'Eerst de neus.': 'vanzelf', 'Niemand weet het zeker.': 'eten' }],
    eten: ['neutraal',
      'Ik eet ook veel. Behalve spruitjes. Waarom bestaan die? Wie heeft gezegd: dit is een goed idee, daar maken we er heel veel van?', {
     'Misschien een boze kok.': 'kok', 'Ze zijn goed voor je.': 'hoe' }],
    vanzelf: ['neutraal',
      'Dingen gaan niet vanzelf. Papa zegt dat de afwas ook niet vanzelf gaat. Dus iemand moet het doen, dat groeien. Wie?', {
     'Jij, als je slaapt.': 'slaap', 'Ik weet het niet.': 'hoe' }],
    applaus: ['blij', 'HATSJOE in je handen. En dan zegt iedereen: bravo. Hahaha! … Waarom moet ik lachen van mezelf?', {
     'Omdat je grappig bent.': 'eindgrap', 'Dat is het fijnste lachen.': 'slaap' }],
    kok: ['blij',
      'Met een snor. En hij zei: ik haat kinderen. En toen kwam er een kind en die zei: mag ik nog wat? En toen moest hij huilen.', {
     'Van geluk?': 'eindkok', 'Schrijf dat verhaal op.': 'eindboek' }],
    hoe: ['neutraal', 'Hoe wéten grote mensen dingen? Jij zegt soms iets en dan geloof ik het gewoon. Dat is best gevaarlijk.', {
     'Blijf vooral vragen.': 'eindvraag', 'Soms verzinnen we wat.': 'verzin' }],
    slaap: ['neutraal',
      'Als ik slaap, ben ik er niet. Waar ben ik dan? Want mijn bed is er nog wel. En mijn voeten steken eruit, dat zei mama.', {
     'Jij bent dan in je hoofd.': 'verzin', 'Misschien ben je aan het groeien.': 'eindgroei' }],
    verzin: ['verbaasd',
      'Dus jij wist het niet! Ik zag het! Je keek naar boven. Mama kijkt ook naar boven als ze wat verzint. MAMA! DIE DOET HET OOK!', {
     'Betrapt.': 'eindbetrapt', 'Je bent een speurder.': 'eindvraag' }],
    eindgrap: ['blij',
      'Dat dacht ik al. Waarom ga jij weg? O nee, ík moet weg. Mama staat te wijzen op haar pols. Daar zit niet eens een horloge.',
      { weerzien: 'Hé! Neus! Waarom ben jij hier weer? Ik ook!' }],
    eindkok: ['blij', 'Ja. En nu maakt hij alleen nog pannenkoeken. Behalve op dinsdag, dan is hij weer boos. Doei!',
      { weerzien: 'Ik heb een spruitje gegeten! Eentje! Hij smaakte naar boos.' }],
    eindboek: ['blij', 'Kan niet. Ik kan nog maar vier letters. K, O, en die van mij, en die van mama. Maar kok lukt!',
      { weerzien: 'Kijk! KOK! Zelf geschreven! Er staat nog niet wat hij doet, want daar heb ik nog geen letters voor.' }],
    eindvraag: ['neutraal', 'Oké. Waarom? … Nee, dat was alles. Gewoon: waarom. Denk er maar over na.',
      { weerzien: 'En? Weet je het al? Waarom?' }],
    eindgroei: ['verbaasd', 'Dan moet ik nú gaan slapen! Dan ben ik morgen net zo groot als dat paaltje! MAMA! NAAR BED!',
      { weerzien: 'Meet mij! Ik kom nu tot hier. Eerst kwam ik tot daar. Ik heb héél goed geslapen.' }],
    eindbetrapt: ['blij', 'Het geeft niet. Je mag verzinnen. Maar dan moet je erbij knipogen, zegt mama. Dan weet ik het.',
      { weerzien: 'Hoi! Waarom is de lucht zo hoog? Wel knipogen als je het niet weet, hè.' }],
  }),

  gesprek('wie-was-jij-ook-alweer', { over: 'grappig', titel: 'Iemand denkt je te kennen', leeftijd: ['volwassen'] }, {
    begin: ['blij/zwaaien', 'Héé! Jij hier! Wat leuk! Hoe is het met… alles?', {
     'Goed! En met jou?': 'goed', 'Kennen wij elkaar?': 'kennen', 'Met alles gaat het prima.': 'alles' }],
    goed: ['neutraal', 'Ja, druk, druk. En je… huis? Dat had je toch? Een huis?', {
     'Ik heb inderdaad een huis.': 'huis', 'Jij weet niet wie ik ben.': 'kennen' }],
    alles: ['blij', 'Fijn, fijn. En de rest? Ik bedoel, de mensen? Die je kent?', {
     'De mensen maken het goed.': 'huis', 'Je hebt geen idee, hè.': 'kennen' }],
    huis: ['neutraal', 'Mooi. Muren, dak. Heerlijk. … Oké. Ik hou dit niet vol. Ik zweet door mijn jas heen. Wie ben jij?', {
     'Een onbekende.': 'onbekend', 'Raad eens.': 'raad' }],
    kennen: ['verdrietig',
      'O nee. O nee, je zegt het gewoon. Ik wist het, halverwege het zwaaien. Mijn arm was al omhoog. Dan kun je niet meer terug.', {
     'Je had kunnen doen of je je haar deed.': 'haar', 'Overkomt je dit vaker?': 'vaker' }],
    raad: ['neutraal', 'Zwemles. Nee. De tandarts! Nee. Jij was toch… op die bruiloft waar die tent instortte? Zeg ja.', {
     'Ja.': 'ja', 'Nee, we kennen elkaar niet.': 'onbekend' }],
    onbekend: ['blij', 'Een echte onbekende? Dus je bent niet beledigd?', 'O, wat een opluchting. Dat is het beste nieuws van vandaag.', {
     'Overkomt je dit vaker?': 'vaker', 'Op wie leek ik?': 'leek' }],
    haar: ['verbaasd', 'DAT kan dus! Al die jaren! Zwaai, zwaai, en dan hup, door je haar. Doe eens voor?', {
     'Zo. En dan wegkijken.': 'eindhaar', 'Gebeurt je dit zo vaak?': 'vaker' }],
    vaker: ['neutraal', 'Wekelijks. Ik onthoud geen gezichten. Eén keer heb ik een kwartier staan praten met mijn eigen huisarts.',
      'Ik dacht dat ze van het schoolplein was.', { 'Merkte ze het?': 'arts', 'Dat lijkt me best lastig.': 'lastig' }],
    ja: ['verbaasd', 'ECHT? Van de tent? … Je lacht. Je liegt. O, jij bent goed. Hier word ik nog drie dagen over wakker.', {
     'Sorry, ik kon het niet laten.': 'eindtent', 'Wat gebeurde er met die tent?': 'tent' }],
    leek: ['neutraal', 'Op Ilse. Of op Jeroen. Ik weet dat dat geen logisch rijtje is. Het zit hem in hoe je staat.', {
     'Hoe sta ik dan?': 'eindstaan', 'Mis je Ilse?': 'eindilse' }],
    lastig: ['neutraal', 'Mensen denken dat ik arrogant ben. Terwijl ik thuis lig te piekeren of ik iemand heb overgeslagen.',
      'Dus nu groet ik maar iedereen. Dan zit ik altijd goed.', {
     'Dat verklaart de zwaai.': 'eindieder', 'Dat is eigenlijk heel aardig.': 'eindieder2' }],
    tent: ['blij', 'Tijdens het ja-woord. De bruid zei ja en de tent zei nee.',
      'We stonden er allemaal onder, in het donker, en iemand vroeg: ben ik nu getrouwd?', {
     'En, was dat zo?': 'eindtrouw', 'Jammer dat ik er niet bij was.': 'eindtent' }],
    arts: ['blij', 'Pas toen ik vroeg in welke groep die van haar zat. Ze zei: ik ben uw dokter.',
      'En ik zei: o, dan heb ik nog een vraag over mijn knie.', { 'Altijd nuttig blijven.': 'eindknie', 'Dat is snel gered.': 'eindknie' }],
    eindhaar: ['blij', 'Zwaai, haar, weg. Zwaai, haar, weg. Ik heb mijn leven terug. Dank je… eh… jij.',
      { weerzien: 'Héé! Zwaai, haar… Nee wacht, jou ken ik echt! Jij hebt me dit geleerd!' }],
    eindtent: ['blij', 'Jij komt op mijn lijst. Onder: grappig, gemeen, goede schoenen. Dan herken ik je volgende keer.',
      { weerzien: 'Goede schoenen! Ja! Jij bent grappig-gemeen! IK HERKEN IEMAND! Dit moet ik opschrijven.' }],
    eindstaan: ['neutraal',
      'Alsof je net iets aardigs gaat zeggen en nog niet weet wat. Zo staat Ilse ook. Jeroen staat zo, maar die zegt dan niks.',
      { weerzien: 'Ilse! … Nee. Jeroen! … Nee. Jij bent die ene die geen van beiden is. Hoi!' }],
    eindilse: ['neutraal', '… Ja. Eigenlijk wel. Ik ga haar bellen. En ik begin met: spreek ik met Ilse? Voor de zekerheid.',
      { weerzien: 'Ilse en ik hebben gegeten! Ik liep eerst naar de verkeerde tafel. Zij stond erachter te zwaaien met haar hele arm.' }],
    eindieder: ['blij',
      'Precies. Er zijn vandaag al elf mensen blij geworden en één man heeft zijn hond opgetild. Dag! Leuk je gezien te hebben! Ooit!',
      { weerzien: 'Héé! Hoe is het met alles? … Nee, deze keer weet ik het echt. Denk ik.' }],
    eindieder2: ['neutraal', 'Vind je? Zo had ik het nog niet bekeken. Ik ben dus niet vergeetachtig, ik ben de gastheer van de straat.',
      { weerzien: 'Welkom! Kom verder! Sorry, ik doe dit nu bij iedereen. Mijn vrouw ging net bijna naar binnen bij de verkeerde.' }],
    eindtrouw: ['blij', 'Ja! Rechtsgeldig, zei de ambtenaar, vanonder een tafel. Ze zijn nog steeds samen. Ze kamperen niet.',
      { weerzien: 'Hé, van de tent! Of nee, jij was er juist níét. Zie je, dit gaat steeds beter.' }],
    eindknie: ['neutraal', 'Er was niks met die knie. Ze heeft er wel naar gekeken, op dat schoolplein.',
      'Aardige vrouw. Kan ik je niks over haar gezicht vertellen.',
      { weerzien: 'Ik zei vandaag dokter tegen iemand. Hij was loodgieter. Hij heeft wel naar mijn knie gekeken.' }],
  }),
];
