-- ═══════════════════════════════════════════════════════════════
--  V4 — Il token di rinnovo appartiene a una sessione
--
--  Prima access token e refresh token erano gestiti da due
--  meccanismi separati: chiudere un dispositivo ne bloccava solo
--  metà. Revocando la sessione il refresh restava valido per
--  rientrare; eliminando il refresh, l'access continuava a
--  funzionare fino alla scadenza naturale.
--
--  Ora condividono la stessa sessione e decadono insieme.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE refresh_token
    ADD COLUMN sessione_id VARCHAR(64);

CREATE INDEX idx_refresh_sessione ON refresh_token (sessione_id);

COMMENT ON COLUMN refresh_token.sessione_id IS
    'Sessione di appartenenza: revocandola, anche questo token decade';

-- I token già esistenti non hanno una sessione associata: restano
-- validi fino alla scadenza, ma al primo rinnovo ne otterranno una.
