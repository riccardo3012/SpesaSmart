package com.spesasmart.dto;

import com.spesasmart.model.VoceFrigoGruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class VoceFrigoGruppoDto {
    private Long    id;
    private String  nome;
    private String  emoji;
    private int     ripiano;
    private String  tipo;
    private String  quantita;
    private String  scadenza;
    private boolean finito;
    private String  aggiuntoDaNome;
    private Long    aggiuntoDaId;

    public static VoceFrigoGruppoDto fromEntity(VoceFrigoGruppo v) {
        return new VoceFrigoGruppoDto(
            v.getId(),
            v.getNome(),
            v.getEmoji(),
            v.getRipiano(),
            v.getTipo(),
            v.getQuantita(),
            v.getScadenza() != null ? v.getScadenza().toString() : null,
            v.isFinito(),
            v.getAggiuntoDa() != null ? v.getAggiuntoDa().getNome() : "—",
            v.getAggiuntoDa() != null ? v.getAggiuntoDa().getId() : null
        );
    }
}
