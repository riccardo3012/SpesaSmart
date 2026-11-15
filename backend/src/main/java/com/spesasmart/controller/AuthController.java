package com.spesasmart.controller;

import com.spesasmart.dto.*;
import com.spesasmart.model.Utente;
import com.spesasmart.service.UtenteService;
import com.spesasmart.exception.ApiException;
import com.spesasmart.security.IndirizzoClient;
import com.spesasmart.security.JwtService;
import com.spesasmart.security.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Controller per autenticazione e gestione del proprio profilo.
 *
 * ┌──────────────────────────────────────────────────────────┐
 * │  Endpoint pubblici (nessun token richiesto)              │
 * │  POST /api/auth/registra                                 │
 * │  POST /api/auth/login                                    │
 * │  POST /api/auth/refresh                                  │
 * │  GET  /api/auth/verifica-email?token=...                 │
 * ├──────────────────────────────────────────────────────────┤
 * │  Endpoint autenticati (JWT richiesto)                    │
 * │  POST /api/auth/logout                                   │
 * │  GET  /api/utenti/me                                     │
 * │  PUT  /api/utenti/me                                     │
 * │  PUT  /api/utenti/me/password                            │
 * └──────────────────────────────────────────────────────────┘
 */
@RestController
@RequestMapping("/api")
public class AuthController {

    private final UtenteService    utenteService;
    private final RateLimitService rateLimit;
    private final JwtService       jwtService;
    private final IndirizzoClient  indirizzoClient;

    public AuthController(UtenteService utenteService,
                          RateLimitService rateLimit,
                          JwtService jwtService,
                          IndirizzoClient indirizzoClient) {
        this.utenteService   = utenteService;
        this.rateLimit       = rateLimit;
        this.jwtService      = jwtService;
        this.indirizzoClient = indirizzoClient;
    }

    /**
     * Ricava una descrizione leggibile del dispositivo dallo User-Agent.
     *
     * Serve solo a far riconoscere all'utente le proprie sessioni
     * nell'elenco dei dispositivi connessi: non è un'identificazione
     * precisa né viene usata per decisioni di sicurezza.
     */
    private String descriviDispositivo(HttpServletRequest richiesta) {
        String ua = richiesta.getHeader("User-Agent");
        if (ua == null || ua.isBlank()) return "Dispositivo sconosciuto";

        String sistema = "";
        if (ua.contains("Android"))                       sistema = "Android";
        else if (ua.contains("iPhone") || ua.contains("iPad")) sistema = "iOS";
        else if (ua.contains("Windows"))                  sistema = "Windows";
        else if (ua.contains("Mac OS"))                   sistema = "Mac";
        else if (ua.contains("Linux"))                    sistema = "Linux";

        String browser = "";
        // L'ordine conta: Edge e Opera contengono "Chrome" nel proprio
        // User-Agent, e Chrome contiene "Safari"
        if (ua.contains("Edg/"))          browser = "Edge";
        else if (ua.contains("OPR/"))     browser = "Opera";
        else if (ua.contains("Firefox"))  browser = "Firefox";
        else if (ua.contains("Chrome"))   browser = "Chrome";
        else if (ua.contains("Safari"))   browser = "Safari";

        if (browser.isEmpty() && sistema.isEmpty()) return "Dispositivo sconosciuto";
        if (sistema.isEmpty()) return browser;
        if (browser.isEmpty()) return sistema;
        return browser + " su " + sistema;
    }

    // ══════════════════════════════════════════════════════════════
    // PUBBLICI
    // ══════════════════════════════════════════════════════════════

    /**
     * Registra un nuovo utente (ruolo UTENTE_BASE).
     * Ritorna subito un JWT valido per non richiedere un secondo login.
     */
    @PostMapping("/auth/registra")
    public ResponseEntity<AuthResponse> registra(
            @Valid @RequestBody RegistrazioneRequest req,
            HttpServletRequest richiesta) {

        // Protezione contro la creazione massiva di account
        String ip = indirizzoClient.di(richiesta);
        if (rateLimit.registrazioneBloccata(ip)) {
            throw new ApiException(
                "Troppe registrazioni da questo dispositivo. Riprova più tardi.",
                HttpStatus.TOO_MANY_REQUESTS);
        }

        // Si passa la descrizione del dispositivo come fa il login:
        // senza, il primo dispositivo comparirebbe come "sconosciuto"
        // nell'elenco dei dispositivi collegati.
        AuthResponse resp = utenteService.registra(req, richiesta.getHeader("User-Agent"));
        rateLimit.registrazioneEffettuata(ip);
        return ResponseEntity.status(HttpStatus.CREATED).body(resp);
    }

