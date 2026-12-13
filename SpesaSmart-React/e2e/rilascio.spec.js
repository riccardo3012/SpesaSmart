// I quattro casi da controllare prima del lancio (review pre-rilascio).
import { test, expect } from "@playwright/test";
import {
  FRIGO, alimento, tra, nuovoUtente, salvaSulServer, datiServer, dispositivo,
  accedi, leggi, primoPiano, apriFrigo, apriSettimana, attendiOffline,
} from "./aiuti.js";

test("1. token scaduto senza rete: l'account resta, con i suoi dati, e il rinnovo riparte al ritorno della rete", async ({ browser }) => {
  const utente = await nuovoUtente("Offline");
  await salvaSulServer(utente.token, "frigo", [alimento(301, "latte", "Latte")]);
  await salvaSulServer(utente.token, "lista", [{ id: 9001, nome: "Pane", emoji: "🍞", quantita: 1 }]);

  const { ctx, pagina: p, errori } = await dispositivo(browser);
  await p.goto("/");
  await accedi(p, utente);
  await expect.poll(() => leggi(p, "ss_frigo")).toEqual([expect.objectContaining({ nome: "Latte" })]);
  await attendiOffline(p);

  // Il token d'accesso scade mentre il telefono è senza rete
  await p.evaluate(() => localStorage.setItem("spesasmart_scadenza", String(Date.now() - 1000)));
  await ctx.setOffline(true);
  await p.reload();
  await primoPiano(p);            // la sincronizzazione prova a rinnovare il token
  await p.waitForTimeout(1500);

  expect(await p.evaluate(() => localStorage.getItem("spesasmart_utente"))).not.toBeNull();
  await apriFrigo(p);
  await expect(p.locator(".frigo-item-dentro", { hasText: "Latte" })).toBeVisible();
  expect(await leggi(p, "ss_lista")).toEqual([expect.objectContaining({ nome: "Pane" })]);

  // Torna la rete: il token si rinnova da solo
  await ctx.setOffline(false);
  await expect.poll(() => p.evaluate(() => Number(localStorage.getItem("spesasmart_scadenza")) > Date.now()), { timeout: 15_000 }).toBe(true);
  expect(errori).toEqual([]);
  await ctx.close();
});

test("2. piano dell'ospite: dopo il login dalla Home arriva al server senza aprire «Cosa cucino?»", async ({ browser }) => {
  const utente = await nuovoUtente("Piano");
  const { ctx, pagina: p, errori } = await dispositivo(browser, FRIGO);
  await p.goto("/");
  await apriSettimana(p);
  await p.getByRole("button", { name: "Proponi la settimana" }).click();
  const pianoOspite = await leggi(p, "ss_piano_pasti");
  expect(Object.keys(pianoOspite).length).toBeGreaterThan(0);

  await p.locator(".bottom-nav-voce", { hasText: "Home" }).click();
  await accedi(p, utente);
  await expect.poll(async () => (await datiServer(utente.token)).piano_pasti?.valore, { timeout: 15_000 }).toEqual(pianoOspite);
  expect(await p.locator(".cc-giorno").count()).toBe(0); // «Cosa cucino?» mai riaperto
  expect(errori).toEqual([]);
  await ctx.close();
});

