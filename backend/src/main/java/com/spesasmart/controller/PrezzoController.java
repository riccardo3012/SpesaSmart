package com.spesasmart.controller;

import com.spesasmart.dto.*;
import com.spesasmart.model.Utente;
import com.spesasmart.exception.ApiException;
import com.spesasmart.security.RateLimitService;
import com.spesasmart.service.PrezzoService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API della funzione "Spesa Smart" — prezzi condivisi.
 *
 *  GET  /api/prezzi/supermercati            → lista catene disponibili
 *  GET  /api/prezzi?prodottoId=..&citta=..  → prezzi aggregati per prodotto/città
 *  POST /api/prezzi                         → inserisce un prezzo (autenticato)
 */
@RestController
@RequestMapping("/api/prezzi")
public class PrezzoController {

    private final PrezzoService    prezzoService;
    private final RateLimitService rateLimit;

    public PrezzoController(PrezzoService prezzoService, RateLimitService rateLimit) {
        this.prezzoService = prezzoService;
        this.rateLimit     = rateLimit;
    }

    /** Lista dei supermercati (catene predefinite + aggiunti dagli utenti). */
    @GetMapping("/supermercati")
    public ResponseEntity<List<SupermercatoDto>> supermercati() {
        return ResponseEntity.ok(prezzoService.tuttiISupermercati());
    }

    /** Prezzi aggregati (media + ultimo) di un prodotto in una città. */
    @GetMapping
    public ResponseEntity<List<PrezzoSupermercatoDto>> prezzi(
            @RequestParam String prodottoId,
            @RequestParam String citta) {
        return ResponseEntity.ok(prezzoService.prezziPerProdotto(prodottoId, citta));
    }

    /** Inserisce un nuovo prezzo. Richiede utente autenticato. */
    @PostMapping
    public ResponseEntity<PrezzoSupermercatoDto> inserisci(
            @Valid @RequestBody NuovoPrezzoRequest req,
            @AuthenticationPrincipal Utente utente) {

        // Protezione contro l'inserimento massivo di prezzi falsi
        String chiave = "utente-" + utente.getId();
        if (rateLimit.prezziBloccati(chiave)) {
            throw new ApiException(
                "Hai inserito troppi prezzi in poco tempo. Riprova tra un'ora.",
                org.springframework.http.HttpStatus.TOO_MANY_REQUESTS);
        }

        PrezzoSupermercatoDto risultato = prezzoService.inserisciPrezzo(req, utente);
        rateLimit.prezzoInserito(chiave);
        return ResponseEntity.ok(risultato);
    }
}
