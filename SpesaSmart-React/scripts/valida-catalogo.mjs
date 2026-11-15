// Validazione del catalogo prodotti e delle schede informative.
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

// ── Riepilogo ──────────────────────────────────────────────────
const conScheda = Object.keys(SCHEDE_PRODOTTO).filter(id => prodotti.has(id)).length;
const indicative = Object.values(SCHEDE_PRODOTTO).filter(s => s.indicativa).length;

console.log("Catalogo SpesaSmart");
console.log(`  ${idCategorie.size} categorie, ${prodotti.size} prodotti`);
console.log(`  ${conScheda} con scheda, ${prodotti.size - conScheda} senza`);
console.log(`  ${indicative} schede con stagionalità indicativa`);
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
