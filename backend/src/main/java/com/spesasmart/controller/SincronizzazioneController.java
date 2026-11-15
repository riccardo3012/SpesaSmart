package com.spesasmart.controller;

import com.spesasmart.dto.SalvaDatoRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Utente;
import com.spesasmart.service.SincronizzazioneService;
import com.spesasmart.service.SincronizzazioneService.Copia;
import com.spesasmart.service.SincronizzazioneService.Esito;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Sincronizzazione dei dati personali tra dispositivi.
 *
 *  GET /api/sync          → tutte le copie dell'utente: { chiave: {valore, versione, aggiornatoIl} }
 *  PUT /api/sync/{chiave} → salva { valore, versioneBase }
 *                           200 { valore, versione, aggiornatoIl }
 *                           409 { conflitto: true, valore, versione, aggiornatoIl } con la copia del server
 *
 * Ogni utente legge e scrive solo i propri dati: l'utente arriva dal token,
 * mai dalla richiesta.
 */
@RestController
@RequestMapping("/api/sync")
public class SincronizzazioneController {

    private final SincronizzazioneService servizio;

    public SincronizzazioneController(SincronizzazioneService servizio) {
        this.servizio = servizio;
    }

    @GetMapping
    public ResponseEntity<Map<String, Copia>> tutti(@AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(servizio.tutti(utente));
    }

    @PutMapping("/{chiave}")
    public ResponseEntity<Map<String, Object>> salva(
            @PathVariable String chiave,
            @RequestBody SalvaDatoRequest req,
            @AuthenticationPrincipal Utente utente) {
        if (req == null) throw new ApiException("Richiesta vuota", HttpStatus.BAD_REQUEST);

        Esito esito = servizio.salva(utente, chiave, req.getValore(), req.getVersioneBase());
        Copia c = esito.copia();
        Map<String, Object> corpo = new java.util.LinkedHashMap<>();
        if (esito.conflitto()) corpo.put("conflitto", true);
        corpo.put("valore", c.valore());
        corpo.put("versione", c.versione());
        corpo.put("aggiornatoIl", c.aggiornatoIl());
        return ResponseEntity.status(esito.conflitto() ? HttpStatus.CONFLICT : HttpStatus.OK).body(corpo);
    }
}
