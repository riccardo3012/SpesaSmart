import { useLingua } from "../utils/i18n.jsx";

/**
 * Le due sezioni raggiunte dalla voce "Frigo" della barra in basso:
 * "Il mio frigo" e "Cosa cucino?". Sono due pagine distinte: questi
 * pulsanti passano dall'una all'altra.
 */
export default function SchedeFrigo({ attiva, onFrigo, onCucina }) {
  const { t } = useLingua();
  const voci = [
    { id: "frigo", testo: `🧊 ${t("il_mio_frigo")}`, vai: onFrigo },
    { id: "cucina", testo: `🍳 ${t("cc_titolo")}`, vai: onCucina },
  ];
  return (
    <nav className="piano-tabs cc-schede" aria-label={t("cc_sezioni")}>
      {voci.map(v => (
        <button
          key={v.id}
          className={`piano-tab ${attiva === v.id ? "active" : ""}`}
          aria-current={attiva === v.id ? "page" : undefined}
          onClick={attiva === v.id ? undefined : v.vai}
        >
          {v.testo}
        </button>
      ))}
    </nav>
  );
}
