import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";

/**
 * Avviso che compare quando il server tarda a rispondere (vedi
 * fetchConAvvisoAttesa in utils/api.js): sul piano gratuito di Render
 * il backend dorme dopo 15 minuti e il risveglio richiede fino a un minuto.
 * Sparisce da solo appena le richieste lente si concludono.
 */
export default function AvvisoServerLento() {
  const { t } = useLingua();
  const [attivo, setAttivo] = useState(false);

  useEffect(() => {
    const aggiorna = (e) => setAttivo(Boolean(e.detail?.attivo));
    window.addEventListener("spesasmart:server-lento", aggiorna);
    return () => window.removeEventListener("spesasmart:server-lento", aggiorna);
  }, []);

  // Il contenitore resta sempre montato: così i lettori di schermo
  // annunciano il testo quando compare (role="status").
  return (
    <div className="avviso-server-lento" role="status" aria-live="polite">
      {attivo && (
        <span className="avviso-server-lento-testo">
          <span className="avviso-server-lento-rotella" aria-hidden="true" />
          {t("server_lento")}
        </span>
      )}
    </div>
  );
}
