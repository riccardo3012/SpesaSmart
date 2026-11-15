export const CATEGORIE = [
  {
    id: "frutta", nome: "Frutta", emoji: "🍎", colore: "#e84040",
    descrizione: "Fresca e di stagione",
    guida: [
      { icon: "👃", titolo: "Annusa prima di comprare", testo: "La frutta matura ha un profumo dolce e intenso. Se non senti odore, non è pronta." },
      { icon: "✋", titolo: "Toccala con delicatezza", testo: "Deve cedere leggermente sotto il dito ma non essere molle." },
      { icon: "👁️", titolo: "Guarda il colore", testo: "Evita macchie scure o zone molli. Il colore deve essere uniforme e vivace." },
      { icon: "📅", titolo: "Scegli quella di stagione", testo: "Costa meno ed è più saporita. Fragole in primavera, uva in autunno." },
    ],
    prodotti: [
      { id: "mele",       nome: "Mele",        emoji: "🍎", desc: "Croccanti e succose, ottime ogni giorno" },
      { id: "banane",     nome: "Banane",      emoji: "🍌", desc: "Energetiche e facili da sbucciare" },
      { id: "arance",     nome: "Arance",      emoji: "🍊", desc: "Ricche di vitamina C, perfette d'inverno" },
      { id: "mandarini",  nome: "Mandarini",   emoji: "🍊", desc: "Dolci e facili da sbucciare" },
      { id: "clementine", nome: "Clementine",  emoji: "🍊", desc: "Senza semi, ideali per i bambini" },
      { id: "limoni",     nome: "Limoni",      emoji: "🍋", desc: "Indispensabili in cucina tutto l'anno" },
      { id: "lime",       nome: "Lime",        emoji: "🍋", desc: "Più aromatico del limone, per drink e piatti etnici" },
      { id: "pere",       nome: "Pere",        emoji: "🍐", desc: "Dolci e succose, ottime a merenda" },
      { id: "pesche",     nome: "Pesche",      emoji: "🍑", desc: "Il sapore dell'estate, dolci e profumate" },
      { id: "nettarine",  nome: "Nettarine",   emoji: "🍑", desc: "Come le pesche ma con buccia liscia" },
      { id: "albicocche", nome: "Albicocche",  emoji: "🍑", desc: "Piccole e dolci, ricche di vitamina A" },
      { id: "susine",     nome: "Susine",      emoji: "🍑", desc: "Succose, ottime anche essiccate" },
      { id: "ciliegie",   nome: "Ciliegie",    emoji: "🍒", desc: "Piccole ma irresistibili, da maggio a luglio" },
      { id: "fragole",    nome: "Fragole",     emoji: "🍓", desc: "Profumate, ideali in primavera" },
      { id: "lamponi",    nome: "Lamponi",     emoji: "🫐", desc: "Delicati e profumati, ottimi sui dolci" },
      { id: "mirtilli",   nome: "Mirtilli",    emoji: "🫐", desc: "Ricchi di antiossidanti, ottimi a colazione" },
      { id: "more",       nome: "More",        emoji: "🫐", desc: "Dolci e leggermente aspre" },
      { id: "uva_bianca", nome: "Uva bianca",  emoji: "🍇", desc: "Dolce e croccante" },
      { id: "uva_nera",   nome: "Uva nera",    emoji: "🍇", desc: "Più aromatica, ricca di antiossidanti" },
      { id: "kiwi",       nome: "Kiwi",        emoji: "🥝", desc: "Più vitamina C di un'arancia" },
      { id: "ananas",     nome: "Ananas",      emoji: "🍍", desc: "Esotico e digestivo, ottimo a fine pasto" },
      { id: "mango",      nome: "Mango",       emoji: "🥭", desc: "Dolcissimo e profumato" },
      { id: "papaya",     nome: "Papaya",      emoji: "🥭", desc: "Esotica, ottima per la digestione" },
      { id: "avocado",    nome: "Avocado",     emoji: "🥑", desc: "Grassi buoni, ottimo su pane e insalate" },
      { id: "cocco",      nome: "Cocco",       emoji: "🥥", desc: "Polpa croccante e acqua dissetante" },
      { id: "melone",     nome: "Melone",      emoji: "🍈", desc: "Dolce e profumato, ottimo col prosciutto" },
      { id: "anguria",    nome: "Anguria",     emoji: "🍉", desc: "Dissetante, perfetta d'estate" },
      { id: "fichi",      nome: "Fichi",       emoji: "🫒", desc: "Dolcissimi, ottimi con i salumi" },
      { id: "melograno",  nome: "Melograno",   emoji: "🍎", desc: "Chicchi succosi, ricchi di antiossidanti" },
      { id: "pompelmo",   nome: "Pompelmo",    emoji: "🍊", desc: "Amarognolo e depurativo" },
    ],
  },
  {
    id: "verdura", nome: "Verdura", emoji: "🥦", colore: "#2d9653",
    descrizione: "Ortaggi freschi e di stagione",
    guida: [
      { icon: "🟢", titolo: "Scegli il verde brillante", testo: "Le foglie devono essere di un verde vivo, non giallastre o appassite." },
      { icon: "💪", titolo: "Deve essere turgida", testo: "Verdura fresca è croccante. Se è floscia è vecchia." },
      { icon: "🌱", titolo: "Preferisci il km zero", testo: "Prodotto locale = più fresco e saporito." },
      { icon: "🚫", titolo: "Evita il preconfezionato aperto", testo: "Le buste già aperte rischiano contaminazioni." },
    ],
    prodotti: [
      { id: "pomodori",     nome: "Pomodori",         emoji: "🍅", desc: "Succosi, ideali per sughi e insalate" },
      { id: "pomodorini",   nome: "Pomodorini",       emoji: "🍅", desc: "Dolci, perfetti crudi o saltati" },
      { id: "patate",       nome: "Patate",           emoji: "🥔", desc: "Il contorno più amato" },
      { id: "patate_dolci", nome: "Patate dolci",     emoji: "🍠", desc: "Dolci e ricche di fibre" },
      { id: "carote",       nome: "Carote",           emoji: "🥕", desc: "Croccanti, ottime crude o cotte" },
      { id: "zucchine",     nome: "Zucchine",         emoji: "🥒", desc: "Versatili e leggere" },
      { id: "melanzane",    nome: "Melanzane",        emoji: "🍆", desc: "Perfette al forno o alla parmigiana" },
      { id: "peperoni",     nome: "Peperoni",         emoji: "🫑", desc: "Colorati e croccanti, ottimi arrostiti" },
      { id: "cetrioli",     nome: "Cetrioli",         emoji: "🥒", desc: "Freschi e dissetanti nelle insalate" },
      { id: "lattuga",      nome: "Lattuga",          emoji: "🥬", desc: "Foglie morbide, base classica" },
      { id: "iceberg",      nome: "Insalata iceberg", emoji: "🥬", desc: "Croccantissima, dura di più in frigo" },
      { id: "radicchio",    nome: "Radicchio",        emoji: "🥬", desc: "Amarognolo, ottimo anche cotto" },
      { id: "rucola",       nome: "Rucola",           emoji: "🌿", desc: "Piccante, perfetta su carne e pizza" },
      { id: "spinaci",      nome: "Spinaci",          emoji: "🌿", desc: "Ricchi di ferro, perfetti in padella" },
      { id: "bietole",      nome: "Bietole",          emoji: "🌿", desc: "Delicate, ottime lessate" },
      { id: "broccoli",     nome: "Broccoli",         emoji: "🥦", desc: "Ottimi al vapore, pieni di vitamina C" },
      { id: "cavolfiore",   nome: "Cavolfiore",       emoji: "🥬", desc: "Versatile: al forno, gratinato o crudo" },
      { id: "cavolo",       nome: "Cavolo",           emoji: "🥬", desc: "Croccante, ottimo in insalata" },
      { id: "verza",        nome: "Verza",            emoji: "🥬", desc: "Perfetta per zuppe e involtini" },
      { id: "cavolo_nero",  nome: "Cavolo nero",      emoji: "🥬", desc: "Saporito, base della ribollita" },
      { id: "finocchi",     nome: "Finocchi",         emoji: "🥬", desc: "Croccanti e digestivi" },
      { id: "sedano",       nome: "Sedano",           emoji: "🌿", desc: "Base per soffritti, croccante da crudo" },
      { id: "porri",        nome: "Porri",            emoji: "🌿", desc: "Delicati, ottimi in vellutate" },
      { id: "cipolle",      nome: "Cipolle",          emoji: "🧅", desc: "Base di quasi ogni ricetta" },
      { id: "scalogno",     nome: "Scalogno",         emoji: "🧅", desc: "Più delicato della cipolla" },
      { id: "aglio",        nome: "Aglio",            emoji: "🧄", desc: "Poco basta per dare sapore" },
      { id: "asparagi",     nome: "Asparagi",         emoji: "🌿", desc: "Primaverili, ottimi con le uova" },
      { id: "fagiolini",    nome: "Fagiolini",        emoji: "🫛", desc: "Contorno leggero e veloce" },
      { id: "piselli",      nome: "Piselli freschi",  emoji: "🫛", desc: "Dolci, ottimi con il riso" },
      { id: "zucca",        nome: "Zucca",            emoji: "🎃", desc: "Dolce, perfetta per vellutate e risotti" },
      { id: "champignon",   nome: "Funghi champignon", emoji: "🍄", desc: "Sempre disponibili, versatili" },
      { id: "porcini",      nome: "Funghi porcini",   emoji: "🍄", desc: "Pregiati, ottimi con la pasta" },
      { id: "mais",         nome: "Mais",             emoji: "🌽", desc: "Dolce, ottimo nelle insalate" },
      { id: "ravanelli",    nome: "Ravanelli",        emoji: "🌶️", desc: "Piccanti e croccanti" },
    ],
  },
  {
    id: "carne", nome: "Carne", emoji: "🥩", colore: "#c0392b",
    descrizione: "Fresca, rossa e bianca",
    guida: [
      { icon: "🎨", titolo: "Controlla il colore", testo: "Il manzo è rosso vivo, il pollo rosa chiaro. Colori spenti o grigi = non fresca." },
      { icon: "📅", titolo: "Leggi sempre la scadenza", testo: "Scegli la data più lontana e controlla che la confezione sia integra." },
      { icon: "❄️", titolo: "Deve essere ben refrigerata", testo: "Prendila per ultima e portala a casa in fretta." },
      { icon: "💧", titolo: "Attenzione al liquido", testo: "Troppo liquido nella vaschetta indica scongelamento o carne vecchia." },
    ],
    prodotti: [
      { id: "petto_pollo",    nome: "Petto di pollo",   emoji: "🍗", desc: "Il taglio più magro, veloce da cucinare" },
      { id: "cosce_pollo",    nome: "Cosce di pollo",   emoji: "🍗", desc: "Più saporite, ottime al forno" },
      { id: "alette_pollo",   nome: "Alette di pollo",  emoji: "🍗", desc: "Economiche, perfette per il barbecue" },
      { id: "pollo_intero",   nome: "Pollo intero",     emoji: "🍗", desc: "Conveniente, ottimo arrosto" },
      { id: "tacchino",       nome: "Tacchino",         emoji: "🦃", desc: "Leggero e digeribile" },
      { id: "fesa_tacchino",  nome: "Fesa di tacchino", emoji: "🦃", desc: "Magrissima, ottima a fettine" },
      { id: "manzo",          nome: "Manzo",            emoji: "🥩", desc: "Ricco di ferro e proteine" },
      { id: "bistecca_manzo", nome: "Bistecca di manzo", emoji: "🥩", desc: "Da cuocere alla griglia o in padella" },
      { id: "vitello",        nome: "Vitello",          emoji: "🥩", desc: "Tenero e delicato" },
      { id: "maiale",         nome: "Maiale",           emoji: "🥓", desc: "Saporito, ottimo alla griglia" },
      { id: "lonza_maiale",   nome: "Lonza di maiale",  emoji: "🥩", desc: "Taglio magro, per fettine e arrosti" },
      { id: "braciola_maiale", nome: "Braciola di maiale", emoji: "🥩", desc: "Saporita, ottima ai ferri" },
      { id: "agnello",        nome: "Agnello",          emoji: "🐑", desc: "Tenero, ideale per le feste" },
      { id: "costolette_agnello", nome: "Costolette di agnello", emoji: "🍖", desc: "Tenere, perfette alla scottadito" },
      { id: "coniglio",       nome: "Coniglio",         emoji: "🐇", desc: "Magro e digeribile" },
      { id: "macinato_bovino", nome: "Macinato bovino", emoji: "🍖", desc: "Per polpette e ragù" },
      { id: "macinato_misto", nome: "Macinato misto",   emoji: "🍖", desc: "Più saporito, ideale per il ragù" },
      { id: "hamburger",      nome: "Hamburger",        emoji: "🍔", desc: "Pronto in pochi minuti" },
      { id: "salsicce",       nome: "Salsicce",         emoji: "🌭", desc: "Saporite, ottime in padella o griglia" },
      { id: "polpette",       nome: "Polpette",         emoji: "🍖", desc: "Pronte da cuocere" },
      { id: "arrosto",        nome: "Arrosto",          emoji: "🍖", desc: "Per il pranzo della domenica" },
      { id: "costine",        nome: "Costine",          emoji: "🍖", desc: "Perfette al forno o al barbecue" },
      { id: "spezzatino",     nome: "Spezzatino",       emoji: "🍲", desc: "Per stufati e umidi" },
    ],
  },
  {
    id: "pesce", nome: "Pesce", emoji: "🐟", colore: "#2980b9",
    descrizione: "Fresco e frutti di mare",
    guida: [
      { icon: "👁️", titolo: "Guarda gli occhi", testo: "Devono essere lucidi e sporgenti. Occhi opachi e infossati = pesce vecchio." },
      { icon: "🔴", titolo: "Controlla le branchie", testo: "Rosse e umide se fresco. Marroni o secche se non lo è." },
      { icon: "👃", titolo: "L'odore deve essere di mare", testo: "Il pesce fresco sa di salsedine, non di ammoniaca." },
      { icon: "✨", titolo: "La pelle deve brillare", testo: "Squame aderenti e lucide, carne soda al tatto." },
    ],
    prodotti: [
      { id: "salmone",      nome: "Salmone",      emoji: "🍣", desc: "Ricco di omega-3, ottimo al forno" },
      { id: "tonno",        nome: "Tonno",        emoji: "🐟", desc: "Saporito, ottimo scottato" },
      { id: "merluzzo",     nome: "Merluzzo",     emoji: "🐟", desc: "Magro e digeribile, adatto a tutti" },
      { id: "nasello",      nome: "Nasello",      emoji: "🐟", desc: "Delicato, ideale per i più piccoli" },
      { id: "orata",        nome: "Orata",        emoji: "🐠", desc: "Delicata, perfetta al forno" },
      { id: "branzino",     nome: "Branzino",     emoji: "🐟", desc: "Carne bianca e delicata" },
      { id: "sogliola",     nome: "Sogliola",     emoji: "🐟", desc: "Delicata, si cuoce in pochi minuti" },
      { id: "trota",        nome: "Trota",        emoji: "🐟", desc: "Economica e saporita" },
      { id: "sgombro",      nome: "Sgombro",      emoji: "🐟", desc: "Economico e ricchissimo di omega-3" },
      { id: "pesce_spada",  nome: "Pesce spada",  emoji: "🐟", desc: "Compatto, ottimo alla griglia" },
      { id: "alici",        nome: "Alici",        emoji: "🐟", desc: "Economiche e saporitissime" },
      { id: "sardine",      nome: "Sardine",      emoji: "🐟", desc: "Pesce azzurro ricco di omega-3" },
      { id: "calamari",     nome: "Calamari",     emoji: "🦑", desc: "Ottimi fritti o in umido" },
      { id: "seppie",       nome: "Seppie",       emoji: "🦑", desc: "Saporite, ottime in umido" },
      { id: "polpo",        nome: "Polpo",        emoji: "🐙", desc: "Perfetto con patate" },
      { id: "gamberi",      nome: "Gamberi",      emoji: "🦐", desc: "Veloci da cuocere, ottimi in padella" },
      { id: "scampi",       nome: "Scampi",       emoji: "🦐", desc: "Pregiati, ottimi alla griglia" },
      { id: "cozze",        nome: "Cozze",        emoji: "🦪", desc: "Economiche e saporite, ottime in bianco" },
      { id: "vongole",      nome: "Vongole",      emoji: "🦪", desc: "Per la pasta più classica che c'è" },
    ],
  },
  {
    id: "latticini", nome: "Latticini e Uova", emoji: "🥚", colore: "#f39c12",
    descrizione: "Latte, formaggi e derivati",
    guida: [
      { icon: "📅", titolo: "Guarda bene la data", testo: "Prendi la confezione con la scadenza più lontana, spesso è in fondo allo scaffale." },
      { icon: "📦", titolo: "Confezione integra", testo: "Niente gonfiori o ammaccature: potrebbero indicare alterazioni." },
      { icon: "❄️", titolo: "Catena del freddo", testo: "Prendili alla fine della spesa e mettili subito in frigo." },
      { icon: "🏷️", titolo: "Leggi gli ingredienti", testo: "Meno ingredienti ci sono, più il prodotto è genuino." },
    ],
    prodotti: [
      { id: "latte",            nome: "Latte",                emoji: "🥛", desc: "Base della colazione" },
      { id: "latte_senza_lattosio", nome: "Latte senza lattosio", emoji: "🥛", desc: "Per chi è intollerante" },
      { id: "yogurt",           nome: "Yogurt",               emoji: "🫙", desc: "Ottimo con frutta e cereali" },
      { id: "yogurt_greco",     nome: "Yogurt greco",         emoji: "🫙", desc: "Più cremoso e proteico" },
      { id: "burro",            nome: "Burro",                emoji: "🧈", desc: "Per dolci e cotture saporite" },
      { id: "panna",            nome: "Panna",                emoji: "🥛", desc: "Per sughi cremosi e dolci" },
      { id: "mozzarella",       nome: "Mozzarella",           emoji: "🧀", desc: "Fresca, ideale per pizza e insalate" },
      { id: "mozzarella_bufala", nome: "Mozzarella di bufala", emoji: "🧀", desc: "Più saporita e cremosa" },
      { id: "ricotta",          nome: "Ricotta",              emoji: "🧀", desc: "Leggera, dolce o salata" },
      { id: "stracchino",       nome: "Stracchino",           emoji: "🧀", desc: "Cremoso, ottimo spalmato" },
      { id: "crescenza",        nome: "Crescenza",            emoji: "🧀", desc: "Delicata e morbida" },
      { id: "gorgonzola",       nome: "Gorgonzola",           emoji: "🧀", desc: "Saporito, ottimo con noci e miele" },
      { id: "parmigiano",       nome: "Parmigiano Reggiano",  emoji: "🧀", desc: "Insostituibile su pasta e risotti" },
      { id: "grana",            nome: "Grana Padano",         emoji: "🧀", desc: "Alternativa al parmigiano, più economica" },
      { id: "pecorino",         nome: "Pecorino",             emoji: "🧀", desc: "Saporito, base della cacio e pepe" },
      { id: "scamorza",         nome: "Scamorza",             emoji: "🧀", desc: "Ottima grigliata o affumicata" },
      { id: "provola",          nome: "Provola",              emoji: "🧀", desc: "Filante, perfetta per il forno" },
      { id: "mascarpone",       nome: "Mascarpone",           emoji: "🧀", desc: "Per il tiramisù e i dolci al cucchiaio" },
      { id: "formaggio_spalmabile", nome: "Formaggio spalmabile", emoji: "🧀", desc: "Per tartine e cheesecake" },
      { id: "kefir",            nome: "Kefir",                emoji: "🥛", desc: "Fermentato, fa bene all'intestino" },
      { id: "uova",             nome: "Uova",                 emoji: "🥚", desc: "Versatili e proteiche" },
    ],
  },
  {
    id: "pane", nome: "Pane e Cereali", emoji: "🍞", colore: "#d4a017",
    descrizione: "Pasta, riso, farine e impasti",
    guida: [
      { icon: "🥖", titolo: "La crosta deve suonare", testo: "Bussa sul pane: se suona vuoto è cotto bene." },
      { icon: "📅", titolo: "Pane del giorno", testo: "Chiedi quando è stato sfornato: quello fresco dura di più." },
      { icon: "🌾", titolo: "Guarda la farina", testo: "Integrale e semi-integrale saziano di più e hanno più fibre." },
      { icon: "💰", titolo: "La pasta di semola conviene", testo: "Costa poco e tiene bene la cottura. Controlla che sia di grano duro." },
    ],
    prodotti: [
      { id: "pane_bianco",     nome: "Pane bianco",      emoji: "🍞", desc: "Il classico di tutti i giorni" },
      { id: "pane_integrale",  nome: "Pane integrale",   emoji: "🥖", desc: "Più fibre, sazia di più" },
      { id: "pane_cereali",    nome: "Pane ai cereali",  emoji: "🥖", desc: "Saporito e ricco di semi" },
      { id: "pane_cassetta",   nome: "Pane in cassetta", emoji: "🍞", desc: "Per toast e tramezzini" },
      { id: "focaccia",        nome: "Focaccia",         emoji: "🫓", desc: "Perfetta per spuntini" },
      { id: "piadina",         nome: "Piadina",          emoji: "🫓", desc: "Veloce da farcire come vuoi" },
      { id: "grissini",        nome: "Grissini",         emoji: "🥖", desc: "Croccanti, ottimi con i salumi" },
      { id: "crackers",        nome: "Crackers",         emoji: "🍘", desc: "Spuntino salato leggero" },
      { id: "fette_biscottate", nome: "Fette biscottate", emoji: "🍞", desc: "Colazione veloce e leggera" },
      { id: "farina_00",       nome: "Farina 00",        emoji: "🌾", desc: "Per pizza, dolci e panature" },
      { id: "farina_integrale", nome: "Farina integrale", emoji: "🌾", desc: "Più fibre nei tuoi impasti" },
      { id: "semola",          nome: "Semola",           emoji: "🌾", desc: "Per pane e pasta fatti in casa" },
      { id: "lievito",         nome: "Lievito",          emoji: "🧫", desc: "Di birra o istantaneo" },
      { id: "pasta",           nome: "Pasta",            emoji: "🍝", desc: "Il piatto italiano per eccellenza" },
      { id: "spaghetti",       nome: "Spaghetti",        emoji: "🍝", desc: "Il formato lungo più classico" },
      { id: "penne",           nome: "Penne",            emoji: "🍝", desc: "Formato corto, ottime al forno" },
      { id: "pasta_integrale", nome: "Pasta integrale",  emoji: "🍝", desc: "Più fibre, indice glicemico più basso" },
      { id: "pasta_fresca",    nome: "Pasta fresca",     emoji: "🍝", desc: "Cuoce in 3 minuti" },
      { id: "lasagne",         nome: "Lasagne",          emoji: "🍝", desc: "Per il pranzo della domenica" },
      { id: "tortellini",      nome: "Tortellini",       emoji: "🥟", desc: "Pronti in pochi minuti" },
      { id: "gnocchi",         nome: "Gnocchi",          emoji: "🥟", desc: "Cuociono in due minuti" },
      { id: "riso",            nome: "Riso",             emoji: "🍚", desc: "Versatile, per risotti e insalate" },
      { id: "riso_basmati",    nome: "Riso basmati",     emoji: "🍚", desc: "Profumato, per piatti etnici" },
      { id: "riso_arborio",    nome: "Riso arborio",     emoji: "🍚", desc: "Il migliore per i risotti" },
      { id: "cous_cous",       nome: "Cous cous",        emoji: "🍚", desc: "Pronto in 5 minuti, ottimo d'estate" },
      { id: "orzo",            nome: "Orzo",             emoji: "🌾", desc: "Ottimo in zuppe e insalate fredde" },
      { id: "farro",           nome: "Farro",            emoji: "🌾", desc: "Antico e ricco di fibre" },
      { id: "avena",           nome: "Avena",            emoji: "🌾", desc: "Perfetta per il porridge" },
      { id: "cereali",         nome: "Cereali",          emoji: "🥣", desc: "Colazione croccante ed energetica" },
    ],
  },
  {
    id: "salumi", nome: "Salumi", emoji: "🥓", colore: "#8e44ad",
    descrizione: "Affettati e insaccati",
    guida: [
      { icon: "🎨", titolo: "Colore naturale", testo: "Rosa o rosso naturale. Colori troppo accesi indicano molti conservanti." },
      { icon: "✂️", titolo: "Meglio al banco", testo: "L'affettato fresco al momento dura meno ma è più saporito." },
      { icon: "🏷️", titolo: "Cerca le certificazioni", testo: "DOP e IGP garantiscono origine e metodo di produzione." },
      { icon: "⚖️", titolo: "Compra poco e spesso", testo: "Gli affettati si conservano pochi giorni in frigo." },
    ],
    prodotti: [
      { id: "prosciutto_cotto", nome: "Prosciutto cotto", emoji: "🍖", desc: "Delicato, piace a tutti" },
      { id: "prosciutto_crudo", nome: "Prosciutto crudo", emoji: "🥓", desc: "Saporito, ottimo con melone" },
      { id: "mortadella",   nome: "Mortadella",   emoji: "🍖", desc: "Morbida e profumata" },
      { id: "salame",       nome: "Salame",       emoji: "🥩", desc: "Perfetto per taglieri e panini" },
      { id: "speck",        nome: "Speck",        emoji: "🥓", desc: "Affumicato, ottimo anche cotto" },
      { id: "bresaola",     nome: "Bresaola",     emoji: "🥩", desc: "Magra e proteica, con rucola e grana" },
      { id: "pancetta",     nome: "Pancetta",     emoji: "🥓", desc: "Per carbonara e sughi saporiti" },
      { id: "coppa",        nome: "Coppa",        emoji: "🥩", desc: "Saporita e profumata" },
      { id: "wurstel",      nome: "Würstel",      emoji: "🌭", desc: "Veloci, piacciono ai più giovani" },
    ],
  },
  {
    id: "dispensa", nome: "Dispensa", emoji: "🥫", colore: "#e67e22",
    descrizione: "Conserve, condimenti e prodotti a lunga durata",
    guida: [
      { icon: "📅", titolo: "Durano ma non per sempre", testo: "Anche scatolette e barattoli hanno una scadenza: controllala." },
      { icon: "🥫", titolo: "Niente lattine ammaccate", testo: "Ammaccature o rigonfiamenti possono indicare contaminazione." },
      { icon: "💰", titolo: "Qui conviene fare scorta", testo: "I prodotti a lunga conservazione sono ideali per le offerte 3x2." },
      { icon: "🫒", titolo: "L'olio buono si vede", testo: "Extravergine in bottiglia scura, con origine indicata in etichetta." },
    ],
    prodotti: [
      { id: "olio_oliva",     nome: "Olio extravergine", emoji: "🫒", desc: "Base della cucina italiana" },
      { id: "olio_semi",      nome: "Olio di semi",      emoji: "🫗", desc: "Per friggere, più economico" },
      { id: "aceto",          nome: "Aceto",             emoji: "🫗", desc: "Per condire e conservare" },
      { id: "aceto_balsamico", nome: "Aceto balsamico",  emoji: "🫗", desc: "Dolce e denso, per insalate e carne" },
      { id: "sale",           nome: "Sale",              emoji: "🧂", desc: "Non deve mai mancare" },
      { id: "zucchero",       nome: "Zucchero",          emoji: "🍬", desc: "Per dolci e caffè" },
      { id: "zucchero_canna", nome: "Zucchero di canna", emoji: "🍬", desc: "Più aromatico, meno raffinato" },
      { id: "miele",          nome: "Miele",             emoji: "🍯", desc: "Dolcificante naturale" },
      { id: "marmellata",     nome: "Marmellata",        emoji: "🍓", desc: "Per la colazione con le fette" },
      { id: "crema_spalmabile", nome: "Crema spalmabile", emoji: "🍫", desc: "Per le colazioni golose" },
      { id: "biscotti",       nome: "Biscotti",          emoji: "🍪", desc: "Colazione e merenda" },
      { id: "tonno_scatola",  nome: "Tonno in scatola",  emoji: "🥫", desc: "Proteine sempre pronte" },
      { id: "sgombro_scatola", nome: "Sgombro in scatola", emoji: "🥫", desc: "Economico e ricco di omega-3" },
      { id: "pelati",         nome: "Pomodori pelati",   emoji: "🥫", desc: "Per sughi veloci e genuini" },
      { id: "passata",        nome: "Passata",           emoji: "🥫", desc: "Sugo pronto in pochi minuti" },
      { id: "concentrato",    nome: "Concentrato di pomodoro", emoji: "🥫", desc: "Insaporisce sughi e stufati" },
      { id: "legumi_scatola", nome: "Legumi in scatola", emoji: "🫘", desc: "Pronti in 2 minuti" },
      { id: "ceci",           nome: "Ceci",              emoji: "🫘", desc: "Per hummus, zuppe e insalate" },
      { id: "fagioli",        nome: "Fagioli",           emoji: "🫘", desc: "Proteine vegetali economiche" },
      { id: "lenticchie",     nome: "Lenticchie",        emoji: "🫘", desc: "Cuociono senza ammollo" },
      { id: "piselli_scatola", nome: "Piselli in scatola", emoji: "🫛", desc: "Sempre pronti in dispensa" },
      { id: "olive_verdi",    nome: "Olive verdi",       emoji: "🫒", desc: "Per aperitivi e sughi" },
      { id: "olive_nere",     nome: "Olive nere",        emoji: "🫒", desc: "Più dolci, ottime sulla pizza" },
      { id: "capperi",        nome: "Capperi",           emoji: "🫒", desc: "Danno sapore a sughi e insalate" },
      { id: "maionese",       nome: "Maionese",          emoji: "🥫", desc: "Per panini e insalate fredde" },
      { id: "ketchup",        nome: "Ketchup",           emoji: "🍅", desc: "Il classico per patatine" },
      { id: "senape",         nome: "Senape",            emoji: "🥫", desc: "Per hot dog e carne" },
      { id: "pesto",          nome: "Pesto",             emoji: "🌿", desc: "Sugo pronto in un attimo" },
      { id: "pangrattato",    nome: "Pangrattato",       emoji: "🍞", desc: "Per panature e gratin" },
      { id: "dadi",           nome: "Dadi da brodo",     emoji: "🧊", desc: "Base rapida per zuppe e risotti" },
      { id: "spezie",         nome: "Spezie",            emoji: "🌶️", desc: "Danno sapore senza aggiungere sale" },
      { id: "pepe",           nome: "Pepe",              emoji: "🧂", desc: "Meglio macinato al momento" },
      { id: "origano",        nome: "Origano",           emoji: "🌿", desc: "Per pizza, pomodori e insalate" },
      { id: "basilico",       nome: "Basilico",          emoji: "🌿", desc: "Fresco o essiccato, per il pesto" },
      { id: "rosmarino",      nome: "Rosmarino",         emoji: "🌿", desc: "Per patate e arrosti" },
    ],
  },
  {
    id: "surgelati", nome: "Surgelati", emoji: "🧊", colore: "#16a085",
    descrizione: "Congelati e gelati",
    guida: [
      { icon: "🧊", titolo: "Niente ghiaccio nella busta", testo: "Cristalli o blocchi di ghiaccio = il prodotto si è scongelato e ricongelato." },
      { icon: "📦", titolo: "Confezione integra", testo: "Buste rotte o aperte compromettono la conservazione." },
      { icon: "🛒", titolo: "Prendili per ultimi", testo: "Devono restare congelati fino a casa. Usa una borsa termica." },
      { icon: "🌡️", titolo: "Controlla il banco", testo: "Il prodotto non deve superare la linea di carico del freezer." },
    ],
    prodotti: [
      { id: "verdure_surgelate", nome: "Verdure surgelate", emoji: "🥦", desc: "Pronte all'uso, durano mesi" },
      { id: "verdure_grigliate_surgelate", nome: "Verdure grigliate surgelate", emoji: "🥦", desc: "Già grigliate, pronte in pochi minuti" },
      { id: "spinaci_surgelati", nome: "Spinaci surgelati", emoji: "🥬", desc: "Già porzionati, pronti in padella" },
      { id: "piselli_surgelati", nome: "Piselli surgelati", emoji: "🫛", desc: "Sempre pronti, dolci come freschi" },
      { id: "patatine_fritte",   nome: "Patatine fritte",   emoji: "🍟", desc: "Ottime al forno, meno unte" },
      { id: "pizza_surgelata",   nome: "Pizza surgelata",   emoji: "🍕", desc: "Cena veloce quando non hai tempo" },
      { id: "pesce_surgelato",   nome: "Pesce surgelato",   emoji: "🐟", desc: "Comodo ed economico" },
      { id: "bastoncini",        nome: "Bastoncini di pesce", emoji: "🐟", desc: "Pronti in 15 minuti" },
      { id: "gelato",            nome: "Gelato",            emoji: "🍨", desc: "Il dolce sempre pronto" },
      { id: "minestrone",        nome: "Minestrone",        emoji: "🥣", desc: "Verdure pronte per la zuppa" },
      { id: "frutti_bosco",      nome: "Frutti di bosco surgelati", emoji: "🫐", desc: "Per frullati e dolci tutto l'anno" },
    ],
  },
  {
    id: "bevande", nome: "Bevande", emoji: "🥤", colore: "#3498db",
    descrizione: "Acqua, bibite, caffè e alcolici",
    guida: [
      { icon: "💧", titolo: "L'acqua del rubinetto va benissimo", testo: "In Italia è controllata e sicura. Ti fa risparmiare centinaia di euro l'anno." },
      { icon: "🏷️", titolo: "Leggi gli zuccheri", testo: "Molte bibite hanno 10 cucchiaini di zucchero a lattina. Guarda l'etichetta." },
      { icon: "📦", titolo: "Le confezioni grandi convengono", testo: "Ma solo se le consumi: controlla sempre il prezzo al litro." },
      { icon: "🧃", titolo: "Succo o nettare?", testo: "Il 'succo 100%' non ha zuccheri aggiunti, il 'nettare' sì." },
    ],
    prodotti: [
      { id: "acqua_naturale",  nome: "Acqua naturale",   emoji: "💧", desc: "L'essenziale, meglio se del rubinetto" },
      { id: "acqua_frizzante", nome: "Acqua frizzante",  emoji: "🫧", desc: "Per chi la preferisce gassata" },
      { id: "succo_frutta",    nome: "Succhi di frutta", emoji: "🧃", desc: "Scegli quelli senza zuccheri aggiunti" },
      { id: "bibite",          nome: "Bibite gassate",   emoji: "🥤", desc: "Occhio agli zuccheri" },
      { id: "te",              nome: "Tè",               emoji: "🍵", desc: "Caldo, poche calorie" },
      { id: "te_freddo",       nome: "Tè freddo",        emoji: "🧊", desc: "Dissetante, meglio se poco zuccherato" },
      { id: "caffe",           nome: "Caffè",            emoji: "☕", desc: "Il rito irrinunciabile" },
      { id: "latte_vegetale",  nome: "Latte vegetale",   emoji: "🥛", desc: "Soia, avena o mandorla" },
      { id: "birra",           nome: "Birra",            emoji: "🍺", desc: "Per le serate con gli amici" },
      { id: "vino",            nome: "Vino",             emoji: "🍷", desc: "Anche i vini economici possono essere buoni" },
      { id: "spumante",        nome: "Spumante",         emoji: "🍾", desc: "Per brindisi e occasioni" },
      { id: "energy_drink",    nome: "Bevande energetiche", emoji: "⚡", desc: "Molta caffeina, usale con moderazione" },
    ],
  },
  {
    id: "colazione", nome: "Colazione e Snack", emoji: "🍪", colore: "#e91e63",
    descrizione: "Dolci e merende",
    guida: [
      { icon: "🏷️", titolo: "Leggi la lista ingredienti", testo: "Sono in ordine di quantità: se lo zucchero è tra i primi, ce n'è tanto." },
      { icon: "🥜", titolo: "Occhio agli allergeni", testo: "Sono scritti in grassetto nell'elenco ingredienti." },
      { icon: "📊", titolo: "Guarda le porzioni", testo: "I valori nutrizionali sono spesso per 100g, non per confezione." },
      { icon: "💡", titolo: "Alternative più sane", testo: "Frutta secca e yogurt saziano più delle merendine e costano meno." },
    ],
    prodotti: [
      { id: "cornetti",     nome: "Cornetti",        emoji: "🥐", desc: "Colazione all'italiana" },
      { id: "merendine",    nome: "Merendine",       emoji: "🧁", desc: "Comode ma ricche di zuccheri" },
      { id: "barrette",     nome: "Barrette",        emoji: "🍫", desc: "Snack veloce da borsa" },
      { id: "frutta_secca", nome: "Frutta secca",    emoji: "🥜", desc: "Energia buona per gli spuntini" },
      { id: "patatine",     nome: "Patatine",        emoji: "🍟", desc: "Per le serate film" },
      { id: "popcorn",      nome: "Popcorn",         emoji: "🍿", desc: "Leggeri se non conditi" },
      { id: "cioccolato",   nome: "Cioccolato",      emoji: "🍫", desc: "Fondente sopra il 70% è più sano" },
      { id: "caramelle",    nome: "Caramelle",       emoji: "🍬", desc: "Con moderazione" },
      { id: "chewing_gum",  nome: "Chewing gum",     emoji: "🫧", desc: "Meglio senza zucchero" },
      { id: "wafer",        nome: "Wafer",           emoji: "🍫", desc: "Croccanti e golosi" },
      { id: "gallette",     nome: "Gallette di riso", emoji: "🍘", desc: "Leggere, ottime con la crema" },
    ],
  },
  {
    id: "casa", nome: "Casa e Cura", emoji: "🧼", colore: "#9b59b6",
    descrizione: "Detersivi, carta e igiene personale",
    guida: [
      { icon: "💰", titolo: "Guarda il prezzo al litro", testo: "I concentrati sembrano cari ma rendono di più. Fai il conto." },
      { icon: "🏷️", titolo: "Le marche del supermercato", testo: "Spesso sono prodotte negli stessi stabilimenti delle marche famose, ma costano meno." },
      { icon: "🌿", titolo: "Occhio all'ecolabel", testo: "Il marchio Ecolabel UE garantisce minor impatto ambientale." },
      { icon: "📦", titolo: "Le ricariche convengono", testo: "Costano meno e producono meno plastica." },
    ],
    prodotti: [
      { id: "carta_igienica",  nome: "Carta igienica",     emoji: "🧻", desc: "Le confezioni grandi convengono" },
      { id: "carta_cucina",    nome: "Carta cucina",       emoji: "🧻", desc: "Sempre utile in cucina" },
      { id: "fazzoletti",      nome: "Fazzoletti",         emoji: "🤧", desc: "Da tenere sempre in borsa" },
      { id: "sacchetti",       nome: "Sacchetti spazzatura", emoji: "🗑️", desc: "Controlla i litri della busta" },
      { id: "pellicola",       nome: "Pellicola alimentare", emoji: "📦", desc: "Per conservare in frigo" },
      { id: "alluminio",       nome: "Carta alluminio",    emoji: "📦", desc: "Per forno e conservazione" },
      { id: "carta_forno",     nome: "Carta forno",        emoji: "📄", desc: "Evita che il cibo si attacchi" },
      { id: "spugne",          nome: "Spugne",             emoji: "🧽", desc: "Da cambiare spesso" },
      { id: "detersivo_piatti", nome: "Detersivo piatti",  emoji: "🧴", desc: "Indispensabile in cucina" },
      { id: "detersivo_lavatrice", nome: "Detersivo lavatrice", emoji: "🧴", desc: "Controlla il numero di lavaggi" },
      { id: "ammorbidente",    nome: "Ammorbidente",       emoji: "🧴", desc: "Profuma e ammorbidisce" },
      { id: "candeggina",      nome: "Candeggina",         emoji: "🧴", desc: "Disinfetta, usala diluita" },
      { id: "detersivo_pavimenti", nome: "Detersivo pavimenti", emoji: "🧴", desc: "Per le pulizie di casa" },
      { id: "sapone_mani",     nome: "Sapone mani",        emoji: "🧼", desc: "Meglio con ricarica" },
      { id: "bagnoschiuma",    nome: "Bagnoschiuma",       emoji: "🧴", desc: "Per la doccia quotidiana" },
      { id: "shampoo",         nome: "Shampoo",            emoji: "🧴", desc: "Scegli in base al tuo capello" },
      { id: "balsamo",         nome: "Balsamo",            emoji: "🧴", desc: "Rende i capelli più morbidi" },
      { id: "dentifricio",     nome: "Dentifricio",        emoji: "🪥", desc: "Con fluoro per le carie" },
      { id: "spazzolino",      nome: "Spazzolino",         emoji: "🪥", desc: "Da cambiare ogni 3 mesi" },
      { id: "deodorante",      nome: "Deodorante",         emoji: "🧴", desc: "Per la freschezza quotidiana" },
      { id: "rasoi",           nome: "Rasoi",              emoji: "🪒", desc: "Usa e getta o ricaricabili" },
      { id: "assorbenti",      nome: "Assorbenti",         emoji: "🩹", desc: "Da tenere sempre di scorta" },
      { id: "pannolini",       nome: "Pannolini",          emoji: "👶", desc: "Controlla la taglia e il prezzo al pezzo" },
    ],
  },
  {
    id: "pronti", nome: "Piatti pronti", emoji: "🥗", colore: "#00897b",
    descrizione: "Pasti veloci già preparati",
    guida: [
      { icon: "📅", titolo: "Scadenza molto ravvicinata", testo: "I piatti freschi durano pochi giorni: controlla sempre la data." },
      { icon: "🏷️", titolo: "Leggi il sale", testo: "I piatti pronti ne contengono molto più di quelli fatti in casa." },
      { icon: "💰", titolo: "Costano di più", testo: "Paghi la comodità: lo stesso piatto fatto da te costa la metà." },
      { icon: "❄️", titolo: "Rispetta la catena del freddo", testo: "Portali a casa in fretta e tienili sempre in frigo." },
    ],
    prodotti: [
      { id: "insalate_busta",  nome: "Insalate in busta",  emoji: "🥗", desc: "Pronte, ma lavale comunque" },
      { id: "zuppe_pronte",    nome: "Zuppe pronte",       emoji: "🥣", desc: "Calde in 3 minuti" },
      { id: "piatti_pronti",   nome: "Piatti pronti",      emoji: "🍱", desc: "Quando proprio non hai tempo" },
      { id: "pizze_fresche",   nome: "Pizze fresche",      emoji: "🍕", desc: "Da scaldare in forno" },
      { id: "panini_pronti",   nome: "Panini pronti",      emoji: "🥪", desc: "Pranzo veloce fuori casa" },
      { id: "tramezzini",      nome: "Tramezzini",         emoji: "🥪", desc: "Classici del bar" },
      { id: "affettati_conf",  nome: "Affettati confezionati", emoji: "🥓", desc: "Comodi ma più cari al kg" },
    ],
  },
];


