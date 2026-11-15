package com.spesasmart.dto;

import com.spesasmart.model.AttivitaGruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.ZoneId;

@Data @NoArgsConstructor @AllArgsConstructor
public class AttivitaDto {
    private Long   id;
    private String tipo;
    private String prodotto;
    private String autoreNome;
    private Long   autoreId;

    /**
     * Momento dell'evento come istante ISO 8601 in UTC
     * (es. "2026-11-15T10:30:00Z"). Lo formatta il frontend nel fuso
     * orario del dispositivo: se lo formattasse il server, su Render
     * (che gira in UTC) gli orari risulterebbero indietro di 1-2 ore.
     */
    private String quando;

    public static AttivitaDto fromEntity(AttivitaGruppo a) {
        return new AttivitaDto(
            a.getId(),
            a.getTipo(),
            a.getProdotto(),
            a.getAutore() != null ? a.getAutore().getNome() : "—",
            a.getAutore() != null ? a.getAutore().getId() : null,
            // creataIl è un LocalDateTime scritto da Hibernate nel fuso
            // del server: si riconduce a un istante con lo stesso fuso.
            a.getCreataIl() != null
                ? a.getCreataIl().atZone(ZoneId.systemDefault()).toInstant().toString()
                : null
        );
    }
}
