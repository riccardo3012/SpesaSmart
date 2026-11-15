package com.spesasmart.dto;

import com.spesasmart.model.VoceGruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class VoceGruppoDto {
    private Long    id;
    private String  nome;
    private String  emoji;
    private String  quantita;
    private boolean preso;
    private String  aggiuntoDaNome;
    private Long    aggiuntoDaId;

    public static VoceGruppoDto fromEntity(VoceGruppo v) {
        return new VoceGruppoDto(
            v.getId(),
            v.getNome(),
            v.getEmoji(),
            v.getQuantita(),
            v.isPreso(),
            v.getAggiuntoDa() != null ? v.getAggiuntoDa().getNomeCompleto() : "—",
            v.getAggiuntoDa() != null ? v.getAggiuntoDa().getId() : null
        );
    }
}
