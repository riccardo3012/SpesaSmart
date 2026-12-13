/**
 * Service Worker di SpesaSmart.
 *
 * Permette all'app di funzionare anche senza connessione:
 * al primo avvio salva i file dell'app nella memoria del telefono,
 * e le volte successive li serve da lì invece che dalla rete.
 */

// Durante la build (vite.config.js, plugin "precacheServiceWorker") queste
// due righe vengono riscritte: la versione cambia a ogni build diversa e
// FILE_APP elenca i file JS/CSS generati da Vite, con il loro nome a hash.
// Senza di loro, riaprendo l'app offline dopo la prima visita si vedeva
// una pagina bianca: c'era l'HTML ma non il codice che la disegna.
const VERSIONE = "sviluppo";
const FILE_APP = [];

const CACHE = `spesasmart-${VERSIONE}`;

// File essenziali da salvare subito
const FILE_BASE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
];

// ── Installazione: salva l'app completa ───────────────────────
// Se un file non si scarica l'installazione fallisce e il browser riprova
// alla visita successiva: meglio che attivare una cache a metà, che offline
// darebbe di nuovo la pagina bianca. Intanto resta attiva la versione
// precedente (se c'è).
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([...FILE_BASE, ...FILE_APP]))
      .then(() => self.skipWaiting())
  );
});

// ── Attivazione: elimina le versioni vecchie della cache ──────
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(
        chiavi.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── Richieste ─────────────────────────────────────────────────
// - File di Vite con l'hash nel nome (/assets/…): non cambiano mai, si
//   servono dalla cache e si scaricano solo se mancano.
// - Tutto il resto: prima la rete, poi la cache come riserva.
// In cache finiscono SOLO le risposte riuscite (200): un errore del server
// (es. 503 mentre si avvia) non deve sostituire l'ultima copia valida,
// altrimenti alla riapertura offline si avrebbe di nuovo la pagina bianca.
const riuscita = (r) => r && r.ok && r.status === 200 && r.type === "basic";

function salva(req, risposta) {
  if (!riuscita(risposta)) return;
  const copia = risposta.clone();
  caches.open(CACHE).then((cache) => cache.put(req, copia)).catch(() => {});
}

function dallaCache(req) {
  return caches.match(req).then((salvata) => {
    if (salvata) return salvata;
    // Per la navigazione, ricadi sulla pagina principale
    if (req.mode === "navigate") return caches.match("/index.html");
    return undefined;
  });
}

const nonDisponibile = () => new Response("Contenuto non disponibile offline", {
  status: 503,
  headers: { "Content-Type": "text/plain; charset=utf-8" },
});

self.addEventListener("fetch", (evento) => {
  const req = evento.request;

  // Solo richieste GET dello stesso sito
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Le chiamate al backend (/api) non vanno mai messe in cache:
  // se il backend è spento devono fallire, così l'app lo capisce.
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/assets/")) {
    evento.respondWith(
      caches.match(req).then((salvata) => salvata || fetch(req).then((r) => { salva(req, r); return r; }))
    );
    return;
  }

  evento.respondWith(
    fetch(req)
      .then((risposta) => {
        if (riuscita(risposta)) { salva(req, risposta); return risposta; }
        // Risposta di errore: meglio l'ultima copia valida, se c'è
        return dallaCache(req).then((salvata) => salvata || risposta);
      })
      .catch(() => dallaCache(req).then((salvata) => salvata || nonDisponibile()))
  );
});
