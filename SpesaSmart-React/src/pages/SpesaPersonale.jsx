import { useState, useEffect } from "react";
import { TUTTI_I_PRODOTTI, CATEGORIE } from "../data/categorie";
import { statoScadenza, testoScadenza } from "../utils/helpers";
import { useLingua } from "../utils/i18n.jsx";
import { useBloccoScroll } from "../utils/useBloccoScroll";
import PulsanteVocale from "./PulsanteVocale";
import SchedeFrigo from "./SchedeFrigo";
import { voceTolto } from "../utils/ricette/consumi";

export default function SpesaPersonale({ onBack, frigoProdotti, setFrigoProdotti, onAggiungiALista, listaSpesa = [], onVaiCucina, onRegistra }) {
  // Ora questa sezione È il frigo: la vecchia "Spesa da fare" è confluita
  // nella Lista della Spesa, che accetta anche prodotti scritti a mano.
  return (
    <Frigo
      onBack={onBack}
      prodotti={frigoProdotti}
      setProdotti={setFrigoProdotti}
      onAggiungiALista={onAggiungiALista}
      listaSpesa={listaSpesa}
      onVaiCucina={onVaiCucina}
      onRegistra={onRegistra}
    />
  );
}

// Alimenti disponibili fuori dal frigo (predefiniti dai prodotti dell'app)
const ALIMENTI_FRIGO = TUTTI_I_PRODOTTI.map(p => ({
  baseId: p.id,
  nome: p.nome,
  emoji: p.emoji,
  categoriaId: p.categoriaId,
}));

// Categorie per filtrare la dispensa (con 125 alimenti serve un filtro)
const FILTRI_DISPENSA = [
  { id: "tutti", emoji: "🔍", nome: "Tutti" },
  ...CATEGORIE.map(c => ({ id: c.id, emoji: c.emoji, nome: c.nome })),
];

// Il frigo ha un unico ripiano: nella pratica gli alimenti finivano
// quasi tutti sul primo, e tre scomparti complicavano senza servire.
const NUM_RIPIANI = 1;

