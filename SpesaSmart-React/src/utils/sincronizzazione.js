/**
 * Sincronizzazione dei dati personali tra i dispositivi (vedi /api/sync).
 *
 * Il telefono resta la memoria principale: l'app funziona anche offline e
 * il server conserva una copia. Per ogni chiave si ricorda, sul dispositivo:
 *   - versione: l'ultima versione del server che conosciamo
 *   - base:     il valore che il server aveva a quella versione
 *
 * Con la base si capisce CHI ha cambiato cosa: se una voce è uguale alla
 * base l'ha modificata solo l'altro dispositivo, se è diversa l'abbiamo
 * modificata noi. Così le modifiche di due dispositivi si uniscono invece
 * di sovrascriversi, e le voci tolte non ricompaiono.
 */
import { apiSyncLeggi, apiSyncSalva } from "./api";

const RITARDO_INVIO_MS = 1500;
const VALIDITA_LETTURA_MS = 3000;
const TENTATIVI_MASSIMI = 3;

// ── Utilità ────────────────────────────────────────────────────

export const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const chiaveVoce = (v) => (v && typeof v === "object" && v.id != null ? `id:${v.id}` : `json:${JSON.stringify(v)}`);

/**
 * Unisce le modifiche di due dispositivi.
 *
 * @param base   valore comune da cui sono partiti entrambi (null se nessuno)
 * @param locale valore su questo dispositivo
 * @param server valore sul server
 *
 * Per le liste (array di voci con id), voce per voce:
 *  - aggiunta da uno solo          → resta
 *  - tolta da uno, non toccata dall'altro → sparisce
 *  - modificata da uno solo        → vince la modifica
 *  - modificata da entrambi        → vince questo dispositivo
 * Per gli altri valori vince questo dispositivo, se l'ha cambiato.
 */
export function unisci(base, locale, server) {
  if (!Array.isArray(locale) || !Array.isArray(server)) {
    return uguali(locale, base) ? server : locale;
  }
  const mappa = (arr) => new Map((Array.isArray(arr) ? arr : []).map((v) => [chiaveVoce(v), v]));
  const B = mappa(base), L = mappa(locale), S = mappa(server);

  const risultato = [];
  const tieni = (k) => {
    const inB = B.has(k), inL = L.has(k), inS = S.has(k);
    if (inL && inS) return uguali(L.get(k), B.get(k)) ? S.get(k) : L.get(k);
    if (inL) return inB && uguali(L.get(k), B.get(k)) ? undefined : L.get(k); // tolta dal server?
    if (inS) return inB && uguali(S.get(k), B.get(k)) ? undefined : S.get(k); // tolta da noi?
    return undefined;
  };
  // Ordine: quello del server, poi le aggiunte di questo dispositivo.
  for (const k of S.keys()) { const v = tieni(k); if (v !== undefined) risultato.push(v); }
  for (const k of L.keys()) { if (!S.has(k)) { const v = tieni(k); if (v !== undefined) risultato.push(v); } }
  return risultato;
}

// ── Stato di sincronizzazione sul dispositivo ──────────────────

const chiaveMeta = (uid) => `ss_sync__u${uid}`;

export function leggiMeta(uid, chiave) {
  try {
    const tutto = JSON.parse(localStorage.getItem(chiaveMeta(uid)) || "{}");
    return tutto[chiave] ?? null;
  } catch {
    return null;
  }
}

function scriviMeta(uid, chiave, meta) {
  try {
    const tutto = JSON.parse(localStorage.getItem(chiaveMeta(uid)) || "{}");
    tutto[chiave] = meta;
    localStorage.setItem(chiaveMeta(uid), JSON.stringify(tutto));
  } catch {}
}

export function cancellaMeta(uid) {
  try { localStorage.removeItem(chiaveMeta(uid)); } catch {}
}

// ── Lettura (una sola richiesta anche se più chiavi la chiedono) ─

let letturaInCorso = null;
let ultimaLettura = { quando: 0, dati: null };

function scaricaTutto() {
  if (Date.now() - ultimaLettura.quando < VALIDITA_LETTURA_MS) return Promise.resolve(ultimaLettura.dati);
  if (!letturaInCorso) {
    letturaInCorso = apiSyncLeggi()
      .then((dati) => { ultimaLettura = { quando: Date.now(), dati: dati || {} }; return ultimaLettura.dati; })
      .finally(() => { letturaInCorso = null; });
  }
  return letturaInCorso;
}

// Un invio alla volta per chiave: il secondo parte dalla versione del primo.
const coda = {};
const inCoda = (chiave, lavoro) => {
  const prossimo = (coda[chiave] || Promise.resolve()).then(lavoro, lavoro);
  coda[chiave] = prossimo.catch(() => {});
  return prossimo;
};

/**
 * Invia il valore locale. Se un altro dispositivo ha salvato nel frattempo
 * (409), unisce le modifiche, aggiorna il dispositivo e riprova.
 *
 * @param leggiLocale funzione che restituisce il valore locale attuale
 * @param applica     funzione che sostituisce il valore locale
 */
export function invia({ uid, chiave, leggiLocale, applica }) {
  return inCoda(chiave, async () => {
    for (let tentativo = 0; tentativo < TENTATIVI_MASSIMI; tentativo++) {
      const meta = leggiMeta(uid, chiave);
      const valore = leggiLocale();
      if (meta && uguali(valore, meta.base)) return; // niente di nuovo da inviare
      try {
        const r = await apiSyncSalva(chiave, valore, meta ? meta.versione : null);
        scriviMeta(uid, chiave, { versione: r.versione, base: r.valore });
        ultimaLettura.quando = 0;
        return;
      } catch (e) {
        if (e.status !== 409) return; // offline o errore: si riprova al prossimo allineamento
        let copia = e.dati && "versione" in e.dati ? e.dati : null;
        if (!copia) {
          ultimaLettura.quando = 0;
          copia = (await scaricaTutto())[chiave];
          if (!copia) continue;
        }
        const unito = unisci(meta ? meta.base : null, leggiLocale(), copia.valore);
        scriviMeta(uid, chiave, { versione: copia.versione, base: copia.valore });
        applica(unito);
      }
    }
  });
}

/**
 * Allinea il dispositivo con il server: scarica, unisce le modifiche
 * fatte altrove e, se qui c'è qualcosa di nuovo, lo invia.
 */
export async function allinea({ uid, chiave, leggiLocale, applica, valoreIniziale }) {
  let dati;
  try {
    dati = await scaricaTutto();
  } catch {
    return; // offline: si riproverà
  }
  const copia = dati[chiave];
  const meta = leggiMeta(uid, chiave);

  if (copia) {
    if (!meta || meta.versione !== copia.versione) {
      const unito = unisci(meta ? meta.base : null, leggiLocale(), copia.valore);
      scriviMeta(uid, chiave, { versione: copia.versione, base: copia.valore });
      if (!uguali(unito, leggiLocale())) applica(unito);
    }
  } else if (uguali(leggiLocale(), valoreIniziale)) {
    return; // niente sul server e niente qui
  }
  // Modifiche locali non ancora inviate (fatte offline o prima di accedere)
  const aggiornato = leggiMeta(uid, chiave);
  if (!aggiornato || !uguali(leggiLocale(), aggiornato.base)) {
    await invia({ uid, chiave, leggiLocale, applica });
  }
}

export { RITARDO_INVIO_MS };
