-- ═══════════════════════════════════════════════════════════════
--  V5 — I token vengono conservati come impronta
--
--  I token di rinnovo e di recupero password valgono quanto le
--  credenziali: chi ne possiede uno può accedere all'account.
--  Conservarli in chiaro significa che una copia del database
--  conterrebbe token immediatamente utilizzabili.
--
--  Ora nel database resta solo l'impronta (SHA-256): il confronto
--  funziona lo stesso, ma dall'impronta non si risale al token.
--
--  I token già emessi non sono compatibili con il nuovo formato e
--  vengono eliminati: gli utenti dovranno accedere di nuovo, e i
--  collegamenti di recupero inviati di recente andranno richiesti
--  un'altra volta. È una conseguenza accettabile e temporanea.
-- ═══════════════════════════════════════════════════════════════

DELETE FROM refresh_token;
DELETE FROM token_reset_password;

-- Le impronte hanno lunghezza fissa; la colonna era già ampia
-- abbastanza, quindi non serve modificarla.

COMMENT ON COLUMN refresh_token.token IS
    'Impronta SHA-256 del token, non il token stesso';
COMMENT ON COLUMN token_reset_password.token IS
    'Impronta SHA-256 del token, non il token stesso';
