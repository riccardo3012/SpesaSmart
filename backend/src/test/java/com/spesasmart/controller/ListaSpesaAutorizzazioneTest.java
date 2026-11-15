package com.spesasmart.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.dto.AggiungiVoceRequest;
import com.spesasmart.dto.NuovaListaRequest;
import com.spesasmart.model.ListaSpesa;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.ListaSpesaRepository;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.repository.UtenteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.TestExecutionEvent;
import org.springframework.security.test.context.support.WithUserDetails;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Verifica che nessuno possa leggere o modificare le liste di altri.
 *
 * È il test più importante della suite: qui c'era la vulnerabilità più
 * grave del progetto, con endpoint che recuperavano le liste per solo
 * identificativo senza controllare chi le stesse chiedendo. Chiunque
 * fosse autenticato poteva leggere e modificare le liste di chiunque.
 *
 * Questi test servono a impedire che quel comportamento torni per
 * disattenzione durante una modifica futura.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ListaSpesaAutorizzazioneTest {

    @Autowired private MockMvc              mockMvc;
    @Autowired private ObjectMapper         json;
    @Autowired private UtenteRepository     utenteRepo;
    @Autowired private SessioneRepository sessioneRepo;
    @Autowired private ListaSpesaRepository listaRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private PasswordEncoder      encoder;

    private Utente     proprietario;
    private Utente     estraneo;
    private ListaSpesa listaDelProprietario;

    @BeforeEach
    void preparaDati() {
        listaRepo.deleteAll();
        // Anche le sessioni: restando, un test troverebbe dispositivi
        // collegati creati da quello precedente.
        // I refresh token (lasciati da altri test) puntano agli utenti:
        // vanno cancellati prima, o la cancellazione degli utenti fallisce.
        refreshRepo.deleteAll();
        sessioneRepo.deleteAll();
        utenteRepo.deleteAll();

        proprietario = creaUtente("proprietario@test.it", "Anna");
        estraneo     = creaUtente("estraneo@test.it", "Marco");

        listaDelProprietario = new ListaSpesa();
        listaDelProprietario.setNomeLista("Spesa di Anna");
        listaDelProprietario.setUtente(proprietario);
        listaRepo.save(listaDelProprietario);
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

    // ── Lettura ────────────────────────────────────────────────

    @Test
    @DisplayName("Il proprietario può leggere la propria lista")
    @WithUserDetails(value = "proprietario@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void proprietarioLeggeLaSuaLista() throws Exception {
        mockMvc.perform(get("/api/liste/" + listaDelProprietario.getId()))
               .andExpect(status().isOk())
               .andExpect(jsonPath("$.nomeLista").value("Spesa di Anna"));
    }

    @Test
    @DisplayName("Un estraneo NON può leggere la lista di un altro")
    @WithUserDetails(value = "estraneo@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void estraneoNonLeggeListaAltrui() throws Exception {
        // Si risponde "non trovata" invece di "vietata": così non si
        // rivela nemmeno quali liste esistono nel sistema.
        mockMvc.perform(get("/api/liste/" + listaDelProprietario.getId()))
               .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("L'elenco mostra solo le proprie liste")
    @WithUserDetails(value = "estraneo@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void elencoContieneSoloLeProprieListe() throws Exception {
        mockMvc.perform(get("/api/liste"))
               .andExpect(status().isOk())
               .andExpect(jsonPath("$.length()").value(0));
    }

    // ── Modifica ───────────────────────────────────────────────

    @Test
    @DisplayName("Un estraneo NON può aggiungere voci alla lista di un altro")
    @WithUserDetails(value = "estraneo@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void estraneoNonAggiungeVociAListaAltrui() throws Exception {
        AggiungiVoceRequest req = new AggiungiVoceRequest();
        req.setNomeLibero("Latte");
        req.setQuantita(1);

        mockMvc.perform(post("/api/liste/" + listaDelProprietario.getId() + "/voci")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(req)))
               .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Un estraneo NON può eliminare la lista di un altro")
    @WithUserDetails(value = "estraneo@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void estraneoNonEliminaListaAltrui() throws Exception {
        mockMvc.perform(delete("/api/liste/" + listaDelProprietario.getId()))
               .andExpect(status().isNotFound());

        // La lista deve essere ancora al suo posto
        org.junit.jupiter.api.Assertions.assertTrue(
            listaRepo.findById(listaDelProprietario.getId()).isPresent(),
            "La lista non doveva essere eliminata");
    }

    // ── Creazione ──────────────────────────────────────────────

    @Test
    @DisplayName("Il proprietario di una nuova lista è chi la crea, non chi lo dichiara")
    @WithUserDetails(value = "estraneo@test.it", setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void proprietarioDecisoDalServer() throws Exception {
        NuovaListaRequest req = new NuovaListaRequest();
        req.setNomeLista("Lista di prova");

        mockMvc.perform(post("/api/liste")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(req)))
               .andExpect(status().isCreated())
               .andExpect(jsonPath("$.proprietarioId").value(estraneo.getId()));
    }

    @Test
    @DisplayName("Senza autenticazione si riceve 401")
    void senzaAutenticazioneNonSiAccede() throws Exception {
        mockMvc.perform(get("/api/liste"))
               .andExpect(status().isUnauthorized());
    }
}
