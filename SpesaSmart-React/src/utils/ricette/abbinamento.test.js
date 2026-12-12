// Test del motore di "Cosa cucino?". Si avviano con `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codiceDaNome, corrisponde, giorniAllaScadenza, pesoUrgenza, valuta, proponi, piuVeloci,
  pianifica, pianificaPasti, valutaPiano, cambia, prossimiGiorni, idUrgenti,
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

// ── Piano settimanale ──────────────────────────────────────────

const GIORNI = prossimiGiorni(7, OGGI);
const idRicette = (piano) => Object.fromEntries(Object.entries(piano).map(([d, p]) => [d, p?.ricetta.id ?? null]));

test("prossimiGiorni: 7 date consecutive da oggi, anche a cavallo del mese", () => {
  assert.deepEqual(GIORNI, ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"]);
  assert.deepEqual(prossimiGiorni(3, new Date(2026, 11, 30)), ["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("ogni alimento è prenotato da un solo pasto: una mozzarella non vale per due giorni", () => {
  const ricette = [ricetta("CAPRESE", [ing("mozzarella")]), ricetta("PIZZA", [ing("mozzarella")])];
  const piano = pianifica([alimento("Mozzarella", { baseId: "mozzarella" })], GIORNI.slice(0, 2), { ricette });
  const scelte = Object.values(idRicette(piano));
  assert.equal(scelte.filter(Boolean).length, 1);
  assert.equal(scelte[1], null, "il secondo giorno resta vuoto");
});

test("la stessa ricetta non si ripete nella settimana", () => {
  const ricette = [ricetta("FRITTATA", [ing("uova")])];
  const frigo = [alimento("Uova", { baseId: "uova" }), alimento("Uova", { baseId: "uova" })];
  assert.deepEqual(Object.values(idRicette(pianifica(frigo, GIORNI.slice(0, 2), { ricette }))), ["FRITTATA", null]);
});

test("per il giorno G non conta un alimento che sarà scaduto in G", () => {
  const ricette = [ricetta("A", [ing("uova")])];
  const frigo = [alimento("Uova", { baseId: "uova", scadenza: tra(1) })];
  // Tra 2 giorni le uova saranno scadute: niente proposta
  assert.equal(pianifica(frigo, [GIORNI[2]], { ricette })[GIORNI[2]], null);
  assert.equal(pianifica(frigo, [GIORNI[1]], { ricette })[GIORNI[1]].ricetta.id, "A");
});

test("ogni giorno prima ciò che scade prima, con l'urgenza calcolata rispetto a quel giorno", () => {
  const ricette = [ricetta("ZUCCHINE", [ing("zucchine")], { tempoMin: 10 }), ricetta("UOVA", [ing("uova")], { tempoMin: 50 })];
  const frigo = [alimento("Zucchine", { baseId: "zucchine" }), alimento("Uova", { baseId: "uova", scadenza: tra(1) })];
  const piano = idRicette(pianifica(frigo, GIORNI.slice(0, 2), { ricette }));
  // Oggi vince UOVA (scadono domani) anche se ZUCCHINE è più veloce
  assert.deepEqual(Object.values(piano), ["UOVA", "ZUCCHINE"]);
});

test("i giorni fissati si rispettano e prenotano i loro alimenti per primi", () => {
  const ricette = [ricetta("CAPRESE", [ing("mozzarella")]), ricetta("PIZZA", [ing("mozzarella")], { tempoMin: 5 })];
  const frigo = [alimento("Mozzarella", { baseId: "mozzarella" })];
  const piano = idRicette(pianifica(frigo, GIORNI.slice(0, 3), { ricette, fissati: { [GIORNI[2]]: "CAPRESE" } }));
  assert.deepEqual(Object.values(piano), [null, null, "CAPRESE"]);
});

test("le ricette escluse (già cucinate) non vengono riproposte", () => {
  const ricette = [ricetta("A", [ing("uova")]), ricetta("B", [ing("uova")], { tempoMin: 30 })];
  const piano = idRicette(pianifica([alimento("Uova", { baseId: "uova" })], [GIORNI[0]], { ricette, esclusi: ["A"] }));
  assert.equal(piano[GIORNI[0]], "B");
});

test("valutaPiano: un alimento prenotato da un giorno risulta mancante negli altri", () => {
  const ricette = [ricetta("CAPRESE", [ing("mozzarella")]), ricetta("PIZZA", [ing("mozzarella"), ing("farina_00")])];
  const frigo = [alimento("Mozzarella", { baseId: "mozzarella" })];
  const { valutazioni } = valutaPiano(frigo, [
    { data: GIORNI[0], ricettaId: "PIZZA" },
    { data: GIORNI[1], ricettaId: "CAPRESE", fissato: true },
  ], { ricette });
  assert.equal(valutazioni.get(GIORNI[1]).completa, true, "il giorno fissato prende la mozzarella");
  assert.deepEqual(valutazioni.get(GIORNI[0]).manca.map(i => i.codice), ["mozzarella", "farina_00"]);
});

test("cambia: passa alla proposta successiva senza usare ricette degli altri giorni", () => {
  const ricette = ["A", "B", "C"].map((id, i) => ricetta(id, [ing("uova")], { tempoMin: 10 * (i + 1) }));
  const frigo = [alimento("Uova", { baseId: "uova" }), alimento("Uova", { baseId: "uova" })];
  const piano = [{ data: GIORNI[0], ricettaId: "A" }, { data: GIORNI[1], ricettaId: "B" }];
  assert.equal(cambia(frigo, piano, GIORNI[0], { ricette }).ricetta.id, "C");
  assert.equal(cambia(frigo, [{ data: GIORNI[0], ricettaId: "C" }, piano[1]], GIORNI[0], { ricette }).ricetta.id, "A");
  // Con una sola ricetta possibile non c'è alternativa
  assert.equal(cambia(frigo, [{ data: GIORNI[0], ricettaId: "A" }], GIORNI[0], { ricette: [ricette[0]] }), null);
});

test("un giorno può restare vuoto: frigo vuoto, piano tutto vuoto", () => {
  assert.ok(Object.values(pianifica([], GIORNI)).every(p => p === null));
});

// ── Pranzo e cena ──────────────────────────────────────────────

const pasto = (data, p) => ({ chiave: `${data}|${p}`, data, pasto: p });

test("pranzo e cena: in ordine di tempo, il pranzo di oggi prende ciò che scade oggi", () => {
  const ricette = [ricetta("POLLO", [ing("petto_pollo")]), ricetta("FRITTATA", [ing("uova")])];
  const frigo = [alimento("Uova", { baseId: "uova" }), alimento("Pollo", { baseId: "petto_pollo", scadenza: tra(0) })];
  const piano = pianificaPasti(frigo, [pasto(GIORNI[0], "cena"), pasto(GIORNI[0], "pranzo")], { ricette });
  assert.equal(piano[`${GIORNI[0]}|pranzo`].ricetta.id, "POLLO");
  assert.equal(piano[`${GIORNI[0]}|cena`].ricetta.id, "FRITTATA");
});

test("pranzo e cena: nessuna ricetta ripetuta e nessun alimento promesso due volte nello stesso giorno", () => {
  const ricette = [ricetta("A", [ing("uova")]), ricetta("B", [ing("uova")])];
  const piano = pianificaPasti([alimento("Uova", { baseId: "uova" })], [pasto(GIORNI[0], "pranzo"), pasto(GIORNI[0], "cena")], { ricette });
  assert.equal(piano[`${GIORNI[0]}|pranzo`].ricetta.id, "A");
  assert.equal(piano[`${GIORNI[0]}|cena`], null);
});

test("nel piano non si propongono dolci e colazioni (a Stasera sì)", () => {
  const frigo = [alimento("Uova", { baseId: "uova" })];
  const ricette = [ricetta("TORTA", [ing("uova")], { portata: "dolce" }), ricetta("UOVA_COLAZIONE", [ing("uova")], { portata: "colazione" })];
  assert.equal(pianifica(frigo, [GIORNI[0]], { ricette })[GIORNI[0]], null);
  assert.equal(proponi(frigo, { oggi: OGGI, ricette }).length, 2);
});

test("cambia funziona anche con le chiavi data|pasto", () => {
  const ricette = ["A", "B"].map((id, i) => ricetta(id, [ing("uova")], { tempoMin: 10 * (i + 1) }));
  const frigo = [alimento("Uova", { baseId: "uova" })];
  const piano = [{ ...pasto(GIORNI[0], "pranzo"), ricettaId: "A" }];
  assert.equal(cambia(frigo, piano, `${GIORNI[0]}|pranzo`, { ricette }).ricetta.id, "B");
});

// ── Filtro "Con ciò che scade" (Home → Cosa cucino?) ────────────

test("idUrgenti: solo ciò che scade da oggi a 2 giorni, scaduti esclusi", () => {
  const a = [alimento("Oggi", { scadenza: tra(0) }), alimento("Due", { scadenza: tra(2) }), alimento("Tre", { scadenza: tra(3) }),
    alimento("Ieri", { scadenza: tra(-1) }), alimento("Senza")];
  assert.deepEqual(idUrgenti(a, OGGI), [a[0].id, a[1].id]);
});

test("proponi con richiesti: solo le ricette che usano almeno uno di quegli alimenti", () => {
  const ricette = [ricetta("POLLO", [ing("petto_pollo")]), ricetta("FRITTATA", [ing("uova")])];
  const pollo = alimento("Pollo", { baseId: "petto_pollo", scadenza: tra(1) });
  const frigo = [pollo, alimento("Uova", { baseId: "uova" })];
  assert.equal(proponi(frigo, { oggi: OGGI, ricette }).length, 2);
  assert.deepEqual(proponi(frigo, { oggi: OGGI, ricette, richiesti: [pollo.id] }).map(p => p.ricetta.id), ["POLLO"]);
  assert.equal(proponi(frigo, { oggi: OGGI, ricette, richiesti: [] }).length, 2); // vuoto = nessun filtro
});

test("un pasto fissato fuori dai pasti da ripianificare (es. pranzo nascosto) non si ripete nelle cene", () => {
  const ricette = [ricetta("CAPRESE", [ing("mozzarella")]), ricetta("FRITTATA", [ing("uova")])];
  const frigo = [alimento("Mozzarella", { baseId: "mozzarella" }), alimento("Uova", { baseId: "uova" })];
  const pranzo = pasto(GIORNI[0], "pranzo");
  const piano = pianificaPasti(frigo, [pranzo, pasto(GIORNI[0], "cena"), pasto(GIORNI[1], "cena")], { ricette, fissati: { [pranzo.chiave]: "CAPRESE" } });
  assert.equal(piano[pranzo.chiave].ricetta.id, "CAPRESE");
  assert.equal(piano[`${GIORNI[0]}|cena`].ricetta.id, "FRITTATA");
  assert.equal(piano[`${GIORNI[1]}|cena`], null);
});
