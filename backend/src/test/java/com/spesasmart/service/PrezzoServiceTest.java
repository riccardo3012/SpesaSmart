package com.spesasmart.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica la normalizzazione dei nomi dei supermercati, che serve
 * a evitare che la stessa catena finisca nel database sotto grafie
 * diverse ("Carrefour", "carrefour ", "CARREFOUR").
 */
class PrezzoServiceTest {

    @Test
    @DisplayName("Maiuscole e spazi in eccesso vengono uniformati")
    void normalizzaMaiuscoleESpazi() {
        assertEquals("carrefour", PrezzoService.normalizza("Carrefour"));
        assertEquals("carrefour", PrezzoService.normalizza("  CARREFOUR  "));
        assertEquals("carrefour express", PrezzoService.normalizza("Carrefour   Express"));
    }

    @Test
    @DisplayName("La punteggiatura viene rimossa")
    void rimuovePunteggiatura() {
        assertEquals("md discount", PrezzoService.normalizza("MD - Discount"));
        assertEquals("pam", PrezzoService.normalizza("Pam!"));
    }

    @Test
    @DisplayName("Un valore assente non genera errori")
    void gestisceValoreAssente() {
        assertEquals("", PrezzoService.normalizza(null));
        assertEquals("", PrezzoService.normalizza("   "));
    }

    @Test
    @DisplayName("Grafie diverse della stessa catena coincidono")
    void grafieDiverseCoincidono() {
        String a = PrezzoService.normalizza("Esselunga");
        String b = PrezzoService.normalizza("  esselunga ");
        String c = PrezzoService.normalizza("ESSELUNGA.");
        assertEquals(a, b);
        assertEquals(b, c);
    }
}