export const TUTTI_I_PRODOTTI = CATEGORIE.flatMap(c =>
  c.prodotti.map(p => ({
    ...p,
    categoriaId:    c.id,
    categoriaNome:  c.nome,
    categoriaEmoji: c.emoji,
    categoriaColore: c.colore,
  }))
);

export const INFO_PRODOTTO = {
  mele: `🍎 Come riconoscere una mela di qualità

La mela fresca ha buccia lucida e tesa, senza rughe.

✅ Sceglilo se:
• È soda e croccante al tatto
• Ha un colore vivo e uniforme
• Emana un profumo dolce

❌ Evitalo se:
• È molle o cedevole
• Ha zone imbrunite o fori

💡 Le mele di settembre-novembre sono le più saporite.`,
  banane: `🍌 Come riconoscere una banana di qualità

Il colore ti dice quando mangiarla: verde acerba, gialla pronta, con puntini dolcissima.

✅ Sceglilo se:
• La buccia è gialla senza grandi macchie nere
• Il picciolo è integro
• Il casco è compatto

❌ Evitalo se:
• Ha la buccia molto scura o spaccata
• È molle sotto le dita

💡 Comprale un po' verdi: maturano in 2-3 giorni a casa.`,
  arance: `🍊 Come riconoscere un'arancia di qualità

Un'arancia buona è pesante: significa che è piena di succo.

✅ Sceglilo se:
• È pesante per la sua dimensione
• La buccia è soda e profumata
• Il colore è intenso

❌ Evitalo se:
• Ha zone molli o muffa vicino al picciolo
• La buccia è raggrinzita

💡 Le arance con la buccia leggermente ruvida sono spesso le più dolci.`,
  mandarini: `🍊 Come riconoscere i mandarini

La buccia deve staccarsi facilmente: se è troppo aderente non sono maturi.

✅ Sceglilo se:
• La buccia si stacca facilmente
• Profumano intensamente
• Sono pesanti

❌ Evitalo se:
• La buccia è secca o staccata dalla polpa
• Hanno zone molli

💡 I mandarini con la buccia un po' larga sono più facili da sbucciare.`,
  clementine: `🍊 Come riconoscere le clementine

Le clementine vere non hanno semi: è la loro caratteristica principale.

✅ Sceglilo se:
• Sono sode e pesanti
• La buccia è lucida e aderente
• Profumano

❌ Evitalo se:
• Sono leggere e vuote
• La buccia è avvizzita

💡 Si conservano meglio in frigo, dove durano fino a due settimane.`,
  limoni: `🍋 Come riconoscere un limone di qualità

Il limone perfetto ha buccia giallo brillante, senza macchie verdi o parti annerite.

✅ Sceglilo se:
• Il colore è giallo uniforme e vivace
• Ha un profumo agrumato intenso
• È pesante per le sue dimensioni

❌ Evitalo se:
• Ha zone molli o ammaccature
• La buccia è raggrinzita
• Ha macchie scure o muffa

💡 I limoni non trattati sono preferibili per le ricette con la scorza.`,
  lime: `🍋 Come riconoscere un lime di qualità

Il lime deve essere verde brillante: se ingiallisce sta invecchiando.

✅ Sceglilo se:
• È verde intenso e lucido
• Cede leggermente alla pressione
• È pesante

❌ Evitalo se:
• È giallo o marrone
• È duro come una pietra

💡 Rotolalo sul tavolo premendo prima di spremerlo: rilascia più succo.`,
  pere: `🍐 Come riconoscere una pera di qualità

La pera si controlla vicino al picciolo: se cede leggermente lì, è pronta.

✅ Sceglilo se:
• Cede appena sotto il picciolo
• La buccia è integra
• Profuma dolce

❌ Evitalo se:
• È dura come un sasso (acerba)
• Ha zone marroni e molli

💡 Le pere maturano in fretta: compra quelle sode e aspetta 1-2 giorni.`,
  pesche: `🍑 Come riconoscere una pesca di qualità

Il profumo è il test migliore: se non profuma, non avrà sapore.

✅ Sceglilo se:
• Profuma intensamente
• Cede leggermente al tatto
• Il colore è caldo e vivo

❌ Evitalo se:
• È dura e inodore
• Ha ammaccature scure

💡 Non tenerle in frigo: perdono aroma. Meglio a temperatura ambiente.`,
  nettarine: `🍑 Come riconoscere le nettarine

Come le pesche ma con buccia liscia: stessi criteri di scelta.

✅ Sceglilo se:
• La buccia è tesa e lucida
• Cede leggermente
• Profuma dolce

❌ Evitalo se:
• È dura e senza profumo
• Ha zone infossate

💡 Durano un po' più delle pesche perché la buccia liscia le protegge.`,
  albicocche: `🍑 Come riconoscere le albicocche

L'albicocca matura ha colore arancione carico, mai giallo pallido.

✅ Sceglilo se:
• Il colore è arancione intenso
• Cede leggermente
• Profuma

❌ Evitalo se:
• È gialla pallida (acerba)
• È molle o raggrinzita

💡 Le albicocche non maturano molto dopo la raccolta: compra quelle già pronte.`,
  susine: `🍑 Come riconoscere le susine

La patina bianca sulla buccia è naturale e indica freschezza.

✅ Sceglilo se:
• Hanno la pruina bianca
• Cedono leggermente
• Il colore è uniforme

❌ Evitalo se:
• Sono dure
• Hanno spaccature o muffa

💡 Lasciale a temperatura ambiente un giorno se sono ancora sode.`,
  ciliegie: `🍒 Come riconoscere le ciliegie

Il picciolo verde e attaccato è il segno più affidabile di freschezza.

✅ Sceglilo se:
• Il picciolo è verde e ben attaccato
• Sono sode e lucide
• Il colore è intenso

❌ Evitalo se:
• Il picciolo è secco o assente
• Sono molli o spaccate

💡 Non lavarle prima di conservarle: l'umidità le fa marcire.`,
  fragole: `🍓 Come riconoscere le fragole di qualità

Le fragole non maturano dopo la raccolta: devono essere già rosse.

✅ Sceglilo se:
• Sono rosse fino al picciolo
• Il ciuffo verde è fresco
• Profumano intensamente

❌ Evitalo se:
• Hanno zone bianche o verdi
• Sono molli o hanno muffa

💡 Controlla il fondo della vaschetta: se è macchiato, sotto sono rovinate.`,
  lamponi: `🫐 Come riconoscere i lamponi

I lamponi sono delicatissimi: guarda sempre il fondo della confezione.

✅ Sceglilo se:
• Sono sodi e di colore uniforme
• La confezione è asciutta
• Non sono schiacciati

❌ Evitalo se:
• Ci sono macchie di succo sul fondo
• Vedi muffe biancastre

💡 Consumali entro 1-2 giorni: sono tra i frutti più deperibili.`,
  mirtilli: `🫐 Come riconoscere i mirtilli

La patina bluastra opaca è naturale e segno di freschezza.

✅ Sceglilo se:
• Hanno la pruina bluastra
• Sono sodi e rotondi
• Rotolano liberamente

❌ Evitalo se:
• Sono molli o raggrinziti
• Sono appiccicati tra loro

💡 Si conservano fino a una settimana in frigo, meglio di altri frutti di bosco.`,
  more: `🫐 Come riconoscere le more

Le more nere e lucide sono mature; quelle rossastre sono acerbe e aspre.

✅ Sceglilo se:
• Sono nere e lucide
• Sono sode
• Si staccano intere

❌ Evitalo se:
• Hanno parti rosse (acerbe)
• Perdono succo

💡 Le more non maturano dopo la raccolta: scegli solo quelle già nere.`,
  uva_bianca: `🍇 Come riconoscere l'uva bianca

Guarda il raspo: se è verde e flessibile, l'uva è fresca.

✅ Sceglilo se:
• Gli acini sono sodi e attaccati
• C'è la pruina bianca naturale
• Il raspo è verde

❌ Evitalo se:
• Gli acini cadono da soli
• Ci sono chicchi raggrinziti

💡 La pruina bianca non è sporco: è un segno di freschezza.`,
  uva_nera: `🍇 Come riconoscere l'uva nera

L'uva nera matura ha colore profondo e uniforme, senza sfumature verdi.

✅ Sceglilo se:
• Il colore è scuro e uniforme
• Gli acini sono sodi
• Il raspo è verde

❌ Evitalo se:
• Ci sono acini verdastri
• Il raspo è secco e marrone

💡 L'uva nera ha più antiossidanti di quella bianca, soprattutto nella buccia.`,
  kiwi: `🥝 Come riconoscere un kiwi di qualità

Premi delicatamente: deve cedere appena, come una pesca matura.

✅ Sceglilo se:
• Cede leggermente sotto il pollice
• La buccia è integra
• Non ha zone molli

❌ Evitalo se:
• È durissimo (acerbo, aspro)
• Ha punti molli o raggrinziti

💡 Se è duro, mettilo in un sacchetto con una mela: matura più in fretta.`,
  ananas: `🍍 Come riconoscere un ananas maturo

Annusa la base: se profuma di dolce, è pronto. Se non ha odore, è acerbo.

✅ Sceglilo se:
• La base profuma intensamente
• Una foglia centrale si stacca facilmente
• È pesante

❌ Evitalo se:
• Non ha odore
• Ha zone molli o scure alla base

💡 Il colore della buccia non indica la maturazione: fidati del profumo.`,
  mango: `🥭 Come riconoscere un mango maturo

Il colore inganna: molte varietà restano verdi anche da mature. Vai di tatto e olfatto.

✅ Sceglilo se:
• Cede leggermente alla pressione
• Profuma vicino al picciolo
• È pesante

❌ Evitalo se:
• È durissimo
• Ha zone nere e molli

💡 Se è duro, lascialo 2-3 giorni fuori dal frigo: matura bene a casa.`,
  avocado: `🥑 Come riconoscere un avocado di qualità

Togli il picciolo: se sotto è verde è perfetto, se è marrone è troppo maturo.

✅ Sceglilo se:
• Cede leggermente alla pressione
• Sotto il picciolo è verde chiaro
• La buccia è integra

❌ Evitalo se:
• È molle o ha zone infossate
• Sotto il picciolo è nero

💡 Compralo duro e lascialo maturare a casa per 2-3 giorni.`,
  melone: `🍈 Come riconoscere un melone di qualità

Annusa la parte opposta al picciolo: se profuma di dolce, è pronto.

✅ Sceglilo se:
• Profuma vicino alla base
• La base cede leggermente
• È pesante

❌ Evitalo se:
• Non ha odore
• Ha zone molli o ammaccate

💡 Il retino sulla buccia deve essere in rilievo e ben definito.`,
  anguria: `🍉 Come riconoscere un'anguria di qualità

Bussa con le nocche: deve suonare vuota e profonda.

✅ Sceglilo se:
• Suona vuota quando la bussi
• Ha una macchia gialla dove appoggiava a terra
• È pesante

❌ Evitalo se:
• Suona ottusa e piena
• Non ha la macchia gialla

💡 La macchia gialla-crema indica che è maturata al sole, non raccolta acerba.`,
  fichi: `🫒 Come riconoscere i fichi

Il fico maturo è morbido e a volte ha una gocciolina di sciroppo sul fondo.

✅ Sceglilo se:
• È morbido al tatto
• La buccia è tesa ma cede
• Profuma dolce

❌ Evitalo se:
• È duro
• Ha odore acidulo (fermentato)

💡 I fichi durano pochissimo: consumali entro un giorno o due.`,
  melograno: `🍎 Come riconoscere un melograno

Il melograno buono è pesante e ha la buccia dura e tesa, spesso un po' squadrata.

✅ Sceglilo se:
• È pesante per la dimensione
• La buccia è dura e tesa
• Ha forma leggermente squadrata

❌ Evitalo se:
• È leggero
• La buccia è molle o spaccata

💡 I frutti più squadrati sono più pieni: la forma rotonda indica meno chicchi.`,
  pompelmo: `🍊 Come riconoscere un pompelmo

Come tutti gli agrumi, il peso indica quanto succo contiene.

✅ Sceglilo se:
• È pesante
• La buccia è soda e lucida
• Cede appena alla pressione

❌ Evitalo se:
• È leggero e vuoto
• La buccia è raggrinzita

💡 Il pompelmo rosa è più dolce di quello giallo, meno amaro.`,
  pomodori: `🍅 Come riconoscere un pomodoro di qualità

Un buon pomodoro è rosso vivo, pesante e profumato.

✅ Sceglilo se:
• Il colore è rosso intenso e uniforme
• Ha profumo dolce vicino al picciolo
• Il picciolo è verde brillante

❌ Evitalo se:
• Ha zone bianche o verdi
• Non ha odore

💡 I pomodori non vanno in frigo: perdono sapore.`,
  pomodorini: `🍅 Come riconoscere i pomodorini

I pomodorini attaccati al ramo si conservano più a lungo e profumano di più.

✅ Sceglilo se:
• Sono sodi e lucidi
• Il rametto è verde
• Profumano

❌ Evitalo se:
• Hanno spaccature
• Sono molli o raggrinziti

💡 Compra quelli col picciolo: durano giorni in più.`,
  zucchine: `🥒 Come riconoscere una zucchina di qualità

Le zucchine piccole sono più saporite e hanno meno semi.

✅ Sceglilo se:
• È soda e brillante
• La buccia è liscia e senza tagli
• È di dimensioni medio-piccole

❌ Evitalo se:
• È molle o gommosa
• Ha macchie scure

💡 Le zucchine molto grandi sono acquose e insipide.`,
  carote: `🥕 Come riconoscere una carota di qualità

Se ha ancora il ciuffo verde, è stata raccolta da poco.

✅ Sceglilo se:
• È soda e si spezza di netto
• Il colore è arancione vivo
• Non ha radichette bianche

❌ Evitalo se:
• È flessibile e si piega
• Ha zone verdi in cima

💡 Se le compri col ciuffo, toglilo subito a casa: consuma l'acqua della carota.`,
  patate: `🥔 Come riconoscere una patata di qualità

Le parti verdi contengono solanina, una sostanza da evitare.

✅ Sceglilo se:
• La buccia è integra e asciutta
• È soda al tatto
• Non ha germogli

❌ Evitalo se:
• Ha zone verdi (tossiche)
• Ha germogli lunghi
• È molle o raggrinzita

💡 Conservale al buio: la luce le fa diventare verdi.`,
  patate_dolci: `🍠 Come riconoscere le patate dolci

La buccia deve essere liscia e senza ammaccature, il colore intenso.

✅ Sceglilo se:
• È soda e pesante
• La buccia è liscia
• Il colore è uniforme

❌ Evitalo se:
• Ha zone molli o scure
• Ha germogli

💡 Non conservarle in frigo: il freddo le rende dure e insapore.`,
  melanzane: `🍆 Come riconoscere una melanzana di qualità

Premi con il dito: se il segno resta, è vecchia.

✅ Sceglilo se:
• La buccia è lucida e tesa
• Il picciolo è verde
• È pesante

❌ Evitalo se:
• Il segno del dito rimane
• La buccia è opaca o raggrinzita

💡 Le melanzane più piccole hanno meno semi e sono meno amare.`,
  peperoni: `🫑 Come riconoscere un peperone di qualità

La buccia deve essere tesa e lucida, senza avvallamenti.

✅ Sceglilo se:
• È sodo e pesante
• La buccia è tesa e lucida
• Il picciolo è verde

❌ Evitalo se:
• Ha zone molli o avvizzite
• La buccia è opaca

💡 I peperoni rossi sono più dolci: sono semplicemente più maturi dei verdi.`,
  cetrioli: `🥒 Come riconoscere un cetriolo di qualità

Il cetriolo fresco è duro come un bastone, senza parti molli.

✅ Sceglilo se:
• È duro e sodo
• La buccia è verde uniforme
• Non ha zone gialle

❌ Evitalo se:
• Si piega
• Ha estremità molli o gialle

💡 La buccia contiene molte fibre: se non è cerata, non sbucciarlo.`,
  lattuga: `🥬 Come riconoscere la lattuga fresca

Guarda il taglio del gambo: se è scuro, è stata raccolta da giorni.

✅ Sceglilo se:
• Le foglie sono turgide
• Il colore è vivo
• Il gambo è chiaro

❌ Evitalo se:
• Le foglie sono flosce o annerite
• Il gambo è marrone

💡 Le buste già lavate durano meno: consumale entro 2 giorni.`,
  rucola: `🌿 Come riconoscere la rucola

Le foglie devono essere verdi e integre, mai gialle sui bordi.

✅ Sceglilo se:
• Le foglie sono verde intenso
• Sono asciutte
• Profumano di pepato

❌ Evitalo se:
• Ci sono foglie gialle o annerite
• È bagnata nel sacchetto

💡 La rucola selvatica ha foglie più sottili e sapore più intenso.`,
  spinaci: `🌿 Come riconoscere gli spinaci freschi

Foglie verde scuro e croccanti: se sono scivolose, sono da buttare.

✅ Sceglilo se:
• Le foglie sono turgide e verdi
• Sono asciutte
• Il gambo è sodo

❌ Evitalo se:
• Le foglie sono scivolose o gialle
• C'è liquido nella busta

💡 Gli spinaci si riducono moltissimo in cottura: calcola il triplo del peso.`,
  broccoli: `🥦 Come riconoscere i broccoli

Le cime devono essere compatte e verde scuro, mai giallastre.

✅ Sceglilo se:
• Le cime sono compatte e verdi
• Il gambo è sodo
• Non ci sono fiori aperti

❌ Evitalo se:
• Le cime ingialliscono
• Ci sono fiorellini gialli aperti

💡 Il gambo è ottimo: sbuccialo e cuocilo, ha lo stesso sapore delle cime.`,
  cavolfiore: `🥬 Come riconoscere un cavolfiore

La testa deve essere bianca e compatta, le foglie esterne verdi e fresche.

✅ Sceglilo se:
• La testa è bianca e compatta
• Le foglie esterne sono verdi
• È pesante

❌ Evitalo se:
• Ha macchie marroni
• La testa è sfaldata

💡 Le macchie marroni si possono tagliare via: il resto è ancora buono.`,
  finocchi: `🥬 Come riconoscere i finocchi

I finocchi maschi (tondi) sono più teneri da crudi, quelli femmina (allungati) per la cottura.

✅ Sceglilo se:
• È sodo e bianco
• I ciuffi verdi sono freschi
• Non ha macchie

❌ Evitalo se:
• Ha strati esterni molli
• È giallastro o macchiato

💡 I finocchi tondi e panciuti sono più dolci e croccanti da crudi.`,
  cipolle: `🧅 Come riconoscere una cipolla di qualità

Deve essere dura come una pietra e con la buccia asciutta.

✅ Sceglilo se:
• È soda e pesante
• La buccia esterna è secca
• Il collo è chiuso

❌ Evitalo se:
• Ha punti molli
• Ha germogli verdi
• Il collo è umido

💡 Conservale in luogo asciutto e ventilato, mai in frigo.`,
  aglio: `🧄 Come riconoscere l'aglio

La testa deve essere compatta e dura, con la buccia integra.

✅ Sceglilo se:
• È sodo e compatto
• La buccia è intatta
• Non ha germogli

❌ Evitalo se:
• Gli spicchi cedono
• Ci sono germogli verdi
• Ci sono macchie scure

💡 Il germoglio verde interno è amaro: toglilo prima di cucinare.`,
  asparagi: `🌿 Come riconoscere gli asparagi

Le punte chiuse e compatte sono il segno di freschezza più affidabile.

✅ Sceglilo se:
• Le punte sono chiuse e compatte
• I gambi sono dritti e sodi
• Si spezzano di netto

❌ Evitalo se:
• Le punte sono aperte o molli
• I gambi sono flosci o rugosi

💡 Il gambo si spezza da solo nel punto giusto: piegalo e lascia fare a lui.`,
  champignon: `🍄 Come riconoscere gli champignon

Se il cappello è aperto e si vedono le lamelle scure, sono vecchi.

✅ Sceglilo se:
• Il cappello è chiuso sul gambo
• Sono bianchi e asciutti
• Sono sodi

❌ Evitalo se:
• Le lamelle scure sono visibili
• Sono viscidi o macchiati

💡 Gli champignon con cappello chiuso hanno sapore più delicato.`,
  zucca: `🎃 Come riconoscere una zucca

Bussa: deve suonare vuota. Il picciolo secco indica maturazione completa.

✅ Sceglilo se:
• Suona vuota
• Il picciolo è secco e legnoso
• La buccia è dura

❌ Evitalo se:
• Il picciolo è verde e tenero
• Ha zone molli

💡 Una zucca intera dura mesi in dispensa; una volta tagliata, pochi giorni in frigo.`,
  petto_pollo: `🍗 Come riconoscere il petto di pollo fresco

Il pollo fresco è rosa chiaro, mai grigio o giallastro.

✅ Sceglilo se:
• Il colore è rosa uniforme
• La carne è soda
• Non c'è liquido in eccesso

❌ Evitalo se:
• Ha riflessi grigi o verdastri
• Ha odore acre
• È viscido al tatto

💡 Cuocilo sempre bene: il pollo poco cotto può causare intossicazioni.`,
  cosce_pollo: `🍗 Come riconoscere le cosce di pollo

La pelle deve essere integra e di colore uniforme, senza chiazze.

✅ Sceglilo se:
• La pelle è tesa e integra
• Il colore è rosa-giallino uniforme
• Non c'è liquido

❌ Evitalo se:
• La pelle è viscida
• Ci sono chiazze scure

💡 Le cosce restano più morbide del petto: perdonano qualche minuto di cottura in più.`,
  manzo: `🥩 Come riconoscere il manzo di qualità

Il rosso vivo indica freschezza, il marrone indica esposizione prolungata.

✅ Sceglilo se:
• Il colore è rosso vivo
• Il grasso è bianco o crema
• La carne è compatta

❌ Evitalo se:
• È marrone o grigia
• Il grasso è giallo
• Ha odore forte

💡 Le venature di grasso rendono la carne più tenera e saporita.`,
  vitello: `🥩 Come riconoscere il vitello

Il vitello ha carne rosa chiaro, molto più pallida del manzo.

✅ Sceglilo se:
• Il colore è rosa chiaro
• La carne è soda ed elastica
• Il grasso è bianco

❌ Evitalo se:
• È rossa scura (allora è manzo)
• Ha zone grigie

💡 Il vitello cuoce prima del manzo: attento a non seccarlo.`,
  macinato_bovino: `🍖 Come riconoscere il macinato

Il macinato si ossida in fretta: comprarlo il giorno stesso è meglio.

✅ Sceglilo se:
• Il colore è rosso vivo in superficie
• Non c'è troppo liquido
• La data è quella odierna

❌ Evitalo se:
• È grigio o marrone
• Ha odore acidulo

💡 Consumalo entro 24 ore o congelalo subito.`,
  salsicce: `🌭 Come riconoscere le salsicce

Il budello deve essere teso e aderente, la carne di colore rosa vivo.

✅ Sceglilo se:
• Il budello è teso
• Il colore è rosa vivo
• Non c'è liquido nella vaschetta

❌ Evitalo se:
• Il budello è grinzoso
• Il colore è grigio
• C'è odore acidulo

💡 Bucale prima di cuocerle solo se vuoi ridurre il grasso: perderanno succosità.`,
  salmone: `🍣 Come riconoscere il salmone di qualità

Le venature bianche devono essere sottili e regolari.

✅ Sceglilo se:
• Il colore è rosa-arancio brillante
• La carne è soda ed elastica
• Profuma di mare

❌ Evitalo se:
• Il colore è spento o grigiastro
• La carne si sfalda
• Odora di ammoniaca

💡 Il salmone selvaggio ha colore più intenso di quello d'allevamento.`,
  tonno: `🐟 Come riconoscere il tonno fresco

Il tonno fresco è rosso vivo e compatto, senza aloni scuri.

✅ Sceglilo se:
• Il colore è rosso vivo uniforme
• La carne è compatta
• Profuma di mare

❌ Evitalo se:
• Ha aloni bruni o iridescenze
• È molle

💡 Il tonno si consuma preferibilmente il giorno stesso dell'acquisto.`,
  merluzzo: `🐟 Come riconoscere il merluzzo

La carne bianca deve essere lucida e compatta, mai opaca.

✅ Sceglilo se:
• La carne è bianca e lucida
• È soda al tatto
• Non ha odore forte

❌ Evitalo se:
• La carne è opaca o giallastra
• Si sfalda da sola

💡 Il merluzzo è ottimo anche surgelato: costa meno e la qualità è simile.`,
  orata: `🐠 Come riconoscere un'orata fresca

Occhi lucidi, branchie rosse e squame aderenti: i tre test classici.

✅ Sceglilo se:
• Gli occhi sono sporgenti e lucidi
• Le branchie sono rosso vivo
• Le squame aderiscono

❌ Evitalo se:
• Gli occhi sono infossati e opachi
• Le branchie sono marroni

💡 Premi la carne: se torna subito su, il pesce è fresco.`,
  branzino: `🐟 Come riconoscere un branzino fresco

Come per tutti i pesci interi, guarda occhi, branchie e rigidità.

✅ Sceglilo se:
• Il corpo è rigido
• Gli occhi sono lucidi
• Le branchie sono rosse

❌ Evitalo se:
• Il corpo è floscio
• Gli occhi sono lattiginosi

💡 Il branzino di lenza (pescato) ha carne più soda di quello d'allevamento.`,
  alici: `🐟 Come riconoscere le alici fresche

Le alici sono piccole e delicate: devono brillare e essere intatte.

✅ Sceglilo se:
• Sono lucide e argentee
• Sono intere e sode
• Odorano di mare

❌ Evitalo se:
• Sono opache
• La pelle si stacca
• Odorano forte

💡 Costano poco e sono ricchissime di omega-3: sono un ottimo affare.`,
  gamberi: `🦐 Come riconoscere i gamberi freschi

La testa nera è il primo segnale di deterioramento.

✅ Sceglilo se:
• Il guscio è lucido e aderente
• La testa è attaccata bene
• Odorano di mare

❌ Evitalo se:
• La testa è nera
• Sono molli
• Odorano di ammoniaca

💡 Se congelati, controlla che non ci sia troppo ghiaccio nella busta.`,
  cozze: `🦪 Come riconoscere le cozze fresche

Le cozze vive si chiudono se le tocchi: quelle aperte vanno scartate.

✅ Sceglilo se:
• I gusci sono chiusi
• Si chiudono se le picchietti
• Sono pesanti

❌ Evitalo se:
• Restano aperte
• Il guscio è rotto
• Odorano male

💡 Dopo la cottura, scarta quelle che sono rimaste chiuse.`,
  vongole: `🦪 Come riconoscere le vongole

Come le cozze: devono essere chiuse e reagire al tatto.

✅ Sceglilo se:
• I gusci sono chiusi e integri
• Reagiscono se toccate
• Odorano di mare

❌ Evitalo se:
• Sono aperte e non si chiudono
• Hanno guscio rotto

💡 Lasciale in acqua salata un paio d'ore: spurgano la sabbia.`,
  polpo: `🐙 Come riconoscere il polpo

La pelle deve essere integra e le ventose ben attaccate.

✅ Sceglilo se:
• La pelle è lucida e integra
• Le ventose sono sode
• Odora di mare

❌ Evitalo se:
• La pelle si stacca
• È viscido
• Ha odore forte

💡 Congelarlo prima di cuocerlo lo rende più tenero: è un trucco da chef.`,
  latte: `🥛 Come scegliere il latte

Fresco, a lunga conservazione o microfiltrato: cambiano durata e sapore.

✅ Sceglilo se:
• La confezione è integra e fredda
• La scadenza è lontana
• È stato conservato in frigo

❌ Evitalo se:
• La confezione è gonfia
• È stato fuori dal frigo

💡 Il latte fresco dura 5-6 giorni, quello UHT anche mesi ma solo da chiuso.`,
  yogurt: `🫙 Come scegliere lo yogurt

Meno ingredienti ci sono, meglio è: latte e fermenti bastano.

✅ Sceglilo se:
• La confezione non è gonfia
• La data è lontana
• Gli ingredienti sono pochi

❌ Evitalo se:
• Il coperchio è rigonfio
• C'è molto siero separato

💡 Lo yogurt bianco con frutta fresca aggiunta da te ha metà degli zuccheri di quello alla frutta.`,
  yogurt_greco: `🫙 Come scegliere lo yogurt greco

Il vero greco è colato, quindi più denso e più proteico.

✅ Sceglilo se:
• È denso e compatto
• Ha molte proteine in etichetta
• Pochi ingredienti

❌ Evitalo se:
• È liquido come uno yogurt normale
• Ha addensanti aggiunti

💡 Ottimo sostituto della panna acida nelle salse, con molte meno calorie.`,
  mozzarella: `🧀 Come riconoscere una mozzarella di qualità

Deve essere immersa nel suo liquido, mai asciutta.

✅ Sceglilo se:
• È bianca e lucida
• Il liquido è limpido
• Cede leggermente al tatto

❌ Evitalo se:
• Il liquido è torbido o giallo
• Ha odore acidulo
• È gommosa

💡 Toglila dal frigo mezz'ora prima di mangiarla: il sapore migliora molto.`,
  mozzarella_bufala: `🧀 Come riconoscere la mozzarella di bufala

La vera bufala DOP ha il marchio in confezione e sapore più deciso.

✅ Sceglilo se:
• Ha il marchio DOP
• È bianco porcellana
• Rilascia siero se tagliata

❌ Evitalo se:
• Non ha certificazione
• È giallastra

💡 La bufala non va mai in frigo prima di servirla: perde la sua cremosità.`,
  ricotta: `🧀 Come riconoscere la ricotta fresca

La ricotta fresca è compatta e non rilascia troppo siero.

✅ Sceglilo se:
• È bianca e compatta
• Poco siero nella vaschetta
• Profuma di latte

❌ Evitalo se:
• È giallastra
• Nuota nel siero
• Ha odore acidulo

💡 La ricotta dura pochissimo: consumala entro 2-3 giorni dall'acquisto.`,
  parmigiano: `🧀 Come riconoscere il parmigiano di qualità

Cerca la scritta puntinata sulla crosta: è il marchio di origine.

✅ Sceglilo se:
• Ha la scritta sulla crosta
• È granuloso e si sbriciola
• Ha cristalli bianchi

❌ Evitalo se:
• È gommoso o umido
• Ha muffe non naturali

💡 I cristalli bianchi non sono sale: sono un segno di lunga stagionatura.`,
  grana: `🧀 Come riconoscere il Grana Padano

Anche il Grana ha il suo marchio impresso sulla crosta.

✅ Sceglilo se:
• Ha il marchio sulla crosta
• È granuloso
• Il colore è paglierino

❌ Evitalo se:
• È troppo umido
• Ha crosta molle

💡 Costa meno del Parmigiano ed è ottimo per cucinare: risparmia dove non si nota.`,
  pecorino: `🧀 Come riconoscere il pecorino

Il pecorino stagionato è compatto e sbriciola; quello fresco è più morbido.

✅ Sceglilo se:
• La pasta è compatta
• Il colore è uniforme
• Ha odore intenso ma non pungente

❌ Evitalo se:
• Ha crepe con muffe
• È untuoso

💡 Il pecorino romano è molto salato: usane meno di quanto faresti col parmigiano.`,
  uova: `🥚 Come riconoscere le uova fresche

Il primo numero del codice sul guscio indica il tipo di allevamento: 0 biologico, 3 in gabbia.

✅ Sceglilo se:
• Il guscio è integro e pulito
• La data è recente
• Immerse in acqua vanno a fondo

❌ Evitalo se:
• Il guscio è crepato o sporco
• Galleggiano nell'acqua

💡 Il test dell'acqua: se l'uovo galleggia è vecchio, se affonda è fresco.`,
  burro: `🧈 Come riconoscere il burro

Il burro buono è giallo paglierino uniforme, senza bordi più scuri.

✅ Sceglilo se:
• Il colore è uniforme
• La confezione è integra
• È ben freddo

❌ Evitalo se:
• Ha bordi scuri o secchi
• Odora di rancido

💡 Il burro assorbe gli odori del frigo: tienilo sempre ben chiuso.`,
  pane_bianco: `🍞 Come riconoscere il pane fresco

Bussa sulla base: se suona vuoto, è cotto a dovere.

✅ Sceglilo se:
• La crosta è croccante e suona
• La mollica è elastica
• Profuma di forno

❌ Evitalo se:
• La crosta è molle
• La mollica è compatta e umida

💡 Il pane raffermo non si butta: diventa pangrattato, bruschette o pappa al pomodoro.`,
  pane_integrale: `🥖 Come riconoscere il vero pane integrale

Molti pani 'integrali' sono bianchi con crusca aggiunta: leggi gli ingredienti.

✅ Sceglilo se:
• La farina integrale è il primo ingrediente
• Ha mollica compatta e scura
• Pesa più del pane bianco

❌ Evitalo se:
• Contiene farina 00 come primo ingrediente
• È colorato ma leggero

💡 Il pane integrale vero sazia di più e ha un indice glicemico più basso.`,
  pasta: `🍝 Come scegliere la pasta

La pasta trafilata al bronzo ha superficie ruvida e trattiene meglio il sugo.

✅ Sceglilo se:
• È di semola di grano duro
• La superficie è opaca e ruvida
• Il colore è giallo paglierino

❌ Evitalo se:
• Ha superficie troppo liscia
• Si spezza facilmente

💡 Il tempo in etichetta è per la pasta al dente: togline uno se ti piace più soda.`,
  riso: `🍚 Come scegliere il riso

Ogni varietà ha il suo uso: Arborio e Carnaroli per risotti, Basmati per piatti etnici.

✅ Sceglilo se:
• I chicchi sono interi
• Non c'è polvere nella confezione
• La varietà è indicata

❌ Evitalo se:
• Ci sono molti chicchi spezzati
• La confezione è forata

💡 Il Carnaroli tiene la cottura meglio dell'Arborio: perdona qualche minuto in più.`,
  farina_00: `🌾 Come scegliere la farina

La 'forza' della farina (W) indica quanto regge la lievitazione.

✅ Sceglilo se:
• La confezione è integra e asciutta
• La data è lontana
• Non ci sono grumi

❌ Evitalo se:
• Ci sono grumi o odore strano
• La confezione è umida

💡 Per la pizza serve farina forte (W260+); per i dolci va bene la 00 normale.`,
  olio_oliva: `🫒 Come riconoscere un buon olio d'oliva

La bottiglia scura protegge l'olio dalla luce che lo rovina.

✅ Sceglilo se:
• È extravergine
• La bottiglia è scura
• C'è l'origine e l'annata

❌ Evitalo se:
• È in bottiglia trasparente
• Non indica l'origine
• Costa sospettosamente poco

💡 Un extravergine italiano di qualità difficilmente costa meno di 8€ al litro.`,
  aceto_balsamico: `🫗 Come scegliere l'aceto balsamico

Il vero balsamico di Modena IGP ha solo mosto d'uva e aceto di vino.

✅ Sceglilo se:
• Ha la sigla IGP o DOP
• Pochi ingredienti
• È denso

❌ Evitalo se:
• Contiene caramello e addensanti
• È molto liquido

💡 Il balsamico tradizionale DOP invecchia 12+ anni: costa molto ed è un condimento, non un ingrediente.`,
  pelati: `🥫 Come scegliere i pomodori pelati

I pelati interi sono in genere di qualità migliore rispetto ai già triturati.

✅ Sceglilo se:
• La lattina è integra
• Gli ingredienti sono solo pomodoro e succo
• L'origine è indicata

❌ Evitalo se:
• La lattina è ammaccata o gonfia
• Contengono molti additivi

💡 Se la lattina è gonfia non aprirla: buttala, potrebbe essere contaminata.`,
  tonno_scatola: `🥫 Come scegliere il tonno in scatola

Il peso sgocciolato è quello che conta davvero, non il peso totale.

✅ Sceglilo se:
• Indica il peso sgocciolato
• La lattina è integra
• Specifica la specie di tonno

❌ Evitalo se:
• La lattina è ammaccata
• Non indica la specie

💡 Il tonno all'olio d'oliva ha più calorie ma sapore migliore di quello al naturale.`,
  legumi_scatola: `🫘 Come scegliere i legumi in scatola

I legumi in vetro conservano meglio sapore e consistenza di quelli in lattina.

✅ Sceglilo se:
• Il barattolo è integro
• Il liquido è limpido
• Pochi ingredienti

❌ Evitalo se:
• Il liquido è torbido
• Il coperchio è bombato

💡 Sciacquali bene prima dell'uso: elimini fino al 40% del sale aggiunto.`,
  miele: `🍯 Come riconoscere un buon miele

Il miele vero cristallizza col tempo: è un segno di genuinità, non un difetto.

✅ Sceglilo se:
• Indica l'origine floreale
• Ha consistenza densa
• È italiano o UE

❌ Evitalo se:
• È troppo liquido e limpido
• Non indica l'origine

💡 Se cristallizza, scaldalo a bagnomaria sotto i 40°C: torna liquido senza perdere proprietà.`,
  acqua_naturale: `💧 Come scegliere l'acqua

In Italia l'acqua del rubinetto è controllata più severamente di quella in bottiglia.

✅ Sceglilo se:
• Il residuo fisso è indicato
• La bottiglia è integra
• Non è stata al sole

❌ Evitalo se:
• La bottiglia è stata esposta al sole
• È scaduta

💡 Un residuo fisso basso (sotto 50 mg/l) rende l'acqua più diuretica.`,
  succo_frutta: `🧃 Succo o nettare? Come scegliere

'Succo 100%' non ha zuccheri aggiunti. 'Nettare' e 'bevanda' invece sì.

✅ Sceglilo se:
• C'è scritto 'succo 100%'
• Non ci sono zuccheri aggiunti
• La percentuale di frutta è alta

❌ Evitalo se:
• È chiamato 'bevanda alla frutta'
• Lo zucchero è tra i primi ingredienti

💡 Una spremuta fatta in casa costa meno e ha più vitamine.`,
  caffe: `☕ Come scegliere il caffè

Arabica è più dolce e aromatico, Robusta più forte e amaro.

✅ Sceglilo se:
• La confezione è sottovuoto
• La miscela è indicata
• La tostatura è recente

❌ Evitalo se:
• La confezione è forata o molle
• Non indica la miscela

💡 Compra il caffè in grani e macinalo al momento: la differenza si sente subito.`,
  vino: `🍷 Come scegliere il vino

DOC e DOCG garantiscono zona di produzione e disciplinare, non necessariamente qualità superiore.

✅ Sceglilo se:
• L'etichetta indica annata e zona
• Il tappo non è sporgente
• È stato conservato al fresco

❌ Evitalo se:
• Il tappo è sollevato
• Il vino è stato in piedi al sole

💡 Nei supermercati i vini a 5-8€ sono spesso ottimi: il prezzo alto non garantisce nulla.`,
  detersivo_lavatrice: `🧴 Come scegliere il detersivo per lavatrice

Guarda il numero di lavaggi, non i litri: è quello il vero prezzo.

✅ Sceglilo se:
• Indica il numero di lavaggi
• Ha l'Ecolabel UE
• È concentrato

❌ Evitalo se:
• Indica solo i litri
• Ha molti profumi aggiunti

💡 I detersivi concentrati costano di più ma durano il doppio: fai il conto a lavaggio.`,
  carta_igienica: `🧻 Come scegliere la carta igienica

Conta i metri per rotolo, non il numero di rotoli: è lì che si nasconde il risparmio.

✅ Sceglilo se:
• Indica i metri per rotolo
• È a 2 o 3 veli
• Ha certificazione FSC

❌ Evitalo se:
• Indica solo il numero di rotoli
• È monovelo

💡 Un rotolo da 30 metri a 2 veli rende più di due da 15 metri: fai sempre il calcolo.`,
  insalate_busta: `🥗 Come scegliere le insalate in busta

La busta gonfia non è un difetto: è atmosfera protettiva. Ma le foglie devono essere perfette.

✅ Sceglilo se:
• Le foglie sono verdi e integre
• Non c'è condensa eccessiva
• La data è lontana

❌ Evitalo se:
• Ci sono foglie annerite
• C'è liquido sul fondo

💡 Lavale comunque prima di mangiarle, anche se c'è scritto 'pronte all'uso'.`,
  piatti_pronti: `🍱 Come scegliere i piatti pronti

Controlla il sale: spesso una porzione copre metà del fabbisogno giornaliero.

✅ Sceglilo se:
• La data è lontana
• La confezione è integra e fredda
• Il sale è sotto 1g per porzione

❌ Evitalo se:
• La confezione è gonfia o rotta
• Il sale supera 1,5g

💡 Lo stesso piatto fatto in casa costa circa la metà e ha molto meno sale.`,
};

