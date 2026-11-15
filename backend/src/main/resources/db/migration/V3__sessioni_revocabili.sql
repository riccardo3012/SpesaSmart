-- ═══════════════════════════════════════════════════════════════
--  V2 — Sessioni revocabili
--
--  Permette di disconnettere un singolo dispositivo invalidando
--  immediatamente il suo access token, invece di aspettarne la
--  scadenza naturale.
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE sessioni (
    id              BIGSERIAL     PRIMARY KEY,
    sessione_id     VARCHAR(64)   NOT NULL UNIQUE,
    utente_id       BIGINT        NOT NULL,
    dispositivo     VARCHAR(200),
    creata_il       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultima_attivita TIMESTAMP,
    revocata        BOOLEAN       NOT NULL DEFAULT FALSE,
    scadenza        TIMESTAMP     NOT NULL,

    CONSTRAINT fk_sessioni_utente
        FOREIGN KEY (utente_id) REFERENCES utenti (id) ON DELETE CASCADE
);

CREATE INDEX idx_sessioni_utente ON sessioni (utente_id);
CREATE INDEX idx_sessioni_sid    ON sessioni (sessione_id);

COMMENT ON TABLE  sessioni             IS 'Dispositivi collegati a un account';
COMMENT ON COLUMN sessioni.sessione_id IS 'Identificativo contenuto nell''access token';
COMMENT ON COLUMN sessioni.revocata    IS 'Sessione chiusa: i suoi token non valgono più';
