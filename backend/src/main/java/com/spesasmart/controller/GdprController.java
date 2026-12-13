package com.spesasmart.controller;

import com.spesasmart.dto.MessageResponse;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Utente;
import com.spesasmart.service.GdprService;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Diritti dell'utente sui propri dati (GDPR).
 *
 *  GET    /api/utenti/me/dati       → scarica tutti i miei dati
 *  DELETE /api/utenti/me            → elimina definitivamente l'account
 *
 * Entrambi richiedono utente autenticato.
 * La cancellazione richiede anche la conferma della password.
 */
@RestController
@RequestMapping("/api/utenti/me")
public class GdprController {

    private final GdprService     gdprService;
    private final PasswordEncoder encoder;

    public GdprController(GdprService gdprService, PasswordEncoder encoder) {
        this.gdprService = gdprService;
        this.encoder     = encoder;
    }

    /** Esporta tutti i dati personali dell'utente. */
    @GetMapping("/dati")
    public ResponseEntity<Map<String, Object>> esportaDati(@AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gdprService.esportaDati(utente));
    }

    /**
     * Elimina definitivamente l'account.
     * Richiede la password per evitare cancellazioni accidentali o non autorizzate.
     */
    @DeleteMapping
    public ResponseEntity<MessageResponse> cancellaAccount(
            @RequestBody ConfermaCancellazione richiesta,
            @AuthenticationPrincipal Utente utente) {

        if (richiesta == null || richiesta.getPassword() == null || richiesta.getPassword().isBlank()) {
            throw new ApiException("Inserisci la password per confermare", HttpStatus.BAD_REQUEST, "PASSWORD_MANCANTE");
        }
        if (!encoder.matches(richiesta.getPassword(), utente.getPassword())) {
            throw new ApiException("Password non corretta", HttpStatus.FORBIDDEN, "PASSWORD_ERRATA");
        }

        gdprService.cancellaAccount(utente);
        return ResponseEntity.ok(new MessageResponse(
            "Account eliminato definitivamente. Ci dispiace vederti andare via.", true));
    }

    /** Corpo della richiesta di cancellazione. */
    @Data
    public static class ConfermaCancellazione {
        @NotBlank
        private String password;
    }
}
