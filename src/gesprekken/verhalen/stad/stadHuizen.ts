import { gesprek } from '@/lib/gesprek/schrijf';

/** Bewoners van Delft over hun huis, hun raam en hun straat. */
export default [
  gesprek('stad-raam-op-straat',
    { over: 'delft', titel: 'Wonen achter een raam aan straat', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Loop gerust door hoor, maar als je straks bij mij naar binnen kijkt: de lamp is van mijn tante.', {
     'Welk raam is het?': 'raam', 'Ik kijk nooit naar binnen.': 'nooit', 'Kijken veel mensen?': 'veel' }],
    raam: ['blij', 'Dat met die gele lamp en drie cactussen. Ik eet daar elke avond, met publiek.', {
     'Zwaai je dan terug?': 'zwaai', 'Geen gordijn?': 'gordijn' }],
    nooit: ['verbaasd', 'Nooit? Dan ben jij de eerste. Ik kijk zelf bij iedereen. Zo weet ik wat er op de soep gaat.', {
     'Goed dan. Heel soms.': ['zwaai', 'Zie je wel. Kijk straks gerust bij mij, dan groet ik terug.'], 'Wat eten ze zoal?': 'soep' }],
    veel: ['blij', 'Op zondag een hele stoet. Er was er een die zijn duim opstak naar mijn stamppot.', {
     'Wat deed je toen?': 'zwaai', 'Dan wordt koken spannend.': 'soep' }],
    zwaai: ['blij', 'Ik hef altijd mijn vork. De helft schrikt, de andere helft lacht. Eén keer kwam er iemand mee-eten.', {
     'Zomaar?': 'eter', 'Wat een moed.': ['eter', 'Honger, zei hij. Dat is ook een soort moed.'] }],
    gordijn: ['neutraal', 'Dan zie ik ook niks meer. En ik woon hier niet voor het behang.', {
     'Daar zit wat in.': 'eindlamp', 'En als je in pyjama bent?': 'eindpyjama' }],
    soep: ['neutraal', 'Sinds iedereen kijkt, leg ik er peterselie op. Voor de sier. Ik lust het niet.', {
     'Dus dat is voor ons.': 'eindpeter', 'Eet je beter door je publiek?': 'eindlamp' }],
    eter: ['blij', 'Hij studeerde hier en had net gehoord dat hij geslaagd was. Niemand nam de telefoon op. Toen zag hij mij.', {
     'Dan was het een feestje.': 'eindfeest', 'En wat at je?': ['eindfeest', 'Boerenkool. Met peterselie, dus het leek nog wat.'] }],
    eindlamp: ['blij', 'Ja. En als de lamp ooit uit is, belt de overkant aan. Dat vind ik een prettig idee.',
      { weerzien: 'Je hebt gekeken, hè? Ik zag je. Mooie lamp, vind je niet?' }],
    eindpyjama: ['blij', 'Dan doe ik of het een pak is. Rechtop lopen, en knikken. Niemand vraagt iets.',
      { weerzien: 'Vanochtend had ik het pak weer aan. Met streepjes.' }],
    eindpeter: ['blij', 'Voor jullie, ja. Alsjeblieft. De rest van de avond vis ik het er weer uit.',
      { weerzien: 'Ik heb iets nieuws op de soep. Een blaadje basilicum. Het publiek was enthousiast.' }],
    eindfeest: ['blij', 'Hij komt nog weleens langs. Dan tikt hij op het raam en steekt hij een vork op.',
      { weerzien: 'Hij was er weer, met een vriendin. Twee vorken tegen het glas.' }],
  }),

  gesprek('stad-schuin-huis',
    { over: 'delft', titel: 'Een huis waar alles naar één kant rolt', leeftijd: ['oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Weet je wat ik voor mijn verjaardag wil? Een vloer die recht ligt.', {
     'Ligt hij zo scheef dan?': 'scheef', 'Is je huis heel oud?': 'oud', 'Vraag gewoon een taart.': 'taart' }],
    scheef: ['blij', 'Een knikker is in vier tellen aan de overkant. Mijn kleinkind komt er speciaal voor langs.', {
     'Wie wint er?': 'race', 'Word je niet zeeziek?': 'zee' }],
    oud: ['neutraal', 'Ouder dan alles wat ik ken. Het zakt elk jaar een haartje. Het neemt de tijd.', {
     'En jij zakt mee?': 'zee', 'Is dat niet eng?': 'eng' }],
    taart: ['blij', 'Die krijg ik, maar het glazuur ligt altijd aan één kant. Aan de kant van mijn man, gek genoeg.', {
     'Dan ruil je van stoel.': 'stoel', 'Een scheve taart is ook taart.': 'eindtaart' }],
    race: ['blij', 'Altijd de blauwe. We houden een lijst bij op de muur. Die lijst hangt ook scheef, maar dat valt juist weer weg.', {
     'Alles klopt dus.': 'eindrecht', 'Mag ik ook een knikker sturen?': 'eindknikker' }],
    zee: ['neutraal', 'Alleen bij andere mensen. Daar is alles vlak, en dan loop ik tegen de deurpost.', {
     'Dat noem ik aanpassen.': 'eindrecht', 'Dus jij helt nu zelf.': 'stoel' }],
    eng: ['neutraal', 'Er komt af en toe iemand met een apparaatje. Die zegt: hij beweegt niet meer dan u. Dat vond ik netjes.', {
     'Dan zit het goed.': 'eindrecht', 'En wat zei jij?': ['stoel', 'Kopje thee? En toen gleed dat kopje zo de tafel af.'] }],
    stoel: ['blij', 'Ik heb viltjes onder twee poten. Van de stoel, niet van mij. Dan zitten we samen recht.', {
     'Een heel systeem.': 'eindtaart', 'En de knikkers?': 'eindknikker' }],
    eindtaart: ['blij', 'Zo is het. En mocht er iets vallen, dan weet ik precies waar het naartoe rolt.',
      { weerzien: 'De taart was dit jaar rond. En hij gleed. Mijn man heeft hem opgevangen, met zijn overhemd.' }],
    eindrecht: ['blij', 'Precies. Dan wil ik voor mijn verjaardag toch maar gewoon sokken.',
      { weerzien: 'Ik kreeg een waterpas! Van mijn kleinkind. Het belletje bleef maar lachen.' }],
    eindknikker: ['blij', 'Gooi maar door de brievenbus. Hij vindt zelf de keuken wel.',
      { weerzien: 'Er lag een knikker in de keuken die ik niet kende. Was jij dat?' }],
  }),

  gesprek('stad-kast-door-het-raam',
    { over: 'delft', titel: 'De kast moest door het raam', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Bij mij thuis zit er een haak onder het dak. Aan de buitenkant. Daar heeft mijn kast aan gehangen.', {
     'Waarom?': 'waarom', 'Buiten? In de lucht?': 'lucht', 'Is hij gevallen?': 'gevallen' }],
    waarom: ['neutraal', 'Omdat de gang hier zo smal is dat ik zelf ook zijwaarts naar bed ga.', {
     'En dus door het raam.': 'lucht', 'Dan neem je een kleinere kast.': 'klein' }],
    lucht: ['blij', 'Een hele kast, aan een touw, boven de straat. Iedereen bleef kijken. Er werd geklapt.', {
     'Wie hield het touw vast?': 'touw', 'Wat zat erin?': 'erin' }],
    gevallen: ['blij', 'Nee! Maar er ging wel een deurtje open. En toen sneeuwde het sokken.', {
     'Boven de hele straat?': 'sokken', 'Wat zat er nog meer in?': 'erin' }],
    klein: ['neutraal', 'Dat zei iedereen. Maar deze is van mijn oma, en die maakte ook geen kleine beslissingen.', {
     'Dan moet hij naar binnen.': 'touw', 'Wat zou zij gezegd hebben?': 'oma' }],
    touw: ['neutraal', 'Vier buren, een neef, en een man die toevallig langsliep. Die laatste riep het hardst wat we moesten doen.', {
     'Er is er altijd zo een.': 'eindman', 'Ging het goed?': 'eindoma' }],
    erin: ['neutraal', 'Ik dacht: niks. Dat denk je altijd. Tot het hangt.', {
     'Sokken, zeker.': 'sokken', 'En is hij nu binnen?': 'eindoma' }],
    sokken: ['blij', 'Eén is er in een kinderwagen beland. Die moeder zwaaide ermee. Het kind wilde hem houden.', {
     'En mocht dat?': 'eindsok', 'Eén sok ben je dus kwijt.': ['eindsok', 'Kwijt niet. Hij is op pleegzorg.'] }],
    oma: ['blij', 'Harder trekken. Dat zei ze bij alles. Ook bij kiezen.', {
     'Een vrouw naar mijn hart.': 'eindoma', 'Wie trok er dan aan het touw?': 'touw' }],
    eindman: ['blij', 'Hij heeft daarna ook koffie gekregen. En gezegd hoe we die beter konden zetten.',
      { weerzien: 'Hij was er weer. Bij de overburen, met een piano. Ik hoorde hem al.' }],
    eindoma: ['blij', 'Hij is binnen, en hij past precies. Ik ga nooit meer verhuizen. Dat heb ik de kast beloofd.',
      { weerzien: "De kast doet het goed. Hij kraakt 's nachts. Dat deed oma ook." }],
    eindsok: ['blij', 'Hij mocht hem houden. Soms zie ik hem lopen. Hij draagt hem op zijn hand, als een draak.',
      { weerzien: 'De draak kreeg er een broertje bij. Ik heb de andere sok ook maar gegeven.' }],
  }),

  gesprek('stad-stoeptuintje',
    { over: 'hobby', titel: 'Een tuin van vier stoeptegels', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Kom je straks langs mijn deur? Kijk dan uit. Daar begint mijn landgoed.', {
     'Welk landgoed?': 'welk', 'Ik zal goed kijken.': 'sorry', 'Een tuin, bedoel je?': 'plant' }],
    welk: ['blij', 'Vier stoeptegels eruit, aarde erin. Voorkant, achterkant, en een rozenhoek. De roos is nog in gesprek.', {
     'In gesprek?': 'roos', 'Mag dat zomaar?': 'mag' }],
    sorry: ['blij', 'Fijn. Er heeft al eens een hond een rondleiding gehad. Heel grondig.', {
     'En toen?': 'hond', 'Wat groeit er?': 'plant' }],
    plant: ['blij', 'Stokrozen. Die worden groter dan ik. Ze luisteren niet, ze bloeien wanneer ze zin hebben.', {
     'Een beetje eigenwijs.': 'roos', 'Geef je ze water?': 'buur' }],
    roos: ['neutraal', 'Ik zeg: ga bloeien. Zij zegt: volgend jaar. Zo gaat het nu drie jaar.', {
     'Dreig met een tulp.': 'eindtulp', 'Je hebt veel geduld.': 'eindgeduld' }],
    mag: ['neutraal', 'Ik heb het gevraagd, en daarna nog eens gevraagd, en toen had ik al twee bijen. Toen was het natuur.', {
     'Slim.': 'bij', 'Bijen in vier tegels?': 'bij' }],
    hond: ['blij', 'Het viooltje heeft het gehaald. De tijm niet. Al ruikt die hond nu heerlijk.', {
     'Arme tijm.': 'eindgeduld', 'Red je dat allemaal alleen?': 'buur' }],
    buur: ['blij', 'We doen het met de hele straat. Er hangt een gieter aan een haakje, en die gaat van deur tot deur.', {
     'Een gieter die logeert.': 'eindgieter',
      'En als iemand het vergeet?': ['eindgieter', 'Dan hangt er een klein kaartje aan. "Ik heb dorst." Zonder naam.'] }],
    bij: ['blij', 'Ze komen elke dag. Ik heb er een Truida genoemd. Het kan ook steeds een andere zijn.', {
     'Dan heten ze allemaal Truida.': 'eindbij', 'Vraag het haar.': ['eindbij', 'Ze gonsde iets. Ik denk: ja.'] }],
    eindtulp: ['blij', 'Dat is gemeen. … Ik ga het meteen doen. Hoorde je dat, roos?',
      { weerzien: 'Er zit een knop in! Eén knop! Die tulp hoefde niet eens te komen.' }],
    eindgeduld: ['blij', 'Dat leer je hier. Vier tegels is weinig, maar je kunt er wel een heel jaar naar kijken.',
      { weerzien: 'Het landgoed is uitgebreid. Eén tegel. We noemen het de buitenwijk.' }],
    eindgieter: ['blij', 'Op dinsdag is hij bij mij. Dan praat ik er een beetje tegen.',
      { weerzien: 'De gieter had griep. Een lek. Hij is geplakt, en hij wordt weer rondgebracht.' }],
    eindbij: ['blij', 'Zo doen we het. Truida, Truida en Truida. Dat maakt het zwaaien makkelijk.',
      { weerzien: "Vandaag waren er zes Truida's. Ik kwam handen tekort." }],
  }),

  gesprek('stad-klokken-in-bed',
    { over: 'delft', titel: "De klok slaat ook 's nachts", leeftijd: ['volwassen',
      'oud'], los: true, als: { plek: ['stad'], station: ['DT'] } }, {
    begin: ['blij', 'Weet je hoe ik weet dat ik niet geslapen heb? Ik kan het je op het kwartier precies vertellen.', {
     'De kerkklok?': 'klok', 'Lag je te piekeren?': 'pieker', 'Neem oordopjes.': 'dop' }],
    klok: ['blij', 'Elk kwartier een deuntje. Overdag is dat gezellig. Om kwart over drie is het een mening.', {
     'Went dat?': 'went', 'Welke mening dan?': 'mening' }],
    pieker: ['neutraal', 'Een beetje. Over een gesprek van twintig jaar geleden. Ik weet nu wat ik had moeten zeggen.', {
     'Wat dan?': 'gezegd', "Dat komt altijd 's nachts.": 'mening' }],
    dop: ['neutraal', 'Heb ik gedaan. Toen miste ik hem. Ik werd wakker van niks.', {
     'Van de stilte.': 'went', 'Dan hoor je bij elkaar.': 'eindsamen' }],
    went: ['blij', 'Zo erg zelfs dat ik op vakantie niet kan slapen. In een tentje, doodstil. Verschrikkelijk.', {
     'Neem hem op, voor onderweg.': 'eindopname', 'Dan blijf je lekker thuis.': 'eindsamen' }],
    mening: ['neutraal', 'Hij zegt: je bent er nog, hè? En dan zeg ik: ja. En dan slaan we het volgende kwartier over.', {
     'Dat klinkt niet eens naar.': 'eindsamen', 'Hij kan niet overslaan.': 'over' }],
    gezegd: ['blij', '"O ja joh?" Meer niet. Maar dan met één wenkbrauw. Het had alles veranderd.', {
     'Doe eens voor?': 'eindwenk',
      'Bel ze alsnog op.': ['eindwenk', 'Om kwart over drie. Dat is het beste tijdstip voor een wenkbrauw.'] }],
    over: ['verbaasd', 'Ik wel. Ik doe dan of ik hem niet hoor. Hij weet dat. Hij slaat dan iets zachter, denk ik.', {
     'Dat denk je maar.': 'eindopname', 'Dat hoop ik voor je.': 'eindsamen' }],
    eindsamen: ['blij', 'Ach ja. Er zijn mensen die alleen wakker liggen. Ik heb altijd nog een toren.',
      { weerzien: 'Vannacht was het half vijf. We hebben elkaar gegroet, de toren en ik.' }],
    eindopname: ['blij', 'Dat is het! Dan zet ik hem op mijn telefoon. Kan ik ook eens op de knop drukken.',
      { weerzien: 'Ik heb hem opgenomen. Nu slaat hij twee keer. Eén keer buiten, één keer in de la.' }],
    eindwenk: ['blij', 'O ja joh? … Zag je dat? Twintig jaar geoefend.', { weerzien: 'O ja joh? … Hij wordt steeds beter, vind je niet?' }],
  }),

  gesprek('stad-altijd-dezelfde-straat',
    { over: 'delft', titel: 'Tachtig jaar in dezelfde straat', leeftijd: ['oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Ik ben hier in de straat geboren. En kijk hoe ver ik gekomen ben: zes huizen.', {
     'Zes huizen in een heel leven!': 'zes', 'Wilde je nooit weg?': 'weg', 'Wie woont er nu in het eerste?': 'eerste' }],
    zes: ['blij', 'En één ervan was tijdelijk, dus eigenlijk vijf. We waren zo verhuisd. Met een kruiwagen.', {
     'Alles in een kruiwagen?': 'kruiwagen', 'Is er veel veranderd?': 'anders' }],
    weg: ['neutraal', 'Eén keer. Voor een meisje in Zwolle. Ik ben gaan kijken en zij wilde juist hiernaartoe.', {
     'En, kwam ze?': 'zwolle', 'Dat trof.': ['zwolle', 'Ja. We hebben er nog geld mee uitgespaard ook.'] }],
    eerste: ['blij', 'Drie studenten. Ze hebben een discobal in de kamer waar ik ben geboren. Dat vind ik toch wel gepast.', {
     'Weten ze dat?': 'weten', 'Is de rest van de straat ook zo veranderd?': 'anders' }],
    kruiwagen: ['blij', 'In twaalf keer. Mijn moeder erbovenop met de klok in haar armen, want die liep. Die moest blijven lopen.', {
     'Doet hij het nog?': 'eindklok', 'Dat had ik willen zien.': ['eindklok', 'Er is geen foto van. Wel een klok.'] }],
    anders: ['neutraal', 'De bakker is een kapper, de kapper is een fietsenmaker. Ik ga voor alles nog naar dezelfde deur.', {
     'En dan kom je met brood thuis?': 'eindkapper',
      'Mis je het?': ['weten', 'Soms. Vooral mijn geboortehuis. Daar wonen nu studenten.'] }],
    zwolle: ['blij', 'Ze kwam met een jurk en een pan. Die pan heb ik nog. Die jurk ook, trouwens.', {
     'En haar?': 'eindpan', 'Zes huizen, samen.': ['eindpan', 'Achtenvijftig jaar lang.'] }],
    weten: ['blij', 'Ik heb het verteld. Nu ben ik er elk jaar met mijn verjaardag. Dan mag ik de discobal aandoen.', {
     'Tachtig, onder een discobal!': ['eindbal', 'Met een hoedje op.'], 'Dat is mooier dan een lintje.': 'eindbal' }],
    eindklok: ['blij', 'Hij hangt bij mij. Hij loopt vijf minuten achter. Dat was die kruiwagen.',
      { weerzien: 'De klok loopt nu zes minuten achter. Ik loop zelf ook minder hard.' }],
    eindkapper: ['blij', 'Met een permanent, ja! Nou ja. Bijna. Ik heb wel om een halfje gevraagd.',
      { weerzien: 'Ik ben weer naar de bakker geweest. Het zit goed zo, van achteren?' }],
    eindpan: ['neutraal', 'Ze is er niet meer. Maar op zondag maak ik haar soep. Precies zoals zij hem maakte: te zout.',
      { weerzien: 'Zondag was hij weer te zout. Precies goed dus.' }],
    eindbal: ['blij', 'Ik kan het je aanraden. Je ziet er tachtig keer jonger uit.',
      { weerzien: 'Ze hebben de muziek zachter gezet toen ik kwam. Ik heb hem weer harder gezet.' }],
  }),

  gesprek('stad-buurtapp',
    { over: 'grappig', titel: 'Wat er in de buurtapp staat', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Mag ik iets vragen? Heb jij een schildpad gezien? Onze buurtapp ontploft.', {
     'Een schildpad?': 'schild', 'Hoe ver kan die zijn?': 'ver', 'Wat staat er in die app?': 'app' }],
    schild: ['blij', 'Ze heet Dolly. Ze is vanochtend vertrokken. We hadden allemaal het idee dat we tijd hadden.', {
     'En nu is ze weg?': 'ver', 'Hoe laat was dat?': 'app' }],
    ver: ['neutraal', 'Dat is de vraag. Eén buurman heeft het uitgerekend. Volgens hem is ze nog in de tuin of al in Rijswijk.', {
     'Dat is een ruime schatting.': 'schatting', 'Heb je onder de struiken gekeken?': 'struik' }],
    app: ['neutraal', '"Dolly is weg." Dan twintig hartjes. Dan iemand die vraagt of het glas al is opgehaald.', {
     'En heeft iemand gezocht?': 'struik', 'Zo gaat het altijd.': 'glas' }],
    schatting: ['blij', 'Hij werkt met raketten. Daar komt het minder nauw, zegt hij, want die maken geluid.', {
     'Dolly niet.': 'eindstil', 'Zoek dan in de tuin.': 'struik' }],
    struik: ['neutraal', 'Vier volwassenen op handen en knieën. Wij vonden een vork, twee tennisballen en een andere buurman.', {
     'Wat deed die daar?': 'buurman', 'Maar geen Dolly.': 'eindstil' }],
    glas: ['blij', 'Het glas was al opgehaald. Dat weten we nu ook. Van negen mensen.', {
     'En Dolly leest gewoon mee.': 'eindapp', 'Straks antwoordt Dolly zelf.': 'eindapp' }],
    buurman: ['blij', 'Die zocht al een uur. Hij zat niet eens in de app. Hij dacht dat wij Dolly waren.', {
     'Dat is een goede buurman.': 'eindbuur', "Vier Dolly's tegelijk.": ['eindbuur', 'Hij was even heel gelukkig.'] }],
    eindstil: ['blij', 'Dus als je iets heel langzaams ziet oversteken: roep niet te hard. Ze schrikt pas morgen.',
      { weerzien: 'Dolly is terecht! Ze zat achter de regenton. Ze was nooit weg. Wij wel.' }],
    eindapp: ['blij', 'Dat zou me niks verbazen. Iemand heeft ook "gezien" gestuurd. Zonder foto.',
      { weerzien: 'Er staat nu een bericht in de app van Dolly zelf. We weten nog niet wie dat doet.' }],
    eindbuur: ['blij', 'We hebben hem meteen toegevoegd. Hij stuurde: "Hallo." Dat was het liefste bericht van de dag.',
      { weerzien: 'De nieuwe buurman in de app stuurt elke avond een foto van zijn sla. Voor Dolly.' }],
  }),
];
