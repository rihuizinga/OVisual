import { gesprek } from '@/lib/gesprek/schrijf';

/** Rare situaties, en mensen die er niets aan kunnen doen. */
export default [
  gesprek('goudvis',
    { over: 'grappig', titel: 'Een goudvis op reis', leeftijd: ['volwassen', 'jong'], aard: ['verlegen', 'grappig', 'dromerig'] }, {
    begin: ['neutraal', 'Niet schrikken, er zit een vis in mijn jas.', {
     'Een levende?': 'levend', 'In je jás?': 'jas', 'Ik schrik niet snel meer.': 'jas' }],
    levend: ['neutraal',
      'Zeer. Hij heet Bertus. Hij zit in een pot, met een deksel met gaatjes, en die pot zit in mijn binnenzak want daar is het warm.', {
     'Waar breng je Bertus heen?': 'heen', 'Vindt hij dat leuk?': 'vindt' }],
    jas: ['neutraal', 'In een pot, in mijn jas. Hij is gevoelig voor tocht. En voor starende kinderen. Vooral dat laatste.', {
     'Mag ik wel kijken?': 'kijken', 'Waar gaat hij heen?': 'heen' }],
    kijken: ['blij', 'Even dan. … Dag Bertus. Zie je, hij komt naar je toe.',
      'Dat doet hij niet bij iedereen. Bij de buurman ging hij achter het kasteel zitten.', {
     'Dag Bertus.': 'vindt', 'Waar gaan jullie naartoe?': 'heen' }],
    heen: ['neutraal', 'Naar mijn ex. Wij hebben co-ouderschap. Over een goudvis, ja. We vonden dat eerst zelf ook heel grappig.', {
     'En nu niet meer?': 'ex', 'Om de week?': 'week' }],
    vindt: ['neutraal', 'Ze zeggen dat een vis een geheugen heeft van drie seconden. Klopt niks van.',
      'Ze kunnen maandenlang dingen onthouden. Bertus kent mijn voetstappen.', {
     'Dan onthoudt hij deze reis ook.': 'heen', 'Weet hij waar jullie heen gaan?': 'ex' }],
    week: ['neutraal', 'De eerste van de maand. Er is een schriftje bij. Met hoeveel hij gegeten heeft.',
      'En de laatste tijd schrijven we er ook andere dingen in.', {
     'Wat voor dingen?': 'schrift', 'Over Bertus?': ['schrift', 'Eerst wel. Of hij bol stond, of hij keek. Hij kijkt altijd.'] }],
    ex: ['neutraal', 'Nu is het het enige kwartiertje in de maand dat we elkaar zien. Dan staan we samen voor die kom.',
      'We kijken allebei naar de vis. Zou jij blijven staan of weggaan?', {
     'Blijven staan.': 'eindstaan', 'Weggaan, voor het pijn doet.': 'eindgaan' }],
    schrift: ['blij', 'De vorige keer stond er: Bertus vraagt of je nog weleens die pasta maakt.', {
     'Dat vraagt Bertus niet.': ['pasta', 'Nee. Bertus houdt niet van pasta, die houdt van vlokken. Dat had ik ook door.'],
      'En wat schreef je terug?': 'pasta' }],
    pasta: ['blij', 'Ik heb geschreven: zeg maar tegen Bertus dat er genoeg is voor twee. En nu moet ik zo aanbellen. Met die pot.', {
     'Bertus is een goede koppelaar.': 'eindpasta', 'Niet morsen.': 'eindmors' }],
    eindstaan: ['neutraal', "Ja. Ik denk ik ook. Er is ook elke keer weer iets te zien, hè, aan zo'n vis.",
      { weerzien: 'We stonden veertig minuten voor die kom. Bertus deed niks bijzonders. Zij ook niet weg.' }],
    eindgaan: ['verdrietig', 'Dat is verstandig. Ik ben alleen nooit zo heel verstandig met die vis in mijn jas.',
      { weerzien: 'Ik ben die keer meteen weggegaan, zoals jij zei. Ze belde: je bent je jas vergeten. Dus ja.' }],
    eindpasta: ['blij', 'Dag! Zeg maar dag, Bertus. … Hij zegt dag.',
      { weerzien: 'Ze had al water opgezet toen ik aanbelde. Voor de pasta. Bertus kreeg ook wat, een heel klein stukje.' }],
    eindmors: ['verbaasd', 'Te laat. Er zit saus op mijn mouw en straks op de deurbel. Nou ja. Dan weet ze in elk geval dat ik het ben.',
      { weerzien: 'Ze heeft die saus op de deurbel laten zitten. Een hele week. Ze zei dat ze het niet had gezien.' }],
  }),

  gesprek('bananenpak',
    { over: 'grappig', titel: 'In een bananenpak naar kantoor', leeftijd: ['volwassen',
      'jong'], aard: ['nuchter', 'kortaf', 'verlegen'], als: { weekend: false, uur: [6, 20], heeft: 'tas' } }, {
    begin: ['neutraal', 'In deze tas zit een bananenpak. Ik vertel het maar meteen, dan heb ik dat gehad.', {
     'Waarom?': 'weddenschap', 'Moet je dat aan?': 'aan', 'Ik ga niks vragen.': 'niks' }],
    niks: ['neutraal', 'Dat siert je. … Toch zit het me dwars dat je het niet vraagt.', {
     'Goed dan. Waarom?': 'weddenschap', 'Een heel pak, of alleen de schil?': 'aan' }],
    weddenschap: ['boos', 'Weddenschap verloren. Ik zei dat mijn collega nooit een hele maand zonder kantinekroket kon.',
      "Hij kon het. Hij heeft er foto's van. Van niet eten.", { 'Sterk van hem.': 'collega', 'Hoelang moet je het aan?': 'aan' }],
    aan: ['verdrietig', 'De hele dag. Ook in de vergadering met de accountant. Wat zou jij erbij aantrekken: gewone schoenen of geel?', {
     'Gewone. Je houdt je waardigheid.': 'waardig', 'Geel. Als je gaat, ga dan helemaal.': 'geel' }],
    collega: ['neutraal', 'Ja. Dat is het irritante, ik gun het hem ook nog. Hij was zeven kilo afgevallen en hij straalde als een lamp.', {
     'Dan is het een goed doel.': 'geel', 'En nu lacht hij jou uit.': 'accountant' }],
    waardig: ['neutraal', 'Dat dacht ik ook. Een stropdas eroverheen. Dan ben ik een banaan die ergens voor staat.', {
     'Met een aktetas.': 'eindtas', 'Wat zeg je tegen de accountant?': 'accountant' }],
    geel: ['verbaasd', 'Ik heb gele laarzen. Van het zeilen. O jee. Het wordt nu echt iets.', {
     'Je krijgt er plezier in.': 'eindlaars', 'Neem voor iedereen een banaan mee.': 'eindtros' }],
    accountant: ['neutraal',
      'Ik wil het gewoon niet benoemen. Goedemorgen, zullen we beginnen bij pagina drie? En dan kijken wie er het eerst breekt.', {
     'De accountant. Zeker weten.': 'eindpagina', 'Jij. Bij pagina vier.': 'eindbtw' }],
    eindtas: ['blij', 'Goed. Ik voel me al een stuk beter. Geschild, bijna. … Sorry. Dat was de eerste. Er gaan er vandaag nog meer komen.',
      { weerzien: 'Het pak zat eigenlijk heerlijk. Ik heb het ook op zaterdag aangehad. Vertel het niet door.' }],
    eindlaars: ['neutraal', 'Een klein beetje. Niet aan mijn collega zeggen, die wil dat ik lijd.',
      { weerzien: 'Ze willen nu elk jaar een bananendag. Ik ben de voorzitter. Zo gaan die dingen.' }],
    eindtros: ['blij', 'Dan zijn we een tros. Dat is het woord dat ik zocht. Een tros. Prachtig, ik ga er zestien halen.',
      { weerzien: 'Zestien mensen met een banaan in een vergadering! De accountant vroeg of hij aftrekbaar was.' }],
    eindpagina: ['neutraal', 'We gaan het zien. Ik denk zelf pagina twee.',
      { weerzien: 'Niemand brak! Een uur lang niet. Toen zei hij bij de deur: succes ermee, met alles. En toen gilde de hele gang.' }],
    eindbtw: ['verdrietig', 'Pagina vier is de btw. Ik heb daar gisteren echt van wakker gelegen, in een bananenpak naast het bed.',
      { weerzien: 'Er zat een fout op pagina vier! Zij zag hem meteen. Ik heb nu een gele das. Het pak hangt in de kast.' }],
  }),

  gesprek('geheim-agent',
    { over: 'grappig', titel: 'Geheim agent van acht', leeftijd: ['kind'], als: { plek: ['perron', 'hal'], houding: ['staat'] } }, {
    begin: ['neutraal/kijken', 'Doe alsof je me niet ziet. Praat gewoon tegen die paal.', {
     'Dag paal.': 'paal', 'Voor wie verstop je je?': 'wie', 'Wat is de missie?': 'missie' }],
    paal: ['blij', 'Goed! Jij kan het. De meeste grote mensen gaan lachen, en dan is de missie verpest.', {
     'Wat moet ik doen?': 'missie', 'Paal, wie zit er achter ons aan?': 'wie' }],
    wie: ['neutraal', 'Mijn tante. Die met de rode jas. Ze denkt dat ik op een bankje zit. Maar ik zit niet op een bankje.', {
     'Schrikt ze dan niet, straks?': 'schrikt', 'Wat heeft ze gedaan?': 'missie' }],
    missie: ['neutraal', 'Er zit iets in haar tas en ze zegt niet wat. Ze zei: dat zie je straks wel. Dat zeggen verdachten.', {
     'Misschien is het een cadeau.': 'cadeau', 'Heb je bewijs?': 'bewijs' }],
    bewijs: ['blij', 'Ja, in mijn boekje. Om drie uur: ritselt. Om vijf over drie: ritselt weer.',
      'Om tien over drie: ze at een dropje, maar dat was niet uit die tas.', {
     'Ritselen. Dan is het papier.': 'cadeau', 'Mag ik ook iets melden?': 'melden' }],
    cadeau: ['verbaasd', 'Maar ik ben niet jarig. Ik ben pas over… hoeveel dagen is negentien min achttien?', {
     'Eén.': 'morgen', 'Reken het zelf eens uit, agent.': 'reken' }],
    morgen: ['verbaasd',
      'MORGEN! Ik ben morgen jarig! O nee. Dan moet ik stoppen met zoeken, anders weet ik het al. Of niet? Wat zou jij doen?', {
     'Stoppen. Verrassingen zijn leuker.': 'eindstop', 'Eén keertje kijken.': 'eindkijk' }],
    melden: ['neutraal', 'Ja, maar in geheimtaal. En kort. En niet over het weer, want dat doet iedereen.', {
     'De rode jas kijkt deze kant op.': 'eindrood', 'De paal weet meer.': 'eindpaal' }],
    schrikt: ['neutraal', 'O. Daar had ik niet aan gedacht. Ik ben wel heel goed verstopt.', {
     'Zwaai even, dan is ze gerust.': 'eindspion',
      'Een goede agent laat iemand weten waar hij is.': ['eindzwaai',
        'Ook als hij verstopt is? Dat staat niet in mijn boekje. Dat schrijf ik erbij.'] }],
    eindstop: ['neutraal', 'Goed. Dan sluit ik het dossier. Tot morgen half acht. Einde bericht.',
      { weerzien: 'Het was een walkietalkie! Twee! Eén voor mij en één voor mijn tante. Zij is nu ook agent. Over.' }],
    eindkijk: ['boos',
      'Dat zei mijn broer ook, en die wist vorig jaar alles al, en toen moest hij doen alsof, en dat zag iedereen. Ik ga niet kijken.',
      { weerzien: 'Ik heb niet gekeken, hè! Jij wilde dat wel. Jij zou geen goede agent zijn. Maar wel een leuke.' }],
    eindrood: ['verbaasd', 'Alarm! Ik ga op het bankje zitten alsof er niks is. Fluit iets. Nee, niet zo. Gewoner.',
      { weerzien: 'Agent Paal! Zo heet jij nu bij ons. Je hebt een bladzijde in mijn boekje.' }],
    eindpaal: ['blij', 'Dat dacht ik al! Ik ga hem verhoren. Jij mag gaan. Bedankt voor je diensten.',
      { weerzien: 'De paal heeft niks gezegd. Die is heel goed getraind.' }],
    eindzwaai: ['neutraal', 'Oké. TANTE ELS! IK ZIT HIER! IK BEN VERSTOPT! … Zo. Nu is ze niet meer bang.',
      { weerzien: 'Mijn tante zegt dat ik van jou goede raad heb gekregen. Ik zei: ik geef mijn bronnen nooit vrij.' }],
    eindspion: ['blij/zwaaien', 'Kijk, ze zwaait terug! Nu denkt iedereen dat zij óók een agent is. Dat is eigenlijk nog beter.',
      { weerzien: 'Tante Els is nu mijn collega. Zij heeft ook een boekje. Er staan alleen boodschappen in, dat is haar dekmantel.' }],
    reken: ['neutraal',
      'Dat is niet eerlijk, ik ben op een missie! Agenten hoeven niet te rekenen. Die hebben daar een ander voor. Dat ben jij.', {
     'Ik ben ook maar een paal.': 'paaltje', 'Het is één, agent.': 'morgen' }],
    paaltje: ['blij',
      'O ja! Palen kunnen niet rekenen. Dan doe ik het met mijn vingers. Achter mijn rug, zodat niemand het ziet. … Er is er één over!', {
     'Wat betekent dat?': 'morgen', 'Goed gewerkt. Meld het.': 'melden' }],
  }),

  gesprek('verkeerde-feestje',
    { over: 'grappig', titel: 'Op het verkeerde feest', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['uitbundig', 'vriendelijk', 'grappig'] }, {
    begin: ['blij', 'Ik heb gisteren tot half twee gedanst op de verjaardag van iemand die ik niet ken.', {
     'Hoe kwam je daar?': 'hoe', 'Wist die persoon dat?': 'wist', 'Was het leuk?': 'leuk' }],
    hoe: ['neutraal',
      'Zaaltje één of zaaltje twee, dat was de vraag. Ik hoorde muziek bij twee. Mijn neef was in één. Mijn neef had geen muziek.', {
     'En toen merkte je het.': 'merkte', 'Dan koos je goed.': 'leuk' }],
    leuk: ['blij', 'Geweldig! Er was een oom die een olifant kon nadoen, met zijn arm. Ik heb in de polonaise gelopen. Vóór de jarige.', {
     'Wie was er jarig?': 'wist', 'En je neef dan?': 'neef' }],
    merkte: ['neutraal', 'Na een halfuur. Ik gaf een cadeau aan een mevrouw en zij las het kaartje voor.',
      'Beste Stefan, gefeliciteerd met je rijbewijs. Ze was drieëntachtig.', { 'O nee!': 'wist', 'Wat zat erin?': 'cadeau' }],
    cadeau: ['blij', 'Een luchtverfrisser in de vorm van een dennenboom. Ze heeft hem omgehangen. De hele avond. Ze rook fantastisch.', {
     'En toen ben je gebleven.': 'wist', 'Wat kreeg Stefan dan?': 'neef' }],
    wist: ['blij', 'Truida heet ze. Ze pakte mijn hand en zei: je bent er nu toch, ga zitten, er is nog soep. Wat had jij gedaan?', {
     'Gebleven.': 'soep', 'Rood geworden en weggerend.': 'rennen' }],
    soep: ['neutraal', 'Precies. Als iemand van drieëntachtig zegt dat je moet zitten, dan zit je. En toen kwam die oom met die olifant.', {
     'Zie je haar nog eens?': 'eindtruida', 'En je neef?': 'neef' }],
    rennen: ['neutraal', 'Dat wilde ik ook. Maar er stond een kleinkind voor de deur dat vroeg of ik de clown was. Dan kun je niet weg.', {
     'Was je de clown?': ['eindclown', 'Eerst niet.'], 'Zei je ja?': 'eindclown' }],
    neef: ['blij', 'Die belde om tien uur: waar ben je? Ik zei: zaaltje twee.',
      'Vijf minuten later stonden ze er allemaal, met de taart van Stefan erbij.', {
     'Twee feesten in één.': 'eindsamen', 'Zonder muziek kom je nergens.': 'eindplaat' }],
    eindtruida: ['blij', 'Ze heeft mijn adres opgeschreven. In haar verjaardagskalender. Dus ik zit eraan vast tot in de eeuwigheid.',
      { weerzien: 'Ik heb een kaart gekregen van Truida! Voor mijn verjaardag. Ze had er een dennenboompje bij gedaan.' }],
    eindclown: ['neutraal',
      'Tja. Vanaf dat moment wel. Ik heb een hondje van een ballon gemaakt. Het was meer een worst. Maar er is voor geklapt.',
      { weerzien: 'Er belde iemand of ik nog eens clown wilde zijn. Ik ben gaan oefenen. De worst heeft nu poten.' }],
    eindsamen: ['blij', 'Stefan heeft met Truida gedanst. Hij heeft haar ook thuisgebracht, met zijn nieuwe rijbewijs.',
      'Ze moesten wel drie keer om het blok.',
      { weerzien: 'Stefan rijdt Truida nu elke donderdag naar de markt. Allemaal door een verkeerde deur.' }],
    eindplaat: ['blij', 'Ik neem nu altijd mijn eigen plaatjes mee. Naar elk feest. Ook waar ik wél ben uitgenodigd.',
      { weerzien: 'Ik was bij een begrafenis en ze vroegen of ik muziek bij me had. Dat had ik. Het klopte precies.' }],
  }),

  gesprek('papegaai',
    { over: 'grappig', titel: 'De papegaai die de bel nadoet', leeftijd: ['volwassen', 'oud'], aard: ['nuchter', 'grappig', 'kortaf'] }, {
    begin: ['neutraal', 'Als je zo meteen een magnetron hoort: dat is geen magnetron.', {
     'Wat is het dan?': 'wat', 'Ik hoor niks.': 'niks', 'Pling?': 'wat' }],
    niks: ['neutraal', 'Nee, zo begint het. Hij wacht tot je hem gelooft.', {
     'Wie is hij?': 'wat', 'Nu word ik nerveus.': ['wat', 'Hoeft niet. Hij bijt alleen in boeken.'] }],
    wat: ['neutraal', 'Een papegaai. Meneer Jansen. Grijze roodstaart. Ik kreeg hem van een oud-buurman.',
      'Hij doet geluiden, en hij doet ze beter dan het apparaat zelf.', {
     'Wat kan hij allemaal?': 'kan', 'Zegt hij ook woorden?': 'woord' }],
    kan: ['blij', 'Magnetron, deurbel, dichtslaande autodeur. En de telefoon van mijn werk.',
      'Ik heb wel honderd keer opgenomen voor niks. Ik heb hem met excuses toegesproken.', {
     'Heb je er ooit om gelachen?': 'bezoek', 'En woorden?': 'woord' }],
    woord: ['neutraal', 'Eentje. Lieverd. Met de stem van de vrouw van die buurman. Zij is er al negen jaar niet meer.', {
     'O. En hoe is dat voor jou?': 'stem', 'Hoort die buurman het nog?': 'buurman' }],
    bezoek: ['blij', 'Als er visite is die niet weggaat, doet hij een autodeur.',
      'Dan kijken ze naar buiten, en dan gaan ze hun jas halen. Ik beloon dat gedrag.', {
     'Mag ik hem een weekend lenen?': 'eindleen', 'Hij begrijpt mensen heel goed.': 'woord' }],
    stem: ['neutraal',
      'De eerste keer kreeg ik kippenvel. Nu zeg ik iets terug. Je kunt het toch niet zomaar in de lucht laten hangen, zoiets.', {
     'Wat zeg je dan?': 'terug', 'En die buurman?': 'buurman' }],
    buurman: ['neutraal', 'Hij zit nu in een verzorgingshuis, er mogen daar geen vogels.',
      'Dus op zondag bel ik hem en dan leg ik de telefoon naast de kooi. Zeg eens eerlijk, is dat raar?', {
     'Dat is het tegenovergestelde van raar.': 'eindzondag', 'Een beetje. Blijf het doen.': 'raar' }],
    terug: ['neutraal',
      'Ja, ik kom zo. Meer niet. Dan is hij stil en dan gaat hij slapen. Dat zullen ze vroeger dus ook gezegd hebben, elke avond.', {
     'Dan ben jij nu een deel van dat huis.': 'eindhuis', 'Mooi.': 'eindkom' }],
    eindleen: ['neutraal', 'Ik heb een wachtlijst. Mijn zus staat bovenaan, die heeft schoonouders.',
      { weerzien: 'Meneer Jansen heeft een nieuw geluid. Een blaffende hond. De inbrekers in de straat zijn op.' }],
    eindzondag: ['neutraal', 'Goed. Hij zegt nooit iets aan de telefoon, die buurman. Maar hij hangt pas op als zij het gezegd heeft.',
      { weerzien: 'Het mag! Meneer Jansen gaat nu op zondag op bezoek in het verzorgingshuis. In een kooi met een doek.' }],
    eindkom: ['neutraal', 'Zo had ik het nog niet bekeken. … Pling. Nee, dat was ik.',
      { weerzien: 'Pling! Hé. Dat was ik weer. Je kijkt nog steeds om, zie ik.' }],
    eindhuis: ['neutraal', 'Dan hoop ik dat ik het goed doe. Ik weet niet wat hij vroeger terugzei. Ik heb het nooit durven vragen.',
      { weerzien:
        'Ik heb het de buurman gevraagd, wat hij altijd terugzei. Hij zei: ik kom zo. Precies hetzelfde. We waren allebei even stil.' }],
    raar: ['blij', 'Dank je! Eindelijk iemand die het zegt. Mijn vrouw loopt altijd de kamer uit.',
      'Van ontroering, zegt ze. Maar ik hoor haar in de gang lachen.', {
     'Waarom lacht ze?': 'gang', 'Blijf het maar doen.': 'eindzondag' }],
    gang: ['blij', 'Omdat Meneer Jansen vorige week eerst de magnetron deed. Aan de telefoon.',
      'Een hele minuut. En die buurman bleef gewoon wachten tot hij klaar was.', {
     'Tot hij pling zei.': 'eindpling', 'En kwam toen dat woord nog?': 'eindzondag' }],
    eindpling: ['neutraal', 'Pling. En toen: lieverd. En toen hoorde ik aan de andere kant voor het eerst iets. Hij zei: eten is klaar.',
      { weerzien:
        'De buurman heeft gevraagd of de magnetron ook elke zondag mag. Zo deden zij dat vroeger, zei hij. Eerst pling, en dan lieverd.' }],
  }),

  gesprek('klok-in-de-trein',
    { over: 'grappig', titel: 'Een staande klok in huis', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['uitbundig', 'nuchter', 'grappig'] }, {
    begin: ['verbaasd', 'Hoeveel minuten nog tot het hele uur? Dan schrikken mijn buren namelijk.', {
     'Waarvan?': 'slaan', 'Wat heb je gedaan?': 'klok', 'Geen idee, ik heb geen horloge.': 'klok' }],
    klok: ['blij', 'Ik heb een klok opgehaald. Een staande. Een meter tachtig zonder voet, die zat in een andere tas.',
      'Van mijn oom gekregen, mits ik hem zelf kwam halen.', { 'Met het openbaar vervoer?': 'vervoer', 'En die slaat nog?': 'slaan' }],
    slaan: ['neutraal', 'Er staat een klok in mijn gang en die slaat. Heel mooi, heel zwaar.',
      'Ik heb er een sjaal in gestopt. Nu klinkt hij als iemand die klopt en niet durft.', {
     'Dan denken mensen dat er iemand in zit.': 'inzit', 'Waarom zet je hem niet gewoon stil?': 'stil' }],
    vervoer: ['neutraal',
      'Ik heb geen rijbewijs. In de bus zei de chauffeur: is die van u? En ik zei nee. Ik weet niet waarom. Ik raakte in paniek.', {
     'En toen?': 'chauffeur', 'Van wie was hij dan?': ['chauffeur', 'Van mij! Hij was van mij! Dat weet ik nu ook.'] }],
    chauffeur: ['blij', 'Toen vroeg hij om door de bus: van wie is deze klok? En niemand stak zijn hand op.',
      'En toen hij sloeg, zei een mevrouw: laat hem mee, hij heeft gelijk.', {
     'Hij had ook gelijk.': 'stil', 'Ik had hem ook meegenomen.': 'eindmee' }],
    inzit: ['blij', 'In de trein heeft een kind al hallo teruggeklopt. Ze hadden een heel gesprek.',
      'Heb jij iets in huis dat van iemand anders is geweest?', { 'Een oude stoel.': 'stoel', 'Nee, alles is nieuw.': 'nieuw' }],
    stil: ['neutraal', 'Mijn oom zei: hij heeft nog nooit stilgestaan.',
      'In negentig jaar niet, ook in de oorlog niet. Ik wil niet degene zijn die, je weet wel.', {
     'Dat is een grote verantwoordelijkheid.': 'eindzwaar',
      'Dus hij liep gewoon door, onderweg?': ['eindtik', 'Gewoon door. Honderddertig per uur, voor het eerst in zijn leven.'] }],
    stoel: ['neutraal', 'En denk je dan aan diegene als je zit? Ja hè. Ik heb nu dus een oom van een meter tachtig in de gang staan.', {
     'Die zegt elk uur iets.': 'eindoom', 'Gezellig, toch?': ['eindoom', 'Gezellig wel. Hij zegt meer dan mijn oom ooit deed.'] }],
    nieuw: ['neutraal',
      'Ook fijn. Dan slaat er tenminste niks midden in de nacht. Ik heb al briefjes voor de buren geschreven, twaalf stuks.', {
     'Eentje per slag.': 'eindslag', 'Wat staat erop?': 'eindbuur' }],
    eindmee: ['blij',
      'Jij bent een goed mens. Oké, let op, nu moet hij slaan, bij mij thuis. Drie, twee, één… … Nee. Hij loopt achter. Typisch.',
      { weerzien: 'De klok staat recht! Hij loopt vier minuten achter. Ik nu dus ook.' }],
    eindtik: ['neutraal', "En 's nachts hoor ik hem in de gang. Tik. Tik. Onder die sjaal. Dapper ding.",
      { weerzien: 'Hij tikt nog! Hij heeft de reis overleefd. Ik moest er zelf twee dagen van bijkomen.' }],
    eindoom: ['blij', 'Net zoals mijn oom. Altijd op het hele uur, en altijd net als je zit.',
      { weerzien: 'Mijn oom kwam op bezoek bij zijn klok. Ze sloegen tegelijk vier uur, hij met zijn hand op tafel.' }],
    eindbuur: ['blij', 'Er staat: het spijt me, hij heet Willem. Meer kon ik niet bedenken.',
      { weerzien: 'De buren zijn aan Willem gewend. Ze klagen alleen als hij níét slaat.' }],
    eindzwaar: ['neutraal', 'Ja. Mijn tante zei: als hij stopt, is het niet jouw schuld. En toen keek ze heel lang naar mij.',
      { weerzien: 'Hij heeft één nacht stilgestaan. Mijn tante kwam langs, gaf er een tik op en zei: niks tegen de familie zeggen.' }],
    eindslag: ['blij', 'Per slag een buur! Dan moet nummer twaalf er wel midden in de nacht voor uit bed.',
      { weerzien: 'Nummer twaalf kwam klagen. Hij bleef voor thee. Nu komt hij op woensdag, precies op de slag van acht.' }],
  }),

  gesprek('zelfde-naam',
    { over: 'ontmoeting', titel: 'De club van mensen die Jan de Boer heten', leeftijd: ['volwassen',
      'oud'], aard: ['uitbundig', 'nuchter', 'grappig'] }, {
    begin: ['blij', 'Jij heet niet toevallig Jan de Boer? Je hebt er het gezicht voor.', {
     'Nee. Jij wel?': 'zelf', 'Hoe ziet dat gezicht eruit?': 'gezicht', 'Waarom zoek je die?': 'club' }],
    gezicht: ['neutraal', 'Betrouwbaar. Een tikje moe. Ik kan het weten, want ik heb er vandaag drieënveertig bij elkaar gezien.', {
     'Drieënveertig Jannen?': 'club', 'Heet jij ook zo?': 'zelf' }],
    zelf: ['blij', 'Zeker, en ik was vandaag niet de enige. Als daar iemand Jan riep, stond het hele zaaltje op.', {
     'Een reünie van Jannen?': 'club', 'Hoe hou je elkaar uit elkaar?': 'nummers' }],
    club: ['neutraal', 'Eens per jaar komen we samen, alle Jan de Boers die willen.',
      'Het begon met een pakje dat verkeerd bezorgd was. Bij de verkeerde Jan.', {
     'Wat zat erin?': 'pakje', "Wat doen jullie dan zo'n dag?": 'dag' }],
    pakje: ['blij', 'Een friteuse. Hij had hem al gebruikt.',
      'Maar hij belde wel netjes op, en we hebben samen frietjes gegeten. Heb jij een naam die vaak voorkomt?', {
     'Ja, op school waren er vier.': 'vier', 'Nee, ik moet altijd spellen.': 'spel' }],
    nummers: ['neutraal', 'Op beroep. Jan Bakker is dus bakker, dat werd lastig, want er is ook een Jan de Boer die bakker is.',
      'En één boer. Eindelijk. Die kreeg applaus.', { 'Eindelijk één die klopt.': 'eindboer', 'En jij?': 'dag' }],
    dag: ['neutraal', 'We doen alle post die we voor elkaar gekregen hebben in één bak.',
      'Dit jaar: zeven bekeuringen, een liefdesbrief, en een uitnodiging voor een darmonderzoek.', {
     'Van wie was die liefdesbrief?': 'brief', 'En wie nam het darmonderzoek?': 'eindarm' }],
    vier: ['neutraal', 'Dan ken je dat. Je wordt iemand met iets erachter. Ik was op school Jan de B. met de bril.',
      'Er was er ook een zónder bril, die had het makkelijk.', {
     'Ik was die met de gele tas.': 'eindtas', 'Nu ben je weer gewoon Jan.': 'eindgewoon' }],
    spel: ['neutraal', 'Dat lijkt me ook wat waard. Als iemand jouw naam roept, ben jij het. Bij mij is het altijd even afwachten.', {
     'Al is het soms vermoeiend.': 'eindzwaarnaam', 'Zullen we ruilen?': 'eindruil' }],
    brief: ['neutraal',
      'Dat weten we niet. Er stond: Jan, ik denk nog steeds aan die zomer. Het werd heel stil. Drieënveertig mannen die nadachten.', {
     'En niemand zei iets?': 'eindzomer',
      'Misschien was hij voor jou.': ['eindzomer', 'Dat heb ik gedacht. Ik heb zelfs even gekeken of ik haar handschrift kende.'] }],
    eindboer: ['blij',
      'Hij heeft koeien en alles. We gaan er volgend jaar kijken, met een touringcar. Stel je de presentielijst eens voor.',
      { weerzien: 'We zijn bij Jan de Boer de boer geweest. Er stond een koe die ook Jan heette. We hebben haar lid gemaakt.' }],
    eindtas: ['blij', 'Gele tas! Die had ik wel onthouden. Goede reis, gele tas.',
      { weerzien: 'Hé, gele tas! Met Jan. Nee, die met de bril.' }],
    eindruil: ['neutraal', 'Een week dan. Maar je krijgt er wel een bekeuring bij, dat zeg ik eerlijk.',
      { weerzien: 'Er is post voor je. Voor Jan de Boer, dus wie weet. Wil je een folder over dakgoten?' }],
    eindarm: ['blij', 'We hebben geloot. Jan uit Assen. Hij was er eigenlijk wel aan toe, zei hij.',
      { weerzien: 'Jan uit Assen laat weten dat alles goed was, van binnen. We hebben er met zijn allen op geproost.' }],
    eindzomer: ['neutraal',
      'Aan het eind lag hij niet meer in de bak. Iemand heeft hem meegenomen. We hebben allemaal net gedaan of we het niet zagen.',
      { weerzien: 'Weet je nog, die liefdesbrief? Er is een Jan met een nieuwe trui en een heel goed humeur. Ik zeg niet welke.' }],
    eindgewoon: ['neutraal', 'Ja. Een dag lang was ik een van de velen. En nu weer de enige. Ik weet niet goed wat ik fijner vind.',
      { weerzien: 'Weer gewoon de enige, vandaag. Het bevalt. Al heb ik mijn naam laatst in een winkel geroepen. Even kijken.' }],
    eindzwaarnaam: ['neutraal', 'Vermoeiend, ja? Dan wens ik je een dag toe waarop niemand je roept. Alleen maar rust, zonder naam.',
      { weerzien: 'Heeft er nog iemand je geroepen? Nee? Mooi. Dan zeg ik ook niks.' }],
  }),
];
