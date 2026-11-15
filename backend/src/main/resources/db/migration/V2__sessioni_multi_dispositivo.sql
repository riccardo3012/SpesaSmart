-- ═══════════════════════════════════════════════════════════════
--  V2 — Sessioni su più dispositivi e rotazione sicura dei token
--
--  Prima ogni accesso cancellava tutte le sessioni precedenti:
--  entrare dal computer disconnetteva il telefono. Ora le sessioni
--  convivono e si possono gestire singolarmente.
--
--  Il campo "consumato" serve alla rotazione sicura: un token viene
--  marcato come usato invece di essere eliminato subito, così due
--  richieste simultanee non possono usarlo entrambe.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE refresh_token
    ADD COLUMN dispositivo VARCHAR(200),
    ADD COLUMN usato_il    TIMESTAMP,
    ADD COLUMN consumato   BOOLEAN NOT NULL DEFAULT FALSE;

-- I token esistenti risultano usati adesso: non avendo storia,
-- è il valore più sensato per l'ordinamento delle sessioni.
UPDATE refresh_token SET usato_il = CURRENT_TIMESTAMP WHERE usato_il IS NULL;

-- Ricerca rapida delle sessioni attive di un utente
CREATE INDEX idx_refresh_utente_attivi
    ON refresh_token (utente_id, consumato, scadenza);

COMMENT ON COLUMN refresh_token.dispositivo IS
    'Descrizione del dispositivo, mostrata nell''elenco delle sessioni attive';
COMMENT ON COLUMN refresh_token.consumato IS
    'Token già usato per un rinnovo: non più valido, ma conservato per riconoscere riutilizzi sospetti';
