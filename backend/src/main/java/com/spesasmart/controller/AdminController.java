package com.spesasmart.controller;

import com.spesasmart.dto.*;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.service.AdminService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Controller per la gestione amministrativa degli utenti.
 * Tutti gli endpoint richiedono ruolo ADMIN.
 *
 * ┌─────────────────────────────────────────────────────────────────┐
 * │  GET    /api/admin/stats                → statistiche globali   │
 * │  GET    /api/admin/utenti               → lista paginata        │
 * │  GET    /api/admin/utenti/cerca?q=...   → ricerca               │
 * │  GET    /api/admin/utenti/ruolo/{ruolo} → filtra per ruolo      │
 * │  GET    /api/admin/utenti/{id}          → dettaglio utente      │
 * │  PUT    /api/admin/utenti/{id}          → modifica utente       │
 * │  PATCH  /api/admin/utenti/{id}/pro      → promuovi a PRO        │
 * │  PATCH  /api/admin/utenti/{id}/revoca-pro → revoca PRO          │
 * │  PATCH  /api/admin/utenti/{id}/toggle-attivo → attiva/disattiva │
 * │  DELETE /api/admin/utenti/{id}          → elimina definitivo    │
 * └─────────────────────────────────────────────────────────────────┘
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    // ── Dashboard ─────────────────────────────────────────────────────────────

    @GetMapping("/stats")
    public ResponseEntity<AdminStats> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    // ── Lista utenti ──────────────────────────────────────────────────────────

    @GetMapping("/utenti")
    public ResponseEntity<Page<UtenteDto>> getTuttiGliUtenti(
            @RequestParam(defaultValue = "0")    int pagina,
            @RequestParam(defaultValue = "20")   int dimensione,
            @RequestParam(defaultValue = "creatoIl") String ordinaPer,
            @RequestParam(defaultValue = "desc") String direzione) {

        Sort sort = direzione.equalsIgnoreCase("asc")
                ? Sort.by(ordinaPer).ascending()
                : Sort.by(ordinaPer).descending();
        Pageable pageable = PageRequest.of(pagina, dimensione, sort);
        return ResponseEntity.ok(adminService.getTuttiGliUtenti(pageable));
    }

    @GetMapping("/utenti/cerca")
    public ResponseEntity<Page<UtenteDto>> cerca(
            @RequestParam("q") String query,
            @RequestParam(defaultValue = "0")  int pagina,
            @RequestParam(defaultValue = "20") int dimensione) {
        Pageable pageable = PageRequest.of(pagina, dimensione, Sort.by("nome").ascending());
        return ResponseEntity.ok(adminService.cerca(query, pageable));
    }

    @GetMapping("/utenti/ruolo/{ruolo}")
    public ResponseEntity<Page<UtenteDto>> getPerRuolo(
            @PathVariable Ruolo ruolo,
            @RequestParam(defaultValue = "0")  int pagina,
            @RequestParam(defaultValue = "20") int dimensione) {
        Pageable pageable = PageRequest.of(pagina, dimensione, Sort.by("nome").ascending());
        return ResponseEntity.ok(adminService.getPerRuolo(ruolo, pageable));
    }

    // ── Singolo utente ────────────────────────────────────────────────────────

    @GetMapping("/utenti/{id}")
    public ResponseEntity<UtenteDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getById(id));
    }

    @PutMapping("/utenti/{id}")
    public ResponseEntity<UtenteDto> modificaUtente(
            @PathVariable Long id,
            @RequestBody AdminModificaUtente req,
            @AuthenticationPrincipal Utente admin) {
        return ResponseEntity.ok(adminService.modificaUtente(id, req, admin));
    }

    // ── Azioni rapide ─────────────────────────────────────────────────────────

    @PatchMapping("/utenti/{id}/pro")
    public ResponseEntity<UtenteDto> promuoviAPro(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente admin) {
        return ResponseEntity.ok(adminService.promuoviAPro(id, admin));
    }

    @PatchMapping("/utenti/{id}/revoca-pro")
    public ResponseEntity<UtenteDto> revocaPro(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente admin) {
        return ResponseEntity.ok(adminService.revocaPro(id, admin));
    }

    @PatchMapping("/utenti/{id}/toggle-attivo")
    public ResponseEntity<UtenteDto> toggleAttivo(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente admin) {
        return ResponseEntity.ok(adminService.toggleAttivo(id, admin));
    }

    @DeleteMapping("/utenti/{id}")
    public ResponseEntity<MessageResponse> eliminaUtente(
            @PathVariable Long id,
            @AuthenticationPrincipal Utente admin) {
        return ResponseEntity.ok(adminService.eliminaUtente(id, admin));
    }
}
