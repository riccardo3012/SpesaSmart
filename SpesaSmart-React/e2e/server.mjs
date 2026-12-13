// Server statico per i test da browser: serve la build (dist/) sulla
// porta 4173, come "vite preview", con in più un interruttore per
// simulare un server in errore:
//   GET /__guasto?attivo=1  → da qui in poi ogni risposta è un 503
//   GET /__guasto?attivo=0  → si torna alla normalità
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const RADICE = resolve(process.env.DIST || "dist");
const PORTA = Number(process.env.PORTA || 4173);
const TIPI = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".txt": "text/plain",
};
let guasto = false;

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/__guasto") {
    guasto = url.searchParams.get("attivo") === "1";
    res.writeHead(200, { "Content-Type": "text/plain" }).end(`guasto=${guasto}`);
    return;
  }
  if (guasto) {
    res.writeHead(503, { "Content-Type": "text/html" }).end("<h1>503 Service Unavailable</h1>");
    return;
  }
  let percorso = join(RADICE, normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, ""));
  if (!percorso.startsWith(RADICE)) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(percorso)).isDirectory()) percorso = join(percorso, "index.html");
  } catch {
    percorso = join(RADICE, "index.html"); // app a pagina singola
  }
  try {
    const corpo = await readFile(percorso);
    const tipo = TIPI[extname(percorso)] || "application/octet-stream";
    const immutabile = url.pathname.startsWith("/assets/");
    res.writeHead(200, { "Content-Type": tipo, "Cache-Control": immutabile ? "public, max-age=31536000, immutable" : "no-cache" });
    res.end(corpo);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORTA, () => console.log(`Build servita su http://localhost:${PORTA} (${RADICE})`));
