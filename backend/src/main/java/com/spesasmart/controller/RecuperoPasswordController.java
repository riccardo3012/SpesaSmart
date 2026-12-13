package com.spesasmart.controller;

import com.spesasmart.dto.MessageResponse;
import com.spesasmart.dto.NuovaPasswordRequest;
import com.spesasmart.dto.RichiestaResetRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.security.IndirizzoClient;
import com.spesasmart.security.RateLimitService;
import com.spesasmart.service.RecuperoPasswordService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Recupero della password dimenticata (endpoint pubblici).
 *
 *  POST /api/auth/password-dimenticata  → invia l'email col link
 *  GET  /api/auth/verifica-reset?token= → controlla se il link è valido
 *  POST /api/auth/reimposta-password    → imposta la nuova password
 */
@RestController
@RequestMapping("/api/auth")
public class RecuperoPasswordController {

    private final RecuperoPasswordService recupero;
    private final RateLimitService        rateLimit;
    private final IndirizzoClient        indirizzoClient;

    public RecuperoPasswordController(RecuperoPasswordService recupero,
                                      RateLimitService rateLimit,
                                      IndirizzoClient indirizzoClient) {
        this.recupero        = recupero;
        this.rateLimit       = rateLimit;
        this.indirizzoClient = indirizzoClient;
    }

    /**
     * Richiede il link di recupero.
     * La risposta è sempre la stessa, anche se l'email non è registrata:
     * serve a non rivelare quali indirizzi esistono nel sistema.
     */
    @PostMapping("/password-dimenticata")
    public ResponseEntity<MessageResponse> richiedi(
            @Valid @RequestBody RichiestaResetRequest req,
            HttpServletRequest richiesta) {

        String email = req.getEmail().trim().toLowerCase();
        String ip    = indirizzoClient.di(richiesta);

        // Il limite considera dispositivo e indirizzo insieme: un limite
        // legato alla sola email permetterebbe a chiunque la conosca di
        // riempire la casella di qualcun altro e, superata la soglia, di
        // impedirgli di richiedere un recupero vero.
        if (rateLimit.recuperoBloccato(email, ip)) {
            long minuti = rateLimit.minutiAlProssimoRecupero(email, ip);
            throw new ApiException("Troppe richieste. Riprova tra " + minuti + " minuti.", HttpStatus.TOO_MANY_REQUESTS, "TROPPE_RICHIESTE").con("minuti", minuti);
        }
        rateLimit.recuperoRichiesto(email, ip);

        recupero.richiediRecupero(email);

        return ResponseEntity.ok(new MessageResponse(
            "Se l'indirizzo è registrato, riceverai a breve un'email con le istruzioni.", true));
    }

    /** Verifica che il link ricevuto sia ancora valido. */
    @GetMapping("/verifica-reset")
    public ResponseEntity<Map<String, Boolean>> verifica(@RequestParam String token) {
        return ResponseEntity.ok(Map.of("valido", recupero.tokenValido(token)));
    }

    /** Imposta la nuova password usando il token ricevuto via email. */
    @PostMapping("/reimposta-password")
    public ResponseEntity<MessageResponse> reimposta(@Valid @RequestBody NuovaPasswordRequest req) {
        recupero.impostaNuovaPassword(req);
        return ResponseEntity.ok(new MessageResponse(
            "Password aggiornata. Ora puoi accedere con la nuova password.", true));
    }
}
