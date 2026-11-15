package com.spesasmart.security;

import com.spesasmart.model.Utente;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * Servizio per la generazione e validazione dei JWT.
 *
 * Il token contiene:
 *   - sub  → email dell'utente (username)
 *   - id   → id numerico dell'utente
 *   - role → ruolo (UTENTE_BASE, UTENTE_PRO, ADMIN)
 *   - iat  → issued at
 *   - exp  → expiration
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.expiration-ms}")
    private long jwtExpirationMs;

    // ── Generazione ───────────────────────────────────────────────────────────

    /**
     * Legge la versione contenuta nel token.
     * Restituisce -1 se il token non la contiene (token vecchio).
     */
    public int estraiVersione(String token) {
        try {
            Object v = getClaims(token).get("ver");
            return v instanceof Number ? ((Number) v).intValue() : -1;
        } catch (Exception e) {
            return -1;
        }
    }

    /**
     * Genera un access token legato a una sessione revocabile.
     *
     * L'identificativo della sessione ("sid") permette di invalidare
     * questo token prima della sua scadenza naturale: basta segnare
     * come revocata la sessione corrispondente.
     */
    public String generaToken(Utente utente, String sessioneId) {
        return costruisci(utente, sessioneId);
    }

    /** Legge l'identificativo di sessione contenuto nel token. */
    public String estraiSessioneId(String token) {
        try {
            Object sid = getClaims(token).get("sid");
            return sid != null ? sid.toString() : null;
        } catch (Exception e) {
            return null;
        }
    }

    public String generaToken(Utente utente) {
        return costruisci(utente, null);
    }

    private String costruisci(Utente utente, String sessioneId) {
        return Jwts.builder()
                .subject(utente.getEmail())
                .claim("id",   utente.getId())
                .claim("role", utente.getRuolo().name())
                .claim("nome", utente.getNomeCompleto())
                // Versione del token: se sul server cambia, questo token
                // smette immediatamente di essere valido
                .claim("ver",  utente.getVersioneToken())
                // Sessione di appartenenza: se viene revocata, questo
                // token smette subito di funzionare
                .claim("sid",  sessioneId)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
                .signWith(getSecretKey())
                .compact();
    }

    // ── Parsing ───────────────────────────────────────────────────────────────

    public String estraiEmail(String token) {
        return getClaims(token).getSubject();
    }

    public String estraiRuolo(String token) {
        return getClaims(token).get("role", String.class);
    }

    public Long estraiId(String token) {
        return getClaims(token).get("id", Long.class);
    }

    // ── Validazione ───────────────────────────────────────────────────────────

    public boolean isTokenValido(String token) {
        try {
            getClaims(token);
            return true;
        } catch (ExpiredJwtException e) {
            log.warn("JWT scaduto: {}", e.getMessage());
        } catch (MalformedJwtException e) {
            log.warn("JWT malformato: {}", e.getMessage());
        } catch (UnsupportedJwtException e) {
            log.warn("JWT non supportato: {}", e.getMessage());
        } catch (IllegalArgumentException e) {
            log.warn("JWT claims vuoti: {}", e.getMessage());
        }
        return false;
    }

    public boolean isTokenScaduto(String token) {
        try {
            return getClaims(token).getExpiration().before(new Date());
        } catch (ExpiredJwtException e) {
            return true;
        }
    }

    // ── Internals ─────────────────────────────────────────────────────────────

    private Claims getClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSecretKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey getSecretKey() {
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
