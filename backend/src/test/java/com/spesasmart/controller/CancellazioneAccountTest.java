package com.spesasmart.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.dto.GruppoDto;
import com.spesasmart.dto.NuovaVoceFrigoRequest;
import com.spesasmart.dto.NuovaVoceGruppoRequest;
import com.spesasmart.model.CartaFedelta;
import com.spesasmart.model.Gruppo;
import com.spesasmart.model.ListaSpesa;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.*;
import com.spesasmart.security.RateLimitService;
import com.spesasmart.service.GruppoService;
import com.spesasmart.supporto.PostgresDiProva;
import com.spesasmart.service.SincronizzazioneService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Cancellazione dell'account (diritto all'oblio).
 *
 * A differenza degli altri test, qui il database è un PostgreSQL vero
 * (PostgresDiProva, senza Docker) e lo schema lo creano le migrazioni Flyway. La cancellazione si appoggia alle
 * regole ON DELETE CASCADE / SET NULL scritte nelle migrazioni, che lo
 * schema generato da Hibernate non avrebbe: senza le migrazioni il test
 * verificherebbe un database diverso da quello di produzione.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CancellazioneAccountTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        PostgresDiProva.configura(registry);
    }

    @Autowired private MockMvc               mockMvc;
    @Autowired private ObjectMapper          json;
    @Autowired private JdbcTemplate          jdbc;
    @Autowired private PasswordEncoder       encoder;
    @Autowired private RateLimitService      rateLimit;
    @Autowired private GruppoService         gruppoService;
    @Autowired private UtenteRepository      utenteRepo;
    @Autowired private GruppoRepository      gruppoRepo;
    @Autowired private MembroGruppoRepository membroRepo;
    @Autowired private ListaSpesaRepository  listaRepo;
    @Autowired private CartaFedeltaRepository carteRepo;
    @Autowired private SincronizzazioneService sincronizzazione;

    private Utente anna;
    private Utente bruno;

    @BeforeEach
    void preparaDati() {
        // Le migrazioni cancellano a cascata tutto ciò che appartiene agli utenti.
        jdbc.update("DELETE FROM utenti");
        rateLimit.azzeraTutto();
        anna  = creaUtente("anna@test.it", "Anna");
        bruno = creaUtente("bruno@test.it", "Bruno");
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

    private void cancella(String token, String password, int statoAtteso) throws Exception {
        mockMvc.perform(delete("/api/utenti/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("password", password))))
               .andExpect(status().is(statoAtteso));
    }

    private int conta(String tabella) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM " + tabella, Integer.class);
    }

    // ── Conferma con password ──────────────────────────────────

    @Test
    @DisplayName("Con la password sbagliata l'account NON viene cancellato")
    void passwordErrata() throws Exception {
        String token = accedi("anna@test.it");
        cancella(token, "PasswordSbagliata1", 403);
        assertTrue(utenteRepo.findByEmail("anna@test.it").isPresent());
    }

    @Test
    @DisplayName("Senza password l'account NON viene cancellato")
    void passwordMancante() throws Exception {
        String token = accedi("anna@test.it");
        cancella(token, "", 400);
        assertTrue(utenteRepo.findByEmail("anna@test.it").isPresent());
    }

    @Test
    @DisplayName("Senza autenticazione non si cancella niente")
    void senzaToken() throws Exception {
        mockMvc.perform(delete("/api/utenti/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Password1\"}"))
               .andExpect(status().isUnauthorized());
        assertEquals(2, utenteRepo.count());
    }

    // ── Cosa sparisce e cosa resta ─────────────────────────────

    @Test
    @DisplayName("Spariscono i dati personali; l'altro utente non perde niente")
    void datiPersonaliEliminati() throws Exception {
        ListaSpesa lista = new ListaSpesa();
        lista.setNomeLista("Spesa di Anna");
        lista.setUtente(anna);
        listaRepo.save(lista);

        CartaFedelta carta = new CartaFedelta();
        carta.setNome("Coop");
        carta.setUtente(anna);
        carteRepo.save(carta);

        ListaSpesa listaBruno = new ListaSpesa();
        listaBruno.setNomeLista("Spesa di Bruno");
        listaBruno.setUtente(bruno);
        listaRepo.save(listaBruno);

        String tokenBruno = accedi("bruno@test.it");
        String token = accedi("anna@test.it");
        cancella(token, "Password1", 200);

        assertTrue(utenteRepo.findByEmail("anna@test.it").isEmpty());
        assertEquals(1, conta("liste_spesa"), "resta solo la lista di Bruno");
        assertEquals(0, conta("carte_fedelta"));
        assertEquals(0, jdbc.queryForObject(
                "SELECT COUNT(*) FROM sessioni s JOIN utenti u ON u.id = s.utente_id WHERE u.email = 'anna@test.it'",
                Integer.class));

        // Bruno continua a usare l'app normalmente
        mockMvc.perform(get("/api/liste").header("Authorization", "Bearer " + tokenBruno))
               .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Dopo la cancellazione il vecchio token e il login non funzionano più")
    void accessoImpossibileDopo() throws Exception {
        String token = accedi("anna@test.it");
        cancella(token, "Password1", 200);

        mockMvc.perform(get("/api/gruppi").header("Authorization", "Bearer " + token))
               .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"anna@test.it\",\"password\":\"Password1\"}"))
               .andExpect(status().isUnauthorized());
    }

    // ── Gruppi condivisi ───────────────────────────────────────

    @Test
    @DisplayName("Il gruppo creato da chi se ne va passa a un membro rimasto")
    void gruppoCreatoPassaAlMembro() throws Exception {
        GruppoDto casaAnna = gruppoService.creaGruppo("Casa di Anna", anna);
        gruppoService.entraConCodice(casaAnna.getCodiceInvito(), bruno);

        cancella(accedi("anna@test.it"), "Password1", 200);

        Gruppo g = gruppoRepo.findById(casaAnna.getId()).orElseThrow();
        assertEquals(bruno.getId(), g.getCreatore().getId());
        assertEquals(1, membroRepo.countByGruppo(g));
    }

    @Test
    @DisplayName("Il gruppo in cui era rimasto solo chi se ne va viene eliminato")
    void gruppoVuotoEliminato() throws Exception {
        GruppoDto solo = gruppoService.creaGruppo("Solo Anna", anna);

        cancella(accedi("anna@test.it"), "Password1", 200);

        assertTrue(gruppoRepo.findById(solo.getId()).isEmpty());
    }

    @Test
    @DisplayName("Nei gruppi altrui restano voci e attività, senza più l'autore")
    void contributiNeiGruppiResi_anonimi() throws Exception {
        GruppoDto casaBruno = gruppoService.creaGruppo("Casa di Bruno", bruno);
        gruppoService.entraConCodice(casaBruno.getCodiceInvito(), anna);

        NuovaVoceGruppoRequest voce = new NuovaVoceGruppoRequest();
        voce.setNome("Pane");
        gruppoService.aggiungiVoce(casaBruno.getId(), voce, anna);

        NuovaVoceFrigoRequest alimento = new NuovaVoceFrigoRequest();
        alimento.setNome("Latte");
        alimento.setRipiano(1);
        gruppoService.aggiungiAlFrigo(casaBruno.getId(), alimento, anna);

        cancella(accedi("anna@test.it"), "Password1", 200);

        // Bruno vede ancora la lista e il frigo del gruppo, senza autore
        String tokenBruno = accedi("bruno@test.it");
        String lista = mockMvc.perform(get("/api/gruppi/" + casaBruno.getId() + "/lista")
                        .header("Authorization", "Bearer " + tokenBruno))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode voci = json.readTree(lista);
        assertEquals(1, voci.size());
        assertEquals("Pane", voci.get(0).get("nome").asText());
        assertTrue(voci.get(0).get("aggiuntoDaId").isNull());

        assertEquals(1, conta("frigo_gruppo"));
        assertEquals(0, jdbc.queryForObject(
                "SELECT COUNT(*) FROM attivita_gruppo WHERE autore_id IS NOT NULL AND autore_id <> ?",
                Integer.class, bruno.getId()));
        assertTrue(conta("attivita_gruppo") > 0, "la cronologia del gruppo resta");
    }

    @Test
    @DisplayName("Spariscono anche i dati sincronizzati; quelli degli altri restano")
    void datiSincronizzatiEliminati() throws Exception {
        sincronizzazione.salva(anna, "lista", json.readTree("[{\"id\":\"latte\"}]"), null);
        sincronizzazione.salva(bruno, "lista", json.readTree("[{\"id\":\"pane\"}]"), null);

        cancella(accedi("anna@test.it"), "Password1", 200);

        assertEquals(1, conta("dati_utente"), "restano solo i dati di Bruno");
    }
}
