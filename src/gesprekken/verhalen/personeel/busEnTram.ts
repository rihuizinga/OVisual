import { gesprek } from '@/lib/gesprek/schrijf';

/** Bus- en tramchauffeurs, op de halte in hun pauze. */
export default [
  gesprek('rennen-naar-de-bus',
    { over: 'ov', rol: 'bus', titel: 'Wachten op wie nog komt aanrennen', als: { plek: ['buiten', 'perron'] } }, {
    begin: ['neutraal/koffie', 'Ik heb nog vier slokken. Praat dus maar snel, of heel gezellig.', {
     'Gezellig dan.': 'gezellig', 'Wacht je weleens op iemand die rent?': 'rent' }],
    gezellig: ['blij', 'Mooi. Dan neem ik kleine slokken. Waar zullen we over beginnen, jouw dag of mijn spiegel?', {
     'Je spiegel.': 'spiegel',
      'Mijn dag was wel goed.': ['rent', 'Fijn. Dan jij nu de luisteraar en ik de klager, dat verdeelt netjes.'] }],
    spiegel: ['neutraal',
      'Daar leef ik in. Ik zie alles wat ik net gemist heb. Iemand met een tas in de ene hand en een schoen in de andere.', {
     'En dan rijd je door?': 'rent', 'Een schoen?': 'schoen' }],
    schoen: ['blij', 'Verloren op het zebrapad. Hij koos eerst de bus en toen de schoen, en toen weer de bus.',
      'Ik heb de deur opengedaan en gezegd: haal hem maar.', { 'Wat zei de bus?': 'bus', 'Aardig.': 'bus' }],
    rent: ['neutraal', 'Dat is het moeilijkste van het vak. Wacht ik op jou, dan mist er bij het station iemand een trein.',
      'Die zie ik dan niet. Maar die is er wel.', { 'Dus je rijdt weg.': 'weg', 'Hoe kies je dan?': 'kies' }],
    weg: ['verdrietig', 'Soms. En dan zie ik je mond bewegen in mijn spiegel. Ik kan liplezen inmiddels. Vooral de korte woorden.', {
     'Dat hoor je liever niet.': 'eindlip', 'En als je wél wacht?': 'bus' }],
    kies: ['blij', 'Als je zwaait, wacht ik. Als je scheldt, ook, maar korter. En als je een taart draagt, dan zet ik de motor uit.', {
     'Dat is een duidelijke regel.': 'eindtaart', 'Wat vindt de rest van de bus?': 'bus' }],
    bus: ['blij',
      'Die gaat meedoen! Eerst zuchten ze. En dan zegt er een: hij is er bijna. En dan zit de hele bus voor een vreemde te duimen.', {
     'Dat gevoel ken ik.': 'eindduim', 'En als hij het niet haalt?': 'eindniet' }],
    eindlip: ['neutraal', 'Ach. Morgen stappen ze weer in, en dan zeg ik goedemorgen. Extra vriendelijk. Dat is mijn wraak.',
      { weerzien: 'Hé. Ik las gisteren een nieuw woord, in mijn spiegel. Ik heb het thuis moeten opzoeken.' }],
    eindtaart: ['blij', 'Je kunt een taart niet rennen. Dat is natuurkunde. … Zo, slok vier. Daar ga ik. Hou je veters vast.',
      { weerzien: 'Er kwam iemand met een taart. Motor uit, deur open. En toen moest die mevrouw helemaal niet mee! Ze woonde daar.' }],
    eindduim: ['neutraal', 'Het zijn de beste ritten. Daarna praten ze met elkaar, tot de volgende halte. Daarna is het weer telefoon.',
      { weerzien: 'Gisteren haalde er een het niet. En toen riep de hele bus: wachten! Dus ja. Wat kon ik doen?' }],
    eindniet: ['neutraal',
      "Dan zeggen ze met zijn allen: ah. Eén geluid, veertig mensen. Zo'n zachte. Die gun ik hem eigenlijk ook te horen.",
      { weerzien: 'Ik heb weer kleine slokken. Kom erbij. Heb je je schoenen aan? Allebei?' }],
  }),

  gesprek('laatste-rit-bus', { over: 'ov', rol: 'bus', titel: 'De laatste rit van de avond', als: { uur: [20, 2] } }, {
    begin: ['neutraal',
      'Weet je wie er in de laatste bus zitten? Mensen die net iets hebben meegemaakt, en mensen die net niks hebben meegemaakt.', {
     'Welke van de twee zijn leuker?': 'leuker', 'Bij welke hoor ik?': 'jij' }],
    jij: ['blij', 'Tja. Je jas is dicht, je blik is open. Je hebt iets meegemaakt en je weet nog niet of je het gaat vertellen.', {
     'Dat klopt eigenlijk best.': 'eindjij', 'Vertel jij eerst eens wat.': 'leuker' }],
    leuker: ['neutraal',
      'Die van niks. Die van iets zitten nog op dat feest. Maar iemand die voor niks heeft gewacht, die gaat voorin zitten, bij mij.', {
     'En dan praten ze?': 'voorin', 'Voor niks gewacht?': 'gewacht' }],
    gewacht: ['verdrietig',
      'Een jongen in een net overhemd. Drie uur in een restaurant gezeten, naast een leeg bord. Hij had het brood meegenomen.', {
     'Ach.': 'ach', 'Heeft hij het je verteld?': 'brood',
      'En zij?': ['brood', 'Nooit meer iets van gehoord. Hij keek nog wel elke halte.'] }],
    voorin: ['neutraal', 'Omdat ik niet kan kijken. Ik moet op de weg letten. Mensen vertellen veel meer aan een achterhoofd.', {
     'Dat snap ik wel.': 'hoofd', 'Wie is je bijgebleven?': 'gewacht' }],
    hoofd: ['blij',
      'Mijn vrouw zegt dat ik een betrouwbaar achterhoofd heb. Twintig jaar getrouwd, en dat is wat ze op mijn kaart schreef.', {
     'Een prachtig compliment.': 'eindkaart', 'Draai je je nooit om?': 'omdraai' }],
    brood: ['neutraal', 'We hebben het samen opgegeten, op het eindpunt, met de lampen al uit. Goed brood. Met van die korrels.', {
     'Dat is ook een etentje.': 'eindetentje', 'Wat zei hij toen hij wegging?': 'eindzei' }],
    omdraai: ['neutraal',
      'Bij de laatste halte. Dan mag het. Dan zeg ik: kom goed thuis. En dan kijk ik ze wel aan, want dat moet je aankijken.', {
     'Kom goed thuis.': 'eindthuis', 'En jij, wie zegt het tegen jou?': 'eindwie' }],
    eindjij: ['neutraal', 'Hoeft niet, hoor. Ik zit vooraan. Als je er klaar voor bent, dan heb je mijn achterhoofd.',
      { weerzien: 'Daar ben je. Jas open vandaag. Dan is het verteld, denk ik, of het is over.' }],
    eindkaart: ['blij', 'Hij hangt in de bus. Boven de zonneklep. Zodat ik het weet, als ik het even niet weet.',
      { weerzien: 'Mijn vrouw is laatst meegereden. Ze ging achterin zitten. Om te kijken, zei ze. Naar mijn achterhoofd.' }],
    eindetentje: ['neutraal', 'Zo zag ik het ook. Hij had er tenslotte het overhemd voor aan.',
      { weerzien: 'Die jongen met het brood stapte weer in. Met iemand. Ze gingen achterin zitten. Zo hoort het.' }],
    eindzei: ['blij',
      'Hij zei: volgende keer vraag ik gewoon eerst of ze van brood houdt. En hij lachte. Een beetje scheef, maar hij lachte.',
      { weerzien: 'Er lag een zakje brood op mijn stoel, laatst. Met korrels. Ik weet wel van wie.' }],
    eindthuis: ['blij', '… Dank je. Zie je, dat doet dus iets. Ook overdag. Ook op een halte.',
      { weerzien: 'Je zei: kom goed thuis. Dat is gelukt. Bij jou ook, zo te zien.' }],
    eindwie: ['neutraal', 'De poort van de garage. Die piept twee keer. Ik zeg dan: ja, ja, jij ook.',
      { weerzien: 'Ze hebben die poort geolied. Doodstil. Ik moet er nog aan wennen. Zeg jij het maar een keer.' }],
    ach: ['neutraal',
      'Ja. Ik zag hem in mijn spiegel. Hij hield dat brood op zijn schoot met twee handen, alsof het zou schrikken bij een bocht.', {
     'Reed je extra voorzichtig?': 'bocht', 'Wat heb je met dat brood gedaan?': 'brood' }],
    bocht: ['neutraal', 'Als over eieren. We waren drie minuten later op het eindpunt.',
      'Dat heb ik zo ingevuld: broodvervoer. Er heeft nooit iemand naar gevraagd.', {
     'Dat is mooi rijden.': 'eindbrood', 'En bleef hij zitten?': 'brood' }],
    eindbrood: ['neutraal', 'Ach. Er zit altijd wel iemand in met iets wat breekbaar is. Meestal zie je het alleen niet.',
      { weerzien:
        'Er zat gisteren een vrouw met een taartdoos op schoot. Ik heb iedere drempel een hand gegeven. Broodvervoer, klasse twee.' }],
  }),

  gesprek('tram-wijkt-niet', { over: 'ov', rol: 'tram', titel: 'Een tram kan niet uitwijken', als: { plek: ['buiten', 'perron'] } }, {
    begin: ['blij', 'Raad eens hoe vaak ik vandaag gebeld heb. Met de bel, bedoel ik. Ting.', {
     'Vijftig keer.': 'raad', 'Tien keer.': 'raad', 'Op wie bel je?': 'wie' }],
    raad: ['neutraal', 'Ik ben bij honderd gestopt met tellen. Dat was op de markt. Daar wonen de mensen die niet omkijken.', {
     'Wat doen ze dan?': 'wie', 'Waarom niet gewoon remmen?': 'rem' }],
    wie: ['blij',
      'Oordopjes, bakfietsen, verliefde mensen. Die laatste zijn het ergst. Die hebben niks in hun oren, die horen gewoon niks.', {
     'En dan rem je?': 'rem', 'Krijg je ooit iets terug?': 'terug' }],
    rem: ['neutraal',
      'Tuurlijk. Maar dan sta ik niet meteen stil. Dat gaat over tijd, en over mijn hart. En ik kan niet even opzij. Er is geen opzij.', {
     'Dat vergeet je, op de fiets.': 'opzij', 'Ben je weleens geschrokken?': 'schrik' }],
    opzij: ['neutraal', 'Mijn broer zegt: dat past bij je. Ik ben nooit een man van omwegen geweest. Rechtdoor, en bellen als er iets is.',
      { 'Is dat lastig, thuis?': 'thuis', 'En als er écht iets is?': 'schrik' }],
    schrik: ['verdrietig',
      'Eén keer. Een jochie achter een bal aan. Ik stond stil op dit stukje. En hij pakte die bal en zei: sorry meneer tram.', {
     'Meneer tram!': 'eindmeneer', 'En jij?': 'trillen' }],
    trillen: ['neutraal', 'Ik heb gezegd dat er een storing was. Vijf minuten. Er was geen storing. Ik kon mijn handen niet stil krijgen.',
      { 'Dat was ook een storing.': 'eindstoring', 'Heb je het iemand verteld?': 'eindverteld' }],
    terug: ['blij', 'Een oude dame belt terug. Echt! Ze heeft een fietsbel op haar rollator.',
      'Ik ting, zij ting. En dan rijd ik glimlachend de bocht door.', {
     'Een gesprek in twee woorden.': 'eindting', 'Ken je haar?': 'eindrollator' }],
    thuis: ['neutraal', 'Mijn dochter wilde stoppen met vioolles. Ik hield aan. Ik belde, zeg maar.',
      'En toen dacht ik: ze staat gewoon op de rails, ik moet remmen.', {
     'En heb je geremd?': 'eindviool', 'Moeilijk, hoor.': 'eindviool2' }],
    eindmeneer: ['neutraal',
      'Zo heeft nog nooit iemand me aangesproken. Ik heb dag gezegd, en verder gereden, héél langzaam. Tot de remise.',
      { weerzien: 'Meneer Tram, zo noemen ze me nu op het werk. Het staat op mijn kastje. Ik doe alsof ik het erg vind.' }],
    eindstoring: ['neutraal', 'Ja. Aan de bestuurder. Dat mag je best omroepen eigenlijk. Dat zou veel schelen.',
      { weerzien: 'Er was een storing, vorige week. Een echte. Ik was bijna blij, dat het de tram was en niet ik.' }],
    eindverteld: ['blij', 'Nu dus. Aan jou. Het is vier jaar geleden. Goh. … Ting.',
      { weerzien: 'Ik heb het nu ook thuis verteld, van dat jochie. Het scheelde. Mijn vrouw keek mij aan van: vier jaar?' }],
    eindting: ['blij', 'Meer dan sommige huwelijken. Let maar op, in de bocht bij de kerk. Ting.',
      { weerzien: 'Ting! … Jij hebt geen bel, hè. Neem er eens een. Je mist een hoop gesprekken.' }],
    eindrollator: ['neutraal', 'Nee, we hebben elkaar nog nooit gesproken. Ik weet alleen dat ze op woensdag vis haalt.',
      { weerzien: 'De dame met de bel heeft de tram genomen! Binnen belde ze ook. Ik belde terug. Niemand begreep iets.' }],
    eindviool: ['blij', 'Net op tijd. Ze speelt nu bas, in een band, met de deur dicht. En heel eerlijk: beter.',
      { weerzien: 'Mijn dochter had een optreden. Ik mocht komen, achterin. Ik heb niet gebeld.' }],
    eindviool2: ['neutraal',
      'Heel moeilijk. Je hebt zelf alle stroom en dan moet je hem loslaten. Zo, daar is mijn collega, die wil zitten.',
      { weerzien:
        'Ze heeft de viool zelf weer opgepakt. Na drie maanden. Ik heb gedaan of ik het niet hoorde. In de keuken. Met tranen.' }],
  }),
];
