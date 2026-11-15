package com.spesasmart;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Verifica che l'applicazione si avvii correttamente e che tutti i
 * componenti si colleghino tra loro senza errori di configurazione.
 *
 * È il test più semplice ma anche il più utile: intercetta subito
 * dipendenze mancanti, riferimenti circolari e mappature sbagliate.
 */
@SpringBootTest
@ActiveProfiles("test")
class SpesaSmartApplicationTest {

    @Test
    @DisplayName("Il contesto dell'applicazione si carica senza errori")
    void contestoSiCarica() {
        // Se arriviamo qui, tutti i componenti sono stati creati
        // e collegati correttamente.
    }
}
