import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen in de stad met een baby in de kinderwagen of met een rollator. Hun wagen is er ook echt bij. */
export default [
  gesprek('wagen-elf-namen',
    { over: 'dagelijks', titel: 'De baby die elke dag anders heet', kenmerk: 'kinderwagen', leeftijd: ['volwassen',
      'oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Kijk maar even, hoor.', 'Iedereen wil kijken. Hij heeft ook echt net zijn mooie gezicht op.', {
     'Wat een schatje.': 'schat', 'Hoe heet hij?': 'heet', 'Hij lijkt op jou.': 'lijkt' }],
    schat: ['blij', 'Ja, hè? Vannacht om vier uur vond ik dat iets minder. Toen leek hij meer op een brandweerauto.', {
     'En hoe klonk jij?': 'klonk', 'Slaap jij nog wel?': 'slaap' }],
    heet: ['neutraal',
      'Boris. Maar vandaag heb ik gezegd: drol, prins, kapitein, meneertje en brood. Hij luistert overal naar. Of nergens.', {
     'Brood?': 'brood', 'Kapitein past wel.': 'kapitein' }],
    lijkt: ['verbaasd', 'Zeg je dat? Volgens mijn schoonmoeder is het precies haar broer. Een man met een snor. Hij is drie maanden.', {
     'Kijk, daar begint de snor.': 'snor', 'Je ziet het aan de kin.': 'snor' }],
    klonk: ['neutraal', 'Ik zong. Alleen ken ik geen liedjes. Dus ik zong de handleiding van de wasmachine. Tot en met "ontkalken".', {
     'En viel hij in slaap?': 'eindwas', 'Is dat een mooi lied?': ['eindwas', 'Er zit een heel spannend stuk in over het filter.'] }],
    slaap: ['verdrietig', "Ik weet nog wat het was. Je lag, en dan was het opeens later. Dat vond ik altijd zo'n knap systeem.", {
     'Het komt terug.': 'eindlater', 'Slaap als hij slaapt.': ['eindlater', 'Dat zegt iedereen. Maar wie kijkt er dan of hij slaapt?'] }],
    brood: ['blij', 'Omdat hij zo warm is, en zo ruikt. En omdat hij langzaam groter wordt als je hem met rust laat.', {
     'Dan klopt het.': ['eindbrood', 'Dank je. De buurvrouw keek er raar van op.'], 'Bij hoeveel graden?': 'eindbrood' }],
    kapitein: ['blij', 'Ja, hè? Hij ligt in zijn schip en hij geeft bevelen. En als het niet snel genoeg gaat, komt er een storm.', {
     'En jij bent matroos?': ['eindlater', 'Eerste matroos. Er is geen tweede.'], 'Hoe ruikt het in dat schip?': 'eindschip' }],
    snor: ['blij', 'Nu zie ik het ook! Dank je wel. Nu heb ik voor altijd oom Gerrit in de wagen liggen.', {
     'Dag, oom Gerrit.': 'eindgerrit', 'Hij heeft wel een lief gezicht.': ['eindgerrit', 'Dat had oom Gerrit ook. Daaronder.'] }],
    eindwas: ['blij', 'Bij "ontkalken" was hij weg. Ik ook, trouwens. We werden samen wakker op de badmat.',
      { weerzien: 'We zijn nu bij de handleiding van de oven. Die heeft een refrein.' }],
    eindlater: ['blij', 'Dat neem ik van je aan. Nou, we moeten door. Als ik langer stilsta, merkt hij het.',
      { weerzien: 'Vijf uur achter elkaar! Vijf! Ik heb hem wakker gemaakt om het te vertellen.' }],
    eindbrood: ['blij', 'Een graad of zevenendertig. Hij is bijna gaar, zegt de dokter. Nog een jaar of achttien.',
      { weerzien: 'Kijk, hij is alweer gerezen. Het mandje wordt te klein.' }],
    eindschip: ['blij', 'Dat hangt van de lading af. En ik geloof dat we net iets hebben binnengekregen. We varen naar huis!',
      { weerzien: 'Het schip is weer helemaal schoon. Dat duurt nooit lang, dus kijk snel.' }],
    eindgerrit: ['blij', 'Straks vraagt hij om een sigaar. Kom, Gerrit. We gaan. Je tante wacht.',
      { weerzien: 'De echte oom Gerrit is op bezoek geweest. Ze keken elkaar heel lang aan. Ik zei niks.' }],
  }),

  gesprek('wagen-fluisteren',
    { over: 'dagelijks', titel: 'Iedereen praat zachter bij een wagen', kenmerk: 'kinderwagen', leeftijd: ['volwassen',
      'oud'], als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Je hoeft niet te fluisteren, hoor.',
      "Dat doet iedereen, bij zo'n wagen. De bakker, de buren. Ik versta al weken niemand meer.", {
     'OKÉ!': 'hard', 'Maar slaapt ze niet?': 'slaapt', 'Sorry, wat zei je?': 'watte' }],
    hard: ['verbaasd', 'Ho! Niet zó!', '… Nee. Ze slaapt gewoon door. Zie je dat? Door jou heen, en door de vuilniswagen ook.', {
     'Waar wordt ze wakker van?': 'van', 'Dat is een talent.': 'talent' }],
    slaapt: ['neutraal', 'Overal doorheen. Een boor, een trompet, mijn broer. Maar als ik thuis op mijn tenen langs haar bed ga…', {
     'Dan is ze wakker.': 'van', 'Eén krakende plank.': 'plank' }],
    watte: ['blij', 'Ha! Die is goed. Zo begint het. Eerst fluisteren ze, dan vraag jij "wat", en dan praat je de hele dag over niks.', {
     'Wat?': ['talent', 'Wat wat? … O. Je bent er een van de grappige soort.'], 'Bij mij is het de wind.': 'plank' }],
    van: ['blij', 'Van stilte! Zodra het stil is, denkt ze: er klopt iets niet. En dan gaat ze dat oplossen.', {
     'Dan moet je herrie maken.': 'herrie', 'Slimme baby.': 'eindslim' }],
    talent: ['blij', 'Dat heeft ze niet van mij. Ik word wakker als er in een andere straat iemand aan mij denkt.', {
     'Ik zal niet aan je denken.': 'eindstil', 'En van wie heeft ze het dan?': 'opa' }],
    plank: ['blij', 'Precies die ene. Er liggen er veertig, en ik ken ze allemaal. Ik loop thuis alsof ik over een beek spring.', {
     'Haal die plank eruit.': 'eindplank', 'Laat de radio aan.': 'herrie' }],
    herrie: ['blij', "Doen we al. Er staat 's nachts een voetbalwedstrijd op. Ze slaapt als een roos. En ik weet nu alles van corners.", {
     'Wie wint er meestal?': 'eindcorner', 'En de buren?': ['eindcorner', 'Die zijn nu ook voor de blauwe ploeg.'] }],
    opa: ['blij', 'Van mijn vader. Die is een keer in slaap gevallen naast een fanfare. Hij zat erin. Hij speelde de tuba.', {
     'En speelde die door?': 'eindtuba', 'Dan snap ik het.': ['eindtuba', 'Wacht, het mooiste komt nog.'] }],
    eindslim: ['blij', "Dat denk ik ook. Al is het om vijf uur 's ochtends wel een heel vermoeiend soort slim.",
      { weerzien: 'Vandaag geen fluisteraars! Er riep zelfs iemand "hoi". Ik was er helemaal van ondersteboven.' }],
    eindstil: ['blij', 'Dank je. En jij denkt nu aan niet aan mij denken. Dat voel ik vannacht dus precies.',
      { weerzien: 'Dinsdag, kwart over drie. Dat was jij, hè? Ik zat meteen rechtop.' }],
    eindplank: ['blij', 'Dan ligt er een gat, en daar val ik in. Maar wel stil, dat is waar. Ik ga het voorstellen.',
      { weerzien: 'De plank is vastgezet! Nu kraakt die ernaast. Ze hebben het vast overlegd.' }],
    eindcorner: ['blij', 'Zij. Altijd zij. Nou, wij lopen door. Praat vooral hard als je ons weer ziet!',
      { weerzien: 'HOI! Zie je? Ze slaapt! Is het niet geweldig?' }],
    eindtuba: ['blij', 'De laatste noot heeft twee minuten geduurd. Ze praten er in het dorp nog over.',
      { weerzien: 'Opa heeft gepast. Ik kwam thuis en ze sliepen allebei. Er lag een tuba tussen.' }],
  }),

  gesprek('rollator-remmen',
    { over: 'dagelijks', titel: 'Harder kan hij niet, zeggen ze', kenmerk: 'rollator', leeftijd: ['oud'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Loop maar gerust voor, hoor.', 'Ik zit nog in de eerste versnelling. Mijn wagen moet even warm worden.', {
     'Hoe hard kan hij?': 'hard', 'Mooi ding.': 'mooi', 'Ik heb geen haast.': 'haast' }],
    hard: ['neutraal', 'Bergaf heel hard. Dat weet ik sinds die brug, in mei. Ik had maar één gedachte: waar zitten de remmen?', {
     'En, waar zaten ze?': 'remmen', 'Heeft iemand het gezien?': 'gezien' }],
    mooi: ['blij', 'Hij heeft een mandje, een zitje en een belletje. Mijn eerste brommer had minder. En die startte niet.', {
     'Een belletje?': 'bel', 'Had jij een brommer?': 'brommer' }],
    haast: ['blij', 'Dan ben je de eerste vandaag. Ik word links ingehaald, rechts ingehaald, en laatst door een meneer met een ladder.', {
     'Van onderen?': 'ladder', 'Bel dan.': 'bel' }],
    remmen: ['blij', 'Aan de handvatten. Daar had ik ze al die tijd vast. Ik kneep alleen niet, want ik was aan het zwaaien.', {
     'Naar wie?': 'gezien', 'Was het toch ook leuk?': 'eindleuk' }],
    gezien: ['neutraal', 'Drie mensen op een muurtje. Ze klapten. Eén riep: "En nu achteruit!" Dat vond ik dan weer overdreven.', {
     'En ging je nog een keer?': 'eindleuk', 'Dan heb je nu fans.': 'eindfans' }],
    bel: ['blij', 'Ting. Hoor je? Heel beleefd. Ze gaan er alleen niet van opzij. Ze kijken eerst omhoog, naar een fietser.', {
     'Neem een toeter.': 'eindtoeter', 'Ik ging meteen opzij.': 'eindting' }],
    brommer: ['blij',
      'Een rode. Met een rijbewijs van mijn neef. Ik mocht niet harder dan veertig, zei mijn moeder. Dat haalde hij ook niet.', {
     'En nu weer op wielen.': ['eindrood', 'Ja, en weer zonder helm.'], 'Waar ging je heen?': 'eindrood' }],
    ladder: ['verbaasd', 'Hij tilde hem op en hij zei "pardon". Even dacht ik dat ik een huis was.', {
     'Een net huis.': 'eindting', 'Met een belletje.': ['bel', 'Ja, dat dan weer wel. Een huis met een belletje.'] }],
    eindleuk: ['blij', 'Ik zeg tegen mijn kinderen dat het verschrikkelijk was. Maar tussen ons: ik ga dinsdag weer.',
      { weerzien: 'Dinsdag ging het nog beter. Ik heb nu een sjaal om, voor het wapperen.' }],
    eindfans: ['blij', 'Ze zitten er op donderdag ook, op dat muurtje. Ik loop er heel toevallig altijd langs.',
      { weerzien: 'De fans hadden een spandoekje! Van karton. Er stond "RUSTIG AAN" op. Schatten zijn het.' }],
    eindtoeter: ['blij', "Mijn kleinzoon heeft er een liggen. Van een vrachtwagen. Denk je dat dat past, in zo'n mandje?",
      { weerzien: 'De toeter zit erop! Ik heb hem één keer gebruikt. De duiven zijn nog niet terug.' }],
    eindting: ['blij', 'Kijk, zo hoort het. Jij bent goed opgevoed. Loop nu maar door, ik kom er wel. Ting!',
      { weerzien: 'Ting! … Zie je, je kijkt meteen. Jij bent mijn beste leerling.' }],
    eindrood: ['blij', 'Overal naartoe, en niemand wist waar ik was. Nu ook, trouwens. Zeg maar niks.',
      { weerzien: 'Ik heb hem rood laten spuiten, deze. Het scheelt in de bochten.' }],
  }),

  gesprek('rollator-tas-van-de-buren',
    { over: 'dagelijks', titel: 'De halve straat in één mandje', kenmerk: 'rollator', leeftijd: ['oud'], als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Voorzichtig met het mandje.', 'Daar zitten boodschappen in voor vier huizen. Ik ben de enige met wielen.', {
     'Voor vier huizen?': 'vier', 'Moet jij dat doen?': 'moet', 'Wat zit erin?': 'erin' }],
    vier: ['blij', 'Ja. Bij nummer twee een prei, bij zes de krant. En bij negen niks, maar daar bel ik ook aan.', {
     'Waarom daar?': 'negen', 'Weet je alles nog?': 'lijst' }],
    moet: ['verbaasd', 'Moeten? Ik ben er zelf mee begonnen! Ik kreeg dat ding en iedereen zei "ach". Toen dacht ik: we zullen eens zien.',
      { 'En, gezien?': 'gezien', 'Goed van je.': 'lijst' }],
    erin: ['blij', 'Een prei, een krant en acht eieren. En een geheim, maar dat is van nummer twee.', {
     'Dat geheim!': 'geheim', 'Acht eieren op deze straat?': 'eieren' }],
    negen: ['verdrietig', 'Daar zit iemand te wachten tot er iemand belt. Dan zeg ik: ik kom niks brengen. En dan drinken we koffie.', {
     'Dat is het mooiste adres.': 'eindkoffie', 'Neem de volgende keer iets mee.': 'eindniks' }],
    lijst: ['neutraal', 'Alles zit in mijn hoofd. Al heb ik nummer zes laatst een prei gegeven en nummer twee de krant.', {
     'Wat zeiden ze?': 'ruilen', 'Schrijf het op.': ['ruilen', 'Dat had ik gedaan. Het briefje zat om de prei.'] }],
    gezien: ['blij', 'Nu zeggen ze: "Kun jij even langs de bakker?" Dat is heel wat anders dan "ach".', {
     'Een hele promotie.': ['eindbaas', 'Vind ik ook. Zonder sollicitatie.'], 'Zeg je weleens nee?': 'eindbaas' }],
    geheim: ['blij', 'Ik zeg niks. Alleen dit: iemand die beweert dat hij van de suiker af is, krijgt zo een zakje.', {
     'Nummer twee!': ['eindsuiker', 'Ik zei niks!'], 'Ik heb niks gehoord.': 'eindsuiker' }],
    eieren: ['neutraal', 'Ik rijd eromheen, om elke steen. Vanaf een afstand lijkt het of ik dans. Er riep al eens iemand "olé".', {
     'Hoeveel komen er heel aan?': 'eindei', 'Dans je even voor?': ['eindei', 'Niet met eieren.'] }],
    ruilen: ['blij', 'Die van de krant heeft soep gemaakt. En die van de prei heeft hem drie dagen op tafel gelegd. Uit beleefdheid.', {
     'Zo leren ze elkaar kennen.': 'eindniks', 'En jij kreeg de soep?': 'eindkoffie' }],
    eindkoffie: ['blij', 'Vandaar dat ik altijd met een volle buik thuiskom. Het zijn de zwaarste boodschappen van de week.',
      { weerzien: 'Nummer negen belde bij míj aan! Met niks! We hebben de hele middag gezeten.' }],
    eindniks: ['blij', "Dat denk ik ook weleens. Zo'n straat is net een puzzel. Je moet af en toe een stukje verkeerd leggen.",
      { weerzien: 'Nummer twee en nummer zes eten nu samen. Prei, natuurlijk. Wat anders.' }],
    eindbaas: ['blij', 'Eén keer. Toen stond de hele straat voor mijn deur, met taart. Ze dachten dat ik ziek was.',
      { weerzien: 'Ik heb een middag vrij. De straat doet het zelf vandaag. Ik houd mijn hart vast.' }],
    eindsuiker: ['blij', 'Heel goed. Je zou zo bij ons in de straat kunnen wonen. Wij weten alles, en we zeggen de helft.',
      { weerzien: 'Hij heeft het opgebiecht. Aan mij! Ik deed heel verbaasd. Ik kan dat goed.' }],
    eindei: ['blij', 'Zeven. Altijd zeven. Dat achtste is voor de straat, zeg ik dan. En dan kijkt er een kat heel blij.',
      { weerzien: 'Vandaag acht van de acht! De kat is boos op me. Je kunt het nooit goed doen.' }],
  }),
];
