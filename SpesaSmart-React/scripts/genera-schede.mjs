// Genera src/data/schede.js dall'Excel SpesaSmart_catalogo_prodotti.xlsx.
//
// Uso:
//   npm run schede                          (usa dati/SpesaSmart_catalogo_prodotti.xlsx)
//   npm run schede -- percorso\del\file.xlsx
//
// Foglio "Prodotti": intestazioni alla riga 4, dati dalla riga 5.
// Le colonne si cercano per nome, quindi l'ordine nell'Excel non conta.
//
// La colonna "codice_app" collega la riga ai prodotti di categorie.js:
//   "mele"                    → un prodotto
//   "uva_bianca, uva_nera"    → la stessa scheda per più prodotti
//   "nuovo: pollo_intero"     → prodotto che deve esistere in categorie.js
//                               (se manca, lo script si ferma e propone
//                               la riga da aggiungere)
//   vuota                     → riga ignorata (scheda non ancora collegata)
//
// Alla fine avvia "npm run valida": se il catalogo ha errori lo segnala.
// Nessuna dipendenza esterna: un .xlsx è uno zip di file XML.

import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { CATEGORIE } from "../src/data/categorie.js";
import { apriExcel, ferma, testo, trovaColonne } from "./lib/excel.mjs";

const radice = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fileExcel = resolve(process.argv[2] ?? resolve(radice, "dati/SpesaSmart_catalogo_prodotti.xlsx"));
const fileUscita = resolve(radice, "src/data/schede.js");

const FOGLIO = "Prodotti";
const RIGA_INTESTAZIONI = 4;
const COLONNE = {
  descrizione: "descrizione",
  consiglio: "consiglio_acquisto",
  valori: "valori_nutrizionali",
  conservazione: "conservazione",
  durata: "scadenza",
  stagione: "stagione",
  mesi: "mesi",
  indicativa: "stagione_indicativa",
  fonti: "fonti",
  codice: "codice_app",
  nome: "nome",
  categoria: "categoria",
  emoji: "emoji",
};

