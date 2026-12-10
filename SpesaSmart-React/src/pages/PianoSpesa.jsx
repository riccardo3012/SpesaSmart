import { useState } from "react";
import { useLingua } from "../utils/i18n.jsx";
import { usePersistedState } from "../utils/usePersistedState";
import { useBloccoScroll } from "../utils/useBloccoScroll";

const GIORNI = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];

// ── Helpers per le settimane ──────────────────────────────────
// Lunedì della settimana che contiene la data
function lunediDi(data) {
  const d = new Date(data);
  const giorno = (d.getDay() + 6) % 7; // 0 = lunedì
  d.setDate(d.getDate() - giorno);
  d.setHours(0, 0, 0, 0);
  return d;
}
// Chiave testuale della settimana (es. "2026-03-16") = lunedì
function chiaveSettimana(data) {
  const l = lunediDi(data);
  return l.toISOString().slice(0, 10);
}
function formatData(d) {
  return new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
}

export default function PianoSpesa({ storia = [], onBack }) {
  const { t } = useLingua();
  // previsioni: mappa { "chiaveSettimana": { lun: 30, mer: 20, ... } }
  const [previsioni, setPrevisioni] = usePersistedState("ss_piano_previsioni", {}, { sincronizza: "piano_previsioni" });
  const [settimanaSel, setSettimanaSel] = useState(() => chiaveSettimana(new Date()));
  const [giornoAperto, setGiornoAperto] = useState(null);
  const [valoreTemp, setValoreTemp] = useState("");
  const [vistaMensile, setVistaMensile] = useState(false);

  // Blocca lo scorrimento della pagina quando l'editor è aperto
  useBloccoScroll(!!giornoAperto);

  const prevSettimana = previsioni[settimanaSel] || {};

  // Naviga tra settimane
  const cambiaSettimana = (delta) => {
    const l = lunediDi(settimanaSel);
    l.setDate(l.getDate() + delta * 7);
    setSettimanaSel(chiaveSettimana(l));
    setGiornoAperto(null);
  };

  const apriGiorno = (g) => {
    setValoreTemp(prevSettimana[g] != null ? String(prevSettimana[g]) : "");
    setGiornoAperto(giornoAperto === g ? null : g);
  };

  const salvaGiorno = (g) => {
    const v = parseFloat(valoreTemp);
    setPrevisioni(prev => {
      const sett = { ...(prev[settimanaSel] || {}) };
      if (!valoreTemp || isNaN(v) || v <= 0) delete sett[g];
      else sett[g] = v;
      return { ...prev, [settimanaSel]: sett };
    });
    setGiornoAperto(null);
  };

  // Totale previsto della settimana selezionata
  const totalePrevisto = Object.values(prevSettimana).reduce((a, b) => a + b, 0);

  // ── Spese reali dallo storico, raggruppate per settimana ──
  const realePerSettimana = {};
  storia.forEach(s => {
    if (s.costo == null) return;
    const k = chiaveSettimana(s.ts);
    realePerSettimana[k] = (realePerSettimana[k] || 0) + s.costo;
  });
  const totaleRealeSettimana = realePerSettimana[settimanaSel] || 0;

  // Settimana precedente (per confronto)
  const lunPrec = lunediDi(settimanaSel); lunPrec.setDate(lunPrec.getDate() - 7);
  const realeSettPrec = realePerSettimana[chiaveSettimana(lunPrec)] || 0;

  const lunediCorr = lunediDi(settimanaSel);
  const domenicaCorr = new Date(lunediCorr); domenicaCorr.setDate(domenicaCorr.getDate() + 6);

  const diff = totaleRealeSettimana - totalePrevisto;

  return (
    <div className="piano-page">
      <button className="back-btn" onClick={onBack}>{t("torna_home")}</button>
      <div className="piano-header">
        <h1 className="piano-title"><span aria-hidden="true">📅</span> {t("piano_spesa")}</h1>
        <p className="piano-sub">{t("piano_sottotitolo")}</p>
      </div>

      {/* Toggle settimana / mese */}
      <div className="piano-tabs">
        <button className={`piano-tab ${!vistaMensile ? "active" : ""}`} onClick={() => setVistaMensile(false)}>{t("piano_settimana")}</button>
        <button className={`piano-tab ${vistaMensile ? "active" : ""}`} onClick={() => setVistaMensile(true)}>{t("piano_mese")}</button>
      </div>

      {!vistaMensile ? (
        <>
          {/* Navigazione settimana */}
          <div className="piano-nav-sett">
            <button className="piano-nav-btn" onClick={() => cambiaSettimana(-1)}>‹</button>
            <span className="piano-nav-label">{formatData(lunediCorr)} – {formatData(domenicaCorr)}</span>
            <button className="piano-nav-btn" onClick={() => cambiaSettimana(1)}>›</button>
          </div>

          {/* 7 box giorni */}
          <div className="piano-giorni">
            {GIORNI.map(g => {
              const val = prevSettimana[g];
              const attivo = val != null;
              const aperto = giornoAperto === g;
              return (
                <div className="piano-giorno-wrap" key={g}>
                  <button className={`piano-giorno ${attivo ? "attivo" : ""} ${aperto ? "aperto" : ""}`} onClick={() => apriGiorno(g)}>
                    <span className="piano-giorno-nome">{t("g_" + g)}</span>
                    {attivo ? <span className="piano-giorno-valore">{val}€</span> : <span className="piano-giorno-vuoto">+</span>}
                  </button>

                </div>
              );
            })}
          </div>

          {/* Riepilogo previsto vs reale */}
          <div className="piano-riepilogo">
            <div className="piano-riep-riga">
              <span className="piano-riep-label"><span aria-hidden="true">🎯</span> {t("piano_previsto")}</span>
              <span className="piano-riep-val">{totalePrevisto.toFixed(2)}€</span>
            </div>
            <div className="piano-riep-riga">
              <span className="piano-riep-label"><span aria-hidden="true">💶</span> {t("piano_speso_reale")}</span>
              <span className="piano-riep-val">{totaleRealeSettimana.toFixed(2)}€</span>
            </div>
            {totalePrevisto > 0 && totaleRealeSettimana > 0 && (
              <div className={`piano-riep-diff ${diff > 0 ? "over" : "under"}`}>
                {diff > 0
                  ? <><span aria-hidden="true">⚠️</span> {t("piano_sforato")} {diff.toFixed(2)}€</>
                  : <><span aria-hidden="true">✅</span> {t("piano_risparmiato")} {Math.abs(diff).toFixed(2)}€</>}
              </div>
            )}
            {realeSettPrec > 0 && (
              <div className="piano-riep-prec"><span aria-hidden="true">📊</span> {t("piano_sett_scorsa")}: {realeSettPrec.toFixed(2)}€
                {totaleRealeSettimana > 0 && (
                  <span className={totaleRealeSettimana <= realeSettPrec ? "piano-meglio" : "piano-peggio"}>
                    {totaleRealeSettimana <= realeSettPrec ? ` (${t("piano_meglio")})` : ` (${t("piano_peggio")} )`}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="piano-nota-info"><span aria-hidden="true">💡</span> {t("piano_nota")}</div>

          {/* Editor previsione — finestra centrata, non esce dallo schermo */}
          {giornoAperto && (
            <div className="conferma-backdrop" onClick={() => setGiornoAperto(null)}>
              <div className="conferma-modal piano-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
                <div className="conferma-icon" aria-hidden="true">📅</div>
                <h3 className="conferma-titolo">{t("g_" + giornoAperto)}</h3>
                <p className="conferma-testo">{t("piano_previsione_giorno")}</p>
                <div className="piano-ed-input-wrap">
                  <input
                    className="piano-ed-input"
                    type="number" min="0" step="0.5" inputMode="decimal"
                    placeholder="0"
                    value={valoreTemp}
                    onChange={e => setValoreTemp(e.target.value)}
                    autoFocus
                  />
                  <span className="piano-ed-euro">€</span>
                </div>
                <div className="conferma-azioni" style={{ marginTop: 16 }}>
                  <button className="conferma-btn-annulla" onClick={() => setGiornoAperto(null)}>{t("annulla")}</button>
                  <button className="conferma-btn-conferma" style={{ background: "var(--green)" }} onClick={() => salvaGiorno(giornoAperto)}>{t("salva")}</button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <VistaMensile realePerSettimana={realePerSettimana} previsioni={previsioni} t={t} />
      )}
    </div>
  );
}

// ── Vista mensile: settimane del mese a confronto ──────────────
function VistaMensile({ realePerSettimana, previsioni, t }) {
  // Raccoglie tutte le settimane che hanno dati (previsione o reale)
  const chiavi = new Set([...Object.keys(realePerSettimana), ...Object.keys(previsioni)]);
  const settimane = [...chiavi]
    .filter(k => {
      const prevTot = Object.values(previsioni[k] || {}).reduce((a, b) => a + b, 0);
      const realeTot = realePerSettimana[k] || 0;
      return prevTot > 0 || realeTot > 0;
    })
    .sort()
    .reverse();

  if (settimane.length === 0) {
    return <div className="piano-vuoto"><span aria-hidden="true">📊</span> {t("piano_nessun_dato")}</div>;
  }

  // Raggruppa per mese
  const perMese = {};
  settimane.forEach(k => {
    const d = new Date(k);
    const mese = d.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    if (!perMese[mese]) perMese[mese] = [];
    perMese[mese].push(k);
  });

  const lunediLabel = (k) => {
    const d = new Date(k);
    const fine = new Date(d); fine.setDate(fine.getDate() + 6);
    return `${d.toLocaleDateString("it-IT", { day: "numeric", month: "short" })} – ${fine.toLocaleDateString("it-IT", { day: "numeric", month: "short" })}`;
  };

  return (
    <div className="piano-mensile">
      {Object.entries(perMese).map(([mese, settimaneMese]) => {
        const totMese = settimaneMese.reduce((a, k) => a + (realePerSettimana[k] || 0), 0);
        return (
          <div className="piano-mese-blocco" key={mese}>
            <div className="piano-mese-titolo">
              <span>{mese}</span>
              <span className="piano-mese-tot">{totMese.toFixed(2)}€</span>
            </div>
            {settimaneMese.map(k => {
              const prevTot = Object.values(previsioni[k] || {}).reduce((a, b) => a + b, 0);
              const realeTot = realePerSettimana[k] || 0;
              const perc = prevTot > 0 ? Math.min(100, (realeTot / prevTot) * 100) : 0;
              const over = realeTot > prevTot && prevTot > 0;
              return (
                <div className="piano-sett-riga" key={k}>
                  <div className="piano-sett-info">
                    <span className="piano-sett-data">{lunediLabel(k)}</span>
                    <span className="piano-sett-valori">
                      {realeTot.toFixed(0)}€ {prevTot > 0 && <span className="piano-sett-prev">/ {prevTot.toFixed(0)}€ {t("piano_previsti")}</span>}
                    </span>
                  </div>
                  {prevTot > 0 && (
                    <div className="piano-sett-barra">
                      <div className={`piano-sett-fill ${over ? "over" : ""}`} style={{ width: `${perc}%` }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
