package com.spesasmart.service;

import com.spesasmart.dto.SessioneDto;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Sessione;
import com.spesasmart.model.Utente;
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
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica la gestione dei dispositivi collegati.
 *
 * Il meccanismo esiste perché un access token JWT, una volta emesso,
 * resterebbe valido fino alla scadenza naturale: senza queste sessioni
 * revocabili, disconnettere un dispositivo perso non avrebbe effetto
 * immediato. Sono test importanti perché il comportamento sbagliato
 * qui non si nota subito — tutto sembra funzionare, ma un dispositivo
 * che dovrebbe essere fuori resta dentro.
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SessioneServiceTest {

    @Autowired private SessioneService    sessioneService;
    @Autowired private SessioneRepository sessioneRepo;
    @Autowired private UtenteRepository   utenteRepo;
    @Autowired private PasswordEncoder    encoder;
    @Autowired private JwtService         jwtService;

    private Utente utente;
    private Utente altroUtente;

    @BeforeEach
    void prepara() {
        utente      = creaUtente("mario@test.it");
        altroUtente = creaUtente("giulia@test.it");
    }

    private Utente creaUtente(String email) {
        Utente u = new Utente();
        u.setEmail(email);
        u.setNome(email.split("@")[0]);
        u.setCognome("Test");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(Ruolo.UTENTE_BASE);
        u.setAttivo(true);
        return utenteRepo.save(u);
    }

    // ── Apertura ───────────────────────────────────────────────

    @Test
    @DisplayName("Aprire una sessione restituisce un identificativo valido")
    void apreSessione() {
        String sid = sessioneService.apriSessione(utente, "Mozilla/5.0 (Windows NT 10.0) Chrome/120");

        assertNotNull(sid);
        Sessione s = sessioneRepo.findBySessioneId(sid).orElseThrow();
        assertTrue(s.isValida());
        assertEquals(utente.getId(), s.getUtente().getId());
    }

    @Test
    @DisplayName("Il dispositivo viene descritto in modo leggibile")
    void descriveIlDispositivo() {
        String sid = sessioneService.apriSessione(utente,
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit Safari");

        Sessione s = sessioneRepo.findBySessioneId(sid).orElseThrow();
        assertTrue(s.getDispositivo().contains("iPhone"),
            "L'utente deve poter riconoscere il proprio dispositivo, non leggere una stringa tecnica");
    }

    @Test
    @DisplayName("Più dispositivi possono restare collegati insieme")
    void piuDispositiviConvivono() {
        sessioneService.apriSessione(utente, "Windows Chrome");
        sessioneService.apriSessione(utente, "Android Chrome");
        sessioneService.apriSessione(utente, "iPhone Safari");

        List<SessioneDto> attive = sessioneService.sessioniDi(utente, null);
        assertEquals(3, attive.size(),
            "Accedere da un dispositivo non deve disconnettere gli altri");
    }

    // ── Revoca ─────────────────────────────────────────────────

    @Test
    @DisplayName("Revocare una sessione la rende immediatamente non valida")
    void revocaRendeNonValida() {
        String sid = sessioneService.apriSessione(utente, "Windows Chrome");

        sessioneService.revoca(utente, sid);

        Sessione s = sessioneRepo.findBySessioneId(sid).orElseThrow();
        assertFalse(s.isValida(), "La sessione revocata non deve più valere");
    }

    @Test
    @DisplayName("Revocando un dispositivo gli altri restano collegati")
    void revocaSoloQuelloIndicato() {
        String daChiudere = sessioneService.apriSessione(utente, "Windows Chrome");
        String daTenere   = sessioneService.apriSessione(utente, "iPhone Safari");

        sessioneService.revoca(utente, daChiudere);

        assertFalse(sessioneRepo.findBySessioneId(daChiudere).orElseThrow().isValida());
        assertTrue(sessioneRepo.findBySessioneId(daTenere).orElseThrow().isValida(),
            "Chiudere un dispositivo non deve toccare gli altri");
    }

    @Test
    @DisplayName("Non si possono chiudere le sessioni di un altro utente")
    void nonRevocaSessioniAltrui() {
        String sessioneDiGiulia = sessioneService.apriSessione(altroUtente, "iPhone Safari");

        // Si risponde "non trovata" invece di "vietato": così non si
        // rivela nemmeno l'esistenza delle sessioni altrui.
        assertThrows(ApiException.class,
            () -> sessioneService.revoca(utente, sessioneDiGiulia));

        assertTrue(sessioneRepo.findBySessioneId(sessioneDiGiulia).orElseThrow().isValida(),
            "La sessione di un altro utente non doveva essere toccata");
    }

    @Test
    @DisplayName("Disconnetti gli altri lascia attivo il dispositivo corrente")
    void revocaGliAltriTranneIlCorrente() {
        String corrente = sessioneService.apriSessione(utente, "Windows Chrome");
        sessioneService.apriSessione(utente, "Android Chrome");
        sessioneService.apriSessione(utente, "iPhone Safari");

        sessioneService.revocaGliAltri(utente, corrente);

        List<SessioneDto> rimaste = sessioneService.sessioniDi(utente, corrente);
        assertEquals(1, rimaste.size(), "Doveva restare solo il dispositivo corrente");
        assertEquals(corrente, rimaste.get(0).getSessioneId());
    }

    @Test
    @DisplayName("L'elenco segnala quale dispositivo è quello in uso")
    void indicaIlDispositivoCorrente() {
        String corrente = sessioneService.apriSessione(utente, "Windows Chrome");
        sessioneService.apriSessione(utente, "iPhone Safari");

        List<SessioneDto> attive = sessioneService.sessioniDi(utente, corrente);

        long quantiCorrenti = attive.stream().filter(SessioneDto::isCorrente).count();
        assertEquals(1, quantiCorrenti, "Uno e uno solo deve risultare quello in uso");
    }

    @Test
    @DisplayName("Le sessioni revocate spariscono dall'elenco")
    void revocateNonCompaiono() {
        String sid = sessioneService.apriSessione(utente, "Windows Chrome");
        sessioneService.revoca(utente, sid);

        assertTrue(sessioneService.sessioniDi(utente, null).isEmpty());
    }

    // ── Legame con il token ────────────────────────────────────

    @Test
    @DisplayName("L'access token contiene l'identificativo della sessione")
    void tokenContieneLaSessione() {
        String sid   = sessioneService.apriSessione(utente, "Windows Chrome");
        String token = jwtService.generaToken(utente, sid);

        assertEquals(sid, jwtService.estraiSessioneId(token),
            "Senza questo legame la revoca non potrebbe funzionare");
    }

    @Test
    @DisplayName("Ogni utente vede solo le proprie sessioni")
    void sessioniSeparatePerUtente() {
        sessioneService.apriSessione(utente, "Windows Chrome");
        sessioneService.apriSessione(altroUtente, "iPhone Safari");
        sessioneService.apriSessione(altroUtente, "Android Chrome");

        assertEquals(1, sessioneService.sessioniDi(utente, null).size());
        assertEquals(2, sessioneService.sessioniDi(altroUtente, null).size());
    }
}
