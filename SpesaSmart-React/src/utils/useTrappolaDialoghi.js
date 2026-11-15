import { useEffect } from "react";

/**
 * Tiene il focus dentro qualunque finestra di dialogo aperta.
 *
 * PERCHÉ È GLOBALE
 * Nell'applicazione ci sono una ventina di finestre di conferma, ognuna
 * con una struttura diversa. Aggiungere la trappola a ciascuna
 * significherebbe ripetere lo stesso codice venti volte e dimenticarsene
 * in quelle che verranno aggiunte in futuro.
 *
 * Questo controllo osserva il documento: quando esiste un elemento con
 * role="dialog" visibile, si occupa di trattenere il focus al suo
 * interno. Le finestre non devono fare nulla: basta che siano marcate
 * come dialoghi, cosa comunque necessaria per gli screen reader.
 *
 * COSA RISOLVE
 * Senza, arrivando all'ultimo pulsante della finestra il passaggio
 * successivo porta al contenuto sottostante — che però è coperto: ci si
 * ritrova a spostarsi fra elementi invisibili senza capire dove si è.
 */
export function useTrappolaDialoghi() {
  useEffect(() => {
    const selettore = [
      "button",
      "[href]",
      "input:not([type='hidden'])",
      "select",
      "textarea",
      "[tabindex]:not([tabindex='-1'])",
    ].join(",");

    /** La finestra di dialogo attualmente aperta, se c'è. */
    const dialogoAperto = () => {
      const tutti = Array.from(document.querySelectorAll('[role="dialog"]'));
      // Se ce ne fosse più di uno, quello dichiarato per ultimo è
      // anche quello disegnato sopra
      return tutti.filter(d => d.offsetParent !== null).pop() || null;
    };

    const gestisci = (e) => {
      if (e.key !== "Tab") return;

      const dialogo = dialogoAperto();
      if (!dialogo) return;   // nessuna finestra aperta: nulla da fare

      const elementi = Array.from(dialogo.querySelectorAll(selettore))
        .filter(el => !el.disabled && el.offsetParent !== null);

      if (elementi.length === 0) {
        e.preventDefault();
        return;
      }

      const primo = elementi[0];
      const ultimo = elementi[elementi.length - 1];
      const corrente = document.activeElement;

      // Il focus è finito fuori dalla finestra: lo si riporta dentro
      if (!dialogo.contains(corrente)) {
        e.preventDefault();
        primo.focus();
        return;
      }

      if (e.shiftKey && corrente === primo) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && corrente === ultimo) {
        e.preventDefault();
        primo.focus();
      }
    };

    document.addEventListener("keydown", gestisci);
    return () => document.removeEventListener("keydown", gestisci);
  }, []);
}
