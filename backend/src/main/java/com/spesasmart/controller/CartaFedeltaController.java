package com.spesasmart.controller;

import com.spesasmart.dto.CartaFedeltaDto;
import com.spesasmart.dto.MessageResponse;
import com.spesasmart.dto.NuovaCartaRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.CartaFedelta;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.CartaFedeltaRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * API per le carte fedeltà dell'utente.
 * Tutti gli endpoint richiedono utente autenticato.
 *
 *  GET    /api/carte        → le mie carte
 *  POST   /api/carte        → aggiungi carta
 *  DELETE /api/carte/{id}   → elimina carta
 */
@RestController
@RequestMapping("/api/carte")
public class CartaFedeltaController {

    /** Numero massimo di carte per account. */
    private static final int MAX_CARTE_PER_UTENTE = 40;


    private final CartaFedeltaRepository cartaRepo;

    public CartaFedeltaController(CartaFedeltaRepository cartaRepo) {
        this.cartaRepo = cartaRepo;
    }

    @GetMapping
    public ResponseEntity<List<CartaFedeltaDto>> mieCarte(@AuthenticationPrincipal Utente utente) {
        List<CartaFedeltaDto> carte = cartaRepo.findByUtenteOrderByCreataIlDesc(utente)
                .stream().map(CartaFedeltaDto::fromEntity).collect(Collectors.toList());
        return ResponseEntity.ok(carte);
    }

    @PostMapping
    public ResponseEntity<CartaFedeltaDto> aggiungi(
            @Valid @RequestBody NuovaCartaRequest req,
            @AuthenticationPrincipal Utente utente) {

        // Ogni carta può contenere l'immagine della tessera: senza un
        // limite, un solo account potrebbe riempire il database di
        // immagini. Quaranta carte sono molte più di quante ne abbia
        // chiunque nel portafoglio.
        if (cartaRepo.countByUtente(utente) >= MAX_CARTE_PER_UTENTE) {
            throw new ApiException("Hai raggiunto il numero massimo di carte (" + MAX_CARTE_PER_UTENTE
                + "). Elimina quelle che non usi per aggiungerne altre.", HttpStatus.CONFLICT, "TROPPE_CARTE").con("massimo", MAX_CARTE_PER_UTENTE);
        }

        CartaFedelta c = new CartaFedelta();
        c.setNome(req.getNome().trim());
        c.setCodice(req.getCodice());
        c.setImmagine(req.getImmagine());
        c.setColore(req.getColore() != null ? req.getColore() : "#2d9653");
        c.setUtente(utente);
        cartaRepo.save(c);
        return ResponseEntity.status(HttpStatus.CREATED).body(CartaFedeltaDto.fromEntity(c));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponse> elimina(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        // Verifica che la carta appartenga all'utente
        if (cartaRepo.countByIdAndUtente(id, utente) == 0) {
            throw new ApiException("Carta non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO");
        }
        cartaRepo.deleteById(id);
        return ResponseEntity.ok(new MessageResponse("Carta eliminata", true));
    }
}
