import { gesprek } from '@/lib/gesprek/schrijf';

/** De servicebalie. */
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
];