test("3. conflitti tra dispositivi: «Fatto» resta legato alla ricetta cucinata e i campi diversi dello stesso alimento si conservano", async ({ browser }) => {
  const utente = await nuovoUtente("Conflitti");
  const latte = alimento(501, "latte", "Latte", { quantita: "1", scadenza: tra(10) });
  await salvaSulServer(utente.token, "frigo", [...FRIGO, latte]);
  await salvaSulServer(utente.token, "piano_pasti", { [tra(0)]: { cena: { ricettaId: "R001", fissato: false, fatto: false } } });

  const A = await dispositivo(browser), B = await dispositivo(browser);
  for (const d of [A, B]) {
    await d.pagina.goto("/");
    await accedi(d.pagina, utente);
    await expect.poll(() => leggi(d.pagina, "ss_piano_pasti")).toHaveProperty(tra(0));
  }

  // A, senza rete: cucina la cena di oggi e cambia la quantità del latte
  await A.ctx.setOffline(true);
  await apriSettimana(A.pagina);
  await A.pagina.locator(".cc-giorno").first().locator(".cc-link").click();
  await A.pagina.getByRole("button", { name: /Ho cucinato/ }).click();
  await A.pagina.getByRole("button", { name: "Conferma" }).click();
  await apriFrigo(A.pagina);
  await A.pagina.locator(".frigo-item-dentro", { hasText: "Latte" }).click();
  await A.pagina.locator(".frigo-modal input[type=text]").nth(1).fill("2");
  await A.pagina.locator(".frigo-ed-salva").click();

  // B, online: sostituisce la ricetta di oggi e cambia la scadenza del latte
  await apriSettimana(B.pagina);
  await B.pagina.locator(".cc-giorno").first().getByRole("button", { name: /^Cambia/ }).click();
  const nuova = (await leggi(B.pagina, "ss_piano_pasti"))[tra(0)].cena.ricettaId;
  expect(nuova).not.toBe("R001");
  await apriFrigo(B.pagina);
  await B.pagina.locator(".frigo-item-dentro", { hasText: "Latte" }).click();
  await B.pagina.locator(".frigo-modal input[type=date]").fill(tra(4));
  await B.pagina.locator(".frigo-ed-salva").click();
  await expect.poll(async () => (await datiServer(utente.token)).piano_pasti?.valore?.[tra(0)]?.cena?.ricettaId, { timeout: 10_000 }).toBe(nuova);
  await expect.poll(async () => (await datiServer(utente.token)).frigo?.valore?.find((x) => x.id === 501)?.scadenza, { timeout: 10_000 }).toBe(tra(4));

  // A torna online: le modifiche si uniscono
  await A.ctx.setOffline(false);
  await primoPiano(A.pagina);
  const latteSuA = async () => (await leggi(A.pagina, "ss_frigo")).find((x) => x.id === 501);
  await expect.poll(latteSuA, { timeout: 15_000 }).toMatchObject({ quantita: "2", scadenza: tra(4) });
  await expect.poll(async () => (await datiServer(utente.token)).frigo?.valore?.find((x) => x.id === 501), { timeout: 10_000 })
    .toMatchObject({ quantita: "2", scadenza: tra(4) });

  // La cena di oggi è la ricetta scelta da B e NON risulta già cucinata
  await primoPiano(B.pagina);
  for (const d of [A, B]) {
    await expect.poll(async () => (await leggi(d.pagina, "ss_piano_pasti"))[tra(0)].cena.ricettaId, { timeout: 10_000 }).toBe(nuova);
    await apriSettimana(d.pagina);
    const cena = d.pagina.locator(".cc-giorno").first().locator(".cc-pasto");
    await expect(cena.locator(".cc-link")).toBeVisible();          // si può ancora aprire e cucinare
    await expect(cena.locator(".cc-badge", { hasText: "Fatto" })).toHaveCount(0);
  }
  expect([...A.errori, ...B.errori]).toEqual([]);
  await A.ctx.close(); await B.ctx.close();
});

test("4. server in errore (503): l'app resta quella valida in cache, anche riaperta offline", async ({ browser, baseURL }) => {
  const { ctx, pagina: p, errori } = await dispositivo(browser);
  await p.goto("/");
  await expect(p.locator(".home-saluto")).toBeVisible();
  await attendiOffline(p);
  await p.reload();                                   // ora la pagina è controllata dal service worker
  await expect(p.locator(".home-saluto")).toBeVisible();

  try {
    await fetch(`${baseURL}/__guasto?attivo=1`);
    await p.reload();
    await expect(p.locator(".home-saluto")).toBeVisible();
    await ctx.setOffline(true);
    await p.reload();
    await expect(p.locator(".home-saluto")).toBeVisible();
  } finally {
    await fetch(`${baseURL}/__guasto?attivo=0`);
  }
  expect(errori).toEqual([]);
  await ctx.close();
});
