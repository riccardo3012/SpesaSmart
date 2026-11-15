package com.spesasmart.dto;

import com.spesasmart.model.ConsiglioAcquisto;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/** Un consiglio d'acquisto, senza il riferimento alla categoria che lo contiene. */
@Data @NoArgsConstructor @AllArgsConstructor
public class ConsiglioDto {
    private Long   id;
    private String titolo;
    private String testo;
    private String icona;
    private int    ordine;

    public static ConsiglioDto fromEntity(ConsiglioAcquisto c) {
        return new ConsiglioDto(
            c.getId(), c.getTitolo(), c.getTesto(), c.getIcona(), c.getOrdine()
        );
    }
}
