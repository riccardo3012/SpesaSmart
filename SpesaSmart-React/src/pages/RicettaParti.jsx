// Parti comuni delle card ricetta di "Cosa cucino?" (Stasera e Settimana).
import { useLingua } from "../utils/i18n.jsx";
import { avvisoScadenza, emojiIngrediente } from "../utils/ricette/interfaccia";

/** "Secondo · ⏱ 20 min · Facile · 🌱 Vegetariana" */
export function MetaRicetta({ ricetta, classe = "cc-card-meta" }) {
  const { t } = useLingua();
  return (
    <p className={classe}>
      {t("cc_p_" + ricetta.portata)} · <span aria-hidden="true">⏱</span> {ricetta.tempoMin} min · {t("cc_d_" + ricetta.difficolta)}
      {ricetta.vegetariana && <> · <span aria-hidden="true">🌱</span> {t("cc_vegetariana")}</>}
    </p>
  );
}

/** Righe "Usa:" (alimenti del frigo, evidenziati se scadono) e "Ti manca:". */
export function UsaManca({ usa, manca }) {
  const { t } = useLingua();
  return (
    <>
      {usa.length > 0 && (
        <div className="cc-riga">
          <span className="cc-etichetta">{t("cc_usa")}:</span>
          <ul className="cc-alimenti">
            {usa.map(a => {
              const avviso = avvisoScadenza(a, t);
              return (
                <li key={a.id} className={avviso ? "cc-alimento cc-alimento--scade" : "cc-alimento"}>
                  <span aria-hidden="true">{a.emoji || "🍽️"}</span> {a.nome}{avviso && <> · {avviso}</>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {manca.length > 0 && (
        <div className="cc-riga">
          <span className="cc-etichetta">{t("cc_ti_manca")}:</span>
          <ul className="cc-alimenti">
            {manca.map(ing => (
              <li key={ing.codice ?? ing.nome} className="cc-alimento cc-alimento--manca">
                <span aria-hidden="true">{emojiIngrediente(ing)}</span> {ing.nome}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