// ── Conversione delle righe in schede ──────────────────────────
function main() {
  const righe = apriExcel(fileExcel).foglio(FOGLIO);
  const col = trovaColonne(righe.get(RIGA_INTESTAZIONI), COLONNE, `Foglio "${FOGLIO}", riga ${RIGA_INTESTAZIONI}`);

  const catalogo = new Map();
  for (const cat of CATEGORIE) for (const p of cat.prodotti) catalogo.set(p.id, cat.id);

  const schede = {};
  const origine = {};          // id → riga Excel, per segnalare i doppioni
  const errori = [];
  const daAggiungere = [];
  const senzaCodice = [];

  const numeri = [...righe.keys()].filter((n) => n > RIGA_INTESTAZIONI).sort((a, b) => a - b);
  for (const n of numeri) {
    const r = righe.get(n);
    const cella = (k) => testo(r[col[k]]);
    if (!cella("nome") && !cella("codice")) continue; // riga vuota

    const codice = cella("codice");
    if (!codice) { senzaCodice.push(`riga ${n} (${cella("nome")})`); continue; }

    const mesi = [];
    for (const parte of cella("mesi").split(/[,;\s]+/).filter(Boolean)) {
      const m = Number(parte);
      if (!Number.isInteger(m) || m < 1 || m > 12) errori.push(`riga ${n}: mese non valido "${parte}"`);
      else if (!mesi.includes(m)) mesi.push(m);
    }
    const indicativa = cella("indicativa").toLowerCase();
    if (!["sì", "si", "no", ""].includes(indicativa)) {
      errori.push(`riga ${n}: stagione_indicativa deve essere "sì" o "no", non "${cella("indicativa")}"`);
    }

    const scheda = {
      descrizione: cella("descrizione"),
      consiglio: cella("consiglio"),
      valori: cella("valori"),
      conservazione: cella("conservazione"),
      durata: cella("durata"),
      stagione: cella("stagione"),
      mesi,
      indicativa: indicativa === "sì" || indicativa === "si",
      fonti: cella("fonti").split("|").map((f) => f.trim()).filter(Boolean),
    };

    for (const voce of codice.split(",")) {
      const nuovo = /^nuovo\s*:/i.test(voce.trim());
      const id = voce.trim().replace(/^nuovo\s*:/i, "").trim();
      if (!id) continue;
      if (!/^[a-z0-9_]+$/.test(id)) { errori.push(`riga ${n}: codice_app "${id}" non valido (solo minuscole, cifre e _)`); continue; }
      if (origine[id]) { errori.push(`riga ${n}: "${id}" ha già una scheda alla riga ${origine[id]}`); continue; }
      if (!catalogo.has(id)) {
        if (nuovo) daAggiungere.push({ id, nome: cella("nome"), emoji: cella("emoji"), categoria: cella("categoria"), desc: scheda.descrizione, riga: n });
        else errori.push(`riga ${n}: "${id}" non esiste in categorie.js (se è un prodotto nuovo scrivi "nuovo: ${id}")`);
        continue;
      }
      origine[id] = n;
      schede[id] = scheda;
    }
  }

  if (daAggiungere.length) {
    console.error(`\nQuesti prodotti sono segnati come "nuovo" ma non esistono ancora in src/data/categorie.js.`);
    console.error(`Aggiungili nella categoria giusta (righe pronte da copiare), poi rilancia:\n`);
    for (const p of daAggiungere) {
      console.error(`  // riga ${p.riga}, categoria Excel "${p.categoria}"`);
      console.error(`  { id: ${JSON.stringify(p.id)}, nome: ${JSON.stringify(p.nome)}, emoji: ${JSON.stringify(p.emoji || "🛒")}, desc: ${JSON.stringify(p.desc)} },`);
    }
  }
  if (errori.length) {
    console.error(`\nErrori nell'Excel:`);
    for (const e of errori) console.error(`  • ${e}`);
  }
  if (errori.length || daAggiungere.length) ferma("schede.js NON è stato aggiornato.");

  // Stesso formato del file già esistente: un prodotto per riga, chiavi in ordine.
  const valore = (v) => Array.isArray(v) ? `[${v.map(valore).join(", ")}]` : JSON.stringify(v);
  const oggetto = (o) => `{${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${valore(v)}`).join(", ")}}`;
  const corpo = Object.keys(schede).sort().map((id) => `  ${id}: ${oggetto(schede[id])},`).join("\n");

  const js = `// Schede informative dei prodotti: valori nutrizionali, conservazione,
// durata, stagionalità e fonti. Generato da SpesaSmart_catalogo_prodotti.xlsx:
// per modificare i contenuti aggiorna l'Excel e rigenera questo file
// (npm run schede), invece di correggerlo a mano.
//
// La chiave è l'id del prodotto in categorie.js. Una riga dell'Excel può
// valere per più prodotti (es. Uva → uva_bianca e uva_nera).

export const SCHEDE_PRODOTTO = {
${corpo}
};

export function getScheda(id) {
  return SCHEDE_PRODOTTO[id] ?? null;
}
`;
  writeFileSync(fileUscita, js, "utf8");

  console.log(`✓ ${Object.keys(schede).length} schede scritte in src/data/schede.js (da ${numeri.length} righe dell'Excel)`);
  if (senzaCodice.length) console.log(`  ${senzaCodice.length} righe senza codice_app ignorate: ${senzaCodice.join(", ")}`);
  console.log(`\nControllo del catalogo (npm run valida):`);
  try {
    execSync("node scripts/valida-catalogo.mjs", { cwd: radice, stdio: "inherit" });
  } catch {
    ferma("schede.js è stato scritto ma il controllo ha trovato errori: correggi l'Excel e rilancia.");
  }
}

main();
