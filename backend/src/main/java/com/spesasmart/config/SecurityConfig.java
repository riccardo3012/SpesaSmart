package com.spesasmart.config;

import com.spesasmart.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;

import java.util.List;

/**
 * Configurazione di Spring Security.
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │  Matrice delle autorizzazioni                               │
 * ├─────────────────────────────────────────────────────────────┤
 * │  Pubblico (nessun token)                                    │
 * │    POST /api/auth/registra                                  │
 * │    POST /api/auth/login                                     │
 * │    POST /api/auth/refresh                                   │
 * │    GET  /api/categorie/**                                   │
 * │    GET  /api/prodotti/**                                    │
 * │    GET  /h2-console/**  (solo sviluppo)                     │
 * ├─────────────────────────────────────────────────────────────┤
 * │  UTENTE_BASE, UTENTE_PRO, ADMIN                             │
 * │    GET/PUT /api/utenti/me                                   │
 * │    POST    /api/auth/logout                                 │
 * │    POST/DELETE /api/liste/**                                │
 * ├─────────────────────────────────────────────────────────────┤
 * │  UTENTE_PRO, ADMIN                                          │
 * │    GET /api/prezzi/**                                       │
 * │    GET /api/statistiche/personali                           │
 * ├─────────────────────────────────────────────────────────────┤
 * │  ADMIN                                                      │
 * │    /api/admin/**                                            │
 * └─────────────────────────────────────────────────────────────┘
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity   // abilita @PreAuthorize a livello di metodo
public class SecurityConfig {

    @Value("${app.cors.allowed-origins}")
    private String[] allowedOrigins;

    /** Serve a sapere se siamo in sviluppo: alcune regole valgono solo lì. */
    private final Environment ambiente;

    // JwtAuthFilter e UserDetailsService arrivano come parametri dei singoli
    // @Bean, non nel costruttore: UtenteService ha bisogno del PasswordEncoder
    // definito qui, e se questa classe dipendesse a sua volta da UtenteService
    // (direttamente o tramite JwtAuthFilter) l'applicazione non si avvierebbe
    // per una dipendenza circolare.
    public SecurityConfig(Environment ambiente) {
        this.ambiente = ambiente;
    }

    // ── Password encoder ──────────────────────────────────────────────────────
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12); // fattore di costo 12
    }

    // ── Authentication provider ───────────────────────────────────────────────
    @Bean
    public AuthenticationProvider authenticationProvider(UserDetailsService userDetailsService,
                                                         PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    // ── Authentication manager ────────────────────────────────────────────────
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    // ── Security filter chain ─────────────────────────────────────────────────
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                     GestoreErroriAutenticazione gestoreErrori,
                                                     JwtAuthFilter jwtAuthFilter,
                                                     AuthenticationProvider authenticationProvider) throws Exception {
        http
            // Disabilita CSRF (non necessario per API stateless con JWT)
            .csrf(AbstractHttpConfigurer::disable)

            // CORS configurato separatamente
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // Nessuna sessione HTTP (stateless)
            .sessionManagement(sm ->
                sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // Autorizzazioni per endpoint
            // Garantisce una risposta 401 coerente per qualunque
            // richiesta non autenticata, indipendentemente dal punto
            // esatto del filtro in cui l'autenticazione fallisce.
            .exceptionHandling(eh -> eh.authenticationEntryPoint(gestoreErrori))

            .authorizeHttpRequests(auth -> auth

                // ── Pubblici ───────────────────────────────────────────────
                .requestMatchers("/api/auth/registra", "/api/auth/login",
                                 "/api/auth/refresh",
                                 "/api/auth/password-dimenticata",
                                 "/api/auth/verifica-reset",
                                 "/api/auth/reimposta-password",
                                 // L'utente apre questo collegamento dall'email,
                                 // quindi senza essere autenticato: se non fosse
                                 // pubblico riceverebbe un 401 invece della conferma.
                                 "/api/auth/verifica-email")                  .permitAll()
                .requestMatchers(HttpMethod.GET, "/api/categorie/**")         .permitAll()
                .requestMatchers(HttpMethod.GET, "/api/prodotti/**")          .permitAll()
                // Lettura prezzi pubblica; l'inserimento richiede login (vedi sotto)
                .requestMatchers(HttpMethod.GET, "/api/prezzi/**")            .permitAll()
                // La console H2 apre solo in sviluppo. È un pannello che
                // permette di eseguire qualsiasi comando sul database: lasciarla
                // aperta a tutti sarebbe grave, e la regola è pericolosa anche
                // se oggi H2 non è attiva in produzione — basterebbe un domani
                // riabilitarla per esporla senza accorgersene.
                .requestMatchers("/h2-console/**")
                    // Nome diverso da "auth": quello è già il parametro del
                    // blocco che racchiude questa lambda, e riusarlo non è
                    // permesso in Java.
                    .access((autenticazioneH2, contestoH2) ->
                        new org.springframework.security.authorization.AuthorizationDecision(
                            ambiente.matchesProfiles("dev")))

                // Interrogato dal servizio di hosting per sapere se
                // l'applicazione è viva: deve rispondere senza autenticazione.
                // Espone solo lo stato, nessun dato dell'applicazione.
                .requestMatchers("/actuator/health")                          .permitAll()

                // ── Solo ADMIN ─────────────────────────────────────────────
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                // ── PRO + ADMIN ────────────────────────────────────────────
                // Nota: il "cancello PRO" della funzione Spesa Smart è gestito
                // lato frontend (sblocco a tempo). L'inserimento prezzi richiede
                // solo un utente autenticato.
                .requestMatchers("/api/statistiche/**")
                    // Non basta il ruolo: un abbonamento scaduto conserva
                    // il ruolo PRO finché la manutenzione notturna non lo
                    // aggiorna, quindi si verifica la scadenza vera.
                    .access((autenticazione, contesto) -> {
                        Object principal = autenticazione.get().getPrincipal();
                        boolean ok = principal instanceof com.spesasmart.model.Utente u
                                     && u.isProAttivo();
                        return new org.springframework.security.authorization.AuthorizationDecision(ok);
                    })
                .requestMatchers(HttpMethod.POST, "/api/prezzi")              .authenticated()

                // ── Qualsiasi utente autenticato ───────────────────────────
                .anyRequest().authenticated()
            )

            // Provider e filtro JWT
            .authenticationProvider(authenticationProvider)
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)

            // ── Header di sicurezza HTTP ──────────────────────────────────
            .headers(h -> h
                // Consente la console H2 in iframe (solo in sviluppo)
                .frameOptions(fo -> fo.sameOrigin())

                // Impedisce al browser di "indovinare" il tipo di contenuto
                .contentTypeOptions(cto -> {})

                // Non inviare l'indirizzo di provenienza a siti esterni
                .referrerPolicy(rp -> rp.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter
                        .ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))

                // Impone HTTPS per un anno (attivo solo se il sito è servito in https)
                .httpStrictTransportSecurity(hsts -> hsts
                    .includeSubDomains(true)
                    .maxAgeInSeconds(31536000))

                // Limita da dove possono arrivare script, stili e immagini
                .contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; " +
                    "img-src 'self' data: blob:; " +
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                    "font-src 'self' https://fonts.gstatic.com; " +
                    "script-src 'self'; " +
                    "connect-src 'self'; " +
                    "frame-ancestors 'self'; " +
                    "base-uri 'self'; " +
                    "form-action 'self'"))

                // Disattiva funzioni del browser non usate dall'app
                .permissionsPolicy(pp -> pp.policy(
                    "geolocation=(), microphone=(), payment=(), usb=()"))
            );

        return http.build();
    }

    // ── CORS ──────────────────────────────────────────────────────────────────
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cfg = new CorsConfiguration();
        cfg.setAllowedOrigins(List.of(allowedOrigins));
        cfg.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS","PATCH"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setAllowCredentials(true);
        cfg.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }
}
