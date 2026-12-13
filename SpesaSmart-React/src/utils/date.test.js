// Le scadenze si leggono come data locale in qualunque fuso orario.
// `npm test` le prova anche con TZ=America/Los_Angeles e TZ=Pacific/Auckland.
import { test } from "node:test";
import assert from "node:assert/strict";
import { giorniAllaScadenza, dataLocale } from "./date.js";
import { statoScadenza } from "./helpers.js";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const tra = (g) => { const d = new Date(); d.setDate(d.getDate() + g); return iso(d); };

test("dataLocale: il giorno resta quello scritto", () => {
  const d = dataLocale("2026-12-20");
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2026, 11, 20, 0]);
  assert.equal(dataLocale(""), null);
  assert.equal(dataLocale("domani"), null);
});

test("Home/Frigo (statoScadenza) e Cosa cucino? (giorniAllaScadenza) danno lo stesso risultato", () => {
  for (const g of [-2, -1, 0, 1, 2, 3, 6]) {
    assert.equal(giorniAllaScadenza(tra(g)), g, `giorni per ${tra(g)}`);
    assert.equal(statoScadenza(tra(g)).giorni, g, `stato per ${tra(g)}`);
  }
  assert.equal(statoScadenza(tra(0)).tipo, "oggi");
  assert.equal(statoScadenza(tra(-1)).tipo, "scaduto");
  assert.equal(statoScadenza(""), null);
});
