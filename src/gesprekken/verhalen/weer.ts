import { gesprek } from '@/lib/gesprek/schrijf';

/** Alleen als het echt zo'n weer is. */
export default [
  gesprek('regen-zonder-paraplu',
    { over: 'weer', titel: 'Nat tot op de sokken', leeftijd: ['jong',
      'volwassen'], aard: ['grappig', 'uitbundig', 'nuchter'], als: { weer: ['regen'] } }, {
    begin: ['neutraal', 'Ik heb nu een punt bereikt waarop ik niet natter kan. Ken je dat? Het is eigenlijk heel bevrijdend.', {
     'Geen paraplu?': 'paraplu', 'Je sokken ook?': 'sokken', 'Ik ken het. Je geeft je over.': 'over' }],
    over: ['blij', 'Ja! Eerst ren je nog van boom naar boom. En dan ineens denk je: waar ben ik eigenlijk mee bezig, ik ga gewoon lopen.', {
     'Als een eend.': 'eend', 'Waar moet je zo naartoe?': 'waarheen' }],
    paraplu: ['neutraal',
      'Drie! Eén op mijn werk, één in de auto van mijn moeder, en één heb ik uitgeleend aan iemand die ik daarna nooit meer heb gezien.', {
     'Dat was een dure paraplu.': 'geleend', 'Dus thuis heb je er nul.': 'waarheen' }],
    sokken: ['neutraal',
      'De linker. De rechter is alleen vochtig. Als ik nu een stap zet, hoor je mij, luister maar. Eén kant soep, andere kant niks.', {
     'Je loopt in stereo.': 'eend', 'Heb je droge bij je?': 'waarheen' }],
    geleend: ['blij', 'Ach, ze was op weg naar haar eindexamen. En ze keek ernaar alsof ik haar een huis gaf.',
      'Welke zou jij uitlenen: je paraplu of je jas?', {
     'Mijn paraplu.': 'jas', 'Mijn jas. Dan heb je nog een paraplu.': 'jas', 'Geen van beide, eerlijk gezegd.': 'geen' }],
    jas: ['neutraal',
      'Goed antwoord. Er bestaat denk ik ergens een paraplu die al dertig jaar rondgaat, en niemand weet meer van wie hij was.', {
     'Misschien heeft iemand hem nu nodig.': 'eindrond',
      'Dat zou ik een mooi boek vinden.': ['eindrond', 'Schrijf jij het? Hoofdstuk één speelt bij mij in de gang.'] }],
    geen: ['blij', 'Ha, eindelijk iemand die het toegeeft! De rest zegt altijd: mijn jas, natuurlijk, en dan zie je ze hem dichtknopen.', {
     'Ik knoop hem ook dicht.': 'eindknoop',
      'Ik deel wel een afdakje.': ['eindknoop', 'Dat is de liefste zin die ik vandaag heb gehoord.'] }],
    eend: ['blij',
      'Weet je dat eenden zichzelf invetten? Met een kliertje bij hun staart. Daar loop ik nu dus al de hele tijd jaloers op te zijn.', {
     'Boter?': 'eindboter', 'Waar ga je straks opdrogen?': 'waarheen' }],
    waarheen: ['neutraal', 'Mijn nieuwe werk. Tweede dag. Gisteren kwam ik binnen met één oorbel, en nu als een dweil.',
      'Wat zou jij zeggen als je zo binnenkomt?', {
     'Goedemorgen, regent het hier ook?': 'eindbinnen', 'Niks. Rechtop lopen.': 'eindniks2' }],
    eindrond: ['blij', 'Ja. Dan ben ik er niet een kwijt, dan doe ik mee. Zo, nu heb ik het een stuk minder koud.',
      { weerzien: 'Je raadt het nooit: er stond een paraplu bij ons in de gang. Niemand weet van wie. Hij gaat rond!' }],
    eindknoop: ['blij', 'Kijk, zo komen we er wel. Droog blijven, jij. Voor mij is het te laat.',
      { weerzien: 'Je jas zit weer dicht, zie ik. Consequent. Daar hou ik van.' }],
    eindboter: ['verbaasd', 'Dat ga ik niet proberen. … Hooguit de ellebogen.',
      { weerzien: 'Ik heb een regenpak gekocht. Knalgeel. Dus nu ben ik de badeend, en niet de eend.' }],
    eindbinnen: ['blij', 'Dat doe ik. En dan heel rustig een plas maken bij de receptie. Wens me sterkte!',
      { weerzien: 'Ze noemen me op het werk nu de zee. Er lag de derde dag een handdoek klaar, met mijn naam erop.' }],
    eindniks2: ['neutraal', 'Rechtop en niks zeggen. Alsof het de bedoeling was. … Dat ga ik doen. Dan ben ik een vrouw met een geheim.',
      { weerzien: 'Ik ben rechtop binnengekomen. Er zat een plas achter me. Ze vroegen of ik gezwommen had. Ik zei: vaak.' }],
  }),

  gesprek('hittegolf',
    { over: 'weer', titel: 'De hitte en de ventilator', leeftijd: ['oud',
      'volwassen'], aard: ['kortaf', 'nuchter', 'grappig'], als: { weer: ['warm'] } }, {
    begin: ['boos', 'Ze zeggen dan: lekker weertje, hè. Tegen mij. Terwijl ik sta te smelten.', {
     'Lekker weertje, hè.': 'pesten', 'Drink je wel genoeg?': 'drinken', 'Te warm voor je?': 'warm' }],
    pesten: ['blij', 'Jij durft. Met dit zweet kan ik je zo wegspoelen.', {
     'Sorry. Ik smelt ook.': 'warm', 'Een beetje afkoeling was welkom.': 'drinken' }],
    warm: ['neutraal', 'Boven de tweeëntwintig hoeft het van mij niet. Ik ben gebouwd voor maart. Wat voor maand ben jij?', {
     'Juli, zonder twijfel.': 'juli', 'Oktober.': 'oktober', 'Ook maart. Met een sjaal.': 'oktober' }],
    drinken: ['neutraal', 'Water, ja ja. Dat vraagt de buurvrouw ook, elke dag om tien uur.',
      'Ze klopt met een lege fles tegen de muur en dan moet ik terugkloppen.', {
     'Wat goed van haar.': 'buurvrouw', 'En als je niet klopt?': 'klopniet' }],
    juli: ['boos', 'Dan kunnen wij nooit trouwen. Jij wil de ramen open en ik de gordijnen dicht.', {
     'Compromis: een ventilator.': 'ventilator',
      'Gelukkig hoeft dat ook niet.': ['ventilator', 'Nou zeg. Je had best even mogen twijfelen. Ik heb een ventilator, hoor.'] }],
    oktober: ['blij',
      'Kijk aan. Dan snap jij wat ik mis. Dat het om vijf uur al een beetje schemert en dat niemand zegt dat je naar buiten moet.', {
     'Tot die tijd: schaduw.': 'ventilator', 'Nog een paar maanden volhouden.': 'eindokt' }],
    ventilator: ['neutraal', 'De mijne is uit 1974. Hij maakt een geluid als een helikopter, maar dan eentje die steeds nét niet weggaat.',
      'Uitzetten durf ik niet.', {
     'Omdat hij dan niet meer aangaat?': 'aangaan',
      'Koop een nieuwe.': ['aangaan', 'Een nieuwe! Die doet het dan, en dan? Dan heeft hij geen verhaal.'] }],
    aangaan: ['neutraal', 'Je hoort het. Hij was van mijn schoonmoeder. Zij zette hem altijd op haar man gericht als die te veel praatte.',
      { 'Werkte dat?': 'eindhard', 'Praktische vrouw.': ['eindfan', 'Heel praktisch. En hij zat er goed bij, qua koelte.'] }],
    buurvrouw: ['neutraal',
      'Dan staat ze voor de deur, op klompen, met een sleutel die ik haar nooit heb gegeven. Heb jij zo iemand in de buurt?', {
     'Ja, gelukkig wel.': 'eindklop', 'Nee, eigenlijk niet.': 'geenbuur' }],
    geenbuur: ['neutraal', 'Dan moet je er een maken. Beginnen met een kopje suiker lenen. Je hoeft het niet eens te gebruiken.', {
     'Ik ga het proberen.': 'eindsuiker', 'En dan een fles tegen de muur.': 'eindfles' }],
    eindokt: ['neutraal', 'Ik tel ze. Ik heb een kalender met alleen de goede maanden rood gemaakt. Ga jij ook maar gauw ergens zitten.',
      { weerzien: 'Nog steeds geen oktober. Maar we komen er, jij en ik.' }],
    eindfan: ['blij', 'Hij heeft tweeënveertig jaar tegen de wind in gepraat, die man. En nou stil, ik voel daar iets van een briesje.',
      { weerzien: 'De ventilator doet het nog. De helikopter ook. Hij vloog vannacht erg laag.' }],
    eindklop: ['neutraal', 'Wees er zuinig op. En klop terug, ook als je geen zin hebt. Júist dan.',
      { weerzien: 'De buurvrouw was zelf verkouden. Toen heb ik geklopt. Ze klopte terug in een ritme, de aanstelster.' }],
    eindsuiker: ['blij', 'Goed. En neem het kopje terug als het leeg is. Anders heb je een buurman, maar geen kopje.',
      { weerzien: 'Heb je al suiker geleend? Ja? Zie je, zo begint het. Straks heb je hun sleutel.' }],
    eindhard: ['blij', 'Voor geen meter. Hij ging gewoon harder praten, en dan zette zij hem een stand hoger. Zo maakten ze samen wind.',
      { weerzien: 'De ventilator is ermee gestopt. Het is zo stil nu. Ik zit soms hardop te praten, voor het evenwicht.' }],
    eindfles: ['blij', 'Dat wordt een mooie taal, zo. Eén tik is: leef je. Twee tikken is: heb je thee. Drie moet je niet doen.',
      { weerzien: 'Ik tikte laatst een fles leeg, per ongeluk. Iedereen kwam uit zijn huis. Heel de galerij. Het werd een feest.' }],
    klopniet: ['neutraal', 'Dat heb ik één keer gedaan. Ik stond onder de douche. Toen ik eruit kwam, stond zij in de gang. Met een emmer.',
      { 'Een volle emmer?': 'emmer', 'Hoe kwam ze binnen?': 'buurvrouw' }],
    emmer: ['blij', 'Een volle. Voor het geval ik op de grond lag. Ik lag niet op de grond. Ze heeft hem tóch gegooid. Van schrik.', {
     'Dat was vast heerlijk koel.': 'eindemmer', 'Wat een buurvrouw.': 'buurvrouw' }],
    eindemmer: ['blij', 'Het was het beste moment van die hele week. Dat heb ik haar nooit gezegd, want dan doet ze het weer.',
      { weerzien: 'Ik heb vanochtend per ongeluk niet geklopt. Ik sta al een kwartier klaar in de gang.' }],
  }),

  gesprek('eerste-sneeuw', {
    over: 'weer', titel: 'Voor het eerst sneeuw', leeftijd: ['jong', 'volwassen'],
    aard: ['uitbundig', 'dromerig', 'vriendelijk', 'verlegen'], als: { weer: ['sneeuw'], plek: ['perron', 'buiten'], houding: ['staat'] },
  }, {
    begin: ['verbaasd', 'Het maakt geen geluid! Niemand heeft mij verteld dat het geen geluid maakt.', {
     'Je eerste sneeuw?': 'eerste', 'Wat dacht je dan te horen?': 'geluid', 'Mooi hè.': 'eerste' }],
    geluid: ['blij',
      'Iets! Regen hoor je op het dak. Dit valt gewoon, met zoveel tegelijk, en niemand zegt iets. Alsof ze een verrassing doen.', {
     'Waar kom je vandaan?': 'land', 'Ga er eens in staan.': 'staan' }],
    eerste: ['blij', 'De allereerste! Ik kende het alleen uit films, en van de vriezer van mijn tante. Mag je het eten?', {
     'Alleen als het vers en wit is.': 'eten', 'Heb je geen handschoenen?': 'hand' }],
    land: ['neutraal', 'Uit Suriname. Daar hebben we ook seizoenen, hoor: nat, minder nat, en dan word je weer nat.',
      'Heb jij nog iets waar jij voor het eerst naar kijkt?', {
     'Lang geleden dat dat gebeurde.': ['lang', 'Dat dacht ik ook, tot vanmorgen.'], 'Nu. Naar jou, met die sneeuw.': 'lang' }],
    lang: ['neutraal',
      'Dat moet je dan opnieuw doen. Mijn oma deed elk jaar alsof ze voor het eerst een mango at. En ze keek echt verbaasd.', {
     'Dan doe ik mee. Wat een sneeuw!': 'staan', 'Wijze oma.': 'oma' }],
    eten: ['verbaasd', 'Het is niks! Het is koud, en dan is het weg. Het smaakt naar… een belofte van water.', {
     'Beter wordt het niet.': 'hand', 'Doe er limonade bij.': 'eindlimo' }],
    hand: ['neutraal', 'Eén handschoen. De andere hand wil ik laten voelen.',
      "Ik stuur foto's naar huis, maar ze zien alleen een witte stoep en een rode hand.", {
     'Film het. Heel stil.': 'oma', 'Maak een sneeuwpop, dat snappen ze.': 'pop' }],
    pop: ['blij', 'Hoe groot moet hij zijn? Wat is officieel?', {
     'Twee ballen en een neus.': 'eindpop', 'Zo groot als je geduld.': 'eindpop' }],
    staan: ['blij', 'Oké. Ik sta. O! Het kraakt! Van boven maakt het geen geluid en van onderen wel! Hoor je dat?', {
     'Ja. Dat kraken blijft altijd leuk.': 'eindkraak', 'Pas op, het wordt zo glad.': 'eindglad' }],
    oma: ['neutraal', 'Ja. Ik bel haar straks met beeld. Dan zeg ik niks en laat ik het gewoon vallen. Zij begrijpt zulke dingen.', {
     'Zij gaat verbaasd kijken.': 'eindoma',
      'Zeg dat het geen geluid maakt.': ['eindoma',
        'Dat weet ze niet! Dat is het mooiste. Dat vertel ik als eerste. En zij zegt dan iets anders.'] }],
    eindlimo: ['blij', 'Dan is het schaafijs! Dat hebben wij ook, maar dan met zon erbij. Dus eigenlijk ken ik sneeuw al mijn hele leven.',
      { weerzien: 'Schaafijs-mens! Ik heb het gedaan, met rode siroop. Mijn huisgenoten dachten dat er iemand gewond was.' }],
    eindpop: ['blij', 'Dan ga ik nu beginnen. Het wordt vast een heel kleine, met veel karakter.',
      { weerzien: 'Mijn sneeuwpop was zo groot als een brood. Hij is twee dagen gebleven. Ik mis hem een beetje.' }],
    eindkraak: ['blij', 'Ik loop nu de hele weg terug over de stukken waar nog niemand was. Sorry, ik kan niet blijven, het smelt!',
      { weerzien: 'Kraak, kraak! Weet je nog? Jij stond naast me toen ik het ontdekte.' }],
    eindglad: ['verbaasd', 'Glad? Hoe bedoel je gl— O. Ooo. Ja. Ik heb hem. Ik sta nog.',
      { weerzien: 'Ik ben alsnog gevallen, toen. Voor een bushokje vol mensen. Ze gaven cijfers.' }],
    eindoma: ['neutraal', 'Ze zal vragen of ik een muts op heb. Altijd eerst de muts. Dag, en geniet ervan!',
      { weerzien: 'Mijn oma keek zeven minuten naar de sneeuw. Toen zei ze: en je muts?' }],
  }),

  gesprek('mist-verdwaald',
    { over: 'weer', titel: 'In de mist', leeftijd: ['volwassen',
      'oud', 'jong'], aard: ['dromerig', 'nuchter', 'verlegen'], als: { weer: ['mist'], plek: ['perron', 'buiten'] } }, {
    begin: ['neutraal/kijken', 'Fijn is dat, hè. Alsof iemand de rest van de wereld even heeft uitgegumd.', {
     'Ik vind het een beetje eng.': 'eng', 'Heerlijk rustig.': 'rustig', 'Ik zie geen hand voor ogen.': 'hand' }],
    eng: ['neutraal', 'Dat had ik als kind. Mijn opa was veerman, op de Lek. Bij mist luisterde hij.',
      'Niet kijken, zei hij, kijken helpt niet, dan ga je dingen zien.', {
     'Voer hij dan gewoon door?': 'varen', 'Wat hoorde hij dan?': 'horen' }],
    rustig: ['neutraal', 'En iedereen praat zachter, merk je dat? Er is geen reden voor. Doe jij dat ook, fluisteren als het mistig is?', {
     'Nu je het zegt: ja.': 'fluister', 'Nee hoor, IK NIET.': 'hard' }],
    hard: ['verbaasd', 'Ssst! … Zie je, nu schrok ik. En die meneer daar ook. Als het een meneer is.', {
     'Misschien is het een paal.': 'eindpaal2', 'Sorry, meneer.': ['eindpaal', 'Ja, sorry meneer! … Meneer? …'] }],
    hand: ['blij', 'Kijk nog eens. Je ziet hem wel, maar je ziet verder niks. Dus je hand is ineens het belangrijkste wat er is.', {
     'Zo had ik er nog niet naar gekeken.': 'fluister', 'Kom je hier speciaal voor?': 'rustig' }],
    varen: ['neutraal', 'Heel zacht. En aan de overkant stond mijn oma op de steiger, die sloeg op een pan. Hij voer op de pan af.', {
     'Elke keer?': 'pan', 'Wat een liefdesverhaal.': ['pan', 'Ze heeft het zelf nooit zo genoemd. Zij noemde het: het eten is klaar.'] }],
    horen: ['neutraal',
      'Water klinkt anders tegen een oever dan tegen niks. En koeien. Koeien staan op het land, zei hij, daar moet je dus níét heen.', {
     'Slimme man.': 'eindkoe', 'Ging het ooit mis?': 'pan' }],
    pan: ['neutraal', 'Eén keer had zij ruzie met hem. Toen sloeg ze niet.',
      'Hij heeft een uur op de rivier gelegen, en toen riep hij: goed, je hebt gelijk!', {
     'En toen sloeg ze.': 'eindpan2',
      'Dat vind ik een goede methode.': ['eindpan', 'Niet in een flat doen, hoor. Dan heb je de verkeerde binnen.'] }],
    fluister: ['neutraal',
      'Ik ga dan altijd een stukje om. Je loopt door je eigen straat en je kent hem niet. Dat is de goedkoopste vakantie die ik weet.', {
     'En dan blij zijn als je je huis vindt.': 'eindhuis', 'Verdwaal je weleens echt?': 'eindhuis' }],
    eindpaal: ['blij', '… Het was een paal. Goed. We hebben hem in elk geval netjes behandeld.',
      { weerzien: 'Die paal van toen, in de mist? Ik zeg hem nu altijd gedag. Je begint iets en dan zit je eraan vast.' }],
    eindkoe: ['blij', 'Als je niks meer weet: weg van de koeien. Ik heb er mijn hele leven wat aan gehad.',
      { weerzien: 'Weg van de koeien, weet je nog? Het gaat goed met me. Geen koe gezien.' }],
    eindpan: ['neutraal', 'Ik heb de pan nog. Er zitten deuken in van een huwelijk van vierenvijftig jaar. Ik bak er eieren in.',
      { weerzien: 'Mijn vriend en ik hadden ruzie en ik heb de pan gepakt. Voor het geluid, hoor! Hij moest lachen.' }],
    eindhuis: ['neutraal', 'Eén keer stond ik mijn sleutel in de deur van de buren te proberen. Die deden open en zeiden: jij ook koffie?',
      { weerzien: 'Geen mist vandaag. Dan is alles er weer, hè. Ook de dingen die je niet hoeft te zien.' }],
    eindpaal2: ['blij', 'Dan heb ik net een paal gegroet. Dat is ook niet erg. Ik zeg op de fiets ook altijd hoi tegen lantaarns.',
      { weerzien: 'Weet je nog, die paal? Vandaag was het geen paal. Het was iemand die ook deed of hij een paal was.' }],
    eindpan2: ['verdrietig',
      'Ze sloeg. Tot het laatst. Toen hij er niet meer was, heeft ze de pan aan mij gegeven. Ze zei: jij moet hem ook kunnen horen.',
      { weerzien: 'Ik heb de pan in de gang gehangen. Mijn dochter slaat erop als ze binnenkomt. Drie keer. Ik krijg er altijd wat van.' }],
  }),

  gesprek('hoed-in-de-wind',
    { over: 'weer', titel: 'De hoed die ervandoor ging', leeftijd: ['oud',
      'volwassen'], aard: ['uitbundig', 'grappig', 'vriendelijk'], als: { weer: ['wind'], plek: ['perron', 'buiten'] } }, {
    begin: ['verbaasd', 'Heb jij een hoed zien langskomen? Bruin, met een veertje, tamelijk hard?', {
     'Welke kant ging hij op?': 'kant', 'Alleen of in gezelschap?': 'gezelschap', 'Was hij duur?': 'duur' }],
    gezelschap: ['blij', 'Er zat een plastic zak achteraan. Ze leken elkaar te kennen.', {
     'Dan is hij gelukkig nu.': 'loslaten', 'Waar zag je hem het laatst?': 'kant' }],
    kant: ['neutraal', 'Naar het oosten. Met deze wind is hij met een beetje geluk voor het donker in Apeldoorn.',
      'Zelf ben ik daar nog nooit zo snel gekomen.', { 'Was het een lievelingshoed?': 'duur', 'Ren je er niet achteraan?': 'rennen' }],
    rennen: ['blij', "Heb ik gedaan! Zo'n hoed wacht op je, hè. Je bent er bijna, je bukt, en hup, vijf meter verder.",
      'Er stonden schoolkinderen te juichen. Voor de hoed.', {
     'Ik had ook voor de hoed gejuicht.': 'loslaten', 'Betekent hij veel voor je?': 'duur' }],
    duur: ['neutraal', 'Tien gulden, op een markt in 1981. Ik kreeg er mijn vrouw bij.',
      'Ze zei: die staat u niet. En ik zei: komt u dan een betere uitzoeken.', {
     'En kwam ze?': 'vrouw', 'Dat is een heel goede zin.': 'zin' }],
    vrouw: ['blij', 'Ze heeft een uur gezocht. En toen zei ze: nee, neem deze toch maar, nu ben ik eraan gewend.',
      'Zo is het ook met mij gegaan, zegt ze.', { 'Wat gaat ze zeggen als hij weg is?': 'zeggen', 'Dan móét hij terug.': 'terug' }],
    loslaten: ['neutraal', 'Misschien heeft hij gelijk. Vijfenveertig jaar op hetzelfde hoofd, dan wil je ook weleens wat.',
      'Zou jij gaan, als je een hoed was?', { 'Meteen.': 'eindweg', 'Nee, ik bleef zitten.': 'eindblijf' }],
    zeggen: ['blij', 'Eindelijk. Dat gaat ze zeggen. En dan gaat ze op de fiets de hele buurt af om hem te zoeken.', {
     'Dan vindt ze hem ook.': 'eindzoek',
      'Zeg maar dat hij in Apeldoorn is.': ['eindzoek', 'Nee, dan gaat ze naar Apeldoorn. Zo is ze.'] }],
    terug: ['neutraal', 'Er staat een telefoonnummer in. Van een huis waar we al dertig jaar niet meer wonen. Goed over nagedacht, ik.', {
     'Misschien belt iemand die mensen.': 'eindnummer',
      'Hang een briefje op.': ['eindnummer', 'Bij ons oude huis? Dan zit ik daar straks weer aan de koffie.'] }],
    eindweg: ['blij', 'Jij bent dus een hoed die je goed moet vasthouden. Dat zal ik onthouden, voor als het waait.',
      { weerzien: 'Ik kreeg een foto van een onbekend nummer. Mijn hoed, op een schaap. Ze zien er allebei tevreden uit.' }],
    eindblijf: ['blij', 'Trouw. Mooi. Had ik jou maar gekocht, op die markt.',
      { weerzien: 'Nieuwe hoed! Mijn vrouw heeft hem uitgezocht. Er zit een elastiek aan, onder de kin. Zeg maar niks.' }],
    eindzoek: ['blij', 'Zeg, als hij hier voorbijkomt: niet bukken. Gewoon je voet erop. Beleefd, maar beslist.',
      { weerzien: 'Mijn vrouw had hem binnen twintig minuten. In een heg. Ze zei alleen: hij staat je nog steeds niet.' }],
    eindnummer: ['blij', 'O, dat zijn aardige mensen, denk ik. Kunnen die hem mooi dragen. Tot ze ook iemand op een markt tegenkomen.',
      { weerzien: 'Die mensen van ons oude nummer belden! Of het onze hoed was. We gaan er zondag koffiedrinken.' }],
    zin: ['neutraal', 'Ik had er meteen spijt van. Ik was zestig kilo en ik had puisten.',
      'En zij keek me aan, van onder naar boven, heel langzaam, tot aan die hoed.', {
     'En toen?': 'keur', 'Maar ze ging mee zoeken.': 'vrouw' }],
    keur: ['blij',
      'Toen zei ze: het is niet de hoed. En ik stond daar, met mijn tien gulden. Ik wist niet of ik moest lachen of naar huis moest.', {
     'En toch ging ze zoeken?': 'vrouw', 'Die hoed mag dus nooit zoekraken.': 'terug' }],
  }),

  gesprek('zon-na-de-winter', {
    over: 'weer', titel: 'De eerste zon op je gezicht', leeftijd: ['volwassen', 'jong', 'oud'],
    aard: ['dromerig', 'vriendelijk', 'nuchter'],
    als: { weer: ['zon'], maand: [2, 5], uur: [9, 18], plek: ['perron', 'buiten'], houding: ['staat'] },
  }, {
    begin: ['blij/staan', 'Kom hier staan. Nee, iets naar rechts. Ja. Voel je hem?', {
     'De zon!': 'zon', 'Sta je hier al lang?': 'lang', 'Moet ik mijn ogen dichtdoen?': 'ogen' }],
    ogen: ['neutraal', 'Dat gaat vanzelf. Iedereen doet het. Als je dan een foto maakt, lijkt het of iedereen staat te bidden.', {
     'Bijna hetzelfde, toch?': 'zon', 'Ruik je dat ook?': 'ruik' }],
    zon: ['neutraal',
      'Het is maar één vierkante meter en hij schuift. Tien minuten geleden zat hij een paar stappen verderop. Ik schuif mee.', {
     'Je volgt de zon.': 'lang', 'En als je trein komt?': 'trein' }],
    lang: ['neutraal',
      'Twee treinen. Ik heb er al twee laten gaan. Mijn leidinggevende denkt dat ik in een overleg zit, en zo voelt het ook.', {
     'Met wie overleg je?': 'overleg', 'Heb je een zware winter gehad?': 'winter' }],
    winter: ['neutraal', 'Vooral lang. Ik werk in een ruimte zonder ramen.',
      'Je gaat naar binnen in het donker en je komt eruit in het donker. Wat doe jij om de winter door te komen?', {
     'Lichtjes. Heel veel lichtjes.': 'lampjes', 'Klagen, vooral.': 'klagen', 'Ik hou juist van de winter.': 'houvan' }],
    lampjes: ['blij', 'Ik had er zo veel dat de buurman kwam vragen of het een landingsbaan was. Toen ging hij zitten. Hij bleef eten.', {
     'Lampjes halen het beste in mensen boven.': 'eindlamp',
      'Laat ze gewoon hangen.': ['eindlamp', 'Ja? In de zomer ook? De overburen beginnen te kijken.'] }],
    klagen: ['blij', 'Onderschat dat niet! Goed klagen, met koffie erbij, dat is warmte. Ik heb een collega met wie ik het op niveau doe.',
      {
     'En waarover klagen jullie nu?': 'eindklaag',
      'Straks kan het niet meer.': ['eindklaag', 'Daar maken we ons ook zorgen over. Maar er is altijd wat.'] }],
    houvan: ['verbaasd', 'Echt? Dan moet je straks maar in de schaduw gaan staan, dan is er voor mij meer. Wat vind je er dan zo mooi aan?',
      { 'Dat je binnen mag blijven.': 'eindruil', 'De lucht na de vorst.': 'eindruil' }],
    ruik: ['blij', 'Ja! Natte aarde en iets van zeep. Ik weet nooit waar dat vandaan komt. Het ruikt naar buiten spelen met je jas open.', {
     'En dan je moeder: jas dicht!': 'eindjas2', 'Precies dat.': 'eindjas' }],
    overleg: ['neutraal', 'Met mezelf. We zijn er nog niet uit, maar de sfeer is uitstekend.', {
     'Neem een actiepunt mee.': 'eindactie',
      'Wanneer is het vervolg?': ['eindactie', 'Bij de volgende zon. Zelfde plek, zelfde aanwezigen.'] }],
    trein: ['neutraal', 'Dan stap ik in en ga ik aan de goede kant zitten. Ik heb uitgezocht welke kant.',
      'Dat is het enige onderzoek waar ik echt trots op ben.', {
     'Welke kant is dat?': 'eindkant', 'Dat onderzoek wil ik lezen.': 'eindonderzoek' }],
    eindlamp: ['neutraal', 'Tot mei, dacht ik. En dan is het zomer en hang ik er citroenen bij.',
      { weerzien: 'De lampjes hangen nog! De buurman heeft er nu ook. Samen zijn we te zien vanuit de ruimte.' }],
    eindklaag: ['blij', 'Over het licht. Dat het nu te fel is op ons scherm. We hebben er écht zin in.',
      { weerzien: 'Mijn collega en ik hebben een nieuw onderwerp: de zomertijd. Daar kunnen we maanden mee vooruit.' }],
    eindruil: ['blij', 'Goed. Dan ruilen we. Jij krijgt december van mij, dan neem ik jouw april.',
      { weerzien: 'Onze ruil staat nog, hè? April was prachtig, dank je wel.' }],
    eindjas: ['neutraal', 'Zo. Hij is weg, die vierkante meter. Een stukje verder, voor iemand anders. Laat maar.',
      { weerzien: 'Ik heb een nieuw plekje zon gevonden. Ik wijs het je wel, maar niet doorvertellen.' }],
    eindactie: ['blij', 'Actiepunt: vaker overleggen. Unaniem aangenomen. Fijne dag nog.',
      { weerzien: 'Mijn overleg met de zon is nu wekelijks. Je mag aanschuiven, maar neem geen agenda mee.' }],
    eindkant: ['blij', "Hangt af van het uur. Daar zit 'm de diepgang. Ga er eens op letten, dan word je er vanzelf ook gek mee.",
      { weerzien: 'Zat je aan de goede kant? Je hebt een warme wang. Links. Knap gedaan.' }],
    eindjas2: ['blij', 'JAS DICHT. En dan doe je hem open zodra je de hoek om bent. En als je thuiskomt, ruik je zelf naar buiten.',
      { weerzien: 'Mijn moeder belde. Ze zei: is het warm bij jou? Ik zei ja. En ze zei: jas open dan.' }],
    eindonderzoek: ['blij', 'Het zit in een map. Er staan alleen pijltjes in. Op bladzijde vier een koffievlek, die was belangrijk.',
      { weerzien: 'Er is een aanvulling op het onderzoek. In de lente klopt het niet meer. De zon is van plan veranderd.' }],
  }),
];
