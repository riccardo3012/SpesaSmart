-- ═══════════════════════════════════════════════════════════════
--  V8 — Dati personali sincronizzati tra dispositivi
--
--  Copia sul server dei dati che l'app tiene nel telefono (lista della
--  spesa, frigo, cronologia, preferiti...). Una riga per utente e per
--  chiave; il valore è il JSON così come lo salva l'app.
--
--  "versione" cresce a ogni salvataggio: il telefono la rimanda quando
--  salva, e se nel frattempo un altro dispositivo ha salvato la richiesta
--  viene respinta invece di sovrascrivere le modifiche altrui.
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE dati_utente (
    id             BIGSERIAL     PRIMARY KEY,
    utente_id      BIGINT        NOT NULL,
    chiave         VARCHAR(40)   NOT NULL,
    valore         TEXT          NOT NULL,
    versione       BIGINT        NOT NULL,
    aggiornato_il  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dati_utente_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE,
    CONSTRAINT uk_dati_utente_chiave UNIQUE (utente_id, chiave)
);

COMMENT ON TABLE  dati_utente          IS 'Dati personali dell''app sincronizzati tra i dispositivi di un utente';
COMMENT ON COLUMN dati_utente.valore   IS 'JSON salvato dall''app (es. la lista della spesa)';
COMMENT ON COLUMN dati_utente.versione IS 'Cresce a ogni salvataggio: serve a riconoscere le modifiche concorrenti';
