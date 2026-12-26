import { gesprek } from '@/lib/gesprek/schrijf';

/** De servicebalie en de fietsenstalling. */
export default [
  gesprek('gevonden-spullen',
    { over: 'ov', rol: 'service', titel: 'Wat mensen in de trein laten liggen', als: { plek: ['hal', 'perron'] } }, {
    begin: ['neutraal', 'Tel even je tas, je jas en je telefoon. Heb je ze? Dan ben je vandaag al beter dan de meesten.', {
     'Laten ze zoveel liggen?': 'veel', 'Mijn handschoen mis ik al weken.': 'handschoen' }],
    handschoen: ['blij', 'Links of rechts? Nee, serieus. Er is een soort wet, het is altijd de linker. Of de andere, natuurlijk.', {
     'Rechts.': 'veel', 'Komt er ook iets terug?': 'terug' }],
    veel: ['neutraal',
      'Meer dan er op mijn planken past. Oordopjes, hele nesten. Telefoons, rugzakken, sleutels. En één kunstbeen, dat vergeet je niet.', {
     'En het gekste?': 'gek', 'Komt dat ook weer terug?': 'terug' }],
    terug: ['neutraal', 'Als er iemand belt, zoek ik tot ik erbij neerval. Maar er zijn er ook die nooit bellen. Daar denk ik weleens aan.',
      { 'Waarom niet, denk je?': 'waarom', 'Wie belt er wel?': 'knuffel' }],
    gek: ['verbaasd', 'Een taart met kaarsjes. Ze waren uitgeblazen. Dus ergens is iemand jarig geweest, onderweg, en uitgestapt.', {
     'En de taart?': 'eindtaart', 'Wat raakt jou het meest?': 'knuffel' }],
    waarom: ['neutraal',
      'Ze denken: dat is toch weg. Mensen geven een paraplu sneller op dan ik. Ik zie hem liggen en ik denk: iemand wordt nat.', {
     'Dan bel ik voortaan.': 'eindbellen', 'Raak je er zelf aan gehecht?': 'knuffel' }],
    knuffel: ['neutraal', 'Er belde een vader. Olifant, grijs, één oog.',
      'Hij vroeg het heel zakelijk, alsof het een laptop was. Op de achtergrond hoorde ik iemand snikken.', {
     'Was hij er?': 'olifant', 'Wie snikte er?': 'eindsnik' }],
    olifant: ['blij',
      "Hij zat in een bak met paraplu's. En ik zei: meneer, hij is er, hij heeft nieuwe vrienden gemaakt. En toen werd het heel stil.", {
     'Van opluchting.': 'eindsnik', 'Heb je hem opgestuurd?': 'eindreis' }],
    eindtaart: ['neutraal', 'Eten mag niet mee op de plank. Dus we hebben even voor diegene gezongen, met zijn drieën. Achter de deur.',
      { weerzien: 'Tas, jas, telefoon? Goed zo. Vandaag had ik een step. Een hele step! Daar stáp je toch vanaf?' }],
    eindbellen: ['blij', 'Doen. En zeg erbij hoe hij eruitziet. Zwart helpt niet. Ze zijn allemaal zwart.',
      { weerzien: 'Er belde iemand over een paraplu, zwart met een verband om het handvat. Een verband! Binnen een minuut gevonden.' }],
    eindsnik: ['neutraal', 'De vader. Het kind riep er doorheen: papa, stil nou, ik versta het niet.',
      { weerzien: 'Ik kreeg een tekening. Een grijze vlek met één oog en daarnaast een vlek met een pet. Dat ben ik, denk ik.' }],
    eindreis: ['blij', 'In een doos met gaatjes. Dat hoefde niet, van die gaatjes. Maar ik kon het niet over mijn hart krijgen.',
      { weerzien: 'De doos van de olifant kwam retour. Leeg, met een briefje: hij heeft goed geademd.' }],
  }),

  gesprek('zelfde-vraag', { over: 'ov', rol: 'service', titel: 'De vraag die iedereen stelt', als: { plek: ['hal', 'perron'] } }, {
    begin: ['boos', 'Achter je. Het bord hangt achter je. Dat was je vraag, toch?', {
     'Nee, ik wilde iets anders vragen.': 'anders', 'Eh, ja.': 'ja', 'Hoe wist je dat?': 'ja' }],
    ja: ['neutraal', 'Tachtig keer per dag. Ik hoef niet eens meer op te kijken, ik hoor het aan de schoenen. Zoekende schoenen.', {
     'Hoe klinken die dan?': 'schoenen', 'Word je daar niet gek van?': 'gek' }],
    anders: ['verbaasd', 'O. Iets anders. Wacht, dan moet ik even overeind komen. Zeg het maar.', {
     'Wat is de leukste vraag die je kreeg?': 'leukste', 'Of jij een goede dag hebt.': 'dag' }],
    schoenen: ['blij', 'Tak tak tak, stop. Tak, stop. Draai. Tak. En dan staan ze voor me. Jij hebt dat ook, maar wel beschaafd.', {
     'Dat is een compliment, geloof ik.': 'eindschoen', 'En wie komt er rechtstreeks?': 'leukste' }],
    gek: ['neutraal', 'Jawel. Maar dan denk ik: voor hem is het de eerste keer. Ik doe tachtig keer hetzelfde, en zij allemaal één keer.', {
     'Dat is een aardige gedachte.': 'dag', 'Lukt dat ook bij nummer tachtig?': 'eindtachtig' }],
    dag: ['verbaasd', 'Dat vraagt niemand. Even denken, hoor. …',
      'Mijn voeten doen zeer en ik heb een krentenbol van een collega gekregen. Dus gelijkspel.', {
     'Wat trekt het over de streep?': 'leukste', 'Dan hoop ik op nog een krentenbol.': 'eindbol' }],
    leukste: ['blij',
      'Een meisje van een jaar of vijf. Ze keek naar mijn jasje en vroeg: ben jij van het station, of is het station van jou?', {
     'Wat zei je?': 'station', 'Goede vraag, eigenlijk.': 'station',
      'En, wat is het?': ['station', 'Ja, dat moest ik dus ook eerst uitzoeken.'] }],
    station: ['neutraal', 'Ik zei: van mij. Toen vroeg ze of ze op mijn bank mocht zitten.',
      'Ze ging er heel netjes op zitten, met haar handen op haar knieën.', {
     'En sindsdien is het van jou.': 'eindmijn', 'Heb je haar rondgeleid?': 'eindrond' }],
    eindschoen: ['blij', 'Neem het maar aan. Ik geef er twee per week. En het bord hangt nog steeds achter je.',
      { weerzien: 'Tak tak tak, zonder stop. Kijk eens aan. Jij weet waar je heen moet.' }],
    eindtachtig: ['neutraal', 'Tachtig wel. Bij eenentachtig wijs ik alleen nog. Maar wel met mijn hele arm.',
      { weerzien: 'Achter je, het b… O, jij bent het. Wat fijn. Dan hoef ik mijn arm niet op te tillen.' }],
    eindbol: ['blij', 'Jij hebt het begrepen. Als je er toevallig een tegenkomt, stuur hem mijn kant op.',
      { weerzien: 'Er lag gisteren een krentenbol op de balie. Zonder briefje. Was jij dat? Zeg maar niks. Hij was heerlijk.' }],
    eindmijn: ['neutraal', 'Ja. Gek is dat. Er lag een blikje en ik dacht niet: wie moet dat opruimen. Ik dacht: hé, in míjn hal.',
      { weerzien: 'Welkom op mijn station. Veeg je voeten, ik heb net laten dweilen.' }],
    eindrond: ['blij', 'Langs de lift, de klok en de duif. Die heet Henk, wist zij. Dat wist ik niet, en ik werk hier al negen jaar.',
      { weerzien: 'Henk is er vandaag niet. De duif. Ik maak me nog geen zorgen, maar ik kijk wel steeds.' }],
  }),

  gesprek('beheerder-stalling',
    { over: 'werk', rol: 'service', titel: 'Wat er in een fietsenstalling gebeurt', als: { plek: ['stalling'] } }, {
    begin: ['neutraal', 'Zachte band, natte kont of liefdesverdriet? Andere smaken krijg ik hier niet binnen.', {
     'Zachte band.': 'band', 'Liefdesverdriet?': 'liefde', 'Ik kijk alleen even rond.': 'rond' }],
    band: ['blij', 'De pomp staat daar. Hij bijt. Je moet hem eerst een tik geven en daarna aardig doen. Andersom werkt niet.', {
     'Wie heeft dat ontdekt?': 'pomp', 'Dat heb ik met mensen ook.': ['liefde', 'Ja hè. Die krijg ik hier ook. Zonder band.'] }],
    pomp: ['blij',
      'Een jongen van acht. Zijn vader stond al een tijd te vloeken, en hij gaf dat ding een tik. Pssst. En toen zei hij: sorry, pomp.', {
     'Die jongen komt er wel.': 'eindpomp', 'En zijn vader?': 'eindvader' }],
    liefde: ['neutraal',
      'Ze komen op de rand van dat rek zitten. Niemand kijkt in een fietsenstalling of je huilt. En je hebt meteen een smoes.', {
     'Wat voor smoes?': 'smoes', 'Wat zeg jij dan?': 'zeg' }],
    smoes: ['neutraal', 'De ketting. Zwarte vingers, rode ogen, dat past bij elkaar. Ik geef een doekje en ik vraag nergens naar.', {
     'Dat is precies goed.': 'einddoek', 'En als het echt de ketting is?': 'eindketting' }],
    zeg: ['neutraal', 'Ik ga in de buurt zitten en plak een band. Die is niet lek. Maar dan is er iemand, en toch kijkt er niemand.', {
     'Hoeveel hele banden heb je al geplakt?': 'eindband', 'Heeft iemand het ooit gemerkt?': 'gemerkt' }],
    gemerkt: ['blij', 'Eén meisje. Ze zei: u plakt een band die niet lek is. Ik zei: nóg niet. Toen moest ze lachen, met haar neus vol.', {
     'Nóg niet. Die is goed.': 'eindnog', 'Kwam ze nog eens terug?': 'eindterug' }],
    rond: ['blij',
      'Mag ook. Het is hier net een hotel, alleen komt er niemand voor het ontbijt. Die groene is al drie weken niet van zijn kamer af.', {
     'Weet je van wie hij is?': 'wie', 'Heb je een lieveling?': 'lieveling' }],
    wie: ['neutraal', 'Nee, en ik word er onrustig van. Ik heb er een briefje aan gehangen: gaat het?',
      'Gisteren hing er een ander briefje. Er stond: bijna.', { 'Bijna!': 'eindbijna', 'Dat is een eerlijk antwoord.': 'eindeerlijk' }],
    lieveling: ['blij', 'Die met twee kinderzitjes. De kinderen passen er allang niet meer in, maar ze haalt ze er niet af.',
      'Voor de boodschappen, zegt ze.', { 'Voor de boodschappen, ja ja.': 'eindzitje', 'Krijgen die een gordeltje om?': 'eindgordel' }],
    eindpomp: ['blij', 'Hij wilde hier later werken. Ik heb hem een reflector gegeven. Als voorschot.',
      { weerzien: 'De jongen van de pomp was er weer. Hij had zijn hele klas bij zich. Iedereen heeft sorry gezegd.' }],
    eindvader: ['blij', 'Die gaf de pomp een hand. Echt waar. Zo nederig zie je ze niet vaak, met een natte broek.',
      { weerzien: 'Er hangt nu een bordje bij de pomp: eerst tikken, dan aardig doen. Er staan mensen naar te kijken, dat is prachtig.' }],
    einddoek: ['neutraal', 'Ik koop ze per vijftig. Mijn vrouw denkt dat ik veel knoei.',
      { weerzien: 'Heb je een doekje nodig? Nee? Goed zo. Dan is het gewoon een gezellige dag.' }],
    eindketting: ['blij', 'Dan ben ik hartstikke lief geweest voor een ketting. Die heeft ook gevoel. Kom op.',
      { weerzien: 'Ik had vandaag drie kettingen. Echte. Geen traan gezien. Het was bijna saai.' }],
    eindband: ['blij', 'Aan de voorkant van mijn eigen fiets zit inmiddels meer pleister dan band. Rijdt heerlijk. Heel zacht.',
      { weerzien: 'Ik heb een nieuwe voorband gekocht. Kan ik weer van voren af aan beginnen.' }],
    eindnog: ['blij', 'Ze zei: dan wacht ik wel even mee. Toen hebben we samen naar een hele band zitten kijken. Tot het over was.',
      { weerzien: 'Dat meisje fietst nu met iemand die ook erg lacht. Ze belde naar me. Met de fietsbel, bedoel ik.' }],
    eindterug: ['blij', 'Een half jaar later. Met een echte lekke band. Ze zei: nu mag je. Het was een eer.',
      { weerzien: 'Er zat weer iemand op de rand van het rek. Ik heb mijn plakspullen gepakt. Zo gaat dat.' }],
    eindbijna: ['blij',
      'Sindsdien kijk ik elke ochtend of hij weg is. En dan ben ik blij dat hij er nog staat, want dan weet ik nog even niks.',
      { weerzien: 'De groene is opgehaald! Er lag een briefje op zijn plek. Er stond: ja.' }],
    eindeerlijk: ['neutraal', "Dat vond ik ook. Bijna. Ik heb eronder geschreven: neem de tijd. Meer past er niet op zo'n kaartje.",
      { weerzien: 'De groene staat er nog. Hij heeft nu een zadelhoesje op. Van mij. Tegen de regen, voor als het zover is.' }],
    eindzitje: ['neutraal', 'Ik heb haar een keer zien fietsen met een brood in elk zitje. Ze keek steeds even achterom. Uit gewoonte.',
      { weerzien: 'Haar jongste is laatst meegefietst. Vijftien. Hij heeft het geprobeerd, dat zitje. Het zat klem. Zij straalde.' }],
    eindgordel: ['blij', 'Het brood wel! Ik heb het gezien. De melk moest los, die was groot genoeg.',
      { weerzien: 'Er zat een bloemkool in dat voorste zitje. Met een mutsje op. Ik heb gezwaaid. Naar de bloemkool.' }],
  }),
];
