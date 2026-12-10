import { useLingua } from "../utils/i18n.jsx";
import { cambia, dataDaIso, pianifica, prossimiGiorni, valutaPiano } from "../utils/ricette/abbinamento";
import { inLista } from "../utils/ricette/interfaccia";
import { RICETTE } from "../data/ricette";
import { MetaRicetta, UsaManca } from "./RicettaParti";

// Il modello prevede più pasti per giorno ({ "2026-12-14": { cena: {…}, pranzo: {…} } });
// per ora l'interfaccia gestisce solo la cena.
export const PASTO = "cena";
const RICETTA = new Map(RICETTE.map(r => [r.id, r]));

/** Le cene del piano nei giorni indicati, come elenco di assegnazioni. */
export function assegnazioniDel(piano, giorni) {
  return giorni.filter(d => piano[d]?.[PASTO]).map(d => ({ data: d, ...piano[d][PASTO] }));
}

/** Copia del piano con la cena del giorno `data` sostituita (null = tolta). */
export function conCena(piano, data, cena) {
  const nuovo = { ...piano };
  const giorno = { ...(nuovo[data] ?? {}) };
  if (cena) giorno[PASTO] = cena; else delete giorno[PASTO];
  if (Object.keys(giorno).length) nuovo[data] = giorno; else delete nuovo[data];
  return nuovo;
}

export default function PianoSettimana({ frigo, piano, setPiano, lista, onAggiungiMancanti, onApri, avvisa }) {
  const { t, lingua } = useLingua();
  const giorni = prossimiGiorni(7);
  const assegnazioni = assegnazioniDel(piano, giorni);
  const { valutazioni } = valutaPiano(frigo, assegnazioni.filter(a => !a.fatto));
  const formato = new Intl.DateTimeFormat(lingua, { weekday: "long", day: "numeric", month: "short" });

  const mancanti = [...valutazioni.values()].filter(Boolean).flatMap(p => p.manca);
  const tuttoInLista = mancanti.every(ing => inLista(lista, ing));

  const proponiSettimana = () => {
    const daPianificare = giorni.filter(d => !piano[d]?.[PASTO]?.fatto);
    const fissati = Object.fromEntries(assegnazioni.filter(a => a.fissato && !a.fatto).map(a => [a.data, a.ricettaId]));
    const esclusi = assegnazioni.filter(a => a.fatto).map(a => a.ricettaId);
    const proposto = pianifica(frigo, daPianificare, { fissati, esclusi });
    let nuovo = piano;
    let nuove = 0;
    for (const d of daPianificare) {
      if (fissati[d]) continue;
      const p = proposto[d];
      nuovo = conCena(nuovo, d, p ? { ricettaId: p.ricetta.id, fissato: false, fatto: false } : null);
      if (p) nuove++;
    }
    setPiano(nuovo);
    avvisa(nuove ? `✓ ${nuove} ${t(nuove === 1 ? "cc_proposte_1" : "cc_proposte_n")}` : t("cc_nessuna_settimana"));
  };

  const cambiaGiorno = (d) => {
    const p = cambia(frigo, assegnazioni, d);
    if (!p) { avvisa(t("cc_niente_altro")); return; }
    setPiano(conCena(piano, d, { ricettaId: p.ricetta.id, fissato: false, fatto: false }));
  };

  const fissaGiorno = (d) => {
    const cena = piano[d][PASTO];
    setPiano(conCena(piano, d, { ...cena, fissato: !cena.fissato }));
  };

  const etichetta = (d, i) => {
    const data = formato.format(dataDaIso(d));
    return i === 0 ? `${t("cc_oggi")} · ${data}` : i === 1 ? `${t("cc_domani")} · ${data}` : data.charAt(0).toUpperCase() + data.slice(1);
  };

  return (
    <>
      <p className="cc-nota">{t("cc_settimana_hint")}</p>
      <div className="cc-settimana-azioni">
        <button className="cc-btn cc-btn--pieno" onClick={proponiSettimana}>{t("cc_proponi_settimana")}</button>
        {mancanti.length > 0 && (
          <button className="cc-btn" disabled={tuttoInLista} onClick={() => onAggiungiMancanti(mancanti)}>
            {tuttoInLista ? `✓ ${t("cc_gia_in_lista")}` : `+ ${t("cc_aggiungi_tutto")}`}
          </button>
        )}
      </div>

      <ol className="cc-lista cc-giorni">
        {giorni.map((d, i) => {
          const cena = piano[d]?.[PASTO];
          const ricetta = cena && RICETTA.get(cena.ricettaId);
          const proposta = valutazioni.get(d);
          const nomeGiorno = etichetta(d, i);
          const idTitolo = `cc-giorno-${d}`;
          return (
            <li key={d}>
              <section className={`cc-card cc-giorno ${cena?.fatto ? "cc-giorno--fatto" : ""}`} aria-labelledby={idTitolo}>
                <h2 className="cc-giorno-data" id={idTitolo}>
                  {nomeGiorno} <span className="cc-giorno-pasto">· {t("cc_cena")}</span>
                </h2>
                {!ricetta ? (
                  <p className="cc-giorno-vuoto">{t("cc_nessuna_cena")}</p>
                ) : (
                  <>
                    <div className="cc-card-testa">
                      {cena.fatto
                        ? <span className="cc-card-nome">{ricetta.nome}</span>
                        : <button className="cc-card-nome cc-link" onClick={() => onApri(d)}>{ricetta.nome}</button>}
                      {cena.fatto && <span className="cc-badge">✓ {t("cc_fatto")}</span>}
                      {!cena.fatto && cena.fissato && <span className="cc-badge cc-badge--fisso"><span aria-hidden="true">🔒</span> {t("cc_fissato")}</span>}
                    </div>
                    <MetaRicetta ricetta={ricetta} />
                    {proposta && <UsaManca usa={proposta.usa} manca={proposta.manca} />}
                    {!cena.fatto && (
                      <div className="cc-card-azioni cc-giorno-azioni">
                        <button className="cc-btn" disabled={cena.fissato} onClick={() => cambiaGiorno(d)} aria-label={`${t("cc_cambia")}: ${nomeGiorno}`}>
                          <span aria-hidden="true">🔄</span> {t("cc_cambia")}
                        </button>
                        <button className="cc-btn" aria-pressed={!!cena.fissato} onClick={() => fissaGiorno(d)} aria-label={`${t("cc_fissa")}: ${nomeGiorno}`}>
                          <span aria-hidden="true">{cena.fissato ? "🔒" : "🔓"}</span> {t("cc_fissa")}
                        </button>
                        <button className="cc-btn" onClick={() => setPiano(conCena(piano, d, null))} aria-label={`${t("cc_togli")}: ${nomeGiorno}`}>
                          <span aria-hidden="true">✕</span> {t("cc_togli")}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </li>
          );
        })}
      </ol>
    </>
  );
}
