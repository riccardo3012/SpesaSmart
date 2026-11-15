import { useState, useEffect } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { apiGetGruppi, apiGetListaGruppo, apiGetAttivita } from "../utils/api";
import { formattaOrario } from "../utils/helpers";

/**
 * Card del gruppo nella Home: cosa sta succedendo nella spesa condivisa.
 *
 * - Utente non connesso: non mostra nulla (i gruppi richiedono l'account).
 * - Connesso ma in nessun gruppo: un invito compatto a crearne uno.
 * - In uno o più gruppi: quello con più novità, con i prodotti ancora da
 *   comprare nella lista condivisa e le ultime cose fatte dagli altri.
 *
 * Se il server non risponde la card sparisce senza errori: la Home deve
 * restare utilizzabile anche offline.
 */
export default function CardGruppo({ utente, onApriGruppo, onVaiGruppi }) {
  const { t } = useLingua();
  const [stato, setStato] = useState({ fase: "caricamento" });

  useEffect(() => {
    if (!utente) { setStato({ fase: "nascosta" }); return; }
    let attivo = true; // evita di aggiornare una Home già chiusa

    (async () => {
      try {
        const gruppi = await apiGetGruppi();
        if (!attivo) return;
        if (!gruppi?.length) { setStato({ fase: "nessuno" }); return; }

        // Il gruppo da mostrare: quello con più novità non viste
        const g = [...gruppi].sort((a, b) => (b.novita || 0) - (a.novita || 0))[0];
        const [lista, attivita] = await Promise.all([
          apiGetListaGruppo(g.id).catch(() => null),
          apiGetAttivita(g.id).catch(() => []),
        ]);
        if (!attivo) return;
        setStato({
          fase: "gruppo",
          gruppo: g,
          altri: gruppi.length - 1,
          daComprare: Array.isArray(lista) ? lista.filter(v => !v.preso).length : null,
          // Solo ciò che hanno fatto gli altri: le proprie azioni le si conosce già
          recenti: (attivita || []).filter(a => a.autoreId !== utente.id).slice(0, 2),
        });
      } catch {
        if (attivo) setStato({ fase: "nascosta" });
      }
    })();

    return () => { attivo = false; };
  }, [utente?.id]);

  if (stato.fase === "nascosta" || stato.fase === "caricamento") return null;

  if (stato.fase === "nessuno") {
    return (
      <button className="home-gruppo home-gruppo--invito" onClick={onVaiGruppi}>
        <span className="home-gruppo-icona" aria-hidden="true">👥</span>
        <span className="home-gruppo-corpo">
          <span className="home-gruppo-nome">{t("home_gruppo_invito_titolo")}</span>
          <span className="home-gruppo-riga">{t("home_gruppo_invito_testo")}</span>
        </span>
        <span className="home-gruppo-freccia" aria-hidden="true">›</span>
      </button>
    );
  }

  const { gruppo, altri, daComprare, recenti } = stato;
  return (
    <section className="home-gruppo" aria-labelledby="home-gruppo-nome">
      <div className="home-gruppo-testa">
        <span className="home-gruppo-icona" aria-hidden="true">👥</span>
        <h2 className="home-gruppo-nome" id="home-gruppo-nome">{gruppo.nome}</h2>
        {gruppo.novita > 0 && (
          <span className="home-gruppo-novita">{gruppo.novita} {t("home_gruppo_novita")}</span>
        )}
      </div>

      {daComprare !== null && (
        <p className="home-gruppo-riga">
          <span aria-hidden="true">🛒</span>{" "}
          {daComprare === 0
            ? t("home_gruppo_lista_vuota")
            : `${daComprare} ${daComprare === 1 ? t("home_gruppo_lista_1") : t("home_gruppo_lista_n")}`}
        </p>
      )}

      {recenti.length > 0 ? (
        <ul className="home-gruppo-attivita">
          {recenti.map(a => (
            <li key={a.id}>
              <strong>{a.autoreNome}</strong> {t("att_" + String(a.tipo).toLowerCase())}{a.prodotto ? ` ${a.prodotto}` : ""}
              {a.quando && <span className="home-gruppo-quando"> · {formattaOrario(a.quando)}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="home-gruppo-riga home-gruppo-riga--soft">{t("home_gruppo_nessuna")}</p>
      )}

      <div className="home-gruppo-azioni">
        <button className="home-gruppo-btn" onClick={() => onApriGruppo(gruppo.id)}>{t("home_gruppo_apri")}</button>
        {altri > 0 && (
          <button className="home-gruppo-link" onClick={onVaiGruppi}>
            {t("home_gruppo_tutti")} ({altri + 1})
          </button>
        )}
      </div>
    </section>
  );
}
