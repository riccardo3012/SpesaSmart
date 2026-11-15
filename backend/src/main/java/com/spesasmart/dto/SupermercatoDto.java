package com.spesasmart.dto;

import com.spesasmart.model.Supermercato;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class SupermercatoDto {
    private Long    id;
    private String  etichetta;
    private boolean creatoDaUtente;

    public static SupermercatoDto fromEntity(Supermercato s) {
        return new SupermercatoDto(s.getId(), s.getEtichetta(), s.isCreatoDaUtente());
    }
}
