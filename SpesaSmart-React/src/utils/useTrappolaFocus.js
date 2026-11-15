import { useEffect } from "react";

/**
 * Tiene il focus dentro un pannello finché è aperto.
 *
 * PERCHÉ SERVE
 * Un pannello che copre la pagina è, di fatto, l'unica cosa utilizzabile
 * in quel momento. Senza questo vincolo, chi naviga da tastiera arriva
 * all'ultima voce e al passaggio successivo finisce sul contenuto
 * sottostante — che però è coperto e non si vede: si ritrova a spostarsi
 * fra elementi invisibili senza capire dove sia finito.
 *
 * Con la trappola attiva, dall'ultimo elemento si torna al primo e
 * viceversa: il giro resta chiuso dentro il pannello, come ci si
 * aspetta da una finestra di dialogo.
 *
 * Si occupa anche della chiusura con Esc, che è la convenzione per
 * uscire da qualsiasi pannello sovrapposto.
 *
 * @param contenitore riferimento all'elemento che contiene il pannello
 * @param attivo      true quando il pannello è aperto
 * @param onChiudi    chiamata alla pressione di Esc
 */
export function useTrappolaFocus(contenitore, attivo, onChiudi) {
  useEffect(() => {
    if (!attivo || !contenitore.current) return;

    // Elementi che possono ricevere il focus, esclusi quelli disattivati
    // o nascosti (un pannello può contenere voci che compaiono solo in
    // certe condizioni, e non devono entrare nel giro).
    const selettore = [
      "button",
      "[href]",
      "input:not([type='hidden'])",
      "select",
      "textarea",
      "[tabindex]:not([tabindex='-1'])",
    ].join(",");

    const focusabili = () =>
      Array.from(contenitore.current?.querySelectorAll(selettore) || [])
        .filter(el => !el.disabled && el.offsetParent !== null);

    const gestisci = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onChiudi?.();
        return;
      }
      if (e.key !== "Tab") return;

      const elementi = focusabili();
      if (elementi.length === 0) {
        // Pannello senza elementi utilizzabili: si evita che il focus
        // esca comunque, bloccando lo spostamento
        e.preventDefault();
        return;
      }

      const primo  = elementi[0];
      const ultimo = elementi[elementi.length - 1];
      const corrente = document.activeElement;

      // Il focus è finito fuori dal pannello (può succedere dopo un
      // clic altrove): lo si riporta dentro
      if (!contenitore.current.contains(corrente)) {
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
  }, [attivo, contenitore, onChiudi]);
}
