package com.spesasmart.controller;

import com.spesasmart.dto.AggiungiVoceRequest;
import com.spesasmart.dto.ListaSpesaDto;
import com.spesasmart.dto.NuovaListaRequest;
import com.spesasmart.model.Utente;
import com.spesasmart.service.ListaSpesaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API per le liste della spesa personali.
 *
 * Il controller resta volutamente sottile: si occupa solo di ricevere
 * la richiesta e restituire la risposta. Tutta la logica, comprese le
 * transazioni sul database, vive in ListaSpesaService.
 *
 * REGOLA FONDAMENTALE: ogni operazione lavora soltanto sulle liste
 * dell'utente autenticato (verificato dentro il service).
 *
 * GET    /api/liste                    → le mie liste
 * POST   /api/liste                    → crea una lista
 * GET    /api/liste/{id}               → dettaglio (solo se è mia)
 * DELETE /api/liste/{id}               → elimina (solo se è mia)
 * POST   /api/liste/{id}/voci          → aggiungi voce
 * PUT    /api/liste/{id}/voci/{voceId}/acquistato
 * DELETE /api/liste/{id}/voci/{voceId} → rimuovi voce
 */
@RestController
@RequestMapping("/api/liste")
public class ListaSpesaController {

    private final ListaSpesaService listaService;

    public ListaSpesaController(ListaSpesaService listaService) {
        this.listaService = listaService;
    }

    @GetMapping
    public List<ListaSpesaDto> mieListe(@AuthenticationPrincipal Utente utente) {
        return listaService.mieListe(utente);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ListaSpesaDto creaLista(@Valid @RequestBody NuovaListaRequest req,
                                   @AuthenticationPrincipal Utente utente) {
        return listaService.creaLista(req, utente);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ListaSpesaDto> dettaglio(@PathVariable Long id,
                                                   @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(listaService.dettaglio(id, utente));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> elimina(@PathVariable Long id,
                                        @AuthenticationPrincipal Utente utente) {
        listaService.elimina(id, utente);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/voci")
    public ResponseEntity<ListaSpesaDto> aggiungiVoce(
            @PathVariable Long id,
            @Valid @RequestBody AggiungiVoceRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(listaService.aggiungiVoce(id, req, utente));
    }

    @PutMapping("/{id}/voci/{voceId}/acquistato")
    public ResponseEntity<ListaSpesaDto> segnaAcquistato(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @RequestParam boolean valore,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(listaService.segnaAcquistato(id, voceId, valore, utente));
    }

    @DeleteMapping("/{id}/voci/{voceId}")
    public ResponseEntity<ListaSpesaDto> rimuoviVoce(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(listaService.rimuoviVoce(id, voceId, utente));
    }
}
