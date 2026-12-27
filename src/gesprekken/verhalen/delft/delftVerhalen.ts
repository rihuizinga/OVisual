import { gesprek } from '@/lib/gesprek/schrijf';

/** Oude verhalen bij de kerken, het stadhuis en het vroegere station van Delft. Elk gesprek kan alleen als je dat gebouw ziet. */
export default [
  gesprek('delft-hond-van-de-prins',
    { over: 'delft', titel: 'De hond die in de kerk ligt', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'], bij: 'nieuweKerk' } }, {
    begin: ['blij', 'Ik ga altijd even naar die kerk voor de hond. Hij ligt daar bij Willem van Oranje. Bij zijn voeten.', {
     'Een echte hond?': 'echt', 'Waarom een hond?': 'waarom', 'Mogen honden naar binnen?': 'binnen' }],
    echt: ['neutraal',
      'Van marmer. Maar ze zeggen dat hij echt heeft bestaan. En dat hij het zonder zijn baas nog maar drie dagen volhield.', {
     'Och.': 'trouw', 'Is dat waar?': 'waar' }],
    waarom: ['neutraal',
      'Ze hadden daar van alles neer kunnen leggen. Een zwaard. Een kroon. En iemand zei: nee, de hond. Die heeft het begrepen.', {
     'Dat vind ik ook.': 'trouw', 'Ik zou een kat kiezen.': 'kat' }],
    binnen: ['blij', 'Deze wel. Hij is de enige die mag blijven slapen. Vierhonderd jaar al, en nooit op iets geknaagd.', {
     'Brave hond.': 'trouw', 'Dat weet je niet zeker.': 'waar' }],
    trouw: ['verdrietig', 'Ja. Bij ons thuis kijkt de hond niet eens op als ik binnenkom. Pas als ik de koelkast opendoe.', {
     'Dan houdt hij van de kaas.': 'kaas', 'Toch zou hij je missen.': 'missen' }],
    waar: ['neutraal',
      'Het is een oud verhaal. Daar slijt altijd iets af, en er groeit altijd iets aan. Maar die hond ligt er. Dat is zeker.', {
     'En dat is genoeg.': 'eindgenoeg', 'Waar zou hij van dromen?': 'eindslaap' }],
    kat: ['blij', 'Een kat was na een dag gaan verhuizen. Naar een andere prins. Met een warmere kachel.', {
     'Dat is ook eerlijk.': ['eindkat', 'Heel eerlijk. Dat moet je ze nageven.'], 'Ze zou het graf in beslag nemen.': 'eindkat' }],
    kaas: ['blij', 'Dan word ik later afgebeeld met een koelkast aan mijn voeten. En hij ernaast. En hij kijkt naar de koelkast.', {
     'Van marmer.': 'eindkoel', 'Met een lampje erin.': ['eindkoel', 'Een lampje dat aangaat als je dichterbij komt.'] }],
    missen: ['neutraal', 'Denk je? Gisteren had ik mijn jas aan om weg te gaan, en toen legde hij zijn kop op mijn schoen. Heel even.', {
     'Zie je wel.': 'eindschoen', 'Of hij wilde die schoen.': 'eindschoen' }],
    eindgenoeg: ['blij', 'Zo denk ik er ook over. Ik zeg altijd "braaf" als ik wegga. Heel zacht, want het galmt daar.',
      { weerzien: 'Ik ben weer bij hem geweest. Hij lag er nog. Braaf.' }],
    eindslaap: ['blij', 'Van een baas die thuiskomt, denk ik. Ik hoop het. Er is daar binnen verder niet veel te ruiken.',
      { weerzien: 'Ik dacht laatst dat ik hem hoorde zuchten. Het was een meneer op een stoel. Ook moe.' }],
    eindkat: ['blij', 'En dan lag die prins nu op een heel klein randje. Zo slaap ik ook, dus ik weet waar ik het over heb.',
      { weerzien: 'Ik heb vannacht weer op het randje geslapen. Zij lag in het midden. Ik ben niet eens een prins.' }],
    eindkoel: ['blij', 'Mooi. Dan staan de mensen er later omheen en zeggen ze: het moet een belangrijke koelkast zijn geweest.',
      { weerzien: 'Ik heb het thuis verteld, van dat beeld. De hond keek naar mij. En toen naar de koelkast.' }],
    eindschoen: ['blij', 'Allebei kan ook. Ik ga naar huis, denk ik. Er wacht daar iemand op een koelkast. Of op mij.',
      { weerzien: 'Hij stond bij de deur, gisteren! Met mijn schoen. Wat dat betekent, daar denk ik nog over.' }],
  }),

  gesprek('delft-vermeer-stil',
    { over: 'delft', titel: 'Schilderen met een huis vol kinderen', leeftijd: ['volwassen',
      'oud'], als: { plek: ['stad'], bij: 'oudeKerk' } }, {
    begin: ['neutraal', 'In die kerk ligt Vermeer. De schilder. Altijd van die stille kamers, en zelf had hij elf kinderen.', {
     'Elf?': 'elf', 'Daarom juist.': 'daarom', 'Wat schilderde hij?': 'wat' }],
    elf: ['verbaasd', 'Elf! Tel maar eens aan tafel. Dan ben je bij de laatste, en dan is de eerste alweer van zijn stoel.', {
     'Hoe kon hij werken?': 'werken', 'Ik word al moe.': 'moe' }],
    daarom: ['blij', 'Ja! Dat denk ik ook. Hij schilderde wat hij miste. Eén vrouw, één kan melk, en niemand die "papa" roept.', {
     'Wat zou jij schilderen?': 'jij', 'Wie was die vrouw?': 'vrouw' }],
    wat: ['neutraal', 'Iemand die een brief leest. Iemand die melk schenkt. Er gebeurt bijna niks, en je blijft kijken.', {
     'Dat lijkt me lastig.': 'werken', 'Wat zou jij schilderen?': 'jij' }],
    werken: ['neutraal',
      'Heel langzaam. Er zijn maar een stuk of vijfendertig schilderijen van over. Achter elk doek hoor ik een deur dichtslaan.', {
     '"Papa, hij doet het weer!"': 'moe', 'Toch zijn ze zo rustig.': 'jij' }],
    moe: ['blij', 'Ik had er drie, en ik heb weleens op het toilet een hele krant gelezen. Alleen voor de stilte.', {
     'Een deur met een slot.': 'eindslot', 'En nu?': 'eindnu' }],
    jij: ['blij', "Mijn keuken, om zes uur 's ochtends. Het water kookt bijna. En nog niemand die weet waar zijn andere schoen is.", {
     'Dat zou ik ophangen.': 'eindkeuken', 'Is het nu altijd zo stil?': 'eindnu' }],
    vrouw: ['neutraal', 'Dat weten we niet. En zij keek vast ook even op van die rust. Eindelijk eens gewoon een kan leegschenken.', {
     'Heel langzaam.': 'eindkan', 'Ze moest wel stilstaan.': ['eindkan', 'Uren. Met een volle kan. Dat is pas werk.'] }],
    eindslot: ['blij', 'En dan die vingertjes, onder de deur door. "Wat doe je daar?" Niks, schat. Ik schilder.',
      { weerzien: 'Ik heb mijn dochter verteld van die krant. Ze zei: dat wist ik allang. Ik doe het nu ook.' }],
    eindnu: ['blij', "Nu is het huis stil. Precies zoals op zo'n schilderij. En dan zet ik soms de radio aan, voor de herrie.",
      { weerzien: 'Ze waren er allemaal, zondag! Er is een kan gevallen. Heerlijk was het.' }],
    eindkeuken: ['blij', 'Dank je. Alleen kan ik niet tekenen. Dus ik kijk er maar naar, elke ochtend, heel goed. Dat is ook iets.',
      { weerzien: 'Vanochtend viel er een streep zon op het aanrecht. Ik dacht aan jou. En aan een doekje.' }],
    eindkan: ['blij', 'Heel langzaam, ja. Ik deed het laatst na, met karnemelk. Mijn man vroeg of het wel goed met me ging.',
      { weerzien: 'Ik schenk nu altijd zo. Het duurt langer, en er is meer aan te zien.' }],
  }),

  gesprek('delft-kleine-diertjes',
    { over: 'delft', titel: 'De man die beestjes zag in zijn tanden', leeftijd: ['jong',
      'volwassen', 'oud'], als: { plek: ['stad'], bij: 'oudeKerk' } }, {
    begin: ['blij', 'Weet je wie er ook in die kerk ligt? De eerste mens die zag wat er allemaal in zijn eigen mond woont.', {
     'Wat woont daar dan?': 'woont', 'Wie was dat?': 'wie', 'Ik wil het niet weten.': 'niet' }],
    woont: ['verbaasd', 'Diertjes! Zo noemde hij ze. Hij krabde wat van zijn tanden, keek erdoor, en het zwom.', {
     'Wat vies.': 'niet', 'Dat had ik ook gewild.': 'zelf' }],
    wie: ['neutraal', 'Antoni van Leeuwenhoek. Hij verkocht stoffen. En hij maakte zelf lensjes, heel kleine.', {
     'Om stof te bekijken?': 'stof', 'Was hij geen geleerde?': 'brief' }],
    niet: ['neutraal', 'Zei zijn buurvrouw ook, denk ik. Stel je voor: "Goedemorgen, mag ik even tussen uw kiezen kijken?"', {
     'En ze zei ja?': ['buur', 'Dat weet ik niet. Ik zou het doen, geloof ik.'], 'Ik had de deur dichtgedaan.': 'buur' }],
    zelf: ['blij', 'Hij keek naar alles. Regenwater, een vlo, zijn eigen tanden. Als je hem op visite had, telde hij je suikerkorrels.', {
     'Gezellig.': 'eindvisite', 'Zo iemand moet er zijn.': ['eindvisite', 'Dat vind ik ook.'] }],
    stof: ['neutraal',
      'Om draadjes te tellen, zeggen ze. En toen dacht hij: wat zou ik nog meer kunnen bekijken? Zo gaat het altijd mis, of goed.', {
     'Hier ging het goed.': 'brief',
      'En toen de tanden.': ['woont', 'En toen de tanden, ja. Van stof naar mond is maar een klein stapje.'] }],
    buur: ['blij',
      'Hij vroeg het echt aan anderen. Eén oude man had zijn tanden nog nooit gepoetst. Dat was een feest. Zo druk was het er.', {
     'Ik ga nu naar huis, poetsen.': 'eindpoets', 'Een feest voor wie?': 'eindfeest' }],
    brief: ['neutraal',
      'Nee, gewoon iemand die niet kon ophouden met kijken. Hij schreef het op en stuurde het naar Londen. In het Nederlands.', {
     'En geloofden ze hem?': 'geloof', 'Dat vind ik knap.': 'eindkijk' }],
    geloof: ['blij', 'Ze zeggen van niet, eerst. Zou jij het geloven? Een lakenkoopman uit Delft schrijft: er zwemt iets in mijn mond.', {
     'Ik zou gaan kijken.': 'eindkijk', 'Ik zou niet terugschrijven.': 'eindfeest' }],
    eindvisite: ['blij', 'En op een verjaardag weet je dan tenminste waar het over gaat. Over de vlo. De hele avond.',
      { weerzien: 'Ik heb een loep gekocht. Ik ben niet meer zo welkom als eerst, maar ik weet wel meer.' }],
    eindpoets: ['blij', 'Heel goed. En zeg even gedag voor je begint. Ze wonen er tenslotte ook.',
      { weerzien: 'Ik poets nu twee keer zo lang. En ik voel me elke keer een beetje schuldig.' }],
    eindfeest: ['blij', 'Voor de diertjes! Die dachten dat ze alleen waren op de wereld. En daar hing opeens een heel groot oog.',
      { weerzien: 'Ik denk steeds aan dat oog. Kijk jij ook weleens omhoog, en dat je dan toch maar even zwaait?' }],
    eindkijk: ['blij', 'Dat is alles, hè? Blijven kijken tot je iets ziet. Ik kijk nu al een week naar mijn plafond. Er komt vast wat.',
      { weerzien: 'Er zat iets op mijn plafond! Een vlek. Hij lijkt op Italië. Ik schrijf Londen.' }],
  }),

  gesprek('delft-stadhuis-toren',
    { over: 'delft', titel: 'De toren die er het eerst was', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'], bij: 'stadhuis' } }, {
    begin: ['neutraal', 'Zie je die grijze toren, midden in het stadhuis? Die stond er al. De rest is er later omheen gezet.', {
     'Waarom omheen?': 'om', 'Hij hoort er toch bij.': 'hoort', 'Hoe weet je dat?': 'weet' }],
    om: ['neutraal',
      'Er was brand. Het oude stadhuis ging eraan, en die toren bleef staan. En wat doe je dan? Je bouwt er gewoon tegenaan.', {
     'Handig, scheelt een muur.': 'muur', 'Dapper van die toren.': 'dapper' }],
    hoort: ['blij', 'Als een opa op een familiefoto. Iedereen in nette kleren om hem heen, en hij kijkt nog steeds hoe hij keek.', {
     'Mijn opa was ook zo.': 'opa', 'Hij mag gezien worden.': 'dapper' }],
    weet: ['neutraal', 'Kijk naar de stenen. De gevel is netjes, met krullen. En die toren denkt: krullen? Ik heb een brand overleefd.', {
     'Hij heeft een punt.': 'dapper', 'Ik hou wel van krullen.': 'krul' }],
    muur: ['blij', 'Zo is mijn schuur ook gebouwd. Eerst stond er een hek. Nu staat er een schuur, en niemand mag aan het hek komen.', {
     'Want dan valt de schuur om.': ['eindschuur', 'Precies.'], 'Wie heeft dat bedacht?': 'eindschuur' }],
    dapper: ['neutraal', 'Er zat vroeger ook een gevangenis in. Dus ook van binnen heeft hij het nodige gehoord. En hij zegt niks.', {
     'Dat is een echte toren.': 'eindzwijg', 'Wat zou hij zeggen?': 'zou' }],
    opa: ['blij',
      'Die van mij had één trui. We gaven hem elk jaar een nieuwe. Na zijn dood vonden we er veertien, met het kaartje er nog aan.', {
     'En die ene trui?': 'eindtrui', 'Ik begrijp hem wel.': ['eindtrui', 'Ik ook, steeds meer.'] }],
    krul: ['blij', 'Dan is dit jouw gebouw. Er zit iemand boven je hoofd met een weegschaal, en er is geen recht stukje overgebleven.', {
     'Zo wil ik ook wonen.': ['eindkrul', 'Ik niet. Ik zou alleen maar aan stof denken.'], 'En wie stoft dat af?': 'eindkrul' }],
    zou: ['blij', '"Vroeger stond ik hier alleen." Dat denk ik. En dan heel lang niks. En dan: "Ook wel rustig."', {
     'En nu heeft hij gezelschap.': 'eindzwijg', 'Net mijn opa.': ['opa', 'Ja? Vertel. Of nee, eerst ik.'] }],
    eindschuur: ['blij', 'Ik. Met een zwager. We hebben er twee dagen over gedaan, en we praten er nu al elf jaar over.',
      { weerzien: 'Het hek beweegt een beetje. De schuur dus ook. We doen of we niks zien.' }],
    eindzwijg: ['blij', 'Ik knik altijd even naar hem. Van de ene ouwe naar de andere.',
      { weerzien: 'Ik heb net weer geknikt. Hij stond er nog. Daar kun je toch op rekenen.' }],
    eindtrui: ['blij', 'Die heb ik nu. Hij is me te groot, en er zit een gat in. Je krijgt hem niet, ook niet als je het lief vraagt.',
      { weerzien: 'Er zit een tweede gat in de trui. Ik heb er iets omheen laten breien. Net als dat stadhuis.' }],
    eindkrul: ['blij', 'Iemand met een heel lange stok, hoop ik. Thuis heb ik één krul, aan een lamp. En die sla ik altijd over.',
      { weerzien: 'Ik heb de krul gestoft! Nu zie je pas hoe vies de rest van de lamp is.' }],
  }),

  gesprek('delft-oude-station',
    { over: 'treinen', titel: 'Afgesproken bij het oude station', leeftijd: ['oud'], als: { plek: ['stad',
      'buiten'], station: ['DT'], bij: 'oudStation' } }, {
    begin: ['blij', 'Dat gebouw daar, dat was vroeger het station. Ik heb er een keer drie uur op iemand staan wachten.', {
     'Op wie?': 'wie', 'Drie uur?': 'drie', 'Kwam de trein niet?': 'trein' }],
    wie: ['neutraal',
      'Op Hendrik. We hadden één keer gedanst. Hij zei: zondag om twee uur, bij het station. Er was toen nog geen telefoon in je zak.', {
     'En hij kwam niet?': 'niet', 'Spannend.': ['drie', 'Ja! Vooral het eerste uur.'] }],
    drie: ['neutraal', 'Het eerste uur ben je vrolijk. Het tweede uur ben je boos. En in het derde ken je alle stenen van het gebouw.', {
     'Hoeveel zijn het er?': 'steen', 'Waarom ging je niet weg?': 'weg' }],
    trein: ['blij', 'Jawel. Heel veel treinen zelfs. En bij elke trein ging ik rechtop staan en deed ik alsof ik net kwam.', {
     'Dat is wel sterk.': 'weg', 'En zat hij erin?': 'niet' }],
    niet: ['verbaasd', 'Hij stond er wel! Aan de andere kant. Bij het spoor. Ook al drie uur. En ook zo boos.', {
     'Nee!': ['samen', 'Ja!'], 'Wie zag het het eerst?': 'samen' }],
    steen: ['blij', 'Weet ik niet meer. Maar er is er één bij die er scheef in zit. Die heb ik nog jaren gegroet.', {
     'En toen kwam hij toch?': ['niet', 'Nou, komen… Hij was er al.'], 'Zit hij er nog?': 'eindsteen' }],
    weg: ['neutraal', 'Ik had nieuwe schoenen aan. Die moesten gezien worden. En ik dacht: nog één trein. Dat heb ik twaalf keer gedacht.',
      {
     'En de laatste?': ['niet', 'De laatste, daar had ik niks aan. Maar wat ik toen zag…'],
      'Zagen veel mensen je schoenen?': 'eindschoen' }],
    samen: ['blij', 'Een man van het spoor. Die zei: aan de andere kant staat iemand met precies hetzelfde gezicht.', {
     'Wat een held.': 'eindman', 'En toen?': 'eindhendrik' }],
    eindsteen: ['blij', 'Ik denk het wel. Je moet er even naar zoeken. En anders wijs je maar wat aan en je zegt gedag.',
      { weerzien: 'Ik heb hem weer gegroet, die steen. Er keek een jongen naar me. Die groette toen ook maar.' }],
    eindschoen: ['blij', 'Iedereen op dat station. De kaartjesman heeft er twee keer naar gevraagd. Dus helemaal voor niks was het niet.',
      { weerzien: 'Kijk, ik heb weer nieuwe schoenen! Ik loop er even mee langs het oude station. Uit gewoonte.' }],
    eindman: ['blij', 'Hij was bij ons op de bruiloft. Achteraan, met zijn pet op zijn knie. We hadden hem mooi vooraan willen hebben.',
      { weerzien: 'Ik vond een foto met die pet erop. Op de rug staat: "Beiden op tijd."' }],
    eindhendrik: ['blij', 'Eenenvijftig jaar getrouwd. En elke zondag om twee uur vroeg hij: aan welke kant sta je?',
      { weerzien: 'Het is bijna zondag. Dan loop ik hier weer even langs. Aan zijn kant.' }],
  }),
];
