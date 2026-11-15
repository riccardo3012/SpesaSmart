/**
 * Service Worker di SpesaSmart.
 *
 * Permette all'app di funzionare anche senza connessione:
 * al primo avvio salva i file dell'app nella memoria del telefono,
 * e le volte successive li serve da lì invece che dalla rete.
 */

const CACHE = "spesasmart-v1";

// File essenziali da salvare subito
const FILE_BASE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
];

// ── Installazione: salva i file base ──────────────────────────
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILE_BASE))
      .then(() => self.skipWaiting())
      .catch(() => {
        // Se qualche file non è raggiungibile, l'installazione prosegue comunque
      })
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

// ── Richieste: prima la rete, poi la cache come riserva ───────
self.addEventListener("fetch", (evento) => {
  const req = evento.request;

  // Solo richieste GET
  if (req.method !== "GET") return;

  // Le chiamate al backend (/api) non vanno mai messe in cache:
  // se il backend è spento devono fallire, così l'app lo capisce.
  if (req.url.includes("/api/")) return;

  evento.respondWith(
    fetch(req)
      .then((risposta) => {
        // Salva una copia aggiornata nella cache
        const copia = risposta.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copia)).catch(() => {});
        return risposta;
      })
      .catch(() => {
        // Offline: prova a servire dalla cache
        return caches.match(req).then((salvata) => {
          if (salvata) return salvata;
          // Per la navigazione, ricadi sulla pagina principale
          if (req.mode === "navigate") return caches.match("/index.html");
          return new Response("Contenuto non disponibile offline", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        });
      })
  );
});
