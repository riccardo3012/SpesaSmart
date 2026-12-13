// Test dell'unione delle modifiche tra dispositivi. Si avviano con `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { unisci } from "./unione.js";

const L = (...ids) => ids.map(i => typeof i === "string" ? { id: i, nome: i, quantita: 1 } : i);
const ids = (a) => a.map(v => v.id + (v.quantita !== 1 ? "x" + v.quantita : "")).join(",");
const q = (id, quantita) => ({ id, nome: id, quantita });

// ── Liste (lista, frigo, preferiti…) ───────────────────────────
const casi = [
  ["A toglie latte, B aggiunge pane", L("latte"), L(), L("latte", "pane"), "pane"],
  ["A aggiunge uova, B aggiunge pane", L("latte"), L("latte", "uova"), L("latte", "pane"), "latte,pane,uova"],
  ["entrambi tolgono latte", L("latte", "pane"), L("pane"), L("pane"), "pane"],
  ["B cambia quantità, A non tocca", L("latte"), L("latte"), [q("latte", 3)], "lattex3"],
  ["A cambia quantità, B non tocca", L("latte"), [q("latte", 2)], L("latte"), "lattex2"],
  ["entrambi cambiano: vince questo dispositivo", L("latte"), [q("latte", 2)], [q("latte", 5)], "lattex2"],
  ["B toglie, A modifica: resta la modifica", L("latte"), [q("latte", 2)], L(), "lattex2"],
  ["A toglie, B modifica: resta la modifica", L("latte"), L(), [q("latte", 4)], "lattex4"],
  ["primo accesso (base null): unione", null, L("a", "b"), L("b", "c"), "b,c,a"],
  ["server vuoto, base null", null, L("a"), L(), "a"],
  ["nessuna modifica", L("a", "b"), L("a", "b"), L("a", "b"), "a,b"],
];
for (const [nome, base, locale, server, atteso] of casi) {
  test(`liste: ${nome}`, () => assert.equal(ids(unisci(base, locale, server)), atteso));
}

test("liste senza id (cronologia, consumi): si confrontano le voci intere", () => {
  const s1 = { ts: 1, totale: 3 }, s2 = { ts: 2, totale: 5 }, s3 = { ts: 3, totale: 1 };
  assert.deepEqual(unisci([s1], [s1, s2], [s1, s3]), [s1, s3, s2]);
  assert.deepEqual(unisci([s1, s2], [s2], [s1, s2]), [s2], "voce cancellata su un dispositivo");
});

test("valori semplici: vince questo dispositivo se l'ha cambiato", () => {
  assert.equal(unisci(1, 2, 3), 2);
  assert.equal(unisci(1, 1, 3), 3);
  assert.deepEqual(unisci(null, null, [1]), [1]);
});

// ── Oggetti (piano pasti, previsioni) ──────────────────────────
const cena = (ricettaId, extra = {}) => ({ cena: { ricettaId, fissato: false, fatto: false, ...extra } });

test("oggetti: giorni aggiunti su due dispositivi restano entrambi", () => {
  assert.deepEqual(unisci({}, { "2026-12-14": cena("R1") }, { "2026-12-15": cena("R2") }),
    { "2026-12-15": cena("R2"), "2026-12-14": cena("R1") });
});

test("oggetti: 'fatto' su un dispositivo e 'fissato' sull'altro, nello stesso giorno", () => {
  const base = { "2026-12-14": cena("R1"), "2026-12-15": cena("R2") };
  const locale = { ...base, "2026-12-14": cena("R1", { fatto: true }) };
  const server = { ...base, "2026-12-15": cena("R2", { fissato: true }) };
  assert.deepEqual(unisci(base, locale, server), { "2026-12-14": cena("R1", { fatto: true }), "2026-12-15": cena("R2", { fissato: true }) });
  // Stesso giorno, campi diversi
  const l2 = { "2026-12-14": cena("R1", { fatto: true }) }, s2 = { "2026-12-14": cena("R1", { fissato: true }) };
  assert.deepEqual(unisci({ "2026-12-14": cena("R1") }, l2, s2), { "2026-12-14": cena("R1", { fatto: true, fissato: true }) });
});

test("oggetti: un giorno tolto non ricompare, uno cambiato altrove resta", () => {
  const base = { a: cena("R1"), b: cena("R2") };
  assert.deepEqual(unisci(base, { b: cena("R2") }, base), { b: cena("R2") }, "tolto qui");
  assert.deepEqual(unisci(base, base, { a: cena("R1") }), { a: cena("R1") }, "tolto sull'altro");
  assert.deepEqual(unisci(base, { b: cena("R2") }, { a: cena("R9"), b: cena("R2") }), { a: cena("R9"), b: cena("R2") }, "tolto qui ma cambiato altrove");
});

test("oggetti: stessa ricetta cambiata su entrambi, vince questo dispositivo", () => {
  assert.deepEqual(unisci({ a: cena("R1") }, { a: cena("R2") }, { a: cena("R3") }), { a: cena("R2") });
});

test("liste: stesso alimento modificato su due dispositivi in campi diversi, restano entrambe le modifiche", () => {
  const base = [{ id: 1, nome: "Latte", quantita: "1", scadenza: "2026-12-20" }];
  const locale = [{ id: 1, nome: "Latte", quantita: "2", scadenza: "2026-12-20" }];
  const server = [{ id: 1, nome: "Latte", quantita: "1", scadenza: "2026-12-18" }];
  assert.deepEqual(unisci(base, locale, server), [{ id: 1, nome: "Latte", quantita: "2", scadenza: "2026-12-18" }]);
});

test("liste: stesso campo modificato su entrambi, vince questo dispositivo", () => {
  const base = [{ id: 1, quantita: "1" }];
  assert.deepEqual(unisci(base, [{ id: 1, quantita: "2" }], [{ id: 1, quantita: "3" }]), [{ id: 1, quantita: "2" }]);
});

test("piano: \"fatto\" su un dispositivo, ricetta sostituita sull'altro: il fatto resta legato alla ricetta cucinata", () => {
  const base = { "2026-12-14": { cena: { ricettaId: "R1", fissato: false, fatto: false } } };
  const locale = { "2026-12-14": { cena: { ricettaId: "R1", fissato: false, fatto: "R1" } } };
  const server = { "2026-12-14": { cena: { ricettaId: "R2", fissato: false, fatto: false } } };
  const cena = unisci(base, locale, server)["2026-12-14"].cena;
  assert.equal(cena.ricettaId, "R2");
  assert.notEqual(cena.fatto, cena.ricettaId); // R2 non risulta cucinata
});
