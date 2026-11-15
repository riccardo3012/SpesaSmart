package com.spesasmart.service;

import com.spesasmart.dto.AuthResponse;
import com.spesasmart.dto.LoginRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.repository.UtenteRepository;
import com.spesasmart.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Test sui flussi dove un errore costa caro: accesso non autorizzato a
 * funzioni a pagamento, e sessioni che sopravvivono a una revoca.
 *
 * Sono i due casi in cui un difetto non si nota provando l'app — tutto
 * sembra funzionare — ma permette a qualcuno di usare ciò che non gli
 * spetta o di restare dentro dopo essere stato messo fuori.
 */
@SpringBootTest
@ActiveProfiles("test")
class EntitlementERevocaTest {

    @Autowired private UtenteService          utenteService;
    @Autowired private SessioneService        sessioneService;
    @Autowired private AbbonamentoService     abbonamenti;
    @Autowired private UtenteRepository       utenteRepo;
    @Autowired private SessioneRepository     sessioneRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private PasswordEncoder        encoder;
    @Autowired private JwtService             jwtService;

    @BeforeEach
    void pulisci() {
        refreshRepo.deleteAll();
        sessioneRepo.deleteAll();
        utenteRepo.deleteAll();
    }

    private Utente creaUtente(String email, Ruolo ruolo, LocalDateTime scadenzaPro) {
        Utente u = new Utente();
        u.setEmail(email);
        u.setNome(email.split("@")[0]);
        u.setCognome("Test");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(ruolo);
        u.setAttivo(true);
        u.setProScadenza(scadenzaPro);
        return utenteRepo.save(u);
    }

    private AuthResponse accedi(String email) {
        LoginRequest req = new LoginRequest();
        req.setEmail(email);
        req.setPassword("Password1");
        return utenteService.login(req);
    }

    // ══════════════════════════════════════════════════════════
    //  ABBONAMENTO
    // ══════════════════════════════════════════════════════════

    @Test
    @DisplayName("Utente base: nessun privilegio a pagamento")
    void utenteBaseNonHaPrivilegi() {
        Utente u = creaUtente("base@test.it", Ruolo.UTENTE_BASE, null);
        assertFalse(u.isProAttivo());
    }

    @Test
    @DisplayName("Abbonamento valido: privilegi attivi")
    void abbonamentoValido() {
        Utente u = creaUtente("pro@test.it", Ruolo.UTENTE_PRO,
                              LocalDateTime.now().plusMonths(6));
        assertTrue(u.isProAttivo());
    }

    @Test
    @DisplayName("Ruolo PRO ma abbonamento scaduto: nessun privilegio")
    void ruoloProMaScaduto() {
        // È il caso critico: il ruolo resta UTENTE_PRO finché il
        // controllo notturno non lo aggiorna, quindi guardare solo il
        // ruolo lascerebbe l'accesso aperto a chi non ha più pagato.
        Utente u = creaUtente("scaduto@test.it", Ruolo.UTENTE_PRO,
                              LocalDateTime.now().minusDays(1));

        assertEquals(Ruolo.UTENTE_PRO, u.getRuolo(), "Il ruolo è ancora PRO");
        assertFalse(u.isProAttivo(), "Ma i privilegi devono essere già decaduti");
    }

    @Test
    @DisplayName("Il controllo periodico riporta gli scaduti alla versione base")
    void scadenzaApplicata() {
        creaUtente("scaduto@test.it", Ruolo.UTENTE_PRO, LocalDateTime.now().minusDays(2));

        int aggiornati = abbonamenti.applicaScadenze();

        assertEquals(1, aggiornati);
        Utente dopo = utenteRepo.findByEmail("scaduto@test.it").orElseThrow();
        assertEquals(Ruolo.UTENTE_BASE, dopo.getRuolo());
        assertFalse(dopo.isProAttivo());
    }

    @Test
    @DisplayName("Rinnovare in anticipo non fa perdere i giorni residui")
    void rinnovoAnticipatoSomma() {
        Utente u = creaUtente("pro@test.it", Ruolo.UTENTE_PRO,
                              LocalDateTime.now().plusMonths(2));
        LocalDateTime scadenzaPrima = u.getProScadenza();

        abbonamenti.attivaOProlunga(u);

        Utente dopo = utenteRepo.findByEmail("pro@test.it").orElseThrow();
        assertTrue(dopo.getProScadenza().isAfter(scadenzaPrima.plusMonths(11)),
            "I due mesi residui dovevano sommarsi all'anno nuovo");
    }

    @Test
    @DisplayName("Un abbonamento senza scadenza resta sempre valido")
    void abbonamentoSenzaScadenza() {
        Utente u = creaUtente("illimitato@test.it", Ruolo.UTENTE_PRO, null);
        assertTrue(u.isProAttivo());
    }

    // ══════════════════════════════════════════════════════════
    //  REVOCA: SESSIONE E TOKEN INSIEME
    // ══════════════════════════════════════════════════════════

    @Test
    @DisplayName("Cambio password: nessuna sessione sopravvive")
    void cambioPasswordChiudeTutto() {
        creaUtente("mario@test.it", Ruolo.UTENTE_BASE, null);
        AuthResponse telefono = accedi("mario@test.it");
        AuthResponse computer = accedi("mario@test.it");

        Utente u = utenteRepo.findByEmail("mario@test.it").orElseThrow();
        sessioneService.revocaTutte(u);

        assertTrue(sessioneService.sessioniDi(u, null).isEmpty(),
            "Nessuna sessione doveva restare attiva");
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(telefono.getRefreshToken()));
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(computer.getRefreshToken()));
    }

    @Test
    @DisplayName("Disattivazione: l'account non può rientrare")
    void disattivazioneImpedisceIlRientro() {
        creaUtente("bloccato@test.it", Ruolo.UTENTE_BASE, null);
        AuthResponse accesso = accedi("bloccato@test.it");

        Utente u = utenteRepo.findByEmail("bloccato@test.it").orElseThrow();
        u.setAttivo(false);
        u.invalidaTokenEsistenti();
        utenteRepo.save(u);
        sessioneService.revocaTutte(u);

        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(accesso.getRefreshToken()),
            "Un account disattivato non deve poter rigenerare la sessione");
    }

    @Test
    @DisplayName("Dopo la revoca il dispositivo non ricrea una sessione")
    void dopoRevocaNessunaNuovaSessione() {
        creaUtente("mario@test.it", Ruolo.UTENTE_BASE, null);
        AuthResponse accesso = accedi("mario@test.it");
        String sessione = jwtService.estraiSessioneId(accesso.getAccessToken());

        Utente u = utenteRepo.findByEmail("mario@test.it").orElseThrow();
        sessioneService.revoca(u, sessione);

        // Né la sessione vale più, né il refresh può crearne una nuova
        assertFalse(sessioneRepo.findBySessioneId(sessione).orElseThrow().isValida());
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(accesso.getRefreshToken()));
    }

    @Test
    @DisplayName("Revocare tutto elimina anche i token di rinnovo")
    void revocaTotaleEliminaITokenDiRinnovo() {
        creaUtente("mario@test.it", Ruolo.UTENTE_BASE, null);
        accedi("mario@test.it");
        accedi("mario@test.it");

        Utente u = utenteRepo.findByEmail("mario@test.it").orElseThrow();
        assertTrue(refreshRepo.count() > 0, "Prima della revoca i token esistono");

        sessioneService.revocaTutte(u);

        assertEquals(0, refreshRepo.count(),
            "Sessioni e token devono sparire insieme: prima erano due "
          + "operazioni separate e in un punto ne veniva fatta solo una");
    }
}
