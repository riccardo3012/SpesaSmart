package com.spesasmart.exception;

import org.springframework.http.HttpStatus;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Eccezione applicativa generica con status HTTP.
 * Viene intercettata dal {@link GlobalExceptionHandler}.
 *
 * Il "codice" è un identificativo stabile dell'errore (es.
 * CREDENZIALI_ERRATE): il frontend lo traduce nella lingua dell'utente,
 * mentre il messaggio resta in italiano come riserva. I "parametri"
 * servono ai testi che contengono un numero (es. i minuti di attesa).
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String codice;
    private final Map<String, Object> parametri = new LinkedHashMap<>();

    public ApiException(String messaggio, HttpStatus status) {
        this(messaggio, status, null);
    }

    public ApiException(String messaggio, HttpStatus status, String codice) {
        super(messaggio);
        this.status = status;
        this.codice = codice;
    }

    /** Aggiunge un parametro per il testo tradotto (es. "minuti"). */
    public ApiException con(String nome, Object valore) {
        parametri.put(nome, valore);
        return this;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCodice() {
        return codice;
    }

    public Map<String, Object> getParametri() {
        return parametri;
    }
}
