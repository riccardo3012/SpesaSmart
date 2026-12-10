// Validazione del catalogo prodotti, delle schede informative e del ricettario.
//
// Si avvia da solo prima di ogni build (script "prebuild" in package.json),
// quindi anche su Vercel: se il catalogo contiene un errore, la pubblicazione
// si ferma invece di mandare online dati sbagliati.
//
// Uso manuale:  npm run valida
//
// ERRORI   → bloccano la build (dati incoerenti o rotti).
// AVVISI   → non bloccano, segnalano cose da migliorare (es. fonti generiche).

import { CATEGORIE } from "../src/data/categorie.js";
import { SCHEDE_PRODOTTO } from "../src/data/schede.js";
import { RICETTE } from "../src/data/ricette.js";

const errori = [];
const avvisi = [];
const err = (dove, msg) => errori.push(`${dove}: ${msg}`);
const avv = (dove, msg) => avvisi.push(`${dove}: ${msg}`);

// Categorie i cui prodotti sono confezionati: la durata deve rimandare
// all'etichetta, perché la scadenza la decide il produttore.
const CATEGORIE_CON_ETICHETTA = new Set(["surgelati", "salumi", "latticini"]);
const CAMPI_TESTO = ["descrizione", "consiglio", "valori", "conservazione", "durata", "stagione"];

// ── 1. Catalogo ────────────────────────────────────────────────
const idCategorie = new Set();
const prodotti = new Map(); // id → categoria

for (const cat of CATEGORIE) {
  if (!cat.id) { err("categoria", `senza id (${cat.nome})`); continue; }
  if (idCategorie.has(cat.id)) err(`categoria ${cat.id}`, "id duplicato");
  idCategorie.add(cat.id);
  if (!Array.isArray(cat.prodotti) || cat.prodotti.length === 0) err(`categoria ${cat.id}`, "nessun prodotto");

  for (const p of cat.prodotti ?? []) {
    const dove = `prodotto ${p.id ?? "(senza id)"}`;
    if (!p.id) { err(dove, `senza id in ${cat.id}`); continue; }
    if (prodotti.has(p.id)) err(dove, `id duplicato (in ${prodotti.get(p.id)} e in ${cat.id})`);
    prodotti.set(p.id, cat.id);
    if (!p.nome?.trim()) err(dove, "nome mancante");
    if (!p.emoji?.trim()) err(dove, "emoji mancante");
    if (!p.desc?.trim()) avv(dove, "descrizione breve mancante");
  }
}

// ── 2. Schede ──────────────────────────────────────────────────
let fontiGeneriche = 0;

for (const [id, s] of Object.entries(SCHEDE_PRODOTTO)) {
  const dove = `scheda ${id}`;
  const categoria = prodotti.get(id);
  if (!categoria) { err(dove, "non corrisponde a nessun prodotto del catalogo"); continue; }

  for (const campo of CAMPI_TESTO) {
    if (s[campo] != null && (typeof s[campo] !== "string" || !s[campo].trim())) {
      err(dove, `campo "${campo}" non valido`);
    }
  }

  // Mesi: numeri interi 1-12, senza doppioni
  if (!Array.isArray(s.mesi) || s.mesi.length === 0) {
    err(dove, "mesi mancanti");
  } else {
    const fuori = s.mesi.filter(m => !Number.isInteger(m) || m < 1 || m > 12);
    if (fuori.length) err(dove, `mesi non validi: ${fuori.join(", ")}`);
    if (new Set(s.mesi).size !== s.mesi.length) err(dove, "mesi duplicati");
  }
  if (typeof s.indicativa !== "boolean") err(dove, `"indicativa" deve essere vero o falso`);

  // Valori nutrizionali: "Per 100 g …: … kcal …"
  if (s.valori && !/^Per 100 (g|ml)\b[^:]*:.*kcal/i.test(s.valori)) {
    avv(dove, `valori nutrizionali in formato diverso dal solito: "${s.valori.slice(0, 50)}…"`);
  }

  // Durata dei confezionati: deve rimandare all'etichetta
  if (CATEGORIE_CON_ETICHETTA.has(categoria) && s.durata && !/etichetta|confezione/i.test(s.durata)) {
    err(dove, "prodotto confezionato: la durata deve rimandare alla data in etichetta");
  }

  // Fonti: URL https validi; avviso se puntano solo alla home del sito
  if (!Array.isArray(s.fonti) || s.fonti.length === 0) avv(dove, "nessuna fonte");
  for (const u of s.fonti ?? []) {
    let url;
    try { url = new URL(u); } catch { err(dove, `fonte non è un URL valido: ${u}`); continue; }
    if (url.protocol !== "https:") err(dove, `fonte non https: ${u}`);
    if (url.pathname === "/" && !url.search) fontiGeneriche++;
  }

  if (s.immagine != null) {
    try { new URL(s.immagine, "https://esempio.it"); } catch { err(dove, `immagine non valida: ${s.immagine}`); }
  }
}

