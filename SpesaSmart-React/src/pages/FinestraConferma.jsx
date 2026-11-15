import { useRef, useEffect } from "react";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import { useTrappolaFocus } from "../utils/useTrappolaFocus";

/**
 * Finestra di conferma accessibile.
 *
 * Raccoglie in un punto solo i comportamenti che una finestra
 * sovrapposta deve avere, e che nelle versioni precedenti mancavano
 * o erano ripetuti in modo incoerente in ogni pagina:
 *
 *  - il focus resta dentro la finestra e gira in cerchio
 *  - all'apertura il focus va sul titolo, così viene letto
 *  - Esc chiude, come ci si aspetta
 *  - alla chiusura il focus torna dove si trovava prima
 *  - la pagina sottostante non scorre
 *  - lo screen reader la riconosce come finestra di dialogo
 *
 * @param icona     emoji decorativa mostrata in alto (facoltativa)
 * @param titolo    intestazione della finestra
 * @param testo     descrizione (facoltativa, si può passare children)
 * @param onChiudi  chiamata su Esc, clic esterno o annullamento
 */
export default function FinestraConferma({
  icona,
  titolo,
  testo,
  onChiudi,
  children,
  classeExtra = "",
}) {
  const contenitore = useRef(null);
  const riferimentoTitolo = useRef(null);
  const elementoPrecedente = useRef(null);

  useBloccoScroll(true);
  useTrappolaFocus(contenitore, true, onChiudi);

  useEffect(() => {
    // Si ricorda dov'era il focus per poterlo ripristinare
    elementoPrecedente.current = document.activeElement;

    // Il focus va sul titolo, non sul primo pulsante: così lo screen
    // reader legge di cosa si tratta prima di annunciare le scelte
    // disponibili. Posizionarlo su "Annulla" farebbe sentire il comando
    // senza la domanda a cui risponde.
    const timer = setTimeout(() => riferimentoTitolo.current?.focus(), 50);

    return () => {
      clearTimeout(timer);
      try { elementoPrecedente.current?.focus(); } catch {}
    };
  }, []);

  return (
    <div className="conferma-backdrop" onClick={onChiudi} role="presentation">
      <div
        ref={contenitore}
        className={`conferma-modal ${classeExtra}`}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conferma-titolo-corrente"
      >
        {icona && <div className="conferma-icon" aria-hidden="true">{icona}</div>}

        <h3
          className="conferma-titolo"
          id="conferma-titolo-corrente"
          ref={riferimentoTitolo}
          tabIndex={-1}
        >
          {titolo}
        </h3>

        {testo && <p className="conferma-testo">{testo}</p>}

        {children}
      </div>
    </div>
  );
}
