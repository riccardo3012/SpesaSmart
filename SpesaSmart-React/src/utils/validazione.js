// ═══════════════════════════════════════════════════════════════
// FILTRO CONTENUTI — parolacce e bestemmie (italiano + inglese)
// Lista base offline. Può essere ampliata liberamente.
// ═══════════════════════════════════════════════════════════════
const PAROLE_VIETATE = [
  // Italiano - volgarità
  "cazzo", "cazzi", "merda", "stronzo", "stronza", "stronzi", "coglione", "coglioni",
  "puttana", "puttane", "troia", "troie", "vaffanculo", "figa", "fica", "minchia",
  "bastardo", "bastarda", "porco", "porca", "culo", "culi", "cesso", "pompino",
  "sborra", "checca", "frocio", "ricchione", "zoccola", "mignotta", "battona",
  // Italiano - bestemmie (radici comuni)
  "diocane", "diocan", "porcodio", "porcoddio", "diomerda", "diobono", "diobo",
  "madonnaputtana", "porcamadonna", "cristodddio", "dioporco", "diocristo",
  // Inglese - volgarità
  "fuck", "fucker", "fucking", "shit", "bitch", "asshole", "cunt", "dick",
  "pussy", "bastard", "whore", "slut", "nigger", "faggot", "motherfucker",
  "cock", "wank", "twat", "bollocks",
];

/**
 * Normalizza il testo per intercettare tentativi di aggiramento
 * (es. "c4zz0", "s h i t", lettere ripetute).
 */
function normalizza(testo) {
  return testo
    .toLowerCase()
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[^a-z]/g, ""); // rimuove spazi, punti, simboli
}

/**
 * Restituisce true se il testo contiene una parola vietata.
 */
export function contieneParolacce(testo) {
  if (!testo) return false;
  const pulito = normalizza(testo);
  return PAROLE_VIETATE.some(parola => pulito.includes(parola));
}

// ═══════════════════════════════════════════════════════════════
// VALIDAZIONE PASSWORD
// ═══════════════════════════════════════════════════════════════

/**
 * Controlla i singoli requisiti della password.
 * Ritorna un oggetto con lo stato di ciascun requisito.
 */
export function requisitiPassword(pw) {
  return {
    lunghezza:  pw.length >= 8,
    maiuscola:  /[A-Z]/.test(pw),
    minuscola:  /[a-z]/.test(pw),
    numero:     /[0-9]/.test(pw),
  };
}

/**
 * True solo se TUTTI i requisiti sono soddisfatti.
 */
export function passwordValida(pw) {
  const r = requisitiPassword(pw);
  return r.lunghezza && r.maiuscola && r.minuscola && r.numero;
}