export function getInfoTesto(id, nome, emoji) {
  if (INFO_PRODOTTO[id]) return INFO_PRODOTTO[id];
  return `${emoji} Come riconoscere ${nome}\n\n✅ Sceglilo/a se:\n• Ha colore vivo e uniforme\n• È sodo/a al tatto, non molle\n• Ha profumo fresco e naturale\n\n❌ Evitalo/a se:\n• Ha ammaccature o muffe\n• Ha odore sgradevole\n\n💡 Acquistalo sempre da reparti ben refrigerati.`;
}

export const COMMENTI_INIZIALI = {
  limoni: [
    { id: 1, utente: "Maria R.",    iniziali: "MR", avatar: null, testo: "Non sapevo che il peso indicasse la succosità! Quelli più pesanti hanno davvero più succo.", likes: 12, mioPiace: false, data: "2 giorni fa" },
    { id: 2, utente: "Giuseppe T.", iniziali: "GT", avatar: null, testo: "Ottimo consiglio sulla scorza. Uso sempre limoni non trattati per i dolci.", likes: 8, mioPiace: false, data: "5 giorni fa" },
  ],
};

export const ONBOARDING_STEPS = [
  { emoji: "🛒", titolo: "Benvenuto in SpesaSmart!",   testo: "L'app che ti aiuta a fare la spesa in modo semplice e intelligente. Ti guidiamo passo per passo.", colore: "#1a6b3a" },
  { emoji: "🥦", titolo: "Scegli la categoria",        testo: "Dalla schermata principale tocca una categoria come Frutta, Verdura o Carne per vedere i prodotti.", colore: "#2980b9" },
  { emoji: "🔍", titolo: "Leggi la guida d'acquisto",  testo: "Per ogni alimento trovi consigli pratici su come riconoscerlo fresco e di qualità.", colore: "#8e44ad" },
  { emoji: "📋", titolo: "Crea la tua lista",          testo: "Aggiungi i prodotti alla tua lista della spesa con un tocco. Puoi anche segnare cosa hai in casa.", colore: "#e87c2b" },
  { emoji: "❤️", titolo: "Segna i tuoi preferiti",    testo: "Tocca il cuore su un prodotto per salvarlo nei Preferiti. Così la prossima volta lo ritrovi subito!", colore: "#e84040" },
  { emoji: "🛡️", titolo: "Un consiglio importante",   testo: "I nostri suggerimenti sulla scelta e conservazione degli alimenti sono indicativi. Per maggiore sicurezza, verifica sempre fonti autorevoli come il tuo dietologo, il Ministero della Salute (sezione \"Conservare gli alimenti\") o il CREA – Consiglio per la ricerca in agricoltura (\"Saper mangiare: la conservazione dei cibi\").", colore: "#2980b9" },
  { emoji: "🚀", titolo: "Sei pronto!",                testo: "Inizia la tua spesa intelligente. Puoi sempre rileggere questi consigli dal menu laterale.", colore: "#1a6b3a" },
];

