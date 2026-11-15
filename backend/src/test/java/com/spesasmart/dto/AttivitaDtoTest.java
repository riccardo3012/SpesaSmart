package com.spesasmart.dto;

import com.spesasmart.model.AttivitaGruppo;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;

class AttivitaDtoTest {

    @Test
    void quandoEUnIstanteIsoCheCorrispondeAllOrarioSalvato() {
        LocalDateTime salvato = LocalDateTime.of(2026, 11, 15, 10, 30);
        AttivitaGruppo a = new AttivitaGruppo();
        a.setTipo("LISTA_AGGIUNTA");
        a.setCreataIl(salvato);

        String quando = AttivitaDto.fromEntity(a).getQuando();

        assertTrue(quando.endsWith("Z"), "deve essere in UTC: " + quando);
        assertEquals(salvato.atZone(ZoneId.systemDefault()).toInstant(), Instant.parse(quando));
    }

    @Test
    void senzaDataQuandoENull() {
        AttivitaGruppo a = new AttivitaGruppo();
        a.setTipo("MEMBRO_ENTRATO");
        assertNull(AttivitaDto.fromEntity(a).getQuando());
    }
}
