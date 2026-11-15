package com.spesasmart.service;

import com.spesasmart.dto.AuthResponse;
import com.spesasmart.dto.LoginRequest;
import com.spesasmart.dto.SessioneDto;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.repository.UtenteRepository;
import com.spesasmart.security.HashToken;
import com.spesasmart.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica che access token, refresh token e sessione siano davvero
 * un'unica cosa.
 *
 * PERCHÉ QUESTI TEST ESISTONO
 * Per un periodo il progetto ha avuto due sistemi paralleli: le sessioni
 * da una parte, i token di rinnovo dall'altra. Il risultato era che
 * chiudere un dispositivo ne bloccava solo metà — revocando la sessione
 * il dispositivo rientrava subito col refresh token, eliminando il
 * refresh l'access token restava valido fino a scadenza.
 *
 * Erano problemi difficili da notare guardando il codice, perché ogni
 * pezzo preso da solo sembrava corretto. Questi test controllano il
 * comportamento complessivo, che è dove stava l'errore.
 *
 * Non si usa @Transactional: il consumo dei token si basa su operazioni
 * eseguite dal database, e dentro una transazione annullata a fine test
 * il comportamento non sarebbe quello reale.
 */
@SpringBootTest
@ActiveProfiles("test")
class SessioneUnificataTest {

    @Autowired private UtenteService          utenteService;
    @Autowired private SessioneService        sessioneService;
    @Autowired private UtenteRepository       utenteRepo;
    @Autowired private SessioneRepository     sessioneRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private PasswordEncoder        encoder;
    @Autowired private JwtService             jwtService;

    private Utente utente;

    @BeforeEach
    void prepara() {
        refreshRepo.deleteAll();
        sessioneRepo.deleteAll();
        utenteRepo.deleteAll();

        utente = new Utente();
        utente.setEmail("mario@test.it");
        utente.setNome("Mario");
        utente.setCognome("Rossi");
        utente.setPassword(encoder.encode("Password1"));
        utente.setRuolo(Ruolo.UTENTE_BASE);
        utente.setAttivo(true);
        utente = utenteRepo.save(utente);
    }

    private AuthResponse accedi() {
        LoginRequest req = new LoginRequest();
        req.setEmail("mario@test.it");
        req.setPassword("Password1");
        return utenteService.login(req);
    }

    private String sessioneDelToken(AuthResponse r) {
        return jwtService.estraiSessioneId(r.getAccessToken());
    }

    // ── Il rinnovo mantiene la stessa sessione ─────────────────

    @Test
    @DisplayName("Rinnovando, il dispositivo mantiene la stessa sessione")
    void rinnovoMantieneLaSessione() {
        AuthResponse accesso  = accedi();
        String sessioneIniziale = sessioneDelToken(accesso);

        AuthResponse rinnovato = utenteService.refreshToken(accesso.getRefreshToken());
        String sessioneDopo = sessioneDelToken(rinnovato);

        assertEquals(sessioneIniziale, sessioneDopo,
            "È sempre lo stesso dispositivo: la sessione non deve cambiare");
    }

    @Test
    @DisplayName("Rinnovi ripetuti non moltiplicano le sessioni")
    void rinnoviNonCreanoSessioniFantasma() {
        AuthResponse accesso = accedi();

        // Simula una settimana di rinnovi automatici
        AuthResponse corrente = accesso;
        for (int i = 0; i < 5; i++) {
            corrente = utenteService.refreshToken(corrente.getRefreshToken());
        }

        List<SessioneDto> attive = sessioneService.sessioniDi(utente, null);
        assertEquals(1, attive.size(),
            "Un solo dispositivo deve comparire una sola volta, non una per rinnovo");
    }

    @Test
    @DisplayName("Il token di rinnovo appartiene alla sessione")
    void refreshTokenLegatoAllaSessione() {
        AuthResponse accesso = accedi();
        String sessione = sessioneDelToken(accesso);

        // Nel database c'è l'impronta del token, non il token stesso:
        // va cercato allo stesso modo in cui lo cerca il servizio.
        var rt = refreshRepo.findByToken(HashToken.di(accesso.getRefreshToken())).orElseThrow();
        assertEquals(sessione, rt.getSessioneId(),
            "Senza questo legame la revoca non potrebbe agire su entrambi");
    }

    // ── La revoca agisce su entrambi ───────────────────────────

    @Test
    @DisplayName("Chiudere un dispositivo invalida anche il suo token di rinnovo")
    void revocaEliminaAncheIlRefresh() {
        AuthResponse accesso = accedi();
        String sessione = sessioneDelToken(accesso);

        sessioneService.revoca(utente, sessione);

        // Il dispositivo non deve poter rientrare rinnovando
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(accesso.getRefreshToken()),
            "Con il refresh ancora valido il dispositivo rientrerebbe subito");
    }

    @Test
    @DisplayName("Chiudere un dispositivo non tocca gli altri")
    void revocaNonToccaGliAltriDispositivi() {
        AuthResponse telefono = accedi();
        AuthResponse computer = accedi();

        sessioneService.revoca(utente, sessioneDelToken(telefono));

        // Il computer deve poter ancora rinnovare
        assertDoesNotThrow(
            () -> utenteService.refreshToken(computer.getRefreshToken()),
            "Chiudere il telefono non doveva disconnettere il computer");
    }

    @Test
    @DisplayName("Disconnetti gli altri lascia funzionante solo il corrente")
    void revocaGliAltriLasciaSoloIlCorrente() {
        AuthResponse primo   = accedi();
        AuthResponse secondo = accedi();
        AuthResponse terzo   = accedi();

        sessioneService.revocaGliAltri(utente, sessioneDelToken(terzo));

        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(primo.getRefreshToken()));
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(secondo.getRefreshToken()));
        assertDoesNotThrow(
            () -> utenteService.refreshToken(terzo.getRefreshToken()),
            "Il dispositivo da cui si è chiesta la disconnessione doveva restare");
    }

    // ── Sessioni e dispositivi ─────────────────────────────────

    @Test
    @DisplayName("Ogni accesso apre una sessione distinta")
    void accessiDistintiApronoSessioniDistinte() {
        AuthResponse primo   = accedi();
        AuthResponse secondo = accedi();

        assertNotEquals(sessioneDelToken(primo), sessioneDelToken(secondo));
        assertEquals(2, sessioneService.sessioniDi(utente, null).size());
    }

    @Test
    @DisplayName("Il logout chiude solo la sessione del dispositivo che esce")
    void logoutChiudeSoloIlProprio() {
        AuthResponse telefono = accedi();
        AuthResponse computer = accedi();

        utenteService.logout(utente, telefono.getRefreshToken(), sessioneDelToken(telefono));

        List<SessioneDto> rimaste = sessioneService.sessioniDi(utente, null);
        assertEquals(1, rimaste.size(), "Doveva restare collegato il computer");
        assertTrue(
            rimaste.stream().anyMatch(x -> x.getSessioneId().equals(sessioneDelToken(computer))),
            "La sessione rimasta doveva essere quella del computer");
    }

    @Test
    @DisplayName("Disconnetti tutto chiude ogni dispositivo")
    void chiudiTutteLeSessioni() {
        accedi();
        accedi();
        accedi();

        utenteService.chiudiTutteLeSessioni(utente);

        assertTrue(sessioneService.sessioniDi(utente, null).isEmpty(),
            "Nessun dispositivo doveva restare collegato");
    }
}
