package com.spesasmart.controller;

import com.spesasmart.dto.*;
import com.spesasmart.model.Utente;
import com.spesasmart.service.GruppoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API dei gruppi di spesa condivisa.
 * Tutti gli endpoint richiedono utente autenticato.
 *
 *  GET    /api/gruppi                       → i miei gruppi
 *  POST   /api/gruppi                       → crea gruppo
 *  POST   /api/gruppi/entra                 → entra con codice invito
 *  GET    /api/gruppi/{id}                  → dettaglio + membri
 *  DELETE /api/gruppi/{id}/esci             → esci dal gruppo
 *
 *  GET    /api/gruppi/{id}/lista            → lista condivisa
 *  POST   /api/gruppi/{id}/lista            → aggiungi prodotto
 *  PATCH  /api/gruppi/{id}/lista/{voceId}   → spunta/despunta
 *  DELETE /api/gruppi/{id}/lista/{voceId}   → elimina prodotto
 */
@RestController
@RequestMapping("/api/gruppi")
public class GruppoController {

    private final GruppoService gruppoService;

    public GruppoController(GruppoService gruppoService) {
        this.gruppoService = gruppoService;
    }

    // ── GRUPPI ────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<List<GruppoDto>> mieiGruppi(@AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.mieiGruppi(utente));
    }

    @PostMapping
    public ResponseEntity<GruppoDto> crea(
            @Valid @RequestBody NuovoGruppoRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(gruppoService.creaGruppo(req.getNome(), utente));
    }

    @PostMapping("/entra")
    public ResponseEntity<GruppoDto> entra(
            @Valid @RequestBody EntraGruppoRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.entraConCodice(req.getCodiceInvito(), utente));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GruppoDto> dettaglio(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.dettaglioGruppo(id, utente));
    }

    @DeleteMapping("/{id}/esci")
    public ResponseEntity<MessageResponse> esci(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        gruppoService.esciDalGruppo(id, utente);
        return ResponseEntity.ok(new MessageResponse("Sei uscito dal gruppo", true));
    }

    // ── LISTA CONDIVISA ───────────────────────────────────────

    @GetMapping("/{id}/lista")
    public ResponseEntity<List<VoceGruppoDto>> lista(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.listaGruppo(id, utente));
    }

    @PostMapping("/{id}/lista")
    public ResponseEntity<VoceGruppoDto> aggiungiVoce(
            @PathVariable Long id,
            @Valid @RequestBody NuovaVoceGruppoRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(gruppoService.aggiungiVoce(id, req, utente));
    }

    @PatchMapping("/{id}/lista/{voceId}")
    public ResponseEntity<VoceGruppoDto> togglePreso(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.togglePreso(id, voceId, utente));
    }

    @DeleteMapping("/{id}/lista/{voceId}")
    public ResponseEntity<MessageResponse> eliminaVoce(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @AuthenticationPrincipal Utente utente) {
        gruppoService.eliminaVoce(id, voceId, utente);
        return ResponseEntity.ok(new MessageResponse("Prodotto rimosso", true));
    }

    // ── FRIGO CONDIVISO ───────────────────────────────────────

    @GetMapping("/{id}/frigo")
    public ResponseEntity<List<VoceFrigoGruppoDto>> frigo(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.frigoGruppo(id, utente));
    }

    @PostMapping("/{id}/frigo")
    public ResponseEntity<VoceFrigoGruppoDto> aggiungiAlFrigo(
            @PathVariable Long id,
            @Valid @RequestBody NuovaVoceFrigoRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(gruppoService.aggiungiAlFrigo(id, req, utente));
    }

    /**
     * Modifica parziale di un alimento: si inviano solo i campi da cambiare.
     * PATCH invece di PUT perché l'aggiornamento è parziale, non una
     * sostituzione completa della risorsa.
     */
    @PatchMapping("/{id}/frigo/{voceId}")
    public ResponseEntity<VoceFrigoGruppoDto> aggiornaVoceFrigo(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @Valid @RequestBody AggiornaVoceFrigoRequest req,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.aggiornaVoceFrigo(id, voceId, req, utente));
    }

    /** Segnala (o annulla) che un alimento è finito. */
    @PatchMapping("/{id}/frigo/{voceId}/finito")
    public ResponseEntity<VoceFrigoGruppoDto> segnalaFinito(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.segnalaFinito(id, voceId, utente));
    }

    @DeleteMapping("/{id}/frigo/{voceId}")
    public ResponseEntity<MessageResponse> rimuoviDalFrigo(
            @PathVariable Long id,
            @PathVariable Long voceId,
            @AuthenticationPrincipal Utente utente) {
        gruppoService.rimuoviDalFrigo(id, voceId, utente);
        return ResponseEntity.ok(new MessageResponse("Alimento rimosso dal frigo", true));
    }

    // ── NOTIFICHE / ATTIVITÀ ──────────────────────────────────

    @GetMapping("/{id}/attivita")
    public ResponseEntity<List<AttivitaDto>> attivita(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(gruppoService.attivita(id, utente));
    }

    /** Segna le notifiche come lette. */
    @PostMapping("/{id}/attivita/viste")
    public ResponseEntity<MessageResponse> segnaViste(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente utente) {
        gruppoService.segnaNotificheViste(id, utente);
        return ResponseEntity.ok(new MessageResponse("Notifiche segnate come lette", true));
    }
}
