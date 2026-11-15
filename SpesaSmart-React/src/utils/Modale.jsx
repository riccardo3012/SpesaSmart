import { useEffect, useRef } from "react";
import { useBloccoScroll } from "./useBloccoScroll";

/**
 * Finestra di dialogo accessibile.
 *
 * Risolve tre problemi che rendono i pop-up inutilizzabili con uno
 * screen reader o con la sola tastiera:
 *
 * 1. IL FOCUS RESTA DENTRO. Premendo Tab non si esce dalla finestra
 *    per finire a navigare la pagina sottostante, che nel frattempo
 *    è nascosta e inutilizzabile.
 *
 * 2. SI CHIUDE CON ESC, come ci si aspetta da qualsiasi finestra.
 *
 * 3. IL FOCUS TORNA AL PUNTO DI PARTENZA. Chiudendo, si torna
 *    all'elemento che aveva aperto la finestra, invece di ritrovarsi
 *    all'inizio della pagina.
 *
 * @param titolo    intestazione, letta dallo screen reader all'apertura
 * @param onChiudi  chiamata su Esc, clic esterno o pulsante di chiusura
 */
export default function Modale({ titolo, onChiudi, children, classeExtra = "" }) {
  const contenitore = useRef(null);
  const elementoPrecedente = useRef(null);

  useBloccoScroll(true);

  useEffect(() => {
    // Ricorda dov'era il focus per poterlo ripristinare alla chiusura
    elementoPrecedente.current = document.activeElement;

    // Elenco degli elementi che possono ricevere il focus
    const selettore = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    const focusabili = () =>
      Array.from(contenitore.current?.querySelectorAll(selettore) || [])
           .filter(el => !el.disabled && el.offsetParent !== null);

    // Porta il focus sulla finestra appena si apre, così lo screen
    // reader annuncia il titolo invece di restare sulla pagina sotto
    const primo = contenitore.current;
    if (primo) primo.focus();

    const gestisciTasti = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onChiudi?.();
        return;
      }
      if (e.key !== "Tab") return;

      const elementi = focusabili();
      if (elementi.length === 0) {
        e.preventDefault();
        return;
      }

      const primoEl = elementi[0];
      const ultimoEl = elementi[elementi.length - 1];

      // Ciclo chiuso: dall'ultimo si torna al primo e viceversa
      if (e.shiftKey && document.activeElement === primoEl) {
        e.preventDefault();
        ultimoEl.focus();
      } else if (!e.shiftKey && document.activeElement === ultimoEl) {
        e.preventDefault();
        primoEl.focus();
      }
    };

    document.addEventListener("keydown", gestisciTasti);

    return () => {
      document.removeEventListener("keydown", gestisciTasti);
      // Riporta il focus dove si trovava prima dell'apertura
      try { elementoPrecedente.current?.focus(); } catch {}
    };
  }, [onChiudi]);

  return (
    <div
      className="conferma-backdrop"
      onClick={onChiudi}
      // La pagina sottostante non deve essere leggibile dallo screen reader
      role="presentation"
    >
      <div
        ref={contenitore}
        className={`conferma-modal ${classeExtra}`}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={titolo}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
