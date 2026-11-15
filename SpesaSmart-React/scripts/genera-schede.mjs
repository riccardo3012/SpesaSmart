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

import { readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { CATEGORIE } from "../src/data/categorie.js";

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

function ferma(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

// ── Lettura dello zip ──────────────────────────────────────────
function leggiZip(buf) {
  let fine = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fine = i; break; }
  }
  if (fine < 0) ferma(`${fileExcel} non è un file .xlsx valido.`);
  const quante = buf.readUInt16LE(fine + 10);
  let p = buf.readUInt32LE(fine + 16);
  const file = new Map();
  for (let n = 0; n < quante; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) ferma("Indice dello zip danneggiato.");
    const metodo = buf.readUInt16LE(p + 10);
    const dimCompressa = buf.readUInt32LE(p + 20);
    const lNome = buf.readUInt16LE(p + 28), lExtra = buf.readUInt16LE(p + 30), lComm = buf.readUInt16LE(p + 32);
    const locale = buf.readUInt32LE(p + 42);
    const nome = buf.toString("utf8", p + 46, p + 46 + lNome);
    const inizio = locale + 30 + buf.readUInt16LE(locale + 26) + buf.readUInt16LE(locale + 28);
    const dati = buf.subarray(inizio, inizio + dimCompressa);
    file.set(nome, () => (metodo === 0 ? dati : inflateRawSync(dati)).toString("utf8"));
    p += 46 + lNome + lExtra + lComm;
  }
  return file;
}

// ── XML minimo (il file lo produce Excel, la struttura è nota) ─
const decodifica = (s) => s
  .replace(/_x([0-9A-Fa-f]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&amp;/g, "&");
const attributo = (attr, nome) => attr.match(new RegExp(`\\b${nome}="([^"]*)"`))?.[1];
// Testo di un nodo <si> o <is>: concatena i <t>, saltando la fonetica <rPh>.
const testoRicco = (xml) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)]
  .map((m) => decodifica(m[1])).join("");
const indiceColonna = (rif) => [...rif.replace(/\d+$/, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function leggiFoglio(zip, nomeFoglio) {
  const leggi = (percorso) => {
    const f = zip.get(percorso);
    if (!f) ferma(`Nel file manca ${percorso}.`);
    return f();
  };
  const workbook = leggi("xl/workbook.xml");
  const foglio = [...workbook.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => m[1])
    .find((a) => decodifica(attributo(a, "name") ?? "") === nomeFoglio);
  if (!foglio) ferma(`Nell'Excel non c'è il foglio "${nomeFoglio}".`);
  const rId = attributo(foglio, "r:id");
  const rel = [...leggi("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b([^>]*)\/?>/g)]
    .map((m) => m[1]).find((a) => attributo(a, "Id") === rId);
  const target = attributo(rel, "Target");
  const percorso = target.startsWith("/") ? target.slice(1) : `xl/${target}`;

  const condivise = zip.has("xl/sharedStrings.xml")
    ? [...leggi("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => testoRicco(m[1]))
    : [];

  const righe = new Map();
  for (const r of leggi(percorso).matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const numero = Number(attributo(r[1], "r"));
    const celle = [];
    for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const tipo = attributo(c[1], "t");
      const dentro = c[2] ?? "";
      const v = dentro.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let valore = "";
      if (tipo === "s") valore = condivise[Number(v)] ?? "";
      else if (tipo === "inlineStr") valore = testoRicco(dentro);
      else if (v !== undefined) valore = decodifica(v);
      celle[indiceColonna(attributo(c[1], "r"))] = valore;
    }
    righe.set(numero, celle);
  }
  return righe;
}

// ── Conversione delle righe in schede ──────────────────────────
const testo = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

function main() {
  let buf;
  try { buf = readFileSync(fileExcel); } catch { ferma(`Non trovo il file ${fileExcel}`); }
  const righe = leggiFoglio(leggiZip(buf), FOGLIO);

  const intestazioni = (righe.get(RIGA_INTESTAZIONI) ?? []).map((h) => testo(h).toLowerCase());
  const col = {};
  for (const [chiave, nome] of Object.entries(COLONNE)) {
    const i = intestazioni.indexOf(nome);
    if (i < 0) ferma(`Nel foglio "${FOGLIO}" manca la colonna "${nome}" (riga ${RIGA_INTESTAZIONI}).`);
    col[chiave] = i;
  }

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
