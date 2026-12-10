package com.spesasmart.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.service.SincronizzazioneService;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.*;
import com.spesasmart.security.RateLimitService;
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
import org.springframework.test.web.servlet.ResultActions;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Sincronizzazione dei dati personali tra dispositivi (/api/sync).
 *
 * Due "dispositivi" della stessa persona sono semplicemente due token
 * ottenuti con due login diversi.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SincronizzazioneTest {

    @Autowired private MockMvc               mockMvc;
    @Autowired private ObjectMapper          json;
    @Autowired private PasswordEncoder       encoder;
    @Autowired private RateLimitService      rateLimit;
    @Autowired private UtenteRepository      utenteRepo;
    @Autowired private DatoUtenteRepository  datiRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private SessioneRepository    sessioneRepo;
    @Autowired private ListaSpesaRepository  listaRepo;

    private String telefonoAnna;
    private String tabletAnna;
    private String telefonoBruno;

    @BeforeEach
    void preparaDati() throws Exception {
        pulisci();
        creaUtente("anna@test.it");
        creaUtente("bruno@test.it");
        telefonoAnna  = accedi("anna@test.it");
        tabletAnna    = accedi("anna@test.it");
        telefonoBruno = accedi("bruno@test.it");
    }

    /** Anche dopo: gli altri test cancellano gli utenti e le righe rimaste lo impedirebbero. */
    @AfterEach
    void pulisci() {
        datiRepo.deleteAll();
        refreshRepo.deleteAll();
        sessioneRepo.deleteAll();
        listaRepo.deleteAll();
        utenteRepo.deleteAll();
        rateLimit.azzeraTutto();
    }

    private void creaUtente(String email) {
        Utente u = new Utente();
        u.setEmail(email);
        u.setNome("Prova");
        u.setCognome("Rossi");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(Ruolo.UTENTE_BASE);
        u.setAttivo(true);
        utenteRepo.save(u);
    }

    private String accedi(String email) throws Exception {
        String risposta = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", "Password1"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(risposta).get("accessToken").asText();
    }

    private ResultActions salva(String token, String chiave, String valoreJson, Long versioneBase) throws Exception {
        String corpo = "{\"valore\":" + valoreJson + ",\"versioneBase\":" + versioneBase + "}";
        return mockMvc.perform(put("/api/sync/" + chiave)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private JsonNode leggi(String token) throws Exception {
        String risposta = mockMvc.perform(get("/api/sync").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(risposta);
    }

    private static final String LISTA_LATTE = "[{\"id\":\"latte\",\"nome\":\"Latte\",\"quantita\":1}]";
    private static final String LISTA_LATTE_PANE =
            "[{\"id\":\"latte\",\"nome\":\"Latte\",\"quantita\":1},{\"id\":\"pane\",\"nome\":\"Pane\",\"quantita\":1}]";

    // ── Funzionamento base ─────────────────────────────────────

    @Test
    @DisplayName("Un nuovo account non ha dati sincronizzati")
    void inizialmenteVuoto() throws Exception {
        assertEquals(0, leggi(telefonoAnna).size());
    }

    @Test
    @DisplayName("Quello che salva il telefono lo ritrova il tablet")
    void salvaELeggiDaAltroDispositivo() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versione").value(1));

        JsonNode dati = leggi(tabletAnna);
        assertEquals(1, dati.get("lista").get("versione").asLong());
        assertEquals("Latte", dati.get("lista").get("valore").get(0).get("nome").asText());
        assertTrue(dati.get("lista").get("aggiornatoIl").asText().endsWith("Z"));
    }

    @Test
    @DisplayName("Salvare dalla versione giusta aggiorna e incrementa la versione")
    void aggiornamentoDallaVersioneGiusta() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE, null).andExpect(status().isOk());
        salva(telefonoAnna, "lista", LISTA_LATTE_PANE, 1L)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versione").value(2));
        assertEquals(2, leggi(tabletAnna).get("lista").get("valore").size());
    }

    @Test
    @DisplayName("Si possono salvare anche valori semplici e null (es. nessuna spesa in corso)")
    void valoriSemplici() throws Exception {
        salva(telefonoAnna, "spesa_presi", "null", null).andExpect(status().isOk());
        salva(telefonoAnna, "spesa_presi", "[\"latte\"]", 1L).andExpect(status().isOk());
        assertEquals("latte", leggi(telefonoAnna).get("spesa_presi").get("valore").get(0).asText());
    }

    // ── Modifiche concorrenti ──────────────────────────────────

    @Test
    @DisplayName("Salvare da una versione vecchia NON sovrascrive: 409 con la copia del server")
    void conflittoVersioneVecchia() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE, null).andExpect(status().isOk());           // v1
        salva(tabletAnna, "lista", LISTA_LATTE_PANE, 1L).andExpect(status().isOk());          // v2

        // Il telefono crede di essere ancora alla v1
        salva(telefonoAnna, "lista", "[]", 1L)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.conflitto").value(true))
                .andExpect(jsonPath("$.versione").value(2))
                .andExpect(jsonPath("$.valore.length()").value(2));

        assertEquals(2, leggi(tabletAnna).get("lista").get("valore").size(), "la modifica del tablet è salva");
    }

    @Test
    @DisplayName("Un dispositivo che non ha mai letto il server non sovrascrive i dati esistenti")
    void conflittoSenzaVersione() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE_PANE, null).andExpect(status().isOk());
        salva(tabletAnna, "lista", "[]", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.valore.length()").value(2));
    }

    // ── Isolamento e regole ────────────────────────────────────

    @Test
    @DisplayName("Ogni utente vede e modifica solo i propri dati")
    void isolamentoTraUtenti() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE_PANE, null).andExpect(status().isOk());

        assertEquals(0, leggi(telefonoBruno).size());
        // Bruno salva la "sua" lista: non tocca quella di Anna
        salva(telefonoBruno, "lista", "[]", null).andExpect(status().isOk());
        assertEquals(2, leggi(telefonoAnna).get("lista").get("valore").size());
        assertEquals(0, leggi(telefonoBruno).get("lista").get("valore").size());
    }

    @Test
    @DisplayName("Senza autenticazione: 401")
    void senzaToken() throws Exception {
        mockMvc.perform(get("/api/sync")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/sync/lista").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"valore\":[]}"))
               .andExpect(status().isUnauthorized());
        assertEquals(0, datiRepo.count());
    }

    @Test
    @DisplayName("Chiavi non previste: rifiutate")
    void chiaveNonAmmessa() throws Exception {
        salva(telefonoAnna, "qualsiasi_cosa", "[]", null).andExpect(status().isBadRequest());
        salva(telefonoAnna, "citta", "\"Roma\"", null).andExpect(status().isBadRequest());
        assertEquals(0, datiRepo.count());
    }

    @Test
    @DisplayName("Le chiavi di \"Cosa cucino?\" (piano pasti e consumi) sono ammesse")
    void chiaviCosaCucino() throws Exception {
        salva(telefonoAnna, "piano_pasti", "{\"2026-12-14\":{\"cena\":{\"ricettaId\":\"R001\",\"fissato\":false,\"fatto\":false}}}", null)
            .andExpect(status().isOk());
        salva(telefonoAnna, "consumi", "[{\"data\":\"2026-12-14\",\"ricettaId\":\"R001\",\"alimenti\":[\"Uova\"],\"salvati\":1}]", null)
            .andExpect(status().isOk());
        assertEquals(2, datiRepo.count());
    }

    @Test
    @DisplayName("Valore mancante: rifiutato")
    void valoreMancante() throws Exception {
        mockMvc.perform(put("/api/sync/lista")
                        .header("Authorization", "Bearer " + telefonoAnna)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versioneBase\":null}"))
               .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Dati troppo grandi: 413")
    void troppoGrande() throws Exception {
        String enorme = "\"" + "x".repeat(SincronizzazioneService.MAX_BYTE) + "\"";
        salva(telefonoAnna, "storia", enorme, null).andExpect(status().isPayloadTooLarge());
        assertEquals(0, datiRepo.count());
    }

    // ── Privacy ────────────────────────────────────────────────

    @Test
    @DisplayName("L'esportazione dei dati personali include i dati sincronizzati")
    void inclusiNellEsportazione() throws Exception {
        salva(telefonoAnna, "lista", LISTA_LATTE, null).andExpect(status().isOk());
        mockMvc.perform(get("/api/utenti/me/dati").header("Authorization", "Bearer " + telefonoAnna))
               .andExpect(status().isOk())
               .andExpect(jsonPath("$.datiSincronizzati.lista[0].nome").value("Latte"));
    }

    // La cancellazione dell'account con i dati sincronizzati è verificata in
    // CancellazioneAccountTest, che richiede PostgreSQL: su H2 mancano le
    // regole ON DELETE CASCADE delle migrazioni (es. per le sessioni).
}
