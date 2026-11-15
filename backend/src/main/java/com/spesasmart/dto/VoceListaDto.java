package com.spesasmart.dto;

import com.spesasmart.model.VoceLista;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Una voce della lista, nella forma inviata al frontend.
 *
 * Non contiene il riferimento alla lista che la possiede: quel legame
 * esiste nel database ma inviarlo genererebbe una ricorsione infinita
 * (lista → voci → lista → voci → …).
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class VoceListaDto {
    private Long    id;
    private Long    prodottoId;
    private String  nome;
    private String  emoji;
    private int     quantita;
    private String  unita;
    private boolean acquistato;

    public static VoceListaDto fromEntity(VoceLista v) {
        VoceListaDto d = new VoceListaDto();
        d.setId(v.getId());
        d.setQuantita(v.getQuantita());
        d.setUnita(v.getUnita());
        d.setAcquistato(v.isAcquistato());

        if (v.getProdotto() != null) {
            d.setProdottoId(v.getProdotto().getId());
            d.setNome(v.getProdotto().getNome());
            d.setEmoji(v.getProdotto().getEmoji());
        } else {
            // Voce scritta a mano, non presente nel catalogo
            d.setNome(v.getNomeLìbero());
            d.setEmoji("🛒");
        }
        return d;
    }
}
