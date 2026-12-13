// Unione a tre vie delle modifiche fatte su due dispositivi.
// Funzioni pure, senza dipendenze: usate da sincronizzazione.js e
// provate da unione.test.js (npm test).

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
 *  - modificata da entrambi        → si uniscono i campi (es. quantità
 *    cambiata su uno e scadenza sull'altro restano entrambe); sullo
 *    stesso campo vince questo dispositivo
 * Per gli oggetti (es. il piano pasti, chiave = data) si applicano le
 * stesse regole chiave per chiave, scendendo nei valori: così il "fatto"
 * segnato su un dispositivo e il "fissato" sull'altro restano entrambi.
 * Per gli altri valori vince questo dispositivo, se l'ha cambiato.
 */
export function unisci(base, locale, server) {
  if (eOggetto(locale) && eOggetto(server)) return unisciOggetti(eOggetto(base) ? base : {}, locale, server);
  if (!Array.isArray(locale) || !Array.isArray(server)) {
    return uguali(locale, base) ? server : locale;
  }
  const mappa = (arr) => new Map((Array.isArray(arr) ? arr : []).map((v) => [chiaveVoce(v), v]));
  const B = mappa(base), L = mappa(locale), S = mappa(server);

  const risultato = [];
  const tieni = (k) => {
    const inB = B.has(k), inL = L.has(k), inS = S.has(k);
    if (inL && inS) {
      const l = L.get(k), s = S.get(k), b = B.get(k);
      if (uguali(l, b)) return s;
      if (uguali(s, b) || !inB) return l;
      return eOggetto(l) && eOggetto(s) && eOggetto(b) ? unisciOggetti(b, l, s) : l;
    }
    if (inL) return inB && uguali(L.get(k), B.get(k)) ? undefined : L.get(k); // tolta dal server?
    if (inS) return inB && uguali(S.get(k), B.get(k)) ? undefined : S.get(k); // tolta da noi?
    return undefined;
  };
  // Ordine: quello del server, poi le aggiunte di questo dispositivo.
  for (const k of S.keys()) { const v = tieni(k); if (v !== undefined) risultato.push(v); }
  for (const k of L.keys()) { if (!S.has(k)) { const v = tieni(k); if (v !== undefined) risultato.push(v); } }
  return risultato;
}

const eOggetto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function unisciOggetti(B, L, S) {
  const risultato = {};
  for (const k of new Set([...Object.keys(S), ...Object.keys(L)])) {
    const inB = k in B, inL = k in L, inS = k in S;
    if (inL && inS) risultato[k] = unisci(inB ? B[k] : null, L[k], S[k]);
    else if (inL) { if (!(inB && uguali(L[k], B[k]))) risultato[k] = L[k]; }  // tolta dal server?
    else if (!(inB && uguali(S[k], B[k]))) risultato[k] = S[k];               // tolta da noi?
  }
  return risultato;
}