function Frigo({ onBack, prodotti, setProdotti, onAggiungiALista, listaSpesa = [], onVaiCucina, onRegistra }) {
  const { t } = useLingua();
  // `prodotti` = array di { id, baseId, nome, emoji, ripiano, tipo, quantita, scadenza }
  const [ricerca, setRicerca] = useState("");

  const [filtroCat, setFiltroCat] = useState("tutti");
  const [nuovoLibero, setNuovoLibero] = useState("");
  const [itemAperto, setItemAperto] = useState(null);   // id dell'alimento nel frigo aperto in editor
  const [dragItem, setDragItem] = useState(null);        // alimento in trascinamento
  const [ripianoHover, setRipianoHover] = useState(null);

  // Campi editor
  const [tipo, setTipo] = useState("");
  const [quantita, setQuantita] = useState("");
  const [scadenza, setScadenza] = useState("");
  // Nome dell'alimento già presente, per il messaggio di avviso
  const [avvisoDoppione, setAvvisoDoppione] = useState(null);

  // L'avviso si toglie da solo: è un'informazione, non richiede
  // una conferma da parte dell'utente.
  useEffect(() => {
    if (!avvisoDoppione) return;
    const timer = setTimeout(() => setAvvisoDoppione(null), 3500);
    return () => clearTimeout(timer);
  }, [avvisoDoppione]);

  // Blocca lo scorrimento della pagina quando un pannello è aperto
  useBloccoScroll(itemAperto);

  // Lista esterna filtrata per iniziale (startsWith)
  const q = ricerca.trim().toLowerCase();
  const alimentiVisibili = ALIMENTI_FRIGO
    .filter(a => filtroCat === "tutti" || a.categoriaId === filtroCat)
    .filter(a => !q || a.nome.toLowerCase().split(/\s+/).some(w => w.startsWith(q)));

  /**
   * True se un alimento con questo nome è già nel frigo.
   * Il confronto ignora maiuscole e spazi in eccesso: "Latte", "latte"
   * e "latte " sono lo stesso prodotto per chi guarda il frigo.
   */
  const giaNelFrigo = (nome, elenco = prodotti) =>
    elenco.some(p => p.nome.trim().toLowerCase() === nome.trim().toLowerCase());

  /**
   * Aggiunge un alimento a un ripiano (da tocco o trascinamento).
   * @returns true se aggiunto, false se era già presente
   */
  const aggiungiAlFrigo = (alimento, ripiano = 0) => {
    const nome = (alimento.nome || "").trim();
    if (!nome) return false;

    if (giaNelFrigo(nome)) {
      // Si segnala invece di aggiungere in silenzio un doppione:
      // due voci uguali confondono e rendono inutile la scadenza,
      // perché non si saprebbe a quale confezione si riferisce.
      setAvvisoDoppione(nome);
      return false;
    }

    setProdotti(prev => [...prev, {
      id: Date.now() + Math.random(),
      baseId: alimento.baseId ?? null,
      nome,
      emoji: alimento.emoji ?? "🍽️",
      ripiano,
      tipo: "",
      quantita: "",
      scadenza: "",
    }]);
    return true;
  };

  // Mette nel frigo in blocco gli alimenti dettati a voce
  const aggiungiDaVoce = (nuovi) => {
    const scartati = [];

    setProdotti(prev => {
      const risultato = [...prev];
      nuovi.forEach((nome, i) => {
        if (giaNelFrigo(nome, risultato)) {
          scartati.push(nome);
          return;
        }
        risultato.push({
          id: Date.now() + Math.random() + i,
          baseId: null,
          nome: nome.trim(),
          emoji: "🍽️",
          ripiano: 0,
          tipo: "",
          quantita: "",
          scadenza: "",
        });
      });
      return risultato;
    });

    // Se qualcosa è stato scartato lo si dice, altrimenti l'utente
    // penserebbe che la dettatura non ha funzionato
    if (scartati.length > 0) setAvvisoDoppione(scartati.join(", "));
  };

  const aggiungiLibero = () => {
    const nome = nuovoLibero.trim();
    if (!nome) return;
    // Il campo si svuota solo se l'aggiunta è andata a buon fine:
    // così, in caso di doppione, il testo resta modificabile
    if (aggiungiAlFrigo({ nome, emoji: "🍽️", baseId: null }, 0)) {
      setNuovoLibero("");
    }
  };

  // Drag & drop (desktop)
  const onDragStart = (alimento) => setDragItem(alimento);
  const onDropRipiano = (ripiano) => {
    if (dragItem) aggiungiAlFrigo(dragItem, ripiano);
    setDragItem(null);
    setRipianoHover(null);
  };

  // Apre l'editor di un alimento già nel frigo
  const apriItem = (item) => {
    if (itemAperto === item.id) { setItemAperto(null); return; }
    setItemAperto(item.id);
    setTipo(item.tipo || "");
    setQuantita(item.quantita || "");
    setScadenza(item.scadenza || "");
  };

  const salvaItem = (id) => {
    setProdotti(prev => prev.map(p => p.id === id ? { ...p, tipo, quantita, scadenza } : p));
    setItemAperto(null);
  };

  const rimuoviItem = (id) => {
    setProdotti(prev => prev.filter(p => p.id !== id));
    setItemAperto(null);
  };

  // Tolto dal frigo perché consumato o buttato: lo si annota nel registro
  // (statistiche dello spreco in Home). Il cestino resta per gli errori.
  const toglieConMotivo = (item, tipo) => {
    onRegistra?.(voceTolto(item, tipo));
    rimuoviItem(item.id);
  };

  /**
   * Alimenti da mostrare su un ripiano.
   *
   * Il primo ripiano raccoglie anche gli alimenti salvati quando il frigo
   * aveva più scomparti: senza questo resterebbero nei dati ma invisibili,
   * dando l'impressione di essere andati persi.
   */
  const perRipiano = (r) =>
    prodotti.filter(p => {
      const ripiano = Number.isInteger(p.ripiano) ? p.ripiano : 0;
      // L'ultimo ripiano raccoglie anche gli alimenti salvati quando il frigo
      // aveva più scomparti: senza questo resterebbero nei dati ma invisibili,
      // dando l'impressione di essere andati persi.
      const ultimo = NUM_RIPIANI - 1;
      return r === ultimo ? ripiano >= r : ripiano === r;
    });

  return (
    <div className="sp-page">
      <button className="back-btn" onClick={onBack}><span aria-hidden="true">←</span> {t("la_mia_spesa")}</button>
      {onVaiCucina && <SchedeFrigo attiva="frigo" onCucina={onVaiCucina} />}
      <div className="sp-page-header frigo-header">
        <span className="sp-page-emoji" aria-hidden="true">❄️</span>
        <div>
          <h1 className="sp-page-title">{t("il_mio_frigo")}</h1>
          <p className="sp-page-sub">
            {prodotti.length > 0 ? `${prodotti.length} ${t("scomparti_pieni")}` : t("frigo_trascina_hint")}
            {(() => {
              const scad = prodotti.filter(p => {
                if (!p.scadenza) return false;
                const d = new Date(p.scadenza); const o = new Date(); o.setHours(0,0,0,0);
                return Math.round((d - o) / 86400000) <= 2;
              }).length;
              return scad > 0 ? <span className="frigo-badge-scadenze"><span aria-hidden="true">🔔</span> {scad} {t("in_scadenza")}</span> : null;
            })()}
          </p>
        </div>
      </div>

      {/* ── LISTA ESTERNA DI ALIMENTI ── */}
      <div className="frigo-dispensa">
        <div className="frigo-dispensa-titolo"><span aria-hidden="true">🧺</span> {t("frigo_dispensa")}</div>
        <input
          className="frigo-ricerca"
          type="text"
          placeholder={t("frigo_cerca_alimento")}
          value={ricerca}
          onChange={e => setRicerca(e.target.value)}
        />
        <div className="frigo-filtri-cat">
          {FILTRI_DISPENSA.map(f => (
            <button
              key={f.id}
              className={`frigo-filtro-cat ${filtroCat === f.id ? "attivo" : ""}`}
              onClick={() => setFiltroCat(f.id)}
              title={f.nome}
            >
              {f.emoji}
            </button>
          ))}
        </div>
        <div className="frigo-dispensa-lista">
          {alimentiVisibili.map(a => (
            <button
              key={a.baseId}
              className="frigo-alimento-esterno"
              draggable
              onDragStart={() => onDragStart(a)}
              onDragEnd={() => setDragItem(null)}
              onClick={() => aggiungiAlFrigo(a, 0)}
              title={t("frigo_tap_o_trascina")}
            >
              <span className="frigo-alimento-emoji">{a.emoji}</span>
              <span className="frigo-alimento-nome">{a.nome}</span>
            </button>
          ))}
          {alimentiVisibili.length === 0 && (
            <div className="frigo-nessun-alimento">{t("frigo_nessun_alimento")}</div>
          )}
        </div>
        {/* Alimento libero */}
        <div className="frigo-libero-row">
          <input
            className="frigo-libero-input"
            type="text"
            maxLength={40}
            placeholder={t("frigo_alimento_libero")}
            value={nuovoLibero}
            onChange={e => setNuovoLibero(e.target.value)}
            onKeyDown={e => e.key === "Enter" && aggiungiLibero()}
          />
          <button className="frigo-libero-add" onClick={aggiungiLibero}>+ {t("aggiungi")}</button>
          <PulsanteVocale onConferma={aggiungiDaVoce} titolo={t("voce_detta_frigo")} />
        </div>
      </div>

      {/* ── IL FRIGORIFERO ── */}
      <div className="frigo-3d">
        <div className="frigo-corpo">
          <div className="frigo-maniglia" />
          {Array.from({ length: NUM_RIPIANI }).map((_, r) => (
            <div
              key={r}
              className={`frigo-ripiano-libero ${ripianoHover === r ? "hover" : ""}`}
              onDragOver={e => { e.preventDefault(); setRipianoHover(r); }}
              onDragLeave={() => setRipianoHover(null)}
              onDrop={() => onDropRipiano(r)}
            >
              {perRipiano(r).length === 0 && (
                <span className="frigo-ripiano-vuoto">{t("frigo_ripiano_vuoto")}</span>
              )}
              {perRipiano(r).map(item => {
                const stato = statoScadenza(item.scadenza);
                const aperto = itemAperto === item.id;
                return (
                  <div className="frigo-item-wrap" key={item.id}>
                    <button className={`frigo-item-dentro ${aperto ? "aperto" : ""}`} onClick={() => apriItem(item)}>
                      <span className="frigo-item-emoji">{item.emoji}</span>
                      <span className="frigo-item-nome">{item.nome}</span>
                      {stato && <span className="frigo-item-badge" style={{ color: stato.color, background: stato.bg }}>{testoScadenza(stato, t)}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="frigo-legenda">
        <span className="frigo-legenda-hint"><span aria-hidden="true">💡</span> {t("frigo_hint2")}</span>
      </div>

      {/*
        Alimenti da consumare presto.
        Nel frigo le scadenze si vedono solo aprendo ogni alimento: qui
        sono raccolte in un elenco ordinato dal più urgente, così si
        capisce a colpo d'occhio cosa consumare per primo.
      */}
      {(() => {
        const inScadenza = prodotti
          .map(p => ({ ...p, stato: statoScadenza(p.scadenza) }))
          .filter(p => p.stato && p.stato.giorni <= 7)
          .sort((a, b) => a.stato.giorni - b.stato.giorni);

        // Senza date inserite non ha senso mostrare la sezione
        const conScadenza = prodotti.filter(p => p.scadenza).length;
        if (conScadenza === 0) return null;

        return (
          <div className="frigo-scadenze">
            <h3 className="frigo-scadenze-titolo">
              <span aria-hidden="true">⏰</span> {t("frigo_da_consumare")}
            </h3>

            {inScadenza.length === 0 ? (
              <p className="frigo-scadenze-ok">
                <span aria-hidden="true">✅</span> {t("frigo_nessuna_scadenza")}
              </p>
            ) : (
              <ul className="frigo-scadenze-lista">
                {inScadenza.map(p => (
                  <li
                    key={p.id}
                    className="frigo-scadenza-voce"
                    style={{ borderLeftColor: p.stato.color }}
                  >
                    <span className="frigo-scadenza-emoji" aria-hidden="true">{p.emoji}</span>
                    <div className="frigo-scadenza-info">
                      <span className="frigo-scadenza-nome">{p.nome}</span>
                      {p.quantita && (
                        <span className="frigo-scadenza-qta">{p.quantita}</span>
                      )}
                    </div>
                    <span
                      className="frigo-scadenza-badge"
                      style={{ color: p.stato.color, background: p.stato.bg }}
                    >
                      {testoScadenza(p.stato, t)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })()}

      {/* Avviso: alimento già presente nel frigo */}
      {avvisoDoppione && (
        <div className="frigo-avviso" role="status">
          <span aria-hidden="true">🔁</span>
          <span>
            <strong>{avvisoDoppione}</strong> {t("frigo_gia_presente")}
          </span>
        </div>
      )}

      {/* Editor alimento — pop-up centrato */}
      {itemAperto && (() => {
        const item = prodotti.find(p => p.id === itemAperto);
        if (!item) return null;
        return (
          <div className="conferma-backdrop" onClick={() => setItemAperto(null)}>
            <div className="conferma-modal frigo-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
              <div className="frigo-modal-header">
                <span className="frigo-modal-emoji" aria-hidden="true">{item.emoji}</span>
                <h3 className="frigo-modal-titolo">{item.nome}</h3>
              </div>

              <label className="frigo-ed-label">{t("frigo_tipo")}</label>
              <input className="frigo-ed-input" type="text" maxLength={60}
                     placeholder={t("frigo_tipo_ph")} value={tipo}
                     onChange={e => setTipo(e.target.value)} autoFocus />

              <div className="frigo-ed-row">
                <div className="frigo-ed-col">
                  <label className="frigo-ed-label">{t("frigo_quantita")}</label>
                  <input className="frigo-ed-input" type="text" maxLength={30}
                         placeholder={t("frigo_quantita_ph")} value={quantita}
                         onChange={e => setQuantita(e.target.value)} />
                </div>
                <div className="frigo-ed-col">
                  <label className="frigo-ed-label">{t("frigo_scadenza")}</label>
                  <input className="frigo-ed-input" type="date" value={scadenza}
                         onChange={e => setScadenza(e.target.value)} />
                </div>
              </div>

              {/* Collegamento diretto frigo → lista della spesa */}
              {onAggiungiALista && (() => {
                const giaInLista = listaSpesa.some(p => p.nome.toLowerCase() === item.nome.toLowerCase());
                return (
                  <button
                    className={`frigo-ed-alista ${giaInLista ? "gia" : ""}`}
                    disabled={giaInLista}
                    onClick={() => { onAggiungiALista({ nome: item.nome, emoji: item.emoji }); setItemAperto(null); }}
                  >
                    {giaInLista ? <><span aria-hidden="true">✓</span> {t("gia_in_lista")}</> : <><span aria-hidden="true">🛒</span> {t("aggiungi_alla_lista")}</>}
                  </button>
                );
              })()}

              {onRegistra && (
                <div className="frigo-ed-tolto" role="group" aria-label={t("fr_tolto")}>
                  <span className="frigo-ed-label">{t("fr_tolto")}</span>
                  <div className="frigo-ed-row">
                    <button className="frigo-ed-motivo" onClick={() => toglieConMotivo(item, "consumato")}>
                      <span aria-hidden="true">😋</span> {t("fr_consumato")}
                    </button>
                    <button className="frigo-ed-motivo frigo-ed-motivo--buttato" onClick={() => toglieConMotivo(item, "buttato")}>
                      <span aria-hidden="true">🗑️</span> {t("fr_buttato")}
                    </button>
                  </div>
                </div>
              )}

              <div className="frigo-ed-azioni">
                <button className="frigo-ed-salva" onClick={() => salvaItem(item.id)}><span aria-hidden="true">✅</span> {t("salva")}</button>
                <button className="frigo-ed-rimuovi" onClick={() => rimuoviItem(item.id)} aria-label={t("elimina")}>
                  <span aria-hidden="true">🗑️</span>
                </button>
                <button className="frigo-ed-chiudi" onClick={() => setItemAperto(null)}>{t("annulla")}</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
