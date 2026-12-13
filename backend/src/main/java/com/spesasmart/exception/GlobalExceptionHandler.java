package com.spesasmart.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Gestione centralizzata delle eccezioni.
 * Tutte le risposte di errore seguono il formato:
 * {
 *   "timestamp": "...",
 *   "status":    404,
 *   "errore":    "Not Found",
 *   "messaggio": "Utente non trovato",
 *   "codice":    "NON_TROVATO",          (stabile, tradotto dal frontend)
 *   "parametri": { "minuti": 12 }        (solo se il testo contiene numeri)
 * }
 * Il messaggio resta in italiano come riserva per chi non conosce il codice.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ── Eccezione applicativa ─────────────────────────────────────────────────
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String,Object>> handleApiException(ApiException ex) {
        Map<String,Object> body = baseBody(ex.getStatus(), ex.getMessage(), ex.getCodice());
        if (!ex.getParametri().isEmpty()) body.put("parametri", ex.getParametri());
        return ResponseEntity.status(ex.getStatus()).body(body);
    }

    // ── Validazione (@Valid fallisce) ─────────────────────────────────────────
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String,Object>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String,Object> body = baseBody(HttpStatus.BAD_REQUEST, "Dati non validi", "DATI_NON_VALIDI");
        Map<String,String> campi = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(err -> {
            String field = err instanceof FieldError ? ((FieldError)err).getField() : err.getObjectName();
            campi.put(field, err.getDefaultMessage());
        });
        body.put("campi", campi);
        return ResponseEntity.badRequest().body(body);
    }

    // ── Accesso negato (ruolo insufficiente) ──────────────────────────────────
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String,Object>> handleAccessDenied(AccessDeniedException ex) {
        return buildResponse(HttpStatus.FORBIDDEN, "Non hai i permessi per questa operazione", "ACCESSO_NEGATO");
    }

    // ── Credenziali errate ────────────────────────────────────────────────────
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String,Object>> handleBadCredentials(BadCredentialsException ex) {
        return buildResponse(HttpStatus.UNAUTHORIZED, "Credenziali non valide", "CREDENZIALI_ERRATE");
    }

    /**
     * Violazione di un vincolo del database, tipicamente l'unicità.
     *
     * Succede quando due richieste arrivano nello stesso istante: entrambe
     * superano il controllo applicativo ("questa email esiste già?") perché
     * nessuna delle due ha ancora salvato, e poi la seconda si scontra con
     * il vincolo del database.
     *
     * Senza questo blocco l'utente vedrebbe un errore 500 incomprensibile,
     * invece del motivo reale.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String,Object>> handleIntegrita(DataIntegrityViolationException ex) {
        String dettagli = ex.getMostSpecificCause().getMessage();
        String messaggio = "I dati inseriti sono in conflitto con quelli già presenti.";
        String codice = "CONFLITTO_DATI";

        // Riconosce i casi più comuni per dare un messaggio utile.
        // Il nome del vincolo arriva dal database (vedi la migrazione V1).
        if (dettagli != null) {
            String d = dettagli.toLowerCase();
            if (d.contains("email")) {
                messaggio = "Esiste già un account con questa email.";
                codice = "EMAIL_GIA_USATA";
            } else if (d.contains("codice") && d.contains("gruppo")) {
                messaggio = "Codice gruppo già in uso. Riprova.";
                codice = "RIPROVA";
            } else if (d.contains("token")) {
                messaggio = "Questo collegamento non è più valido.";
                codice = "LINK_NON_VALIDO";
            }
        }

        // Nei log finisce solo il TIPO di conflitto, mai il valore reale:
        // PostgreSQL include nel messaggio il dato coinvolto, per esempio
        // "Key (email)=(mario@example.com) already exists", e un indirizzo
        // email in chiaro nei log è un dato personale esposto.
        log.warn("Violazione di vincolo del database ({})", vincoloCoinvolto(dettagli));
        return buildResponse(HttpStatus.CONFLICT, messaggio, codice);
    }

    /**
     * Estrae dal messaggio del database solo il nome del vincolo violato,
     * scartando i valori concreti che possono contenere dati personali.
     */
    private String vincoloCoinvolto(String dettagli) {
        if (dettagli == null) return "vincolo non identificato";
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("(?:constraint|vincolo)\\s+\"?([a-zA-Z0-9_]+)\"?")
                .matcher(dettagli);
        if (m.find()) return m.group(1);

        // Ripiego: il nome della colonna, senza il valore
        java.util.regex.Matcher c = java.util.regex.Pattern
                .compile("Key\\s+\\(([a-zA-Z0-9_, ]+)\\)")
                .matcher(dettagli);
        if (c.find()) return "colonna " + c.group(1);

        return "vincolo non identificato";
    }

    // ── Fallback generico ──────────────────────────────────────────────────────
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String,Object>> handleGeneric(Exception ex) {
        // L'utente riceve un messaggio generico, ma internamente serve
        // la traccia completa: senza, un errore in produzione sarebbe
        // impossibile da diagnosticare.
        log.error("Errore interno non gestito", ex);

        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                "Errore interno del server. Riprova più tardi.", "ERRORE_INTERNO");
    }

    // ── Helper ────────────────────────────────────────────────────────────────
    private ResponseEntity<Map<String,Object>> buildResponse(HttpStatus status, String msg, String codice) {
        return ResponseEntity.status(status).body(baseBody(status, msg, codice));
    }

    private Map<String,Object> baseBody(HttpStatus status, String msg, String codice) {
        Map<String,Object> body = new HashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status",    status.value());
        body.put("errore",    status.getReasonPhrase());
        body.put("messaggio", msg);
        if (codice != null) body.put("codice", codice);
        return body;
    }
}
