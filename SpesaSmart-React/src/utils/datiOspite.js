// Passaggio dei dati dell'ospite all'account, al momento dell'accesso.
//
// Avviene in un punto solo (salvaSessione) e per tutte le raccolte
// insieme, qualunque schermata sia aperta: prima ognuna si spostava solo
// se la sua schermata era montata, e il piano dei pasti restava indietro.
import { unisci } from "./unione.js";

export const CHIAVI_OSPITE = [
  "ss_lista", "ss_storia", "ss_preferiti", "ss_frigo", "ss_liked", "ss_spesa_presi",
  "ss_piano_previsioni", "ss_piano_pasti", "ss_piano_pranzo", "ss_consumi",
];

const leggi = (k) => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? undefined : JSON.parse(v);
  } catch {
    return undefined;
  }
};

/** Unisce ogni raccolta dell'ospite a quella dell'account `uid` e svuota l'ospite. */
export function portaDatiOspite(uid) {
  if (!uid || uid === "ospite") return;
  for (const chiave of CHIAVI_OSPITE) {
    const ospite = leggi(`${chiave}__uospite`);
    if (ospite === undefined) continue;
    const account = leggi(`${chiave}__u${uid}`);
    // Senza dati sull'account si prende l'ospite; altrimenti si uniscono
    // (per i valori semplici, come un'impostazione, resta quello dell'account).
    const unito = account === undefined ? ospite : unisci(null, account, ospite);
    try {
      localStorage.setItem(`${chiave}__u${uid}`, JSON.stringify(unito));
      localStorage.removeItem(`${chiave}__uospite`);
    } catch {}
  }
}