export const CATEGORIE_FRIGO = [
  { id: "tutti",     label: "Tutti",     emoji: "🔍" },
  { id: "frutta",    label: "Frutta",    emoji: "🍎" },
  { id: "verdura",   label: "Verdura",   emoji: "🥦" },
  { id: "carne",     label: "Carne",     emoji: "🥩" },
  { id: "pesce",     label: "Pesce",     emoji: "🐟" },
  { id: "latticini", label: "Latticini", emoji: "🥚" },
  { id: "salumi",    label: "Salumi",    emoji: "🥓" },
  { id: "pronti",    label: "Pronti",    emoji: "🥗" },
  { id: "altro",     label: "Altro",     emoji: "🫙" },
];

// Slot fissi predefiniti del frigo interattivo, organizzati per ripiano.
// Ogni slot ha id, emoji e etichetta. La nota la scrive l'utente (max 100 char).
export const FRIGO_SLOTS = [
  // Ripiano alto
  [
    { id: "latte",   emoji: "🥛", label: "Latte" },
    { id: "uova",    emoji: "🥚", label: "Uova" },
    { id: "acqua",   emoji: "💧", label: "Acqua" },
    { id: "succhi",  emoji: "🧃", label: "Succhi" },
  ],
  // Ripiano centrale
  [
    { id: "carne",     emoji: "🥩", label: "Carne" },
    { id: "pesce",     emoji: "🐟", label: "Pesce" },
    { id: "formaggi",  emoji: "🧀", label: "Formaggi" },
    { id: "salumi",    emoji: "🥓", label: "Salumi" },
  ],
  // Ripiano basso
  [
    { id: "frutta",    emoji: "🍎", label: "Frutta" },
    { id: "verdura",   emoji: "🥦", label: "Verdura" },
    { id: "yogurt",    emoji: "🫙", label: "Yogurt" },
    { id: "avanzi",    emoji: "🍲", label: "Avanzi" },
  ],
];

// Cassetto verdure (in basso, separato)
export const FRIGO_CASSETTO = [
  { id: "insalata",  emoji: "🥬", label: "Insalata" },
  { id: "pomodori",  emoji: "🍅", label: "Pomodori" },
  { id: "carote",    emoji: "🥕", label: "Carote" },
];
