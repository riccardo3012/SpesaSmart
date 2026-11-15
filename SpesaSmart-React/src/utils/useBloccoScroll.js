import { useEffect } from "react";

/**
 * Impedisce alla pagina sottostante di scorrere mentre è aperto
 * un pannello o una finestra di dialogo.
 *
 * Senza questo, su telefono si finisce per scorrere la pagina dietro
 * invece del contenuto del pannello, e alla chiusura ci si ritrova
 * in un punto diverso da dove si era.
 *
 * @param {boolean} attivo  true quando il pannello è aperto
 */
export function useBloccoScroll(attivo) {
  useEffect(() => {
    if (!attivo) return;

    // Memorizza lo stato attuale per poterlo ripristinare
    const scrollY   = window.scrollY;
    const stileBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top:      document.body.style.top,
      width:    document.body.style.width,
    };

    // Su iOS il solo overflow:hidden non basta: serve bloccare
    // la posizione, altrimenti la pagina continua a "rimbalzare".
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top      = `-${scrollY}px`;
    document.body.style.width    = "100%";

    return () => {
      document.body.style.overflow = stileBody.overflow;
      document.body.style.position = stileBody.position;
      document.body.style.top      = stileBody.top;
      document.body.style.width    = stileBody.width;
      // Torna esattamente dove si era prima di aprire il pannello
      window.scrollTo(0, scrollY);
    };
  }, [attivo]);
}
