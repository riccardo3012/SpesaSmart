package com.spesasmart.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.dto.LoginRequest;
import com.spesasmart.dto.RegistrazioneRequest;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.ListaSpesaRepository;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.repository.UtenteRepository;
import com.spesasmart.security.RateLimitService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Verifica i flussi di registrazione e accesso.
 *
 * Copre in particolare i casi che in passato hanno dato problemi:
 * l'email scritta con maiuscole diverse, l'account disattivato che
 * riceveva un errore del server invece di una risposta chiara, e la
 * registrazione con un indirizzo già presente in altra grafia.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AutenticazioneTest {

    @Autowired private MockMvc          mockMvc;
    @Autowired private ObjectMapper     json;
    @Autowired private UtenteRepository utenteRepo;
    @Autowired private SessioneRepository sessioneRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private ListaSpesaRepository listaRepo;
    @Autowired private PasswordEncoder  encoder;
    @Autowired private RateLimitService rateLimit;

    @BeforeEach
    void pulisci() {
        // Anche le sessioni: restando, un test troverebbe dispositivi
        // collegati creati da quello precedente.
        // Refresh token e liste (anche di altri test) puntano agli utenti:
        // vanno cancellati prima, o la cancellazione degli utenti fallisce.
        refreshRepo.deleteAll();
        listaRepo.deleteAll();
        sessioneRepo.deleteAll();
        utenteRepo.deleteAll();
        // I contatori dei tentativi vivono in memoria e sopravvivono tra
        // un test e l'altro: senza azzerarli, un test che prova una
        // password sbagliata farebbe fallire quelli eseguiti dopo.
        rateLimit.azzeraTutto();
    }

    private Utente creaUtente(String email, boolean attivo) {
        Utente u = new Utente();
        u.setEmail(email.toLowerCase());
        u.setNome("Mario");
        u.setCognome("Rossi");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(Ruolo.UTENTE_BASE);
        u.setAttivo(attivo);
        return utenteRepo.save(u);
    }

    private String corpoLogin(String email, String password) throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail(email);
        req.setPassword(password);
        return json.writeValueAsString(req);
    }

    // ── Accesso ────────────────────────────────────────────────

    @Test
    @DisplayName("Accesso con credenziali corrette")
    void loginRiuscito() throws Exception {
        creaUtente("mario@test.it", true);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("mario@test.it", "Password1")))
               .andExpect(status().isOk())
               .andExpect(jsonPath("$.accessToken").exists())
               .andExpect(jsonPath("$.refreshToken").exists());
    }

    @Test
    @DisplayName("L'email funziona anche scritta con maiuscole diverse")
    void loginConEmailInMaiuscolo() throws Exception {
        creaUtente("mario@test.it", true);

        // Prima questo caso falliva: la registrazione salvava l'email
        // normalizzata, il login la cercava così come digitata.
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("  MARIO@Test.IT  ", "Password1")))
               .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Password errata: 401, non un errore del server")
    void loginConPasswordErrata() throws Exception {
        creaUtente("mario@test.it", true);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("mario@test.it", "PasswordSbagliata1")))
               .andExpect(status().isUnauthorized())
               // Codice stabile: il frontend lo traduce nella lingua dell'utente
               .andExpect(jsonPath("$.codice").value("CREDENZIALI_ERRATE"))
               .andExpect(jsonPath("$.messaggio").value("Email o password errati"));
    }

    @Test
    @DisplayName("Account disattivato: 403 con messaggio chiaro")
    void loginConAccountDisattivato() throws Exception {
        creaUtente("bloccato@test.it", false);

        // Spring Security respinge gli account disattivati prima ancora
        // di verificare la password: senza una gestione esplicita questo
        // diventava un errore 500 incomprensibile.
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("bloccato@test.it", "Password1")))
               .andExpect(status().isForbidden())
               // Spring Security lo segnala come disattivato o bloccato, a seconda del caso
               .andExpect(jsonPath("$.codice").value(org.hamcrest.Matchers.oneOf("ACCOUNT_DISATTIVATO", "ACCOUNT_BLOCCATO")));
    }

    // ── Registrazione ──────────────────────────────────────────

    @Test
    @DisplayName("Registrazione con dati validi")
    void registrazioneRiuscita() throws Exception {
        RegistrazioneRequest req = new RegistrazioneRequest();
        req.setNome("Giulia");
        req.setCognome("Bianchi");
        req.setEmail("giulia@test.it");
        req.setPassword("Password1");
        req.setConfermaPassword("Password1");

        mockMvc.perform(post("/api/auth/registra")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(req)))
               .andExpect(status().isCreated());

        assertTrue(utenteRepo.findByEmail("giulia@test.it").isPresent());
    }

    @Test
    @DisplayName("Email già registrata in altra grafia: 409, non errore del server")
    void registrazioneConEmailGiaPresenteInMaiuscolo() throws Exception {
        creaUtente("giulia@test.it", true);

        RegistrazioneRequest req = new RegistrazioneRequest();
        req.setNome("Giulia");
        req.setCognome("Bianchi");
        req.setEmail("Giulia@Test.IT");   // stessa email, grafia diversa
        req.setPassword("Password1");
        req.setConfermaPassword("Password1");

        // Prima il controllo di unicità avveniva sulla stringa grezza:
        // questa richiesta lo superava e falliva poi sul vincolo del
        // database, restituendo un 500.
        mockMvc.perform(post("/api/auth/registra")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(req)))
               .andExpect(status().isConflict())
               .andExpect(jsonPath("$.codice").value("EMAIL_GIA_USATA"));
    }

    @Test
    @DisplayName("Password troppo debole: rifiutata")
    void registrazioneConPasswordDebole() throws Exception {
        RegistrazioneRequest req = new RegistrazioneRequest();
        req.setNome("Luca");
        req.setCognome("Verdi");
        req.setEmail("luca@test.it");
        req.setPassword("abcdefg");        // niente maiuscole né numeri
        req.setConfermaPassword("abcdefg");

        mockMvc.perform(post("/api/auth/registra")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(req)))
               .andExpect(status().isBadRequest())
               // Respinta già dalla validazione dei campi: codice generico + dettaglio sul campo
               .andExpect(jsonPath("$.codice").value("DATI_NON_VALIDI"))
               .andExpect(jsonPath("$.campi.password").exists());

        assertFalse(utenteRepo.findByEmail("luca@test.it").isPresent(),
            "Non doveva essere creato alcun utente");
    }

    @Test
    @DisplayName("Troppi tentativi: codice stabile con i minuti di attesa come parametro")
    void troppiTentativiConCodiceEMinuti() throws Exception {
        creaUtente("ripetuto@test.it", true);
        for (int i = 0; i < 20; i++) {
            var r = mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(corpoLogin("ripetuto@test.it", "Sbagliata1"))).andReturn();
            if (r.getResponse().getStatus() == 429) {
                String corpo = r.getResponse().getContentAsString();
                assertTrue(corpo.contains("\"codice\":\"TROPPI_TENTATIVI\""), corpo);
                assertTrue(corpo.matches("(?s).*\"parametri\":\\{\"minuti\":\\d+\\}.*"), corpo);
                return;
            }
        }
        fail("Dopo 20 tentativi errati doveva arrivare un 429");
    }
}
