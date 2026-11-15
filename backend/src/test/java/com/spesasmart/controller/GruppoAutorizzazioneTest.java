package com.spesasmart.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.dto.GruppoDto;
import com.spesasmart.dto.NuovaVoceFrigoRequest;
import com.spesasmart.dto.NuovaVoceGruppoRequest;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.*;
import com.spesasmart.security.RateLimitService;
import com.spesasmart.service.GruppoService;
import org.junit.jupiter.api.AfterEach;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Autorizzazioni dei gruppi: lista e frigo condivisi devono essere
 * visibili e modificabili SOLO dai membri del gruppo.
 *
 * Personaggi:
 *  - Anna  crea "Casa di Anna", con una voce in lista e un alimento in frigo
 *  - Bruno crea "Casa di Bruno": è membro di un gruppo, ma non di quello di Anna
 *  - Marco non fa parte di nessun gruppo
 *
 * Le richieste passano dal vero filtro JWT, con il token ottenuto dal login.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GruppoAutorizzazioneTest {

    @Autowired private MockMvc                   mockMvc;
    @Autowired private ObjectMapper              json;
    @Autowired private PasswordEncoder           encoder;
    @Autowired private RateLimitService          rateLimit;
    @Autowired private GruppoService             gruppoService;
    @Autowired private UtenteRepository          utenteRepo;
    @Autowired private GruppoRepository          gruppoRepo;
    @Autowired private MembroGruppoRepository    membroRepo;
    @Autowired private VoceGruppoRepository      voceRepo;
    @Autowired private VoceFrigoGruppoRepository frigoRepo;
    @Autowired private AttivitaGruppoRepository  attivitaRepo;
    @Autowired private RefreshTokenRepository    refreshRepo;
    @Autowired private SessioneRepository        sessioneRepo;
    @Autowired private ListaSpesaRepository      listaRepo;

    private Long casaAnna;
    private Long casaBruno;
    private Long voceAnna;
    private Long frigoAnna;
    private String codiceAnna;

    private String tokenAnna;
    private String tokenBruno;
    private String tokenMarco;

    @BeforeEach
    void preparaDati() throws Exception {
        pulisci();
        Utente anna  = creaUtente("anna@test.it", "Anna");
        Utente bruno = creaUtente("bruno@test.it", "Bruno");
        creaUtente("marco@test.it", "Marco");

        GruppoDto ga = gruppoService.creaGruppo("Casa di Anna", anna);
        casaAnna = ga.getId();
        codiceAnna = ga.getCodiceInvito();
        casaBruno = gruppoService.creaGruppo("Casa di Bruno", bruno).getId();

        NuovaVoceGruppoRequest voce = new NuovaVoceGruppoRequest();
        voce.setNome("Pane");
        voceAnna = gruppoService.aggiungiVoce(casaAnna, voce, anna).getId();

        NuovaVoceFrigoRequest alimento = new NuovaVoceFrigoRequest();
        alimento.setNome("Latte");
        alimento.setRipiano(1);
        frigoAnna = gruppoService.aggiungiAlFrigo(casaAnna, alimento, anna).getId();

        tokenAnna  = accedi("anna@test.it");
        tokenBruno = accedi("bruno@test.it");
        tokenMarco = accedi("marco@test.it");
    }

    /**
     * Anche dopo ogni test: gli altri test cancellano gli utenti, e su H2
     * gruppi e voci rimasti lo impedirebbero (chiavi esterne).
     */
    @AfterEach
    void pulisci() {
        attivitaRepo.deleteAll();
        voceRepo.deleteAll();
        frigoRepo.deleteAll();
        membroRepo.deleteAll();
        gruppoRepo.deleteAll();
        refreshRepo.deleteAll();
        sessioneRepo.deleteAll();
        listaRepo.deleteAll();
        utenteRepo.deleteAll();
        rateLimit.azzeraTutto();
    }

    private Utente creaUtente(String email, String nome) {
        Utente u = new Utente();
        u.setEmail(email);
        u.setNome(nome);
        u.setCognome("Rossi");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(Ruolo.UTENTE_BASE);
        u.setAttivo(true);
        return utenteRepo.save(u);
    }

    private String accedi(String email) throws Exception {
        String risposta = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", "Password1"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(risposta).get("accessToken").asText();
    }

    private MockHttpServletRequestBuilder come(String token, MockHttpServletRequestBuilder richiesta) {
        return richiesta.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private void voceIntatta() {
        var v = voceRepo.findById(voceAnna).orElseThrow(() -> new AssertionError("la voce è stata eliminata"));
        assertFalse(v.isPreso(), "la voce è stata segnata come presa");
        assertTrue(frigoRepo.findById(frigoAnna).isPresent(), "l'alimento è stato eliminato");
    }

    // ── Membri ─────────────────────────────────────────────────

    @Test
    @DisplayName("Un membro vede dettaglio, lista, frigo e attività del proprio gruppo")
    void membroVedeTutto() throws Exception {
        for (String percorso : List.of("", "/lista", "/frigo", "/attivita")) {
            mockMvc.perform(come(tokenAnna, get("/api/gruppi/" + casaAnna + percorso)))
                   .andExpect(status().isOk());
        }
    }

    @Test
    @DisplayName("L'elenco dei gruppi mostra solo quelli di cui si fa parte")
    void elencoSoloPropri() throws Exception {
        String risposta = mockMvc.perform(come(tokenBruno, get("/api/gruppi")))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode gruppi = json.readTree(risposta);
        assertEquals(1, gruppi.size());
        assertEquals(casaBruno.longValue(), gruppi.get(0).get("id").asLong());
    }

    // ── Estranei: lettura ──────────────────────────────────────

    @Test
    @DisplayName("Un estraneo NON vede dettaglio, lista, frigo e attività (403)")
    void estraneoNonLegge() throws Exception {
        for (String token : List.of(tokenMarco, tokenBruno)) {
            for (String percorso : List.of("", "/lista", "/frigo", "/attivita")) {
                mockMvc.perform(come(token, get("/api/gruppi/" + casaAnna + percorso)))
                       .andExpect(status().isForbidden());
            }
        }
    }

    // ── Estranei: scrittura ────────────────────────────────────

    @Test
    @DisplayName("Un estraneo NON aggiunge voci né alimenti")
    void estraneoNonAggiunge() throws Exception {
        mockMvc.perform(come(tokenMarco, post("/api/gruppi/" + casaAnna + "/lista"))
                        .content("{\"nome\":\"Intruso\"}"))
               .andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, post("/api/gruppi/" + casaAnna + "/frigo"))
                        .content("{\"nome\":\"Intruso\",\"ripiano\":1}"))
               .andExpect(status().isForbidden());

        assertEquals(1, voceRepo.count());
        assertEquals(1, frigoRepo.count());
    }

    @Test
    @DisplayName("Un estraneo NON modifica né elimina voci e alimenti")
    void estraneoNonModifica() throws Exception {
        String voce = "/api/gruppi/" + casaAnna + "/lista/" + voceAnna;
        String frigo = "/api/gruppi/" + casaAnna + "/frigo/" + frigoAnna;

        mockMvc.perform(come(tokenMarco, patch(voce))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, delete(voce))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, patch(frigo)).content("{\"nome\":\"Cambiato\"}"))
               .andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, patch(frigo + "/finito"))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, delete(frigo))).andExpect(status().isForbidden());

        voceIntatta();
        assertEquals("Latte", frigoRepo.findById(frigoAnna).orElseThrow().getNome());
    }

    @Test
    @DisplayName("Passando dal PROPRIO gruppo non si toccano voci di un altro gruppo")
    void voceDiAltroGruppoTramiteIlProprio() throws Exception {
        // Bruno è membro di casaBruno, quindi il controllo sul gruppo passa:
        // deve essere il controllo sulla voce a fermarlo.
        String voce = "/api/gruppi/" + casaBruno + "/lista/" + voceAnna;
        String frigo = "/api/gruppi/" + casaBruno + "/frigo/" + frigoAnna;

        mockMvc.perform(come(tokenBruno, patch(voce))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenBruno, delete(voce))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenBruno, patch(frigo)).content("{\"nome\":\"Cambiato\"}"))
               .andExpect(status().isForbidden());
        mockMvc.perform(come(tokenBruno, patch(frigo + "/finito"))).andExpect(status().isForbidden());
        mockMvc.perform(come(tokenBruno, delete(frigo))).andExpect(status().isForbidden());

        voceIntatta();
    }

    // ── Casi limite ────────────────────────────────────────────

    @Test
    @DisplayName("Gruppo inesistente: 404")
    void gruppoInesistente() throws Exception {
        mockMvc.perform(come(tokenAnna, get("/api/gruppi/999999/lista")))
               .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Senza autenticazione: 401")
    void senzaToken() throws Exception {
        mockMvc.perform(get("/api/gruppi/" + casaAnna + "/lista"))
               .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/gruppi/" + casaAnna + "/lista/" + voceAnna))
               .andExpect(status().isUnauthorized());
        voceIntatta();
    }

    // ── Ingresso e uscita ──────────────────────────────────────

    @Test
    @DisplayName("Con un codice sbagliato non si entra; con quello giusto sì, una volta sola")
    void ingressoConCodice() throws Exception {
        mockMvc.perform(come(tokenMarco, post("/api/gruppi/entra")).content("{\"codiceInvito\":\"XXXX-XXXX\"}"))
               .andExpect(status().isNotFound());

        mockMvc.perform(come(tokenMarco, post("/api/gruppi/entra"))
                        .content(json.writeValueAsString(Map.of("codiceInvito", codiceAnna))))
               .andExpect(status().isOk());
        mockMvc.perform(come(tokenMarco, get("/api/gruppi/" + casaAnna + "/lista")))
               .andExpect(status().isOk());

        mockMvc.perform(come(tokenMarco, post("/api/gruppi/entra"))
                        .content(json.writeValueAsString(Map.of("codiceInvito", codiceAnna))))
               .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Chi esce da un gruppo non lo vede più")
    void dopoUscitaNienteAccesso() throws Exception {
        mockMvc.perform(come(tokenMarco, post("/api/gruppi/entra"))
                        .content(json.writeValueAsString(Map.of("codiceInvito", codiceAnna))))
               .andExpect(status().isOk());

        mockMvc.perform(come(tokenMarco, delete("/api/gruppi/" + casaAnna + "/esci")))
               .andExpect(status().isOk());

        mockMvc.perform(come(tokenMarco, get("/api/gruppi/" + casaAnna + "/lista")))
               .andExpect(status().isForbidden());
        mockMvc.perform(come(tokenMarco, delete("/api/gruppi/" + casaAnna + "/lista/" + voceAnna)))
               .andExpect(status().isForbidden());
        voceIntatta();
    }
}
