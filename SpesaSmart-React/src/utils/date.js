// Date "solo giorno" (es. la scadenza "2026-12-20"): sempre lette come data
// LOCALE. new Date("2026-12-20") la legge come mezzanotte UTC, che in un
// fuso a ovest di Greenwich è ancora il giorno prima: lo stesso alimento
// risultava scaduto in una schermata e "scade oggi" in un'altra.
// Funzioni pure, usate da Home, Frigo, Scadenze e "Cosa cucino?".

/** Mezzanotte locale del giorno indicato. */
export function mezzanotte(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** "YYYY-MM-DD" → Date locale (mezzanotte), oppure null se non valida. */
export function dataLocale(testo) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(testo ?? "").trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Giorni che mancano alla scadenza rispetto a `oggi` (negativo se è già
 * passata), oppure null se la scadenza è vuota o non valida.
 */
export function giorniAllaScadenza(scadenza, oggi = new Date()) {
  const data = dataLocale(scadenza);
  if (!data) return null;
  return Math.round((data - mezzanotte(oggi)) / 86400000);
}
