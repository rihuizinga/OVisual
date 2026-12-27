import { gesprek } from '@/lib/gesprek/schrijf';

/** Over steden waar mensen vandaan komen, naartoe willen of niet meer weg te krijgen zijn. */
export default [
  gesprek('heimwee-groningen',
    { over: 'steden', titel: 'Heimwee naar Groningen', leeftijd: ['jong', 'volwassen'], aard: ['nuchter', 'kortaf', 'grappig'] }, {
    begin: ['neutraal', 'Moi.', { 'Moi?': 'moi', 'Hallo.': 'moi', 'Groningen, zeker?': 'raak' }],
    raak: ['blij', 'Kijk. Jij bent een van de goeden. Hier denken ze meestal dat ik moe zeg.', {
     'Ben je hier op bezoek?': 'verhuisd', 'Wat mis je het meest?': 'mis' }],
    moi: ['neutraal', 'Dat is hallo. En dag. En: gaat het goed. En: ik heb je gezien, maar ik ben even bezig. Heel handig.', {
     'Eén woord voor alles?': 'raak', 'Kom je uit Groningen?': 'verhuisd' }],
    verhuisd: ['neutraal', 'Vier maanden hier nu. Voor het werk. Iedereen is aardig, hoor. Maar ze zeggen er zo veel woorden bij.', {
     'Sorry. Ik zal kort zijn.': 'kort', 'Wat mis je?': 'mis' }],
    kort: ['blij', '…', '… Ja. Zo. Heerlijk.', { '…': 'eindstil', 'Oké, ik hou het niet vol. Wat mis je?': 'mis' }],
    mis: ['neutraal', 'De toren. Als ik die zag, wist ik weer waar ik was. En de lucht. Er is daar gewoon meer van.', {
     'Ga je vaak terug?': 'terug', 'En eten?': 'eierbal' }],
    eierbal: ['blij',
      'Een eierbal! Zoals mijn oom ze maakt: ei, ragout, en dan het vet in. Leg dat hier maar eens uit. Ze belden bijna iemand.', {
     'Dat klinkt… stevig.': ['eindei', 'Stevig is het juiste woord. Je hoeft daarna niks meer. Een dag lang.'],
      'Ik wil er een proberen.': 'eindei' }],
    terug: ['neutraal', 'Elke maand. Mijn vader haalt me op bij het station. Hij zegt: zo. Ik zeg: ja. En dan zijn we allebei blij.', {
     'Dat is misschien wel een heel gesprek.': 'zo',
      'Heb je het hem weleens gezegd?': ['zo', 'Gezegd? Wat, dat het fijn is? Nee joh. Hij zou de auto aan de kant zetten.'] }],
    zo: ['neutraal', 'Vorige keer, bij het afscheid, zei hij: het is wel stil, zo. Dat is bij ons ongeveer een opera.', {
     'En wat zei jij?': 'eindvader', 'Bel hem vanavond.': 'eindbelpa' }],
    eindstil: ['blij', '… Moi.', { weerzien: 'Moi. … Goed gesprek was dat, de vorige keer.' }],
    eindei: ['blij', 'Goed. Dan weet je wat je te doen staat. Het is wel een eind. Maar het ei wacht.',
      { weerzien: 'Al een eierbal gehad? Nee? Moi dan.' }],
    eindvader: ['neutraal', 'Ik zei: tot over een maand dan. Maar ik heb hem in de trein nog gebeld. Over niks. Drie kwartier.',
      { weerzien: 'Mijn vader komt logeren. Hij wil weten of je hier ook gewoon kunt lopen. Ik heb gezegd: het gaat.' }],
    eindbelpa: ['neutraal', 'Vanavond. Maar waarover dan? … Ik zeg wel dat er iets met mijn ketel is. Dan praat hij wel een halfuur.',
      { weerzien: 'Ik heb hem gebeld over mijn ketel. Hij kwam. Dat hele eind, met een sleutel. Er was niks met de ketel. Hij wist het.' }],
  }),

  gesprek('huis-op-zijn-punt',
    { over: 'steden', titel: 'Wonen in een huis op zijn punt', leeftijd: ['volwassen',
      'oud'], aard: ['uitbundig', 'grappig', 'nuchter'] }, {
    begin: ['blij', 'Heb jij rechte muren thuis? Ik vraag het uit jaloezie.', {
     'Ja, vier per kamer.': 'recht', 'Jij niet dan?': 'kubus', 'Eén staat een beetje schuin.': 'recht' }],
    recht: ['blij', 'Ach, wat een luxe. Dan kun je zomaar een kast neerzetten. Gewoon een kast! Tegen een muur!', {
     'Waar woon jij dan?': 'kubus', 'In een tent?': 'tent' }],
    kubus: ['neutraal',
      'In een huis op zijn punt. Een kubus, maar dan gekanteld. Alle buitenmuren hellen. Een schilderij hangt niet, het bungelt.', {
     'Hoe zet je daar meubels neer?': 'meubels', 'Komen er veel mensen kijken?': 'toerist', 'Wen je eraan?': 'wennen' }],
    meubels: ['neutraal', 'Op maat. Of in het midden, als een eiland. Mijn moeder kwam met een wandklok. We hebben haar koffie gegeven.', {
     'En de klok?': 'klok', 'Stoot je weleens je hoofd?': 'wennen' }],
    klok: ['blij', 'Die ligt nu op tafel. Plat. Je moet er even boven gaan hangen, en dan zie je hoe laat het is.', {
     'Dat is de beste klok van de straat.': ['eindklok', 'De enige waar je bij moet gaan liggen.'], 'Weet je moeder dat?': 'eindmoeder' }],
    toerist: ['neutraal',
      'De hele dag. Ik deed een keer in badjas de gordijnen open en er stonden veertig mensen met een paraplu en een gids. Ze klapten.', {
     'Wat deed je toen?': 'buiging', 'Dat zou ik niet trekken.': 'wennen' }],
    buiging: ['blij', 'Een buiging. Wat moet je anders? Nu hoor ik gidsen zeggen: en soms, als u geluk heeft…', {
     'Je bent een attractie geworden.': 'eindjas', 'Vraag entree.': ['eindjas', 'Een euro per zwaai. Daar wordt thuis al aan gerekend.'] }],
    wennen: ['neutraal', 'De eerste week heb ik zeven bulten gehad. Nu loop ik bij anderen thuis ook een beetje gebukt. Uit beleefdheid.', {
     'Waarom blijf je er dan?': 'waarom', 'Dan herken je elkaar op straat.': 'eindbult' }],
    waarom: ['neutraal',
      'Omdat het raam bovenin de lucht binnenlaat, en ik daar lig te lezen als het regent. Dan kan een rechte muur mij niks schelen.', {
     'Nu ben ík jaloers.': 'eindjaloers', 'Dat is een goed antwoord.': 'eindraam' }],
    eindklok: ['blij', 'Zij denkt dat hij in de slaapkamer hangt. Hou je mond als je haar tegenkomt.',
      { weerzien: 'Mijn moeder heeft de klok gezien. Ze keek er een tijd naar en zei: praktisch.' }],
    eindjas: ['blij', 'Mijn dochter wil bordjes verkopen. Met mij erop, in badjas. Ik heb nog niet definitief nee gezegd.',
      { weerzien: 'Er staat nu een foto van mij in een Japanse reisgids. In badjas. Blauwe, gelukkig, niet die oude.' }],
    eindbult: ['blij', 'Ha, ja! Wij buren knikken heel voorzichtig naar elkaar.',
      { weerzien: 'Nieuwe bult. Gang, dinsdag. Je leert het nooit helemaal.' }],
    eindraam: ['neutraal', 'Kom maar eens kijken. En kijk dan omhoog, niet naar de muren.',
      { weerzien: 'Het heeft het hele weekend geregend en ik heb twee boeken uit. Dat is mijn nieuws.' }],
    eindmoeder: ['blij', 'Nog niet. Als ze komt, leg ik er een krant overheen. Dan zit ze een hele middag naast iets dat tikt.',
      { weerzien: 'Mijn moeder pakte die krant op, om hem te lezen. Ze keek naar de tafel en zei alleen: goh, al vier uur.' }],
    eindjaloers: ['blij', 'Jij jaloers? Morgen stofzuig ik weer onder een muur door. Op mijn knieën. Denk daar maar aan, dan zakt het.',
      { weerzien: 'Ik heb een kast gekocht. Met rechte hoeken. Hij staat midden in de kamer. Net een museum.' }],
    tent: ['blij', 'Bijna! Een tent staat rechter. En een tent mag je opvouwen als je er genoeg van hebt.',
      'Dat heb ik mijn huis ook weleens voorgesteld.', { 'Wat zei het huis?': 'zei', 'Wat voor huis is het dan?': 'kubus' }],
    zei: ['blij', 'Krak. Het zegt altijd krak. Bij warm weer zegt het krak-krak.',
      'Mijn vriend zegt dat het de planken zijn. Die heeft geen gevoel voor gesprek.', {
     'Hoe woon je dan precies?': 'kubus', 'Wen je aan een huis dat praat?': 'wennen' }],
  }),

  gesprek('toren-beklimmen',
    { over: 'steden', titel: 'Werken op een hoge toren', leeftijd: ['volwassen', 'jong'], aard: ['nuchter', 'vriendelijk', 'dromerig'] }, {
    begin: ['neutraal', 'Mijn knieën kunnen tellen. Ze houden op bij driehonderdtwaalf.', {
     'Is dat een trap?': 'trap', 'Wat hebben die knieën gedaan?': 'trap', 'Mijn knieën houden op bij twaalf.': 'twaalf' }],
    twaalf: ['blij', 'Dan ben je er nog niet. Dan ben je net bij de kaartjescontrole.', { 'Waarvan?': 'trap', 'Is er geen lift?': 'lift' }],
    trap: ['neutraal',
      'Een kerktoren. Een hoge. Ik breng groepen naar boven, en ook weer naar beneden. Dat laatste vergeten ze te bedanken.', {
     'Hoe vaak per dag?': 'vaak', 'Is er geen lift?': 'lift', 'Wat zie je boven?': 'boven' }],
    lift: ['neutraal', 'Dat vragen ze altijd op trede tachtig. Ik zeg dan: jazeker.',
      'En dan wijs ik naar hun benen. Flauw, maar ze moeten even boos zijn, dan klimmen ze door.', {
     'Dat is slim.': 'vaak', 'Haakt er weleens iemand af?': 'afhaken' }],
    vaak: ['neutraal', 'Drie keer, op een drukke dag. Ik heb kuiten als een wielrenner en verder niks van een wielrenner.', {
     'Haakt er weleens iemand af?': 'afhaken', 'Is het nog steeds mooi boven?': 'boven' }],
    afhaken: ['neutraal',
      'Een vrouw, halverwege. Hoogtevrees. Ze zei: laat mij maar. Toen ben ik bij haar gaan zitten, en vertelde ik over de grote storm.', {
     'Wat gebeurde er toen?': 'storm', 'Heeft ze het gehaald?': 'gehaald' }],
    storm: ['neutraal',
      'Eeuwen terug, zeg ik altijd met een diepe stem. Alles lag plat, bomen, daken, hekken. En die toren deed of hij niks merkte.', {
     'En dat hielp tegen hoogtevrees?': 'gehaald', 'De toren bleef dus staan.': 'gehaald' }],
    gehaald: ['blij', 'Ze dacht even na. Toen zei ze: dus dit ding heeft ergere dingen gezien dan mij. En ze liep zo naar boven.', {
     'Wat een vrouw.': 'eindvrouw', 'Dat ga ik ook zeggen als ik bang ben.': 'eindbang' }],
    boven: ['blij', 'Daken, tot je niet meer weet hoe het daar heet. Maar mensen zoeken altijd eerst hun eigen fiets. Daarna pas de rest.',
      { 'Dat zou ik ook doen.': 'eindfiets', 'En jij?': 'eindhuis' }],
    eindvrouw: ['blij', 'Ze heeft boven een kwartier niks gezegd. Dat is de mooiste fooi die er is.',
      { weerzien: 'De toren staat er nog. Mijn knieën ook, ongeveer. Goed je weer te zien.' }],
    eindfiets: ['blij', 'Eén man vond de zijne. Er stond net iemand het slot door te knippen. Driehonderdtwaalf treden is dan heel lang.',
      { weerzien: 'Zet je fiets altijd op slot. Dat zeg ik nu ook boven, als onderdeel van de geschiedenis.' }],
    eindhuis: ['neutraal', 'Ik kijk naar ons balkon. Als er een rode handdoek hangt, moet ik brood meenemen.',
      { weerzien: 'Rode handdoek vandaag. Dus ik kan niet lang blijven staan. Brood.' }],
    eindbang: ['neutraal', 'Doe dat. En het geldt voor iedereen, hè. Die toren denkt: weer een. En toen stond hij er nog.',
      { weerzien:
        'Er was een meneer die halverwege stopte. Ik zei jouw zin. Dit ding heeft ergere dingen gezien dan jou. Hij kwam boven.' }],
  }),

  gesprek('vlaai',
    { over: 'steden', titel: 'Een vlaai uit Maastricht', leeftijd: ['volwassen',
      'oud'], aard: ['vriendelijk', 'uitbundig', 'nuchter'], als: { heeft: 'tas' } }, {
    begin: ['blij', 'Dag jong. Er zit een vlaai in deze tas. Kun jij daar zeven uur op passen? Nee hè. Ik ook niet. Er is al een stuk uit.',
      { 'Wat voor vlaai?': 'soort', 'Voor wie was hij bedoeld?': 'voorwie', 'Zeven uur? Waar kom je vandaan?': 'waar' }],
    waar: ['neutraal', 'Maastricht. Nou ja, een dorp erboven, maar dat kent niemand, dus zeg ik altijd Maastricht. Dan knikken ze.', {
     'En die vlaai is een cadeau?': 'voorwie', 'Wat voor vlaai is het?': 'soort' }],
    soort: ['blij', 'Kruisbes met schuim. Mijn zus zegt: kersen. Maar iedereen kan met kersen aankomen.', {
     'Er is ruzie over.': 'zus', 'Voor wie is hij?': 'voorwie' }],
    voorwie: ['neutraal', 'Voor de nieuwe buren van mijn dochter. Ze is verhuisd, naar boven de rivieren. Ze kent er geen mens.', {
     'En dan stuurt ze jou eropaf?': 'dochter', 'Een vlaai met een hap eruit.': 'hap' }],
    zus: ['blij', 'Dertig jaar al. Met Kerst staan er twee vlaaien op tafel en iedereen moet kiezen. Mijn man eet van allebei, de lafaard.',
      { 'Die man is wijs.': 'eindman', 'En voor wie is deze?': 'voorwie' }],
    dochter: ['neutraal',
      'Zij weet van niks. Ze zegt: mam, hier bel je niet zomaar aan. Dan stuur je eerst een bericht. Een bericht! Voor een vlaai!', {
     'Dat is hier wel een beetje zo.': 'aanbellen',
      'Gewoon aanbellen.': ['aanbellen', 'Dat zei mijn moeder altijd. Die kwam gewoon achterom, die riep al in de gang.'] }],
    aanbellen: ['verbaasd', 'En als ze dan de deur niet opendoen? Dan sta ik daar. Met schuim.', {
     'Dan bel je bij de volgende aan.': 'eindvolgende',
      'Schuim opent alle deuren.': ['eindbel', 'Dat ga ik mijn dochter vertellen. Dat stond niet in haar bericht.'] }],
    hap: ['blij', 'Dat stuk heb ik weggegeven. Aan een jongen die zat te huilen boven zijn telefoon.',
      'Hij at het op en zei niks. En toen: is dit kruisbes?', {
     'Dat was een goed gebruik van vlaai.': 'jongen', 'En nu klopt de vorm niet meer.': 'eindvorm' }],
    jongen: ['neutraal', 'Ik heb hem niet gevraagd wat er was. Je moet soms gewoon een servetje geven en naar buiten kijken.', {
     'Dat had hij nodig.': 'eindjong', 'Jij komt wel binnen bij die buren.': 'eindbel' }],
    eindman: ['blij', 'Hij is vooral dik. Maar vooruit, wijs ook. Ik zal het hem zeggen, dan krijg ik een week geen commentaar.',
      { weerzien: 'Mijn zus heeft dit jaar kruisbes gemaakt. Ze zei niks. Ik zei niks. Mijn man huilde bijna.' }],
    eindbel: ['blij', 'Zo gaan we het doen. En anders eet ik hem op de stoep op, dan komen ze vanzelf kijken.',
      { weerzien: 'Ze deden open! Het zijn mensen uit Zeeland. Zij zitten daar ook te wachten tot er iemand aanbelt.' }],
    eindvorm: ['blij', 'Dan zeg ik dat het zo hoort. Limburgs gebruik. Eén stuk voor onderweg. Vanaf nu is dat traditie.',
      { weerzien: 'De nieuwe traditie slaat aan. Mijn dochter brengt nu zelf vlaaien rond met een hap eruit.' }],
    eindjong: ['neutraal', 'Ja. En toen hij uitstapte, gaf hij het servetje terug. Netjes gevouwen. Lief hè.',
      { weerzien: 'Ik heb altijd een servetje bij me nu. Je weet nooit. Wil jij er een?' }],
    eindvolgende: ['verdrietig',
      'En de volgende. En dan ben ik de hele straat door, en dan ken ik iedereen van een halve deur. Thuis was dat anders.',
      { weerzien: 'De eerste drie deden niet open. De vierde wel. Een jongen met natte haren. Hij at staand, in de gang, twee punten.' }],
  }),

  gesprek('engeltje-bellen',
    { over: 'steden', titel: 'Het engeltje met de telefoon', leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['grappig', 'vriendelijk', 'dromerig'] }, {
    begin: ['blij', 'Als jij één keer een engel kon bellen, wat zou je dan vragen? Denk goed na, het is een duur nummer.', {
     'Of het goed gaat, daarboven.': 'vraag', 'Hoe kom je hierbij?': 'beeld', 'Of ik het juiste doe.': 'vraag' }],
    vraag: ['neutraal', 'Mooi. De meesten vragen de uitslag van iets. Ik ken er namelijk een met een mobiele telefoon. Van steen.', {
     'Waar dan?': 'beeld', 'En wie heeft jou gebeld?': 'opgebeld' }],
    beeld: ['neutraal',
      'Aan een oude kerk. Er moesten nieuwe beelden komen, en toen kreeg er eentje een telefoon. Ik moest drie keer kijken.', {
     'Vonden ze dat goed bij de kerk?': 'kerk', 'Ga je daarheen?': 'opzoek' }],
    kerk: ['neutraal', 'Er zit maar één knop op, heb ik bedacht. Rechtstreeks naar boven. Daar kun je lastig tegen zijn.', {
     'Slim bedacht.': 'opzoek', 'En, wat zou jij zeggen?': 'opgebeld' }],
    opzoek: ['blij', 'Ik ga er elk jaar kijken, met een zakje chocoladebollen voor mezelf.',
      'Je moet er wel een verrekijker voor meenemen. Voor de engel.', { 'Waarom elk jaar?': 'opgebeld', 'Vertel over die bollen.': 'bol' }],
    bol: ['blij', "Zo'n bol met slagroom eet je niet netjes. Dat is de eerste regel. Room op je neus is geen ongeluk, dat is het bewijs.", {
     'Hoe eet jij hem?': 'eindbol',
      'Wat is de tweede regel?': ['eindbol', 'De tweede: niet praten tot hij op is. Dus luister nu goed, want zo doe ik het.'] }],
    opgebeld: ['neutraal',
      'Mijn broer. Die belde me elke zondag. Om vijf uur, dan kon hij het voetbal niet aanzien. Dat is nu twee jaar niet meer gebeurd.', {
     'En dan ga je naar die engel.': 'eindmoment',
      'Wat zou je hem vertellen?': ['zondag', 'Dat vraag ik me elke keer af, op de fiets. En dan sta ik er en dan zeg ik gewoon hoi.'] }],
    zondag: ['neutraal', 'Ik sta daar een minuut of vijf. Ik zeg in gedachten hoe het staat. Meestal verliezen ze nog steeds.', {
     'Dan is er in elk geval niks veranderd.': 'eindnul', 'Hij neemt vast op.': 'eindneem' }],
    eindbol: ['neutraal', 'Ondersteboven. Dan zit de chocola onderop en heb je grip. Het heeft me jaren gekost om daarachter te komen.',
      { weerzien: 'Heb je het al geprobeerd, ondersteboven? Je hebt nog wat slagroom. Nee, andere kant.' }],
    eindnul: ['blij', 'Ha! Precies wat hij zou zeggen. Precies zo, op die toon. Dank je.',
      { weerzien: 'Ze hebben gewonnen, zondag. Eén keer. Ik ben meteen naar de engel gereden om het te melden.' }],
    eindneem: ['neutraal', 'Ja. Hij laat hem eerst vier keer overgaan. Dat deed hij altijd, dan leek hij drukker.',
      { weerzien: 'Ik was er weer, bij de engel. Je krijgt de groeten. Dat neem ik tenminste aan.' }],
    eindmoment: ['neutraal', 'Ja. En dan eet ik een bol. Dat deden wij ook altijd. Je moet het zware niet zonder slagroom doen.',
      { weerzien:
        'Er stond laatst iemand naast me, bij die engel. We zeiden niks. Toen vroeg ze: wie heeft u? Dat vond ik een mooie vraag.' }],
  }),
];