// ── 3. Ricettario ──────────────────────────────────────────────
// Valori ammessi: gli stessi dei menu a tendina di SpesaSmart_ricette.xlsx.
const PORTATE = ["primo", "secondo", "piatto unico", "contorno", "antipasto", "dolce", "colazione"];
const DIFFICOLTA = ["facile", "media", "impegnativa"];
const RUOLI = ["principale", "opzionale", "dispensa"];
const UNITA = ["g", "kg", "ml", "l", "pz", "cucchiaio", "cucchiaino", "spicchio", "fetta", "q.b."];

const idRicette = new Set();
const prodottiUsati = new Set();

for (const [i, r] of RICETTE.entries()) {
  const dove = `ricetta ${r.id || `n. ${i + 1} (senza id)`}`;
  if (!r.id) err(dove, "id mancante");
  else if (idRicette.has(r.id)) err(dove, "id duplicato");
  idRicette.add(r.id);

  if (!r.nome?.trim()) err(dove, "nome mancante");
  if (!PORTATE.includes(r.portata)) err(dove, `portata "${r.portata}" non ammessa (${PORTATE.join(", ")})`);
  if (!DIFFICOLTA.includes(r.difficolta)) err(dove, `difficoltà "${r.difficolta}" non ammessa (${DIFFICOLTA.join(", ")})`);
  if (!Number.isInteger(r.tempoMin) || r.tempoMin <= 0) err(dove, "tempo_min deve essere un numero intero di minuti");
  if (!Number.isInteger(r.porzioni) || r.porzioni <= 0) err(dove, "porzioni deve essere un numero intero");
  if (!Array.isArray(r.passi) || r.passi.length === 0) err(dove, "nessun passo nel procedimento");
  if (r.fonte) {
    try { if (new URL(r.fonte).protocol !== "https:") err(dove, `fonte non https: ${r.fonte}`); }
    catch { err(dove, `fonte non è un URL valido: ${r.fonte}`); }
  }

  const ingredienti = r.ingredienti ?? [];
  if (ingredienti.length === 0) err(dove, "nessun ingrediente");
  const visti = new Set();
  for (const ing of ingredienti) {
    const chi = ing.codice || ing.nomeLibero || ing.nome || "(ingrediente senza nome)";
    if (ing.codice && ing.nomeLibero) err(dove, `"${chi}" ha sia il codice sia il nome libero: usa solo uno dei due`);
    else if (!ing.codice && !ing.nome?.trim()) err(dove, "un ingrediente non ha né codice né nome libero");
    if (ing.codice) {
      if (!prodotti.has(ing.codice)) err(dove, `codice ingrediente "${ing.codice}" non esiste in categorie.js`);
      else prodottiUsati.add(ing.codice);
    }
    if (!RUOLI.includes(ing.ruolo)) err(dove, `"${chi}": ruolo "${ing.ruolo}" non ammesso (${RUOLI.join(", ")})`);
    if (!UNITA.includes(ing.unita)) err(dove, `"${chi}": unità "${ing.unita}" non ammessa (${UNITA.join(", ")})`);
    if (ing.quantita != null && !(ing.quantita > 0)) err(dove, `"${chi}": quantità non valida`);
    if (ing.quantita == null && ing.unita !== "q.b.") avv(dove, `"${chi}": quantità mancante`);
    const chiave = ing.codice || (ing.nome ?? "").toLowerCase();
    if (visti.has(chiave)) avv(dove, `"${chi}" compare due volte`);
    visti.add(chiave);
  }
  if (!ingredienti.some(ing => ing.ruolo === "principale" && ing.codice)) {
    err(dove, "serve almeno un ingrediente principale con codice del catalogo");
  }
}

// ── Riepilogo ──────────────────────────────────────────────────
const conScheda = Object.keys(SCHEDE_PRODOTTO).filter(id => prodotti.has(id)).length;
const indicative = Object.values(SCHEDE_PRODOTTO).filter(s => s.indicativa).length;

console.log("Catalogo SpesaSmart");
console.log(`  ${idCategorie.size} categorie, ${prodotti.size} prodotti`);
console.log(`  ${conScheda} con scheda, ${prodotti.size - conScheda} senza`);
console.log(`  ${indicative} schede con stagionalità indicativa`);
console.log(`  ${RICETTE.length} ricette, che usano ${prodottiUsati.size} prodotti del catalogo`);
if (fontiGeneriche) {
  console.log(`  ${fontiGeneriche} fonti puntano alla home del sito invece che alla voce specifica`);
}

if (avvisi.length) {
  console.log(`\nAvvisi (${avvisi.length}), non bloccano la build:`);
  avvisi.forEach(a => console.log(`  - ${a}`));
}
if (errori.length) {
  console.error(`\nErrori (${errori.length}), la build si ferma:`);
  errori.forEach(e => console.error(`  ✗ ${e}`));
  process.exit(1);
}
console.log("\n✓ Nessun errore");
