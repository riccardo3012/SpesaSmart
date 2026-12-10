// Lettore minimo di file .xlsx, senza dipendenze esterne: un .xlsx è uno
// zip di file XML. Usato da genera-schede.mjs e genera-ricette.mjs.
//
//   const excel = apriExcel("dati/file.xlsx");
//   const righe = excel.foglio("Ricette");   // Map numeroRiga → [celle]

import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

export function ferma(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

export const testo = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

// ── Lettura dello zip ──────────────────────────────────────────
function leggiZip(buf, fileExcel) {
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

export function leggiFoglio(zip, nomeFoglio) {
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

export function apriExcel(fileExcel) {
  let buf;
  try { buf = readFileSync(fileExcel); } catch { ferma(`Non trovo il file ${fileExcel}`); }
  const zip = leggiZip(buf, fileExcel);
  return { foglio: (nome) => leggiFoglio(zip, nome) };
}

/**
 * Trova le colonne per nome di intestazione (minuscolo, spazi ridotti).
 * `colonne` = { chiave: "nome_intestazione" }; si ferma se ne manca una.
 */
export function trovaColonne(intestazioni, colonne, dove) {
  const h = (intestazioni ?? []).map((x) => testo(x).toLowerCase());
  const col = {};
  for (const [chiave, nome] of Object.entries(colonne)) {
    const i = h.indexOf(nome);
    if (i < 0) ferma(`${dove}: manca la colonna "${nome}".`);
    col[chiave] = i;
  }
  return col;
}
