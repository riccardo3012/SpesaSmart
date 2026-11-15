package com.spesasmart.controller;

import com.spesasmart.dto.MessageResponse;
import com.spesasmart.dto.SessioneDto;
import com.spesasmart.model.Utente;
import com.spesasmart.security.JwtService;
import com.spesasmart.service.SessioneService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Dispositivi collegati all'account.
 *
 * GET    /api/sessioni       → elenco dei dispositivi collegati
 * DELETE /api/sessioni/{id}  → disconnette un dispositivo
 * DELETE /api/sessioni/altri → disconnette tutti tranne questo
 */
@RestController
@RequestMapping("/api/sessioni")
public class SessioneController {

    private final SessioneService sessioneService;
    private final JwtService      jwtService;

    public SessioneController(SessioneService sessioneService, JwtService jwtService) {
        this.sessioneService = sessioneService;
        this.jwtService      = jwtService;
    }

    /**
     * Ricava l'identificativo della sessione dal token della richiesta,
     * per poter segnalare quale dispositivo è quello in uso.
     */
    private String sessioneCorrente(HttpServletRequest richiesta) {
        String header = richiesta.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) return null;
        return jwtService.estraiSessioneId(header.substring(7));
    }

    @GetMapping
    public List<SessioneDto> elenco(@AuthenticationPrincipal Utente utente,
                                    HttpServletRequest richiesta) {
        return sessioneService.sessioniDi(utente, sessioneCorrente(richiesta));
    }

    /**
     * Dichiarato PRIMA del percorso con parametro: altrimenti "altri"
     * verrebbe interpretato come l'identificativo di una sessione.
     */
    @DeleteMapping("/altri")
    public ResponseEntity<MessageResponse> disconnettiGliAltri(
            @AuthenticationPrincipal Utente utente,
            HttpServletRequest richiesta) {
        return ResponseEntity.ok(
            sessioneService.revocaGliAltri(utente, sessioneCorrente(richiesta)));
    }

    @DeleteMapping("/{sessioneId}")
    public ResponseEntity<MessageResponse> disconnetti(
            @PathVariable String sessioneId,
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(sessioneService.revoca(utente, sessioneId));
    }
}
