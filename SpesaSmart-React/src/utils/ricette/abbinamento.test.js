// Test del motore di "Cosa cucino?". Si avviano con `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codiceDaNome, corrisponde, giorniAllaScadenza, pesoUrgenza, valuta, proponi, piuVeloci,
} from "./abbinamento.js";
import { RICETTE } from "../../data/ricette.js";

// Data fissa: i test non dipendono dal giorno in cui si lanciano.
const OGGI = new Date(2026, 11, 10); // 10 dicembre 2026
const tra = (giorni) => {
  const d = new Date(2026, 11, 10 + giorni);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
let prossimoId = 1;
const alimento = (nome, { baseId = null, scadenza = "" } = {}) =>
  ({ id: prossimoId++, baseId, nome, emoji: "🍽️", ripiano: 0, tipo: "", quantita: "", scadenza });

const ing = (codice, ruolo = "principale", nome = null) => ({ codice, nome: nome ?? codice, quantita: 1, unita: "pz", ruolo });
const ricetta = (id, ingredienti, extra = {}) =>
  ({ id, nome: id, portata: "secondo", tempoMin: 20, difficolta: "facile", porzioni: 2, vegetariana: true, passi: ["x"], ingredienti, ...extra });

// ── Corrispondenze ─────────────────────────────────────────────

test("alimento aggiunto dal catalogo (baseId) corrisponde", () => {
  assert.equal(corrisponde(alimento("Mozzarella", { baseId: "mozzarella" }), "mozzarella"), true);
});

test('"Mozzarella fresca" scritta a mano corrisponde a mozzarella', () => {
  assert.equal(corrisponde(alimento("Mozzarella fresca"), "mozzarella"), true);
});

test('"Mozzarella di bufala" corrisponde a mozzarella_bufala e non a mozzarella', () => {
  const a = alimento("Mozzarella di bufala");
  assert.equal(corrisponde(a, "mozzarella_bufala"), true);
  assert.equal(corrisponde(a, "mozzarella"), false);
  assert.equal(codiceDaNome("mozzarella di bufala fresca"), "mozzarella_bufala");
});

test('"pomodori pelati" corrisponde a pelati e non a pomodori', () => {
  const a = alimento("pomodori pelati");
  assert.equal(corrisponde(a, "pelati"), true);
  assert.equal(corrisponde(a, "pomodori"), false);
});

test("accenti, maiuscole e spazi non contano; i sinonimi sì, ma solo esatti", () => {
  assert.equal(codiceDaNome("  ZUCCHINE "), "zucchine");
  assert.equal(codiceDaNome("zucchina"), "zucchine");
  assert.equal(codiceDaNome("uovo"), "uova");
  assert.equal(codiceDaNome("zucchina grande"), null);
});

test("niente confronti per 'contiene': una parola dentro il nome non basta", () => {
  assert.equal(codiceDaNome("sugo di pomodori"), null);
  assert.equal(codiceDaNome("mozzarellaaa"), null);
  assert.equal(corrisponde(alimento("Pomodorini"), "pomodori"), false);
});

// ── Scadenze ───────────────────────────────────────────────────

test("le date si leggono in ora locale e i pesi seguono le soglie", () => {
  assert.equal(giorniAllaScadenza(tra(0), OGGI), 0);
  assert.equal(giorniAllaScadenza(tra(-1), OGGI), -1);
  assert.equal(giorniAllaScadenza("", OGGI), null);
  assert.equal(giorniAllaScadenza("non-una-data", OGGI), null);
  const peso = (g) => pesoUrgenza(alimento("x", { scadenza: tra(g) }), OGGI);
  assert.deepEqual([peso(-1), peso(0), peso(1), peso(2), peso(3), peso(5), peso(6)], [0, 3, 2, 2, 1, 1, 0]);
});

test("un alimento scaduto non rende disponibile l'ingrediente", () => {
  const r = ricetta("A", [ing("uova"), ing("zucchine")]);
  const frigo = [alimento("Uova", { baseId: "uova", scadenza: tra(-1) }), alimento("Zucchine", { baseId: "zucchine" })];
  const v = valuta(r, frigo, { oggi: OGGI });
  assert.equal(v.completa, false);
  assert.deepEqual(v.manca.map(i => i.codice), ["uova"]);
  assert.ok(!v.usa.some(a => a.nome === "Uova"));
  // Con solo l'alimento scaduto la ricetta non viene proposta affatto
  assert.equal(proponi([frigo[0]], { oggi: OGGI, ricette: [r] }).length, 0);
});

test("se due alimenti vanno bene per lo stesso ingrediente si usa quello che scade prima", () => {
  const r = ricetta("A", [ing("uova")]);
  const lontane = alimento("Uova", { baseId: "uova", scadenza: tra(9) });
  const vicine = alimento("Uova fresche", { scadenza: tra(1) });
  assert.equal(valuta(r, [lontane, vicine], { oggi: OGGI }).usa[0], vicine);
});

// ── Ordine delle proposte ──────────────────────────────────────

test("una ricetta completa viene prima di una incompleta", () => {
  const completa = ricetta("COMPLETA", [ing("uova")], { tempoMin: 60 });
  const incompleta = ricetta("INCOMPLETA", [ing("zucchine"), ing("pomodori")], { tempoMin: 5 });
  const frigo = [alimento("Uova", { baseId: "uova" }), alimento("Zucchine", { baseId: "zucchine", scadenza: tra(0) })];
  const ids = proponi(frigo, { oggi: OGGI, ricette: [incompleta, completa] }).map(p => p.ricetta.id);
  assert.deepEqual(ids, ["COMPLETA", "INCOMPLETA"]);
});

test("a parità, prima quella che usa l'alimento che scade oggi", () => {
  const conUova = ricetta("UOVA", [ing("uova")]);
  const conZucchine = ricetta("ZUCCHINE", [ing("zucchine")]);
  const frigo = [alimento("Uova", { baseId: "uova", scadenza: tra(8) }), alimento("Zucchine", { baseId: "zucchine", scadenza: tra(0) })];
  const ids = proponi(frigo, { oggi: OGGI, ricette: [conUova, conZucchine] }).map(p => p.ricetta.id);
  assert.deepEqual(ids, ["ZUCCHINE", "UOVA"]);
});

test("poi meno mancanti, più opzionali, meno minuti", () => {
  const frigo = [alimento("Uova", { baseId: "uova" }), alimento("Burro", { baseId: "burro" })];
  const r = (id, ingr, tempoMin = 20) => ricetta(id, ingr, { tempoMin });
  const ids = proponi(frigo, {
    oggi: OGGI,
    ricette: [
      r("DUE_MANCANTI", [ing("uova"), ing("latte"), ing("pane")]),
      r("UNO_MANCANTE", [ing("uova"), ing("latte")]),
      r("LENTA", [ing("uova")], 40),
      r("VELOCE", [ing("uova")], 10),
      r("CON_OPZIONALE", [ing("uova"), ing("burro", "opzionale")], 50),
    ],
  }).map(p => p.ricetta.id);
  assert.deepEqual(ids, ["CON_OPZIONALE", "VELOCE", "LENTA", "UNO_MANCANTE", "DUE_MANCANTI"]);
});

test("gli ingredienti 'dispensa' non finiscono mai in manca", () => {
  const r = ricetta("A", [ing("uova"), ing("sale", "dispensa"), { codice: null, nome: "brodo vegetale", quantita: 800, unita: "ml", ruolo: "dispensa" }]);
  const v = valuta(r, [alimento("Uova", { baseId: "uova" })], { oggi: OGGI });
  assert.deepEqual(v.manca, []);
  assert.equal(v.completa, true);
});

test("si propone solo con almeno un principale disponibile (un opzionale non basta)", () => {
  const r = ricetta("A", [ing("uova"), ing("burro", "opzionale")]);
  assert.equal(proponi([alimento("Burro", { baseId: "burro" })], { oggi: OGGI, ricette: [r] }).length, 0);
});

test("filtri: vegetariana, tempo massimo ed esclusi", () => {
  const frigo = [alimento("Uova", { baseId: "uova" })];
  const ricette = [
    ricetta("CARNE", [ing("uova")], { vegetariana: false }),
    ricetta("LUNGA", [ing("uova")], { tempoMin: 45 }),
    ricetta("OK", [ing("uova")]),
    ricetta("ESCLUSA", [ing("uova")]),
  ];
  const ids = proponi(frigo, { oggi: OGGI, ricette, vegetariana: true, tempoMax: 40, esclusi: ["ESCLUSA"] }).map(p => p.ricetta.id);
  assert.deepEqual(ids, ["OK"]);
});

// ── Ricettario vero (le 5 ricette d'esempio) ───────────────────

test("frigo {uova (domani), zucchine, mozzarella}: frittata prima e completa, caprese con 'manca Pomodori'", () => {
  const frigo = [
    alimento("Uova", { baseId: "uova", scadenza: tra(1) }),
    alimento("Zucchine", { baseId: "zucchine" }),
    alimento("Mozzarella", { baseId: "mozzarella" }),
  ];
  const proposte = proponi(frigo, { oggi: OGGI });
  assert.equal(proposte[0].ricetta.nome, "Frittata di zucchine");
  assert.equal(proposte[0].completa, true);
  const caprese = proposte.find(p => p.ricetta.nome === "Insalata caprese");
  assert.ok(caprese, "la caprese deve comparire");
  assert.equal(caprese.completa, false);
  assert.deepEqual(caprese.manca.map(i => i.nome), ["Pomodori"]);
  // La frittata usa uova e zucchine, non la mozzarella
  assert.deepEqual(proposte[0].usa.map(a => a.nome).sort(), ["Uova", "Zucchine"]);
});

test("frigo vuoto: nessuna proposta, ma le 3 ricette più veloci come alternativa", () => {
  assert.equal(proponi([], { oggi: OGGI }).length, 0);
  const alt = piuVeloci([], { oggi: OGGI });
  assert.equal(alt.length, Math.min(3, RICETTE.length));
  for (let i = 1; i < alt.length; i++) assert.ok(alt[i - 1].ricetta.tempoMin <= alt[i].ricetta.tempoMin);
  assert.ok(alt.every(p => p.manca.length > 0));
});
