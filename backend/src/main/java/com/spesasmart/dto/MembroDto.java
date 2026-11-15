package com.spesasmart.dto;

import com.spesasmart.model.MembroGruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class MembroDto {
    private Long   id;
    private String nome;
    private String email;
    private boolean creatore;

    public static MembroDto fromEntity(MembroGruppo m, Long creatoreId) {
        return new MembroDto(
            m.getUtente().getId(),
            m.getUtente().getNomeCompleto(),
            m.getUtente().getEmail(),
            m.getUtente().getId().equals(creatoreId)
        );
    }
}
