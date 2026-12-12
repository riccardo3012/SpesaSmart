import { test } from "node:test";
import assert from "node:assert/strict";
import { voceCucinato, voceTolto, registra, statisticheMese, MAX_VOCI } from "./consumi.js";
import { unisci } from "../unione.js";

const OGGI = new Date(2026, 11, 10);
const al = (nome, scadenza = "") => ({ id: nome, nome, scadenza });

test("voceCucinato: conta come salvati gli alimenti che scadevano entro 2 giorni", () => {
  const v = voceCucinato("R001", [al("Uova", "2026-12-11"), al("Zucchine"), al("Latte", "2026-12-13")], OGGI);
  assert.equal(typeof v.id, "string");
  const { id, ...resto } = v;
  assert.deepEqual(resto, { data: "2026-12-10", tipo: "cucinato", ricettaId: "R001", alimenti: ["Uova", "Zucchine", "Latte"], salvati: 1 });
});

test("voceTolto: consumato in scadenza è salvato, buttato mai", () => {
  assert.equal(voceTolto(al("Yogurt", "2026-12-10"), "consumato", OGGI).salvati, 1);
  assert.equal(voceTolto(al("Yogurt", "2026-12-20"), "consumato", OGGI).salvati, 0);
  const { id, ...buttato } = voceTolto(al("Yogurt", "2026-12-09"), "buttato", OGGI);
  assert.ok(id);
  assert.deepEqual(buttato, { data: "2026-12-10", tipo: "buttato", alimenti: ["Yogurt"], salvati: 0 });
});

test("registra: in cima e al massimo MAX_VOCI", () => {
  const lunga = Array.from({ length: MAX_VOCI }, (_, i) => ({ data: "2026-01-01", n: i }));
  const r = registra(lunga, { data: "2026-12-10", n: "nuova" });
  assert.equal(r.length, MAX_VOCI);
  assert.equal(r[0].n, "nuova");
  assert.deepEqual(registra(null, { a: 1 }), [{ a: 1 }]);
});

test("statisticheMese: solo il mese corrente; le voci vecchie senza tipo sono piatti cucinati", () => {
  const consumi = [
    { data: "2026-12-09", tipo: "cucinato", alimenti: ["Uova", "Zucchine"], salvati: 1 },
    { data: "2026-12-08", ricettaId: "R003", alimenti: ["Mozzarella"], salvati: 1 },
    { data: "2026-12-05", tipo: "consumato", alimenti: ["Yogurt"], salvati: 1 },
    { data: "2026-12-04", tipo: "buttato", alimenti: ["Insalata"], salvati: 0 },
    { data: "2026-11-30", tipo: "buttato", alimenti: ["Pane"], salvati: 0 },
  ];
  assert.deepEqual(statisticheMese(consumi, OGGI), { salvati: 3, buttati: 1, cucinati: 2 });
  assert.deepEqual(statisticheMese([], OGGI), { salvati: 0, buttati: 0, cucinati: 0 });
});

test("due voci identiche nello stesso giorno restano due anche dopo l'unione tra dispositivi", () => {
  const a = voceTolto(al("Yogurt", "2026-12-20"), "consumato", OGGI);
  const b = voceTolto(al("Yogurt", "2026-12-20"), "consumato", OGGI);
  assert.notEqual(a.id, b.id);
  // Un dispositivo ne registra una, l'altro l'altra: l'unione le tiene entrambe.
  assert.equal(unisci([], [a], [b]).length, 2);
  // Stesso dispositivo, due voci: restano due.
  assert.equal(unisci([], registra([a], b), []).length, 2);
});
