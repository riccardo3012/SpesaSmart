package com.spesasmart.service;

import com.spesasmart.dto.AuthResponse;
import com.spesasmart.dto.LoginRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import com.spesasmart.repository.UtenteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica la rotazione dei token di rinnovo.
 *
 * COSA SI STA PROTEGGENDO
 * Il refresh token permette di restare connessi senza reinserire la
 * password, quindi vale quanto le credenziali stesse. Deve valere una
 * volta sola: se un token già usato restasse valido, chi ne intercettasse
 * uno vecchio potrebbe rientrare nell'account.
 *
 * Questi test NON usano @Transactional di proposito: il consumo del token
 * si basa su un aggiornamento condizionale eseguito dal database, e in una
 * transazione di test che poi viene annullata il comportamento non sarebbe
 * quello reale.
 */
@SpringBootTest
@ActiveProfiles("test")
class RefreshTokenTest {

    @Autowired private UtenteService         utenteService;
    @Autowired private UtenteRepository      utenteRepo;
    @Autowired private SessioneRepository sessioneRepo;
    @Autowired private RefreshTokenRepository refreshRepo;
    @Autowired private PasswordEncoder       encoder;

    private Utente utente;

    @BeforeEach
    void prepara() {
        refreshRepo.deleteAll();
        // Anche le sessioni: restando, un test troverebbe dispositivi
        // collegati creati da quello precedente.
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

    @Test
    @DisplayName("Il rinnovo restituisce token nuovi")
    void rinnovoRestituisceTokenNuovi() {
        AuthResponse primo = accedi();

        AuthResponse rinnovato = utenteService.refreshToken(primo.getRefreshToken());

        assertNotNull(rinnovato.getAccessToken());
        assertNotNull(rinnovato.getRefreshToken());
        assertNotEquals(primo.getRefreshToken(), rinnovato.getRefreshToken(),
            "Il token di rinnovo deve cambiare a ogni uso");
    }

    @Test
    @DisplayName("Un token già usato non vale una seconda volta")
    void tokenUsatoNonRiutilizzabile() {
        AuthResponse accesso = accedi();
        String tokenOriginale = accesso.getRefreshToken();

        // Primo uso: deve funzionare
        utenteService.refreshToken(tokenOriginale);

        // Secondo uso dello stesso token: deve essere respinto.
        // È questo che impedisce a un token intercettato di essere
        // riutilizzato dopo che il legittimo proprietario l'ha già speso.
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(tokenOriginale),
            "Un refresh token deve valere una volta sola");
    }

    @Test
    @DisplayName("Un token inesistente viene respinto")
    void tokenInesistenteRespinto() {
        assertThrows(ApiException.class,
            () -> utenteService.refreshToken("token-mai-emesso-12345"));
    }

    @Test
    @DisplayName("Il rinnovo di un account disattivato viene respinto")
    void accountDisattivatoNonRinnova() {
        AuthResponse accesso = accedi();

        // L'amministratore disattiva l'account mentre l'utente è connesso
        utente.setAttivo(false);
        utenteRepo.save(utente);

        assertThrows(ApiException.class,
            () -> utenteService.refreshToken(accesso.getRefreshToken()),
            "Un account disattivato non deve poter rigenerare una sessione");
    }

    @Test
    @DisplayName("Accedere da un secondo dispositivo non invalida il primo")
    void accessiMultipliConvivono() {
        AuthResponse primoDispositivo  = accedi();
        AuthResponse secondoDispositivo = accedi();

        assertNotEquals(primoDispositivo.getRefreshToken(),
                        secondoDispositivo.getRefreshToken());

        // Il primo dispositivo deve poter ancora rinnovare: prima ogni
        // accesso cancellava le sessioni precedenti, quindi entrare dal
        // computer buttava fuori il telefono.
        assertDoesNotThrow(
            () -> utenteService.refreshToken(primoDispositivo.getRefreshToken()),
            "Il primo dispositivo doveva restare collegato");
    }
}
