package com.spesasmart.security;

import com.spesasmart.model.Utente;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.service.SessioneService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filtro eseguito una volta per richiesta.
 * Legge il JWT dall'header Authorization, lo valida e
 * imposta l'autenticazione nel SecurityContext.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);

    private final JwtService          jwtService;
    private final UserDetailsService  userDetailsService;
    private final SessioneRepository  sessioneRepo;
    private final SessioneService     sessioniAttive;

    public JwtAuthFilter(JwtService jwtService,
                         UserDetailsService userDetailsService,
                         SessioneRepository sessioneRepo,
                         SessioneService sessioniAttive) {
        this.jwtService         = jwtService;
        this.userDetailsService = userDetailsService;
        this.sessioneRepo       = sessioneRepo;
        this.sessioniAttive     = sessioniAttive;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req,
                                    HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {

        final String token = estraiTokenDaHeader(req);

        if (token == null) {
            chain.doFilter(req, res);
            return;
        }

        try {
            if (jwtService.isTokenValido(token)) {
                String email = jwtService.estraiEmail(token);

                // Aggiunge l'autenticazione solo se non è già presente nel context
                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                    // ── Controlli sullo stato attuale dell'utente ──
                    // Un token può essere ancora "tecnicamente valido" ma
                    // riferirsi a un account nel frattempo disattivato o
                    // a una sessione che è stata chiusa: verifichiamo qui.
                    if (userDetails instanceof Utente utente) {

                        if (!utente.isAttivo()) {
                            log.warn("Accesso rifiutato: account disattivato ({})", email);
                            chain.doFilter(req, res);
                            return;
                        }

                        int versioneToken = jwtService.estraiVersione(token);
                        if (versioneToken != utente.getVersioneToken()) {
                            log.info("Token non più valido per {}: sessione chiusa o password cambiata", email);
                            chain.doFilter(req, res);
                            return;
                        }

                        // Sessione revocata: succede quando l'utente
                        // disconnette questo dispositivo dall'elenco dei
                        // dispositivi collegati. Senza questo controllo il
                        // token resterebbe utilizzabile fino a scadenza.
                        String sessioneId = jwtService.estraiSessioneId(token);
                        if (sessioneId != null) {
                            // Si carica la sessione UNA volta sola e si riusa
                            // per entrambe le cose: prima veniva letta qui e
                            // poi di nuovo dentro segnaAttivita, con due
                            // interrogazioni al database per ogni richiesta.
                            var sessione = sessioneRepo.findBySessioneId(sessioneId).orElse(null);

                            if (sessione == null || !sessione.isValida()) {
                                log.info("Sessione revocata o inesistente per {}", email);
                                chain.doFilter(req, res);
                                return;
                            }

                            // Segna che il dispositivo è ancora in uso: serve
                            // all'elenco dei dispositivi collegati, dove
                            // altrimenti tutte le voci mostrerebbero la data
                            // dell'accesso invece dell'ultimo utilizzo reale.
                            sessioniAttive.segnaAttivita(sessione);
                        }
                    }

                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails, null, userDetails.getAuthorities());
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(req));

                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    log.debug("Utente autenticato via JWT: {}", email);
                }
            }
        } catch (Exception e) {
            log.error("Errore validazione JWT: {}", e.getMessage());
        }

        chain.doFilter(req, res);
    }

    private String estraiTokenDaHeader(HttpServletRequest req) {
        String header = req.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }
}
