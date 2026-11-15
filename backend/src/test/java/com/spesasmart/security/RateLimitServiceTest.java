package com.spesasmart.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica la protezione contro i tentativi ripetuti di accesso.
 */
class RateLimitServiceTest {

    private RateLimitService rateLimit;

    @BeforeEach
    void inizializza() {
        rateLimit = new RateLimitService();
    }

    @Test
    @DisplayName("Un utente nuovo non è bloccato")
    void utenteNuovoNonBloccato() {
        assertFalse(rateLimit.loginBloccato("mario@test.it"));
    }

    @Test
    @DisplayName("Dopo 5 tentativi falliti l'accesso viene bloccato")
    void bloccoDopoCinqueTentativi() {
        String email = "mario@test.it";

        for (int i = 0; i < 4; i++) {
            rateLimit.loginFallito(email);
            assertFalse(rateLimit.loginBloccato(email),
                "Non deve bloccare prima del quinto tentativo");
        }

        rateLimit.loginFallito(email);
        assertTrue(rateLimit.loginBloccato(email),
            "Al quinto tentativo fallito deve bloccare");
    }

    @Test
    @DisplayName("Un accesso riuscito azzera i tentativi precedenti")
    void loginRiuscitoAzzera() {
        String email = "mario@test.it";
        rateLimit.loginFallito(email);
        rateLimit.loginFallito(email);
        rateLimit.loginRiuscito(email);

        // Dopo l'azzeramento servono di nuovo cinque tentativi
        for (int i = 0; i < 4; i++) rateLimit.loginFallito(email);
        assertFalse(rateLimit.loginBloccato(email));
    }

    @Test
    @DisplayName("Il blocco è indipendente per ogni utente")
    void bloccoIndipendentePerUtente() {
        for (int i = 0; i < 5; i++) rateLimit.loginFallito("mario@test.it");

        assertTrue(rateLimit.loginBloccato("mario@test.it"));
        assertFalse(rateLimit.loginBloccato("giulia@test.it"),
            "Il blocco di un utente non deve toccare gli altri");
    }

    @Test
    @DisplayName("Maiuscole e spazi non aggirano il blocco")
    void normalizzazioneChiave() {
        for (int i = 0; i < 5; i++) rateLimit.loginFallito("mario@test.it");

        assertTrue(rateLimit.loginBloccato("  MARIO@TEST.IT  "),
            "Scrivere l'email in modo diverso non deve aggirare il blocco");
    }

    @Test
    @DisplayName("L'inserimento massivo di prezzi viene limitato")
    void limiteInserimentoPrezzi() {
        String utente = "utente-1";
        for (int i = 0; i < 30; i++) {
            assertFalse(rateLimit.prezziBloccati(utente));
            rateLimit.prezzoInserito(utente);
        }
        assertTrue(rateLimit.prezziBloccati(utente),
            "Superata la soglia oraria deve bloccare");
    }
}
