import { useLingua } from "../utils/i18n.jsx";

// Divide "Per 100 g: circa 52 kcal; carboidrati 13,8 g; …" in un'intestazione
// e una voce per riga. Se il testo non ha questa forma lo mostra così com'è.
function dividiValori(testo) {
  const m = testo.match(/^(Per 100 [^:]+):\s*(.+)$/i);
  if (!m) return { titolo: null, voci: [testo] };
  const voci = m[2]
    .replace(/\.\s*$/, "")
    .split(/;\s*/)
    .map(v => v.trim())
    .filter(Boolean)
    .map(v => v.charAt(0).toUpperCase() + v.slice(1));
  return { titolo: m[1], voci };
}

function nomeHost(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

function Stagione({ scheda }) {
  const { t, lingua } = useLingua();
  const mesi = scheda.mesi ?? [];
  const meseOra = new Date().getMonth() + 1;
  const tuttoAnno = mesi.length >= 12;
  const diStagione = mesi.includes(meseOra);
  // Con stagionalità indicativa (periodo incerto: dipende da zona, specie,
  // allevamento o importazione) non diamo il verdetto "di stagione / fuori
  // stagione": mostriamo i mesi come orientamento e lo diciamo esplicitamente.
  const indicativa = !!scheda.indicativa;

  const fmtBreve = new Intl.DateTimeFormat(lingua, { month: "narrow" });
  const fmtLungo = new Intl.DateTimeFormat(lingua, { month: "long" });
  const nomeMese = (n, f) => f.format(new Date(2026, n - 1, 1));

  return (
    <>
      {indicativa ? (
        <span className="sch-badge sch-badge--neutro">{t("sch_indicativa")}</span>
      ) : tuttoAnno ? (
        <span className="sch-badge sch-badge--neutro">{t("sch_tutto_anno")}</span>
      ) : (
        <span className={`sch-badge ${diStagione ? "sch-badge--si" : "sch-badge--no"}`}>
          {diStagione ? t("sch_di_stagione") : t("sch_fuori_stagione")}
        </span>
      )}
      {!tuttoAnno && (
        <ol className={`sch-mesi ${indicativa ? "sch-mesi--indicativi" : ""}`} aria-label={mesi.map(n => nomeMese(n, fmtLungo)).join(", ")}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
            <li
              key={n}
              aria-hidden="true"
              className={`sch-mese ${mesi.includes(n) ? "sch-mese--on" : ""} ${n === meseOra ? "sch-mese--ora" : ""}`}
            >
              {nomeMese(n, fmtBreve)}
            </li>
          ))}
        </ol>
      )}
      {/* Il testo ripeterebbe soltanto il badge "Disponibile tutto l'anno" */}
      {scheda.stagione && !(tuttoAnno && !indicativa && /^tutto l'anno$/i.test(scheda.stagione.trim())) && (
        <p className="sch-testo sch-testo--soft">{scheda.stagione}</p>
      )}
    </>
  );
}

export default function SchedaProdotto({ scheda }) {
  const { t } = useLingua();
  if (!scheda) return null;

  const valori = scheda.valori ? dividiValori(scheda.valori) : null;

  const righe = [
    valori && {
      chiave: "valori", icona: "🥗", titolo: t("sch_valori"),
      contenuto: (
        <>
          <p className="sch-sottotitolo">{valori.titolo ? `${valori.titolo} · ` : ""}{t("sch_valori_medi")}</p>
          <ul className="sch-valori">
            {valori.voci.map((v, i) => (
              <li key={i} className={/kcal/i.test(v) ? "sch-valori-kcal" : ""}>{v}</li>
            ))}
          </ul>
        </>
      ),
    },
    scheda.conservazione && {
      chiave: "conservazione", icona: "🧊", titolo: t("sch_conservazione"),
      contenuto: <p className="sch-testo">{scheda.conservazione}</p>,
    },
    scheda.durata && {
      chiave: "durata", icona: "📅", titolo: t("sch_durata"),
      contenuto: <p className="sch-testo">{scheda.durata}</p>,
    },
    (scheda.stagione || scheda.mesi?.length) && {
      chiave: "stagione", icona: "🗓️", titolo: t("sch_stagione"),
      contenuto: <Stagione scheda={scheda} />,
    },
  ].filter(Boolean);

  if (righe.length === 0) return null;

  return (
    <section className="dp-section">
      <h2 className="dp-section-title">
        <span className="dp-section-icon" aria-hidden="true">📋</span>{t("sch_scheda")}
      </h2>
      <div className="dp-info-box sch-box">
        {righe.map(r => (
          <div className="sch-riga" key={r.chiave}>
            <h3 className="sch-titolo"><span aria-hidden="true">{r.icona}</span> {r.titolo}</h3>
            {r.contenuto}
          </div>
        ))}
      </div>
      <p className="sch-nota">
        <span aria-hidden="true">ℹ️</span> {t("sch_nota")}
        {scheda.fonti?.length > 0 && (
          <>
            {" "}{t("sch_fonti")}:{" "}
            {scheda.fonti.map((u, i) => (
              <span key={u}>
                {i > 0 && ", "}
                <a href={u} target="_blank" rel="noopener noreferrer">{nomeHost(u)}</a>
              </span>
            ))}
          </>
        )}
      </p>
    </section>
  );
}
