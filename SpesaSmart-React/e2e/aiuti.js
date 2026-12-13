// Funzioni comuni ai test da browser.
import { expect } from "@playwright/test";

export const API = process.env.E2E_API || "http://localhost:8080/api";

/** Data locale fra `g` giorni, "YYYY-MM-DD". */
export const tra = (g) => {
  const d = new Date(); d.setDate(d.getDate() + g);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const alimento = (id, baseId, nome, extra = {}) =>
  ({ id, baseId, nome, emoji: "🍽️", ripiano: 0, tipo: "", quantita: "", scadenza: "", ...extra });

/** Frigo con cui il ricettario propone almeno 3 piatti. */
export const FRIGO = [
  alimento(101, "uova", "Uova", { scadenza: tra(1) }), alimento(102, "zucchine", "Zucchine"),
  alimento(103, "mozzarella", "Mozzarella", { scadenza: tra(5) }), alimento(104, "pomodori", "Pomodori"),
  alimento(105, "pasta", "Pasta"), alimento(106, "parmigiano", "Parmigiano"),
];

/** Registra un utente nuovo dal backend e restituisce { email, password, token, id }. */
export async function nuovoUtente(nome) {
  const email = `e2e-${nome}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@prova.it`;
  const password = "Password1";
  const r = await fetch(`${API}/auth/registra`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome, cognome: "Prova", email, password, confermaPassword: password, dataNascita: "1990-01-01" }),
  });
  const dati = await r.json();
  expect(r.status, JSON.stringify(dati)).toBe(201);
  return { email, password, token: dati.accessToken, id: dati.utente.id };
}

/** Scrive un dato sincronizzato direttamente sul server. */
export async function salvaSulServer(token, chiave, valore) {
  const r = await fetch(`${API}/sync/${chiave}`, {
    method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ valore, versioneBase: null }),
  });
  expect(r.ok).toBeTruthy();
}

/** Tutti i dati sincronizzati dell'utente, letti dal server. */
export async function datiServer(token) {
  const r = await fetch(`${API}/sync`, { headers: { Authorization: `Bearer ${token}` } });
  return r.json();
}

/** Contesto (dispositivo) senza onboarding, con eventuale frigo da ospite. */
export async function dispositivo(browser, frigoOspite = null) {
  const ctx = await browser.newContext();
  await ctx.addInitScript((f) => {
    try {
      localStorage.setItem("ss_onboarding_fatto__uospite", "true");
      const u = JSON.parse(localStorage.getItem("spesasmart_utente") || "null");
      if (u?.id) localStorage.setItem(`ss_onboarding_fatto__u${u.id}`, "true");
      if (f && !localStorage.getItem("e2e_seminato")) {
        localStorage.setItem("ss_frigo__uospite", JSON.stringify(f));
        localStorage.setItem("e2e_seminato", "1");
      }
    } catch {}
  }, frigoOspite);
  const pagina = await ctx.newPage();
  const errori = [];
  pagina.on("pageerror", (e) => errori.push(String(e)));
  return { ctx, pagina, errori };
}

/** Login dall'interfaccia, partendo dalla schermata in cui ci si trova. */
export async function accedi(p, { email, password, id }) {
  // L'onboarding del nuovo account non serve nei test
  if (id) await p.evaluate((u) => localStorage.setItem(`ss_onboarding_fatto__u${u}`, "true"), id);
  await p.locator(".topbar-user-btn").click();
  const voci = p.getByText("Accedi o Registrati");
  // Il testo compare sia nel menu del profilo sia nel pannello laterale
  // (chiuso, fuori dallo schermo): si tocca quello davvero sullo schermo.
  await expect.poll(async () => {
    for (let i = 0; i < await voci.count(); i++) {
      const bb = await voci.nth(i).boundingBox();
      if (bb && bb.x >= 0 && bb.y >= 0 && await voci.nth(i).isVisible()) { await voci.nth(i).click(); return true; }
    }
    return false;
  }).toBe(true);
  await p.locator("input[type=email]").first().fill(email);
  await p.locator("input[type=password]").first().fill(password);
  await p.getByRole("button", { name: /^Accedi$/ }).click();
  await expect.poll(() => p.evaluate(() => !!localStorage.getItem("spesasmart_utente"))).toBe(true);
}

export const leggi = (p, chiave) => p.evaluate((k) => {
  const u = JSON.parse(localStorage.getItem("spesasmart_utente") || "null");
  return JSON.parse(localStorage.getItem(`${k}__u${u ? u.id : "ospite"}`) || "null");
}, chiave);

/** Simula il ritorno in primo piano (fa partire la sincronizzazione). */
export const primoPiano = (p) => p.evaluate(() => window.dispatchEvent(new Event("focus")));

export async function apriFrigo(p) {
  await p.locator(".bottom-nav-voce", { hasText: "Frigo" }).click();
}

export async function apriSettimana(p) {
  await apriFrigo(p);
  await p.locator(".cc-schede button", { hasText: "Cosa cucino?" }).click();
  await p.getByRole("tab", { name: /Settimana/ }).click();
}

/** Aspetta che il service worker abbia salvato l'app per l'uso offline. */
export async function attendiOffline(p) {
  await p.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => p.evaluate(async () => {
    const chiavi = await caches.keys();
    for (const k of chiavi) {
      const c = await caches.open(k);
      if ((await c.keys()).some((r) => /\/assets\/.+\.js$/.test(r.url))) return true;
    }
    return false;
  })).toBe(true);
}