    /**
     * Login: restituisce JWT + refresh token.
     */
    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest richiesta) {

        String email = req.getEmail();
        String ip    = indirizzoClient.di(richiesta);

        // Il blocco considera insieme dispositivo e account: senza il
        // primo, chiunque conosca un'email potrebbe bloccarne il titolare
        // sbagliando la password apposta.
        if (rateLimit.loginBloccato(email, ip)) {
            long minuti = rateLimit.minutiAllaRiapertura(email, ip);
            throw new ApiException(
                "Troppi tentativi falliti. Riprova tra " + minuti + " minuti.",
                HttpStatus.TOO_MANY_REQUESTS);
        }

        try {
            AuthResponse resp = utenteService.login(req, descriviDispositivo(richiesta));
            rateLimit.loginRiuscito(email, ip);
            return ResponseEntity.ok(resp);
        } catch (RuntimeException e) {
            // Qualsiasi fallimento (password errata, utente inesistente) conta
            rateLimit.loginFallito(email, ip);
            throw e;
        }
    }

    /**
     * Rinnova il JWT usando il refresh token (senza re-login).
     */
    @PostMapping("/auth/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @Valid @RequestBody RefreshTokenRequest req) {
        return ResponseEntity.ok(utenteService.refreshToken(req.getRefreshToken()));
    }

    /**
     * Verifica l'email tramite token ricevuto via email.
     */
    @GetMapping("/auth/verifica-email")
    public ResponseEntity<MessageResponse> verificaEmail(
            @RequestParam("token") String token) {
        return ResponseEntity.ok(utenteService.verificaEmail(token));
    }

    // ══════════════════════════════════════════════════════════════
    // AUTENTICATI (tutti i ruoli)
    // ══════════════════════════════════════════════════════════════

    /**
     * Logout: invalida il refresh token lato server.
     */
    // ── SESSIONI ──────────────────────────────────────────────
    //
    // L'elenco dei dispositivi e la chiusura dei singoli si trovano in
    // SessioneController, sotto /api/sessioni. Qui resta solo la
    // disconnessione totale, che fa parte dei comandi sull'account.

    /** Disconnette tutti i dispositivi, compreso quello in uso. */
    @PostMapping("/auth/sessioni/chiudi-tutte")
    public ResponseEntity<MessageResponse> chiudiTutte(
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(utenteService.chiudiTutteLeSessioni(utente));
    }

    /** Richiede un nuovo collegamento di conferma dell'indirizzo. */
    @PostMapping("/auth/rinvia-verifica")
    public ResponseEntity<MessageResponse> rinviaVerifica(
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(utenteService.rinviaVerificaEmail(utente));
    }

    /**
     * Chiude la sessione del dispositivo corrente.
     * Il refresh token nel corpo indica quale sessione terminare: senza,
     * non si saprebbe quale dei dispositivi collegati sta uscendo.
     */
    @PostMapping("/auth/logout")
    public ResponseEntity<MessageResponse> logout(
            @RequestBody(required = false) RefreshTokenRequest req,
            @AuthenticationPrincipal Utente utente,
            HttpServletRequest richiesta) {

        // La sessione da chiudere si ricava dal token della richiesta:
        // è per definizione quella del dispositivo che sta uscendo.
        String header = richiesta.getHeader("Authorization");
        String sessioneId = (header != null && header.startsWith("Bearer "))
                ? jwtService.estraiSessioneId(header.substring(7))
                : null;

        utenteService.logout(utente, req != null ? req.getRefreshToken() : null, sessioneId);
        return ResponseEntity.ok(new MessageResponse("Logout effettuato con successo", true));
    }

    /**
     * Ritorna il profilo dell'utente corrente.
     */
    @GetMapping("/utenti/me")
    public ResponseEntity<UtenteDto> getProfilo(
            @AuthenticationPrincipal Utente utente) {
        return ResponseEntity.ok(utenteService.getProfilo(utente));
    }

    /**
     * Aggiorna nome, cognome, telefono, data di nascita e avatar URL.
     */
    @PutMapping("/utenti/me")
    public ResponseEntity<UtenteDto> aggiornaProfilo(
            @AuthenticationPrincipal Utente utente,
            @Valid @RequestBody AggiornaProfilo req) {
        return ResponseEntity.ok(utenteService.aggiornaProfilo(utente, req));
    }

    /**
     * Cambia la password (richiede la vecchia per sicurezza).
     * Tutti i refresh token esistenti vengono invalidati.
     */
    @PutMapping("/utenti/me/password")
    public ResponseEntity<MessageResponse> cambioPassword(
            @AuthenticationPrincipal Utente utente,
            @Valid @RequestBody CambioPassword req) {
        return ResponseEntity.ok(utenteService.cambioPassword(utente, req));
    }
}
