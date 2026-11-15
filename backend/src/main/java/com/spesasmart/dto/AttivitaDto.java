package com.spesasmart.dto;

import com.spesasmart.model.AttivitaGruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.format.DateTimeFormatter;

@Data @NoArgsConstructor @AllArgsConstructor
public class AttivitaDto {
    private Long   id;
    private String tipo;
    private String prodotto;
    private String autoreNome;
    private Long   autoreId;
    private String quando;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM HH:mm");

    public static AttivitaDto fromEntity(AttivitaGruppo a) {
        return new AttivitaDto(
            a.getId(),
            a.getTipo(),
            a.getProdotto(),
            a.getAutore() != null ? a.getAutore().getNome() : "—",
            a.getAutore() != null ? a.getAutore().getId() : null,
            a.getCreataIl() != null ? a.getCreataIl().format(FMT) : ""
        );
    }
}
