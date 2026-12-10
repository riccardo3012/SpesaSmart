// Genera src/data/ricette.js dall'Excel SpesaSmart_ricette.xlsx.
//
// Uso:
//   npm run ricette                          (usa dati/SpesaSmart_ricette.xlsx)
//   npm run ricette -- percorso\del\file.xlsx
//
// Foglio "Ricette": una riga per ricetta. Foglio "Ingredienti": una riga
// per ingrediente, collegata alla ricetta da id_ricetta. Intestazioni alla
// riga 1; le colonne si cercano per nome, quindi l'ordine non conta.
// Le colonne calcolate (n_ingredienti, controllo, nome_prodotto…) si ignorano.
//
// Lo script converte i dati così come sono; i controlli di coerenza
// (codici esistenti, valori ammessi, ricette senza passi…) li fa
// valida-catalogo.mjs, che parte alla fine e prima di ogni build.

import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { TUTTI_I_PRODOTTI } from "../src/data/categorie.js";
import { apriExcel, ferma, testo, trovaColonne } from "./lib/excel.mjs";

const radice = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fileExcel = resolve(process.argv[2] ?? resolve(radice, "dati/SpesaSmart_ricette.xlsx"));
const fileUscita = resolve(radice, "src/data/ricette.js");
const RIGA_INTESTAZIONI = 1;

const COLONNE_RICETTE = {
  id: "id_ricetta", nome: "nome", portata: "portata", tempo: "tempo_min",
  difficolta: "difficolta", porzioni: "porzioni", vegetariana: "vegetariana",
  procedimento: "procedimento", consiglio: "consiglio",
  avanzi: "conservazione_avanzi", fonte: "fonte",
};
const COLONNE_INGREDIENTI = {
  id: "id_ricetta", codice: "codice_prodotto", nome: "nome_libero",
  quantita: "quantita", unita: "unita", ruolo: "ruolo",
};

const nomeProdotto = new Map(TUTTI_I_PRODOTTI.map((p) => [p.id, p.nome]));
const errori = [];

/** Numero dall'Excel ("0,5" o "0.5"); null se la cella è vuota. */
function numero(v, dove, campo) {
  const s = testo(v).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) { errori.push(`${dove}: ${campo} "${testo(v)}" non è un numero`); return null; }
  return n;
}

function righeDati(excel, foglio, colonne) {
  const righe = excel.foglio(foglio);
  const col = trovaColonne(righe.get(RIGA_INTESTAZIONI), colonne, `Foglio "${foglio}", riga ${RIGA_INTESTAZIONI}`);
  return [...righe.keys()].filter((n) => n > RIGA_INTESTAZIONI).sort((a, b) => a - b)
    .map((n) => {
      const r = righe.get(n);
      const v = {};
      for (const k of Object.keys(colonne)) v[k] = testo(r[col[k]]);
      return { n, v };
    })
    .filter(({ v }) => Object.values(v).some(Boolean)); // righe vuote ignorate
}

function main() {
  const excel = apriExcel(fileExcel);
  const righeRicette = righeDati(excel, "Ricette", COLONNE_RICETTE);
  const righeIngredienti = righeDati(excel, "Ingredienti", COLONNE_INGREDIENTI);

  const ricette = [];
  const perId = new Map();
  for (const { n, v } of righeRicette) {
    const dove = `Ricette riga ${n}`;
    const veg = v.vegetariana.toLowerCase();
    if (!["sì", "si", "no"].includes(veg)) errori.push(`${dove}: vegetariana deve essere "sì" o "no", non "${v.vegetariana}"`);
    const ricetta = {
      id: v.id,
      nome: v.nome,
      portata: v.portata.toLowerCase(),
      tempoMin: numero(v.tempo, dove, "tempo_min"),
      difficolta: v.difficolta.toLowerCase(),
      porzioni: numero(v.porzioni, dove, "porzioni"),
      vegetariana: veg === "sì" || veg === "si",
      passi: v.procedimento.split("|").map((p) => p.trim()).filter(Boolean),
      consiglio: v.consiglio || null,
      avanzi: v.avanzi || null,
      fonte: v.fonte || null,
      ingredienti: [],
    };
    ricette.push(ricetta);
    if (v.id && !perId.has(v.id)) perId.set(v.id, ricetta);
  }

  for (const { n, v } of righeIngredienti) {
    const dove = `Ingredienti riga ${n}`;
    const ricetta = perId.get(v.id);
    if (!ricetta) { errori.push(`${dove}: la ricetta "${v.id}" non esiste nel foglio Ricette`); continue; }
    const codice = v.codice || null;
    ricetta.ingredienti.push({
      codice,
      // Con il codice il nome viene dal catalogo; se il codice non esiste
      // resta il nome scritto (o null) e la validazione lo segnala.
      nome: codice ? (nomeProdotto.get(codice) ?? (v.nome || null)) : (v.nome || null),
      // Un ingrediente con codice E nome libero è un errore: lo si conserva
      // per farlo vedere alla validazione.
      ...(codice && v.nome ? { nomeLibero: v.nome } : {}),
      quantita: numero(v.quantita, dove, "quantita"),
      unita: v.unita,
      ruolo: v.ruolo.toLowerCase(),
    });
  }

  if (errori.length) {
    console.error(`\nErrori nell'Excel:`);
    for (const e of errori) console.error(`  • ${e}`);
    ferma("ricette.js NON è stato aggiornato.");
  }

  const js = `// GENERATO da dati/SpesaSmart_ricette.xlsx con \`npm run ricette\`. Non modificare a mano.
export const RICETTE = ${scrivi(ricette)};
`;
  writeFileSync(fileUscita, js, "utf8");
  console.log(`✓ ${ricette.length} ricette scritte in src/data/ricette.js (${righeIngredienti.length} ingredienti)`);

  console.log(`\nControllo del catalogo (npm run valida):`);
  try {
    execSync("node scripts/valida-catalogo.mjs", { cwd: radice, stdio: "inherit" });
  } catch {
    ferma("ricette.js è stato scritto ma il controllo ha trovato errori: correggi l'Excel e rilancia.");
  }
}

// Una ricetta a blocco, un ingrediente per riga: così i diff restano leggibili.
function scrivi(ricette) {
  const v = (x) => JSON.stringify(x);
  const riga = (o) => `{ ${Object.entries(o).map(([k, x]) => `${k}: ${v(x)}`).join(", ")} }`;
  const blocchi = ricette.map((r) => {
    const { ingredienti, passi, ...resto } = r;
    return [
      "  {",
      ...Object.entries(resto).map(([k, x]) => `    ${k}: ${v(x)},`),
      "    passi: [",
      ...passi.map((p) => `      ${v(p)},`),
      "    ],",
      "    ingredienti: [",
      ...ingredienti.map((i) => `      ${riga(i)},`),
      "    ],",
      "  },",
    ].join("\n");
  });
  return `[\n${blocchi.join("\n")}\n]`;
}

main();
