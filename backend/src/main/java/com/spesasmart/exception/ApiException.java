package com.spesasmart.exception;

import org.springframework.http.HttpStatus;

/**
 * Eccezione applicativa generica con status HTTP.
 * Viene intercettata dal {@link GlobalExceptionHandler}.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(String messaggio, HttpStatus status) {
        super(messaggio);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
